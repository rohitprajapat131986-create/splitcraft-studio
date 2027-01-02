/* SplitCraft Studio - Batch 19: life, fun, randomness and sports utilities.
   Pure browser-side module. No network calls, no third-party code or text. */
(() => {
  'use strict';

  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B19_HELPERS;
  const add = window.B19_ADD;

  const mod = (a, b) => ((a % b) + b) % b;
  const pad = (n, w) => String(Math.abs(Math.trunc(num(n, 0)))).padStart(w || 2, '0');
  const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  };
  const uniq = (a) => Array.from(new Set(a));
  const L = (a) => a.join('\n');
  const head = (t) => '== ' + String(t).toUpperCase() + ' ==';
  const rule = () => '----------------------------------------';
  const n2 = (x) => fmt(x, 2);
  const n1 = (x) => fmt(x, 1);
  const mmss = (sec) => {
    const s = Math.max(0, Math.round(num(sec, 0)));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(r) : m + ':' + pad(r);
  };

  const parseDate = (s) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2], da = +m[3];
    if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
    const dt = new Date(Date.UTC(y, mo - 1, da));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== da) return null;
    return { y: y, m: mo, d: da };
  };
  const jdn = (y, m, d) => {
    const a = Math.floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  };
  const dayNo = (y, m, d) => (jdn(y, m, d) - 2451545) + 0;
  const dateKey = (dt) => dt.y + '-' + pad(dt.m) + '-' + pad(dt.d);

  const SIGN_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const SIGN_ELEMENTS = ['Fire', 'Earth', 'Air', 'Water'];
  const elemOfSign = (i) => SIGN_ELEMENTS[mod(i, 4)];
  const modalityOfSign = (i) => ['Cardinal', 'Fixed', 'Mutable'][mod(i, 3)];
  const CUSP = [[1, 20, 10], [2, 19, 11], [3, 21, 0], [4, 20, 1], [5, 21, 2], [6, 21, 3], [7, 23, 4], [8, 23, 5], [9, 23, 6], [10, 23, 7], [11, 22, 8], [12, 22, 9]];
  const sunSign = (m, d) => {
    let idx = 9;
    CUSP.forEach((c) => { if (m > c[0] || (m === c[0] && d >= c[1])) idx = c[2]; });
    return idx;
  };

  /* ---------------------------------------------------------------- */
  /* 1. 0-60 and quarter mile                                          */
  /* ---------------------------------------------------------------- */
  add({
    id: '0-60-quarter-mile-calculator',
    group: 'Auto & Tech',
    name: '0-60 and Quarter Mile Calculator',
    desc: 'Estimates 0-60 mph, quarter-mile elapsed time and trap speed from power, curb weight, drivetrain and launch grip.',
    fields: [
      { k: 'hp', l: 'Engine power (hp)', t: 'number', v: 400, step: 1 },
      { k: 'weight', l: 'Curb weight (lb)', t: 'number', v: 3500, step: 10 },
      { k: 'drive', l: 'Drivetrain', t: 'select', v: 'RWD', opts: ['RWD', 'AWD', 'FWD'] },
      { k: 'launch', l: 'Launch surface', t: 'select', v: 'Street', opts: ['Street', 'Prepared', 'Drag strip'] },
      { k: 'loss', l: 'Drivetrain loss (%)', t: 'number', v: 12, step: 1 }
    ],
    run: (vals) => {
      const hp = Math.max(10, num(vals.hp, 400));
      const wLb = Math.max(500, num(vals.weight, 3500));
      const drive = String(vals.drive || 'RWD');
      const launch = String(vals.launch || 'Street');
      const loss = clamp(num(vals.loss, 12), 0, 35);
      const massKg = wLb * 0.45359237;
      const wheelW = hp * 745.7 * (1 - loss / 100);
      const v60 = 26.8224;
      const idealT = safeDiv(massKg * v60 * v60, 2 * wheelW, 6);
      const driveF = drive === 'AWD' ? 0.90 : drive === 'FWD' ? 1.09 : 1.0;
      const launchF = launch === 'Drag strip' ? 0.88 : launch === 'Prepared' ? 0.94 : 1.0;
      const t60 = clamp(idealT * 2.10 * driveF * launchF, 1.2, 60);
      const effHp = hp * (1 - loss / 100);
      const ratio = safeDiv(wLb, effHp, 10);
      const cbrt = Math.pow(Math.max(ratio, 0.5), 1 / 3);
      const et = clamp(5.825 * cbrt * driveF * (launch === 'Drag strip' ? 0.97 : 1), 8, 40);
      const trap = clamp(234 * Math.pow(safeDiv(effHp, wLb, 0.01), 1 / 3), 45, 260);
      const t100 = t60 * (drive === 'AWD' ? 2.25 : 2.45);
      const t60ft = clamp(0.47 * Math.pow(t60, 0.95), 1.4, 3.8);
      const band = t60 < 3 ? 'supercar-quick' : t60 < 4.2 ? 'serious performance-car territory' : t60 < 5.5 ? 'quick street performance' : t60 < 7 ? 'warm hatch / sporty sedan pace' : t60 < 10 ? 'everyday commuter pace' : 'slow by modern standards';
      const kPerHP = safeDiv(wLb, hp, 0);
      const out = [];
      out.push(head('0-60 MPH AND QUARTER MILE ESTIMATE'));
      out.push('Setup: ' + n1(hp) + ' hp | ' + fmt(wLb, 0) + ' lb | ' + drive + ' | ' + launch + ' launch | ' + loss + '% drivetrain loss');
      out.push(rule());
      out.push('POWER TO WEIGHT');
      out.push('  Curb weight:        ' + fmt(massKg, 1) + ' kg (' + fmt(wLb, 0) + ' lb)');
      out.push('  Crank ratio:        ' + n2(kPerHP) + ' lb per hp');
      out.push('  At the wheels:      ' + fmt(wheelW / 1000, 1) + ' kW (' + fmt(wheelW / 745.7, 0) + ' hp)');
      out.push('  Specific power:     ' + fmt(safeDiv(wheelW, massKg, 0), 0) + ' W per kg');
      out.push(rule());
      out.push('STRAIGHT-LINE ESTIMATES');
      out.push('  0-60 mph:           ' + n2(t60) + ' s');
      out.push('  0-100 mph:          ' + n2(t100) + ' s');
      out.push('  60 ft:              ' + n2(t60ft) + ' s');
      out.push('  1/4 mile ET:        ' + n2(et) + ' s');
      out.push('  1/4 mile trap:      ' + n1(trap) + ' mph (' + n1(trap * 1.60934) + ' km/h)');
      out.push(rule());
      out.push('HOW THIS IS BUILT');
      out.push('  0-60 uses constant-power work over the 0-60 mph interval,');
      out.push('  t = m*v^2 / (2*P), then a 2.10 factor for gearing, shifting');
      out.push('  and the off-peak part of the powerband, plus drivetrain and');
      out.push('  traction multipliers. Quarter-mile uses the classic');
      out.push('  ET = 5.825*(lb/hp)^(1/3) and trap = 234*(hp/lb)^(1/3).');
      out.push(rule());
      out.push('READ-OUT');
      out.push('  This level of acceleration is ' + band + '.');
      out.push('  A 0.1 s gain near this level needs roughly ' + fmt(hp * 0.022, 0) + ' more hp, or about ' + fmt(wLb * 0.017, 0) + ' lb less weight.');
      out.push('  These are power-to-weight estimates, not a full simulation:');
      out.push('  gearing, tyre compound, DA, aero and driver all move real numbers.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 2. Numerology reading                                             */
  /* ---------------------------------------------------------------- */
  const PY_MAP = (() => { const m = {}; for (let i = 0; i < 26; i += 1) m[String.fromCharCode(65 + i)] = (i % 9) + 1; return m; })();
  const CH_MAP = (() => {
    const g = { 1: 'AIJQY', 2: 'BKR', 3: 'CGLS', 4: 'DMT', 5: 'EHNX', 6: 'UVW', 7: 'OZ', 8: 'FP' };
    const m = {};
    Object.keys(g).forEach((k) => { g[k].split('').forEach((ch) => { m[ch] = Number(k); }); });
    return m;
  })();
  const NUM_MEAN = {
    1: { t: 'The Initiator', k: 'independence, nerve, original ideas', w: 'impatience, doing everything alone', c: 'founder, product lead, solo consultant', r: 'shows love through action and loyalty', g: 'share the plan before it is finished' },
    2: { t: 'The Diplomat', k: 'sensitivity, partnership, timing', w: 'over-thinking, avoiding conflict', c: 'mediator, designer, therapist, producer', r: 'reads the room and remembers the small things', g: 'say the awkward thing early' },
    3: { t: 'The Communicator', k: 'expression, humour, ideas', w: 'scattered focus, over-promising', c: 'writer, teacher, presenter, brand builder', r: 'playful, generous with attention', g: 'finish one thing before starting three' },
    4: { t: 'The Builder', k: 'structure, reliability, craft', w: 'rigidity, fear of change', c: 'engineer, operations lead, architect', r: 'steady, practical, quietly devoted', g: 'leave room for the unplanned' },
    5: { t: 'The Explorer', k: 'freedom, variety, quick learning', w: 'restlessness, poor follow-through', c: 'sales, travel, media, startup generalist', r: 'needs space and novelty to stay warm', g: 'choose depth over novelty once in a while' },
    6: { t: 'The Caretaker', k: 'responsibility, beauty, service', w: 'over-functioning, control', c: 'health, hospitality, design, teaching', r: 'loyal, domestic, protective', g: 'let people solve their own problems' },
    7: { t: 'The Analyst', k: 'depth, research, inner life', w: 'isolation, distrust of easy answers', c: 'research, data, engineering, writing', r: 'slow to open, deeply faithful once in', g: 'bring the finding out of the notebook' },
    8: { t: 'The Executive', k: 'ambition, judgement, scale', w: 'workaholism, measuring worth in output', c: 'management, finance, law, entrepreneurship', r: 'protective, provider-minded', g: 'rest is part of the strategy' },
    9: { t: 'The Humanitarian', k: 'perspective, generosity, endings', w: 'over-giving, difficulty closing', c: 'non-profit, medicine, art, education', r: 'wide-hearted, romantic about people', g: 'keep some of the generosity for yourself' },
    11: { t: 'The Illuminator', k: 'intuition, insight, inspiration', w: 'nervous energy, high self-pressure', c: 'teaching, counselling, creative direction', r: 'idealistic and intense', g: 'ground the insight in a routine' },
    22: { t: 'The Master Builder', k: 'vision at scale, systems, legacy', w: 'paralysis before big projects', c: 'architecture, infrastructure, social enterprise', r: 'commits slowly and completely', g: 'start with a version that is small enough' },
    33: { t: 'The Master Teacher', k: 'compassion, mentorship, uplift', w: 'carrying other people, self-neglect', c: 'education, healing, community building', r: 'unconditional, sometimes too much so', g: 'teach, do not rescue' }
  };
  const reduceNum = (n, keepMaster) => {
    let x = Math.abs(Math.round(num(n, 0)));
    const steps = [x];
    let guard = 0;
    while (x > 9 && guard < 12) {
      guard += 1;
      if (keepMaster && (x === 11 || x === 22 || x === 33)) break;
      x = String(x).split('').reduce((s, c) => s + Number(c), 0);
      steps.push(x);
    }
    return { value: x, steps: steps };
  };
  const letterVals = (name, map) => {
    const up = String(name || '').toUpperCase().replace(/[^A-Z]/g, '');
    return up.split('').map((ch) => ({ ch: ch, v: map[ch] || 0 }));
  };
  const letterSum = (name, map) => letterVals(name, map).reduce((s, x) => s + x.v, 0);
  const VOWELS = 'AEIOU';
  const vowelsOf = (name) => {
    const up = String(name || '').toUpperCase().replace(/[^A-Z]/g, '');
    const hasClassic = up.split('').some((c) => VOWELS.indexOf(c) >= 0);
    return up.split('').filter((c) => VOWELS.indexOf(c) >= 0 || (!hasClassic && c === 'Y')).join('');
  };
  const meaningBlock = (label, val, extra) => {
    const m = NUM_MEAN[val] || NUM_MEAN[9];
    const out = [];
    out.push(label + '  ' + val + ' - ' + m.t);
    if (extra) out.push('  Working: ' + extra);
    out.push('  Keywords: ' + m.k);
    out.push('  Career tone: ' + m.c);
    out.push('  In relationships: ' + m.r);
    out.push('  Watch-out: ' + m.w);
    out.push('  Growth note: ' + m.g);
    return out;
  };

  add({
    id: 'ai-numerology-reading',
    group: 'Fun & Astrology',
    name: 'Numerology Reading',
    desc: 'Runs classic Pythagorean and Chaldean numerology locally on a name and birth date, with full working and no external AI API.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Asha Verma' },
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'system', l: 'Letter system', t: 'select', v: 'Pythagorean', opts: ['Pythagorean', 'Chaldean', 'Both'] }
    ],
    run: (vals) => {
      const name = String(vals.name || 'Asha Verma').trim() || 'Asha Verma';
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const system = String(vals.system || 'Pythagorean');
      const out = [];
      out.push(head('NUMEROLOGY READING'));
      out.push('Name: ' + name);
      out.push('Birth date: ' + dateKey(dt));
      out.push('Method: ' + system + ' letter values, digital-root reduction');
      out.push('Note: this reading is calculated locally with classic numerology');
      out.push('arithmetic. No external AI service or API is called.');
      out.push(rule());

      const digits = String(dt.y) + pad(dt.m) + pad(dt.d);
      const lifeAll = digits.split('').reduce((s, c) => s + Number(c), 0);
      const life = reduceNum(lifeAll, true);
      const monthR = reduceNum(dt.m, true).value;
      const dayR = reduceNum(dt.d, true).value;
      const yearR = reduceNum(dt.y, true).value;
      out.push('LIFE PATH');
      out.push('  Digits: ' + digits.split('').join('+') + ' = ' + lifeAll);
      out.push('  Reduction: ' + life.steps.join(' -> '));
      out.push('  Component check: month ' + monthR + ' + day ' + dayR + ' + year ' + yearR + ' = ' + (monthR + dayR + yearR) + ' -> ' + reduceNum(monthR + dayR + yearR, true).value);
      out.push('  Life Path number: ' + life.value);
      out.push('');

      const primary = system === 'Chaldean' ? 'Chaldean' : 'Pythagorean';
      const pMap = primary === 'Chaldean' ? CH_MAP : PY_MAP;
      const lv = letterVals(name, pMap);
      const total = lv.reduce((s, x) => s + x.v, 0);
      const expr = reduceNum(total, true);
      const vow = vowelsOf(name);
      const cons = String(name).toUpperCase().replace(/[^A-Z]/g, '').split('').filter((c) => vowelsOf(name).indexOf(c) < 0 || (c === 'Y' && vowelsOf(name).indexOf('Y') < 0 && false)).join('');
      const soulSum = letterSum(vow, pMap);
      const persSum = letterSum(String(name).toUpperCase().replace(/[^A-Z]/g, '').split('').filter((c) => vowelsOf(name).indexOf(c) < 0).join(''), pMap);
      const soul = reduceNum(soulSum, true);
      const pers = reduceNum(persSum, true);
      const birth = reduceNum(dt.d, true);

      out.push(pMap === CH_MAP ? 'CHALDEAN LETTER VALUES' : 'PYTHAGOREAN LETTER VALUES');
      out.push('  ' + lv.map((x) => x.ch + '=' + x.v).join('  '));
      out.push('  Sum ' + total + ' -> ' + expr.steps.slice(1).join(' -> '));
      out.push('');

      meaningBlock('EXPRESSION / DESTINY', expr.value, expr.steps.join(' -> ')).forEach((l) => out.push(l));
      out.push('');
      meaningBlock('SOUL URGE (vowels of ' + vow + ')', soul.value, 'vowel letters sum to ' + soulSum + (soul.steps.length > 1 ? ' -> ' + soul.steps.slice(1).join(' -> ') : '')).forEach((l) => out.push(l));
      out.push('');
      meaningBlock('PERSONALITY (consonants)', pers.value, persSum + ' -> ' + pers.steps.slice(1).join(' -> ')).forEach((l) => out.push(l));
      out.push('');
      meaningBlock('BIRTH DAY NUMBER', birth.value, 'day ' + dt.d).forEach((l) => out.push(l));
      out.push('');

      const cy = new Date().getFullYear();
      const pyRaw = reduceNum(dt.m, false).value + reduceNum(dt.d, false).value + reduceNum(cy, false).value;
      const py = reduceNum(pyRaw, true).value;
      out.push('PERSONAL YEAR ' + cy);
      out.push('  ' + reduceNum(dt.m, false).value + ' (birth month) + ' + reduceNum(dt.d, false).value + ' (birth day) + ' + reduceNum(cy, false).value + ' (year) = ' + pyRaw + ' -> ' + py);
      const pyMap = { 1: 'a starting year: begin the thing you keep postponing', 2: 'a patience year: partnerships and slow groundwork', 3: 'a visibility year: say yes to creative exposure', 4: 'a foundation year: systems, budgets, boring wins', 5: 'a movement year: change arrives whether invited or not', 6: 'a responsibility year: home, family, service', 7: 'a study year: depth, review, fewer appearances', 8: 'a leverage year: negotiate, price properly, decide', 9: 'a closing year: finish, release, make space' };
      out.push('  Tone: ' + (pyMap[py] || 'a master-number year with extra pressure and extra insight'));
      out.push('');

      if (system === 'Both') {
        const chTotal = letterSum(name, CH_MAP);
        const chExpr = reduceNum(chTotal, true);
        const chLife = reduceNum(digits.split('').reduce((s, c) => s + Number(c), 0), true);
        out.push('CHALDEAN CROSS-CHECK');
        out.push('  Chaldean Expression: ' + chExpr.value + ' (sum ' + chTotal + ')');
        out.push('  Chaldean Life Path: ' + chLife.value);
        out.push('  Difference from Pythagorean Expression: ' + Math.abs(chExpr.value - expr.value));
        out.push('  Where both systems agree, the theme is usually the loudest one.');
        out.push('');
      }

      out.push('SYNTHESIS');
      const dom = [life.value, expr.value, soul.value, pers.value];
      const counted = {};
      dom.forEach((v) => { counted[v] = (counted[v] || 0) + 1; });
      const repeated = Object.keys(counted).filter((k) => counted[k] > 2);
      out.push('  Life Path ' + life.value + ' (' + (NUM_MEAN[life.value] || NUM_MEAN[9]).t + ') sets the plot.');
      out.push('  Expression ' + expr.value + ' is how you act on it; Soul Urge ' + soul.value + ' is what you actually want.');
      out.push('  Personality ' + pers.value + ' is the door other people meet first.');
      if (repeated.length) out.push('  The number ' + repeated.join(', ') + ' repeats across the chart, so its theme is amplified.');
      out.push('  Read these as symbolic prompts for reflection, not as predictions.');
      out.push('  Numerology is a traditional system with no predictive validation.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 3. Astrological element balance (mean-motion positions)           */
  /* ---------------------------------------------------------------- */
  const BODIES = [
    { n: 'Sun', base: 280.46646, rate: 0.98564736 },
    { n: 'Moon', base: 218.3164477, rate: 13.17639648 },
    { n: 'Mercury', base: 252.25084, rate: 4.09233445 },
    { n: 'Venus', base: 181.97973, rate: 1.60213034 },
    { n: 'Mars', base: 355.45332, rate: 0.52402068 },
    { n: 'Jupiter', base: 34.40438, rate: 0.08308676 },
    { n: 'Saturn', base: 50.07744, rate: 0.03344414 },
    { n: 'Uranus', base: 314.05501, rate: 0.01172834 },
    { n: 'Neptune', base: 304.34866, rate: 0.00598103 },
    { n: 'Pluto', base: 238.92904, rate: 0.00396 }
  ];
  const bodyLongitude = (b, days) => mod(b.base + b.rate * days, 360);
  const ascendant = (lstDeg, latDeg) => {
    const e = 23.4392911 * Math.PI / 180;
    const r = lstDeg * Math.PI / 180;
    const p = clamp(latDeg, -66, 66) * Math.PI / 180;
    const y = Math.cos(r);
    const x = -(Math.sin(r) * Math.cos(e) + Math.tan(p) * Math.sin(e));
    return mod(Math.atan2(y, x) * 180 / Math.PI, 360);
  };
  const bar = (count, max, width) => {
    const w = Math.max(1, width || 20);
    const filled = max > 0 ? Math.round((count / max) * w) : 0;
    return '#'.repeat(filled) + '.'.repeat(Math.max(0, w - filled));
  };

  add({
    id: 'astrological-element-balance-calculator',
    group: 'Fun & Astrology',
    name: 'Astrological Element Balance Calculator',
    desc: 'Counts the Fire, Earth, Air and Water signs of a birth chart using simplified mean planetary positions, plus a modality split.',
    fields: [
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'time', l: 'Birth time (24h)', t: 'text', v: '08:30' },
      { k: 'lat', l: 'Latitude (for rising sign)', t: 'number', v: 28.61, step: 0.01 },
      { k: 'lon', l: 'Longitude (east +)', t: 'number', v: 77.21, step: 0.01 },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: 5.5, step: 0.5 }
    ],
    run: (vals) => {
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const tm = /^(\d{1,2}):(\d{2})/.exec(String(vals.time || '08:30'));
      const hh = tm ? clamp(+tm[1], 0, 23) : 8;
      const mi = tm ? clamp(+tm[2], 0, 59) : 30;
      const lat = clamp(num(vals.lat, 28.61), -66, 66);
      const lon = clamp(num(vals.lon, 77.21), -180, 180);
      const tz = clamp(num(vals.tz, 5.5), -12, 14);
      const days = (jdn(dt.y, dt.m, dt.d) - 2451545) + (hh + mi / 60 - 12) / 24;

      const rows = BODIES.map((b) => {
        const lonB = bodyLongitude(b, days);
        const idx = Math.floor(lonB / 30) % 12;
        return { name: b.n, deg: lonB, sign: idx, elem: elemOfSign(idx), mod: modalityOfSign(idx) };
      });
      const jdUt = jdn(dt.y, dt.m, dt.d) - 0.5 + (hh + mi / 60 - tz) / 24;
      const t = (jdUt - 2451545) / 36525;
      const gmst = mod(280.46061837 + 360.98564736629 * (jdUt - 2451545) + 0.000387933 * t * t, 360);
      const lst = mod(gmst + lon, 360);
      const ascDeg = ascendant(lst, lat);
      const ascIdx = Math.floor(ascDeg / 30) % 12;
      rows.push({ name: 'Ascendant', deg: ascDeg, sign: ascIdx, elem: elemOfSign(ascIdx), mod: modalityOfSign(ascIdx) });

      const eCount = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
      const mCount = { Cardinal: 0, Fixed: 0, Mutable: 0 };
      rows.forEach((r) => { eCount[r.elem] += 1; mCount[r.mod] += 1; });
      const total = rows.length;
      const out = [];
      out.push(head('ASTROLOGICAL ELEMENT BALANCE'));
      out.push('Birth: ' + dateKey(dt) + ' at ' + pad(hh) + ':' + pad(mi) + ' (UTC' + (tz >= 0 ? '+' : '') + tz + ')');
      out.push('Place grid: ' + n2(lat) + ' N/S, ' + n2(lon) + ' E/W   Local sidereal time: ' + n2(lst / 15) + ' h');
      out.push(rule());
      out.push('POSITIONS (mean motion approximation)');
      rows.forEach((r) => {
        const inSign = mod(r.deg, 30);
        out.push('  ' + (r.name + '            ').slice(0, 12) + (' ' + n2(inSign) + ' deg ' + SIGN_NAMES[r.sign]).padEnd(26) + r.elem);
      });
      out.push(rule());
      out.push('ELEMENT COUNT');
      ['Fire', 'Earth', 'Air', 'Water'].forEach((e) => {
        const pct = Math.round(safeDiv(eCount[e], total, 0) * 100);
        out.push('  ' + (e + '      ').slice(0, 8) + bar(eCount[e], total, 20) + ' ' + eCount[e] + ' of ' + total + '  (' + pct + '%)');
      });
      out.push(rule());
      const sortedE = ['Fire', 'Earth', 'Air', 'Water'].slice().sort((a, b) => eCount[b] - eCount[a]);
      const top = sortedE[0];
      const low = sortedE[3];
      const elemText = {
        Fire: 'Fire-dominant charts read as action-first: quick starts, visible enthusiasm, and a dislike of waiting for permission. The shadow side is burnout and impatience with process.',
        Earth: 'Earth-dominant charts read as practical and incremental: trust is built through delivery, budgets and routine. The shadow side is resisting change until it is forced.',
        Air: 'Air-dominant charts read as idea-led and social: thinking aloud, comparing options, translating between groups. The shadow side is living in the plan rather than the execution.',
        Water: 'Water-dominant charts read as feeling-led and atmospheric: strong intuition about people, memory, and emotional undercurrents. The shadow side is absorbing other people states as your own.'
      };
      const lowText = {
        Fire: 'Low Fire: momentum may need to be borrowed from deadlines or partners.',
        Earth: 'Low Earth: grounding practices, budgets and sleep schedules do a lot of work here.',
        Air: 'Low Air: naming feelings out loud may take deliberate effort.',
        Water: 'Low Water: emotional data can get skipped in favour of logic, so check in on purpose.'
      };
      out.push('BALANCE READ');
      out.push('  Strongest: ' + top + ' (' + eCount[top] + ' of ' + total + ')');
      out.push('  ' + elemText[top]);
      out.push('  Lightest: ' + low + ' (' + eCount[low] + ' of ' + total + ')');
      out.push('  ' + (eCount[low] === 0 ? 'No ' + low + ' placements at all. ' : '') + lowText[low]);
      out.push(rule());
      out.push('MODALITY COUNT');
      ['Cardinal', 'Fixed', 'Mutable'].forEach((m) => {
        out.push('  ' + (m + '          ').slice(0, 11) + bar(mCount[m], total, 20) + ' ' + mCount[m]);
      });
      out.push('  Cardinal starts, Fixed sustains, Mutable adapts.');
      out.push(rule());
      out.push('HONEST LIMITS');
      out.push('  Longitudes here use linear mean elements from J2000, which is');
      out.push('  good enough for sign-level placement but can be several degrees');
      out.push('  off for the Moon and inner planets. The Ascendant uses local');
      out.push('  sidereal time and your latitude, and assumes the clock time is');
      out.push('  already in the UTC offset given. For a real chart use an');
      out.push('  ephemeris with topocentric positions and true house cusps.');
      out.push('  Astrology is a traditional symbolic system, not a measured');
      out.push('  personality test.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 4. BaZi four pillars                                              */
  /* ---------------------------------------------------------------- */
  const STEMS = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
  const STEMS_CN = ['Jia (Yang Wood)', 'Yi (Yin Wood)', 'Bing (Yang Fire)', 'Ding (Yin Fire)', 'Wu (Yang Earth)', 'Ji (Yin Earth)', 'Geng (Yang Metal)', 'Xin (Yin Metal)', 'Ren (Yang Water)', 'Gui (Yin Water)'];
  const STEM_ELEM = ['Wood', 'Wood', 'Fire', 'Fire', 'Earth', 'Earth', 'Metal', 'Metal', 'Water', 'Water'];
  const BRANCHES = ['Zi (Rat)', 'Chou (Ox)', 'Yin (Tiger)', 'Mao (Rabbit)', 'Chen (Dragon)', 'Si (Snake)', 'Wu (Horse)', 'Wei (Goat)', 'Shen (Monkey)', 'You (Rooster)', 'Xu (Dog)', 'Hai (Pig)'];
  const BRANCH_ELEM = ['Water', 'Earth', 'Wood', 'Wood', 'Earth', 'Fire', 'Fire', 'Earth', 'Metal', 'Metal', 'Earth', 'Water'];
  const HIDDEN = [['Gui'], ['Ji', 'Gui', 'Xin'], ['Jia', 'Bing', 'Wu'], ['Yi'], ['Wu', 'Yi', 'Gui'], ['Bing', 'Wu', 'Geng'], ['Ding', 'Ji'], ['Ji', 'Ding', 'Yi'], ['Geng', 'Ren', 'Wu'], ['Xin'], ['Wu', 'Xin', 'Ding'], ['Ren', 'Jia']];
  const JIE = { 1: 6, 2: 4, 3: 6, 4: 5, 5: 6, 6: 6, 7: 7, 8: 8, 9: 8, 10: 8, 11: 7, 12: 7 };
  const MONTH_ORDER = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10, 12: 11, 1: 12 };
  const solarMonthOrder = (m, d) => (d >= JIE[m] ? MONTH_ORDER[m] : MONTH_ORDER[m === 1 ? 12 : m - 1]);
  const ELEM_CYCLE = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  const produces = (e) => ELEM_CYCLE[mod(ELEM_CYCLE.indexOf(e) + 1, 5)];
  const controls = (e) => ELEM_CYCLE[mod(ELEM_CYCLE.indexOf(e) + 2, 5)];
  const jieList = (y) => {
    const arr = [];
    [-1, 0, 1].forEach((k) => {
      const yy = y + k;
      Object.keys(JIE).forEach((m) => { arr.push({ y: yy, m: Number(m), d: JIE[m] }); });
    });
    return arr.sort((a, b) => jdn(a.y, a.m, a.d) - jdn(b.y, b.m, b.d));
  };
  const BZ_ELEM_TEXT = {
    Wood: 'growth, planning, and the patience to let things lengthen',
    Fire: 'visibility, warmth, and the will to be seen trying',
    Earth: 'stability, care, and the slow accumulation of trust',
    Metal: 'standards, precision, and the courage to cut what is weak',
    Water: 'adaptability, depth, and movement around obstacles'
  };

  add({
    id: 'bazi-calculator',
    group: 'Fun & Astrology',
    name: 'BaZi Four Pillars Calculator',
    desc: 'Builds the Four Pillars of Destiny from real Heavenly Stem and Earthly Branch cycle math, with element counts and 10-year luck pillars.',
    fields: [
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'time', l: 'Birth time (24h)', t: 'text', v: '08:30' },
      { k: 'gender', l: 'Gender (luck direction)', t: 'select', v: 'Female', opts: ['Female', 'Male'] },
      { k: 'place', l: 'Birth place (label only)', t: 'text', v: 'Jaipur, India' }
    ],
    run: (vals) => {
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const tm = /^(\d{1,2}):(\d{2})/.exec(String(vals.time || '08:30'));
      const hh = tm ? clamp(+tm[1], 0, 23) : 8;
      const mi = tm ? clamp(+tm[2], 0, 59) : 30;
      const gender = String(vals.gender || 'Female');
      const place = String(vals.place || '').trim() || 'not given';

      const yAdj = (dt.m < 2 || (dt.m === 2 && dt.d < 4)) ? dt.y - 1 : dt.y;
      const yStem = mod(yAdj - 4, 10);
      const yBranch = mod(yAdj - 4, 12);
      const order = solarMonthOrder(dt.m, dt.d);
      const mStem = mod(yStem * 2 + order + 1, 10);
      const mBranch = mod(order + 1, 12);
      const dIdx = mod(jdn(dt.y, dt.m, dt.d) + 49, 60);
      let dStem = dIdx % 10;
      const dBranch = dIdx % 12;
      const lateZi = hh >= 23;
      if (lateZi) dStem = (dStem + 1) % 10;
      const dBr = lateZi ? (dBranch + 1) % 12 : dBranch;
      const hBranch = Math.floor(mod(hh + 1, 24) / 2);
      const hStem = mod(dStem * 2 + hBranch, 10);

      const pillars = [
        { label: 'Year', stem: yStem, branch: yBranch, extra: 'ancestry, early environment, public role' },
        { label: 'Month', stem: mStem, branch: mBranch, extra: 'career, parents, the season you were built in' },
        { label: 'Day', stem: dStem, branch: dBr, extra: 'the self and the partnership' },
        { label: 'Hour', stem: hStem, branch: hBranch, extra: 'later life, children, private ambitions' }
      ];

      const counts = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
      pillars.forEach((p) => {
        counts[STEM_ELEM[p.stem]] += 1;
        counts[BRANCH_ELEM[p.branch]] += 1;
      });
      const dmElem = STEM_ELEM[dStem];
      const resource = ELEM_CYCLE[mod(ELEM_CYCLE.indexOf(dmElem) - 1, 5)];
      const support = counts[dmElem] + counts[resource];
      const drain = 8 - support;
      const strength = support >= 5 ? 'strong' : support <= 2 ? 'weak' : 'balanced';

      const out = [];
      out.push(head('BAZI - FOUR PILLARS OF DESTINY'));
      out.push('Born ' + dateKey(dt) + ' at ' + pad(hh) + ':' + pad(mi) + ' in ' + place);
      out.push('Solar year used: ' + yAdj + ' (year pillar changes at Lichun, about 4 February)');
      out.push(rule());
      out.push('THE FOUR PILLARS');
      out.push('  Pillar   Stem                 Branch             Reads as');
      pillars.forEach((p) => {
        out.push('  ' + (p.label + '       ').slice(0, 9) + (STEMS[p.stem] + ' (' + STEM_ELEM[p.stem] + ')').padEnd(21) + BRANCHES[p.branch].padEnd(19) + p.extra);
      });
      out.push('  Chinese order: ' + pillars.map((p) => STEMS[p.stem].slice(0, 3) + ' ' + BRANCHES[p.branch].split(' ')[0]).join(' | '));
      out.push(rule());
      out.push('DAY MASTER');
      out.push('  ' + STEMS_CN[dStem] + ' - the reference point for the whole chart.');
      out.push('  Element: ' + dmElem + ' (' + BZ_ELEM_TEXT[dmElem] + ').');
      out.push('  Resource element that feeds it: ' + resource + '. Output it creates: ' + produces(dmElem) + '.');
      out.push('  Element it controls: ' + controls(dmElem) + '. Element that controls it: ' + ELEM_CYCLE[mod(ELEM_CYCLE.indexOf(dmElem) + 3, 5)] + '.');
      out.push('  Support score: ' + support + ' of 8 (self ' + counts[dmElem] + ' + resource ' + counts[resource] + '), drain ' + drain + '.');
      out.push('  Reading: ' + strength + ' day master. ' + (strength === 'strong' ? 'You can carry more load than most, but need output channels so it does not become stubbornness.' : strength === 'weak' ? 'You do best with allies, mentors and structure; force alone drains you quickly.' : 'You sit near the middle: adaptable, and sensitive to which environment you are in.'));
      out.push(rule());
      out.push('FIVE ELEMENTS');
      Object.keys(counts).forEach((e) => {
        out.push('  ' + (e + '      ').slice(0, 8) + bar(counts[e], 8, 16) + ' ' + counts[e] + '  ' + (e === dmElem ? '<- day master' : e === resource ? '<- resource' : ''));
      });
      const order5 = Object.keys(counts).slice().sort((a, b) => counts[b] - counts[a]);
      out.push('  Strongest: ' + order5[0] + ' (' + counts[order5[0]] + '). Weakest: ' + order5[4] + ' (' + counts[order5[4]] + ').');
      out.push('  ' + (counts[order5[4]] === 0 ? 'A missing element often shows up as a skill learned late, on purpose.' : 'The weak element is usually the one to feed consciously.'));
      out.push(rule());
      out.push('HIDDEN STEMS IN THE BRANCHES');
      pillars.forEach((p) => {
        out.push('  ' + p.label + ' branch ' + BRANCHES[p.branch].split(' ')[0] + ': ' + HIDDEN[p.branch].join(', '));
      });
      out.push(rule());
      out.push('LUCK PILLARS (10-year cycles)');
      const yangYear = yStem % 2 === 0;
      const forward = (yangYear && gender === 'Male') || (!yangYear && gender === 'Female');
      const js = jieList(dt.y);
      const birthJ = jdn(dt.y, dt.m, dt.d);
      let nextB = js.find((b) => jdn(b.y, b.m, b.d) > birthJ) || js[js.length - 1];
      const prevB = js.slice().reverse().find((b) => jdn(b.y, b.m, b.d) <= birthJ) || js[0];
      const gapDays = forward ? jdn(nextB.y, nextB.m, nextB.d) - birthJ : birthJ - jdn(prevB.y, prevB.m, prevB.d);
      const startAge = clamp(gapDays / 3, 0.5, 10);
      out.push('  Direction: ' + (forward ? 'forward' : 'backward') + ' (' + (yangYear ? 'yang' : 'yin') + ' year stem, ' + gender.toLowerCase() + '), start about age ' + n1(startAge) + '.');
      for (let i = 0; i < 8; i += 1) {
        const s = mod(mStem + (forward ? i + 1 : -(i + 1)), 10);
        const b = mod(mBranch + (forward ? i + 1 : -(i + 1)), 12);
        const a0 = startAge + i * 10;
        out.push('  ' + (a0.toFixed(1) + '-' + (a0 + 10).toFixed(1) + ' yrs').padEnd(14) + STEMS[s] + ' ' + BRANCHES[b].split(' ')[0] + '  (' + STEM_ELEM[s] + ' over ' + BRANCH_ELEM[b] + ')');
      }
      out.push(rule());
      const cy = new Date().getFullYear();
      const cyS = mod(cy - 4, 10);
      const cyB = mod(cy - 4, 12);
      out.push(cy + ' YEAR PILLAR');
      out.push('  ' + STEMS[cyS] + ' ' + BRANCHES[cyB].split(' ')[0] + ' - ' + STEM_ELEM[cyS] + ' on ' + BRANCH_ELEM[cyB] + '.');
      out.push('  For ' + (/^[AEIOU]/.test(dmElem) ? 'an ' : 'a ') + dmElem + ' day master this element is ' + (STEM_ELEM[cyS] === dmElem ? 'self (identity, visibility)' : STEM_ELEM[cyS] === resource ? 'resource (support, learning)' : STEM_ELEM[cyS] === produces(dmElem) ? 'output (expression, projects)' : STEM_ELEM[cyS] === controls(dmElem) ? 'wealth (money, results)' : 'pressure (rules, responsibility)') + '.');
      out.push('  Practical frame for the year: lean into ' + (STEM_ELEM[cyS] === 'Wood' ? 'starts and growth' : STEM_ELEM[cyS] === 'Fire' ? 'launching and showing work' : STEM_ELEM[cyS] === 'Earth' ? 'systems and consolidation' : STEM_ELEM[cyS] === 'Metal' ? 'editing and quality' : 'rest, research and repositioning') + '.');
      out.push(rule());
      out.push('NOTES');
      out.push('  Pillars use the standard 60 Jiazi cycle: year stem-branch from');
      out.push('  (year - 4) mod 10 and mod 12, month from the 12 solar-term');
      out.push('  boundaries, day from (Julian day + 49) mod 60, and the hour');
      out.push('  stem from the day stem with the two-hour branch clock.');
      out.push('  Births at 23:00 or later use the next day pillar (late Zi hour).');
      out.push('  Solar-term dates here are mean dates, not exact ephemeris times.');
      out.push('  BaZi is a traditional interpretive system, not a prediction engine.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 5. Caffeine load                                                  */
  /* ---------------------------------------------------------------- */
  const CAF_DRINKS = [
    { k: 'coffee', label: 'Brewed coffee (240 ml)', mg: 95 },
    { k: 'espresso', label: 'Espresso shot (30 ml)', mg: 63 },
    { k: 'energy', label: 'Energy drink (250 ml)', mg: 80 },
    { k: 'tea', label: 'Black tea (240 ml)', mg: 47 },
    { k: 'cola', label: 'Cola (355 ml)', mg: 34 },
    { k: 'preworkout', label: 'Pre-workout scoop', mg: 200 }
  ];

  add({
    id: 'caffeine-overdose-calculator',
    group: 'Health & Fitness',
    name: 'Caffeine Load and Overdose Calculator',
    desc: 'Adds caffeine from common drinks and compares the total with weight-based reference thresholds and a half-life timeline.',
    fields: [
      { k: 'weight', l: 'Body weight (kg)', t: 'number', v: 70, step: 0.5 },
      { k: 'coffee', l: 'Cups of brewed coffee', t: 'number', v: 2, step: 1 },
      { k: 'espresso', l: 'Espresso shots', t: 'number', v: 1, step: 1 },
      { k: 'energy', l: 'Energy drinks', t: 'number', v: 0, step: 1 },
      { k: 'tea', l: 'Cups of black tea', t: 'number', v: 2, step: 1 },
      { k: 'cola', l: 'Cans of cola', t: 'number', v: 1, step: 1 },
      { k: 'preworkout', l: 'Pre-workout scoops', t: 'number', v: 0, step: 1 },
      { k: 'other', l: 'Other caffeine (mg)', t: 'number', v: 0, step: 10 },
      { k: 'pregnant', l: 'Pregnant or breastfeeding', t: 'select', v: 'No', opts: ['No', 'Yes'] }
    ],
    run: (vals) => {
      const kg = clamp(num(vals.weight, 70), 25, 250);
      const rows = CAF_DRINKS.map((d) => {
        const count = clamp(num(vals[d.k], 0), 0, 30);
        return { label: d.label, count: count, mg: d.mg, sub: count * d.mg };
      });
      const other = clamp(num(vals.other, 0), 0, 5000);
      const total = rows.reduce((s, r) => s + r.sub, 0) + other;
      const perKg = safeDiv(total, kg, 0);
      const preg = String(vals.pregnant || 'No') === 'Yes';
      const limit = preg ? 200 : 400;
      const pctLimit = safeDiv(total, limit, 0) * 100;
      const singleDoseLimit = 200;
      const out = [];
      out.push(head('CAFFEINE LOAD'));
      out.push('Body weight: ' + n1(kg) + ' kg');
      out.push(rule());
      out.push('WHAT YOU DRANK');
      rows.filter((r) => r.count > 0).forEach((r) => {
        out.push('  ' + r.label.padEnd(28) + fmt(r.count, 0) + ' x ' + fmt(r.mg, 0) + ' mg = ' + fmt(r.sub, 0) + ' mg');
      });
      if (other > 0) out.push('  ' + 'Other sources'.padEnd(28) + '            ' + fmt(other, 0) + ' mg');
      if (rows.every((r) => r.count === 0) && other === 0) out.push('  (no caffeinated items selected - total is zero)');
      out.push(rule());
      out.push('TOTAL INTAKE');
      out.push('  Caffeine:            ' + fmt(total, 0) + ' mg');
      out.push('  Per kg body weight:  ' + n2(perKg) + ' mg/kg');
      out.push('  Share of the ' + limit + ' mg reference: ' + n1(pctLimit) + '%');
      out.push('  Cups of coffee equivalent: ' + n1(safeDiv(total, 95, 0)) + ' cups (95 mg each)');
      out.push(rule());
      out.push('WEIGHT-BASED BANDS');
      out.push('  under 3 mg/kg      everyday range for most healthy adults');
      out.push('  3 to 5.7 mg/kg     noticeable stimulation, sleep can be affected');
      out.push('  5.7 to 15 mg/kg    above the single-dose comfort zone: jitters, fast heart rate');
      out.push('  15 to 80 mg/kg     potential toxicity territory, especially in one sitting');
      out.push('  above 80 mg/kg     medical emergency range, get help immediately');
      out.push('');
      let band = 'everyday range for most healthy adults';
      let advice = 'Keep an eye on total intake across the day; 400 mg is a general adult reference, not a personal allowance.';
      if (perKg >= 80) {
        band = 'emergency-level exposure';
        advice = 'This is near reported life-threatening territory. Call emergency services or a poison control centre now, even if you feel only jittery so far.';
      } else if (perKg >= 15) {
        band = 'potential toxicity';
        advice = 'Stop all caffeine, do not add more, and get medical advice. Watch for vomiting, chest pain, confusion, or a racing irregular pulse.';
      } else if (perKg >= 5.7) {
        band = 'high single-sitting load';
        advice = 'Expect palpitations, anxiety, stomach upset and a bad night. Switch to water, eat something, and avoid more caffeine for at least 12 hours.';
      } else if (perKg >= 3) {
        band = 'moderate load';
        advice = 'Fine for many people, but this is the range where sleep quality starts to drop if taken after early afternoon.';
      }
      out.push('  Your band: ' + band);
      out.push('  ' + advice);
      out.push(rule());
      out.push('HALF-LIFE TIMELINE (5 hour average half-life)');
      [0, 2, 4, 6, 8, 12, 24].forEach((h) => {
        const left = total * Math.pow(0.5, h / 5);
        out.push('  +' + (h + ' h').padEnd(6) + fmt(left, 0) + ' mg still circulating');
      });
      const t100 = total > 0 ? 5 * Math.log2(total / 100) : 0;
      out.push('  Time to fall below 100 mg: ' + (total > 0 ? n1(Math.max(0, t100)) + ' h' : 'already below') + ' (varies a lot by person)');
      out.push(rule());
      out.push('WHY THE NUMBER IS NOT A THRESHOLD FOR YOU');
      out.push('  Genetics, oral contraceptives, smoking, liver health and some');
      out.push('  medicines change caffeine clearance by up to several times.');
      out.push('  Energy drinks add sugar and other stimulants; caffeine powder is');
      out.push('  far riskier than coffee because dosing errors are large.');
      out.push('  If you feel chest pain, severe vomiting, confusion or fainting,');
      out.push('  treat it as an emergency rather than waiting it out.');
      out.push('  This is general reference information, not medical advice.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 6. Charades                                                       */
  /* ---------------------------------------------------------------- */
  const CHARADES = {
    Movies: {
      Easy: ['The Lion King', 'Frozen', 'Jurassic Park', 'Titanic', 'Finding Nemo', 'Home Alone'],
      Medium: ['Inception', 'The Matrix', 'Toy Story', 'Spider-Man', 'The Godfather', 'Back to the Future'],
      Hard: ['Everything Everywhere All at Once', 'Parasite', 'The Grand Budapest Hotel', 'Memento', 'Arrival', 'Whiplash']
    },
    Animals: {
      Easy: ['Elephant', 'Penguin', 'Kangaroo', 'Monkey', 'Snake', 'Owl'],
      Medium: ['Chameleon', 'Platypus', 'Flamingo', 'Sloth', 'Otter', 'Hedgehog'],
      Hard: ['Axolotl', 'Pangolin', 'Narwhal', 'Okapi', 'Meerkat', 'Wolverine']
    },
    Actions: {
      Easy: ['Brushing teeth', 'Sneezing', 'Swimming', 'Sleeping', 'Driving', 'Cooking'],
      Medium: ['Tying a shoelace', 'Parallel parking', 'Doing laundry', 'Juggling', 'Rock climbing', 'Giving a haircut'],
      Hard: ['Assembling furniture', 'Sending a voice note', 'Waiting on hold', 'Pretending to understand', 'Untangling earphones', 'Packing a suitcase']
    },
    'Famous People': {
      Easy: ['Albert Einstein', 'Michael Jackson', 'Cristiano Ronaldo', 'Taylor Swift', 'Mahatma Gandhi', 'Charlie Chaplin'],
      Medium: ['Sachin Tendulkar', 'Marie Curie', 'Leonardo da Vinci', 'Oprah Winfrey', 'Bruce Lee', 'Frida Kahlo'],
      Hard: ['Ada Lovelace', 'Nikola Tesla', 'Rabindranath Tagore', 'Aretha Franklin', 'Akira Kurosawa', 'Katherine Johnson']
    },
    Songs: {
      Easy: ['Happy Birthday', 'Twinkle Twinkle', 'Jingle Bells', 'Baby Shark', 'Row Your Boat', 'Old MacDonald'],
      Medium: ['Bohemian Rhapsody', 'Shape of You', 'Despacito', 'Rolling in the Deep', 'Smells Like Teen Spirit', 'Dancing Queen'],
      Hard: ['Kashmir', 'Paranoid Android', 'Take Five', 'Wuthering Heights', 'Stairway to Heaven', 'A Day in the Life']
    },
    Jobs: {
      Easy: ['Doctor', 'Teacher', 'Chef', 'Firefighter', 'Pilot', 'Barber'],
      Medium: ['Accountant', 'Photographer', 'Dentist', 'Air traffic controller', 'Electrician', 'Wedding planner'],
      Hard: ['Actuary', 'Sommelier', 'Radiographer', 'Translator', 'Quantity surveyor', 'Marine biologist']
    },
    Objects: {
      Easy: ['Umbrella', 'Toothbrush', 'Pillow', 'Camera', 'Bicycle', 'Spoon'],
      Medium: ['Bluetooth speaker', 'Stapler', 'Thermos', 'Puzzle cube', 'Hair dryer', 'Badminton racket'],
      Hard: ['Hole punch', 'Cable organiser', 'Squeegee', 'Pasta maker', 'Measuring tape', 'Plumb line']
    },
    'Sports & Games': {
      Easy: ['Cricket', 'Football', 'Chess', 'Basketball', 'Golf', 'Boxing'],
      Medium: ['Badminton', 'Table tennis', 'Ice hockey', 'Gymnastics', 'Archery', 'Fencing'],
      Hard: ['Water polo', 'Squash', 'Curling', 'Rowing', 'Polo', 'Hammer throw']
    }
  };
  const syllableGuess = (w) => {
    const s = String(w).toLowerCase().replace(/[^a-z]/g, '');
    const m = s.match(/[aeiouy]+/g);
    let n = m ? m.length : 1;
    if (s.length > 2 && s.slice(-1) === 'e' && s.slice(-2) !== 'le') n -= 1;
    return Math.max(1, n);
  };

  add({
    id: 'charades-generator',
    group: 'Fun & Games',
    name: 'Charades Generator',
    desc: 'Deals a fresh set of charades words by category and difficulty, with syllable hints, a timer plan and house rules.',
    fields: [
      { k: 'cat', l: 'Category', t: 'select', v: 'Mixed', opts: ['Mixed', 'Movies', 'Animals', 'Actions', 'Famous People', 'Songs', 'Jobs', 'Objects', 'Sports & Games'] },
      { k: 'level', l: 'Difficulty', t: 'select', v: 'Medium', opts: ['Easy', 'Medium', 'Hard'] },
      { k: 'count', l: 'How many prompts', t: 'number', v: 10, step: 1 },
      { k: 'seconds', l: 'Seconds per turn', t: 'number', v: 60, step: 15 }
    ],
    run: (vals) => {
      const cat = String(vals.cat || 'Mixed');
      const level = String(vals.level || 'Medium');
      const count = clamp(Math.round(num(vals.count, 10)), 1, 40);
      const secs = clamp(Math.round(num(vals.seconds, 60)), 20, 300);
      const cats = cat === 'Mixed' ? Object.keys(CHARADES) : Object.keys(CHARADES).filter((c) => c === cat);
      const pools = [];
      cats.forEach((c) => {
        const lv = CHARADES[c][level] || [];
        lv.forEach((w) => pools.push({ w: w, c: c }));
      });
      const chosen = [];
      const used = {};
      let guard = 0;
      while (chosen.length < Math.min(count, pools.length) && guard < 5000) {
        guard += 1;
        const cand = pickOne(pools);
        if (used[cand.w]) continue;
        used[cand.w] = true;
        chosen.push(cand);
      }
      const out = [];
      out.push(head('CHARADES DRAW'));
      out.push('Category: ' + cat + '   Difficulty: ' + level + '   Turn length: ' + secs + ' s');
      out.push('Prompts: ' + chosen.length + ' (pool of ' + pools.length + ' for this setting)');
      out.push(rule());
      chosen.forEach((c, i) => {
        const syl = syllableGuess(c.w);
        const hint = c.w.split(/\s+/).length > 1 ? c.w.split(/\s+/).length + ' words' : syl + (syl === 1 ? ' syllable' : ' syllables');
        out.push('  ' + pad(i + 1) + '. ' + c.w);
        out.push('      ' + c.c + ' | starts with "' + c.w.charAt(0).toUpperCase() + '" | ' + hint);
      });
      out.push(rule());
      out.push('RUNNING THE GAME');
      out.push('  1. Split into two teams; one person acts, the team guesses.');
      out.push('  2. No words, no mouthing, no props, no spelling in the air.');
      out.push('  3. Legal mime: point at a person, hold up fingers for words,');
      out.push('     tap your arm for "sounds like", pull an invisible rope for length.');
      out.push('  4. One point per guessed prompt, pass costs nothing but the clock.');
      out.push('  5. ' + secs + ' seconds per turn; 6 turns each is a good default match.');
      out.push('  6. Sudden death: on a tie, draw one Hard prompt each.');
      out.push(rule());
      out.push('TIMER PLAN FOR THIS ROUND');
      out.push('  Round length: ' + mmss(secs));
      out.push('  Prompts per turn at 20 s each: ' + Math.max(1, Math.round(secs / 20)));
      out.push('  Full match estimate (6 turns per team): ' + mmss(secs * 12));
      out.push('  Difficulty note: Easy prompts are guessed in 10-20 s, Hard ones');
      out.push('  often need the full ' + secs + ' s, so do not over-stack Hard.');
      out.push(rule());
      out.push('If you need more prompts, run the tool again: the draw is random');
      out.push('each time, and the pools are written for this suite.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 7. Click counter (session calculator)                             */
  /* ---------------------------------------------------------------- */
  const CPS_TIERS = [
    [0, 2, 'casual tapping'],
    [2, 4, 'average player'],
    [4, 6, 'above average'],
    [6, 8, 'fast clicker'],
    [8, 11, 'very fast'],
    [11, 15, 'competitive'],
    [15, 999, 'elite / butterfly technique']
  ];
  const tierLabel = (t) => (t[1] > 100 ? t[0] + '+ CPS' : t[0] + '-' + t[1] + ' CPS');
  const tierOf = (cps) => {
    for (let i = 0; i < CPS_TIERS.length; i += 1) {
      if (cps >= CPS_TIERS[i][0] && cps < CPS_TIERS[i][1]) return CPS_TIERS[i][2];
    }
    return 'elite / butterfly technique';
  };

  add({
    id: 'click-counter',
    group: 'Fun & Games',
    name: 'Click Counter Session Calculator',
    desc: 'Turns a tap count and session length into CPS, clicks per minute and tier ratings, and aggregates pasted past sessions locally.',
    fields: [
      { k: 'taps', l: 'Taps this session', t: 'number', v: 200, step: 1 },
      { k: 'seconds', l: 'Session length (s)', t: 'number', v: 30, step: 1 },
      { k: 'past', l: 'Past sessions (count,seconds per line)', t: 'textarea', v: '150,30\n220,60\n90,15', rows: 4 },
      { k: 'label', l: 'Counter label', t: 'text', v: 'Main counter' }
    ],
    run: (vals) => {
      const taps = clamp(Math.round(num(vals.taps, 0)), 0, 100000);
      const secs = clamp(num(vals.seconds, 30), 0.5, 3600);
      const label = String(vals.label || 'Counter').trim() || 'Counter';
      const cps = safeDiv(taps, secs, 0);
      const cpm = cps * 60;
      const lines = linesList(vals.past).map((l) => l.trim()).filter(Boolean);
      const parsed = [];
      lines.forEach((l) => {
        const parts = l.split(/[,;\s]+/).map((x) => parseFloat(x)).filter((x) => Number.isFinite(x));
        if (parts.length >= 2 && parts[1] > 0) parsed.push({ taps: parts[0], sec: parts[1], cps: parts[0] / parts[1] });
      });
      const totalTaps = taps + parsed.reduce((s, p) => s + p.taps, 0);
      const totalSec = secs + parsed.reduce((s, p) => s + p.sec, 0);
      const out = [];
      out.push(head('CLICK COUNTER - ' + label.toUpperCase()));
      out.push('This session: ' + fmt(taps, 0) + ' taps in ' + n1(secs) + ' s');
      out.push(rule());
      out.push('THIS SESSION');
      out.push('  Clicks per second:  ' + n2(cps) + ' CPS');
      out.push('  Clicks per minute:  ' + fmt(cpm, 0) + ' CPM');
      out.push('  Milliseconds/tap:   ' + fmt(safeDiv(1000, cps, 0), 0) + ' ms');
      out.push('  Tier:               ' + tierOf(cps));
      out.push('  Projected per hour: ' + fmt(cpm * 60, 0) + ' taps (not sustainable by hand)');
      out.push(rule());
      if (parsed.length) {
        out.push('SESSION LOG (' + parsed.length + ' pasted sessions)');
        parsed.forEach((p, i) => {
          out.push('  ' + pad(i + 1) + '. ' + fmt(p.taps, 0) + ' taps / ' + n1(p.sec) + ' s = ' + n2(p.cps) + ' CPS');
        });
        const best = parsed.slice().sort((a, b) => b.cps - a.cps)[0];
        const worst = parsed.slice().sort((a, b) => a.cps - b.cps)[0];
        const avg = safeDiv(parsed.reduce((s, p) => s + p.cps, 0), parsed.length, 0);
        const variance = safeDiv(parsed.reduce((s, p) => s + Math.pow(p.cps - avg, 2), 0), parsed.length, 0);
        out.push('  Best: ' + n2(best.cps) + ' CPS   Worst: ' + n2(worst.cps) + ' CPS');
        out.push('  Mean: ' + n2(avg) + ' CPS   Spread (SD): ' + n2(Math.sqrt(variance)) + ' CPS');
        out.push('  All sessions together: ' + fmt(totalTaps, 0) + ' taps in ' + mmss(totalSec) + ' = ' + n2(safeDiv(totalTaps, totalSec, 0)) + ' CPS');
        out.push(rule());
      } else {
        out.push('SESSION LOG');
        out.push('  Add lines like "150,30" (taps,seconds) to compare sessions.');
        out.push(rule());
      }
      out.push('TIER GUIDE');
      CPS_TIERS.forEach((t) => {
        out.push('  ' + tierLabel(t).padEnd(12) + t[2]);
      });
      out.push(rule());
      out.push('HOW THIS SUITE COUNTS');
      out.push('  The suite keeps the tap tally in the page itself: the counter');
      out.push('  increments on click, tap or space while its box has focus, and');
      out.push('  nothing is uploaded. This panel turns that tally, or a pasted');
      out.push('  log of tap counts and durations, into rates so you can compare');
      out.push('  sessions. It does not record timestamps for you.');
      out.push('  Human sustained tapping is usually 3-7 CPS; anything above 10 CPS');
      out.push('  for a full minute relies on drag-click or butterfly techniques.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 8. CPS test                                                       */
  /* ---------------------------------------------------------------- */
  add({
    id: 'cps-test',
    group: 'Fun & Games',
    name: 'CPS Test and Pacing Analysis',
    desc: 'Converts clicks and a test duration into CPS with a tier rating, estimated percentile and an optional fatigue analysis of pasted timestamps.',
    fields: [
      { k: 'clicks', l: 'Clicks recorded', t: 'number', v: 57, step: 1 },
      { k: 'duration', l: 'Test length (s)', t: 'select', v: '10', opts: ['1', '5', '10', '60'] },
      { k: 'stamps', l: 'Click timestamps in ms (optional, comma separated)', t: 'textarea', v: '120, 260, 410, 545, 690, 840, 980, 1120, 1270, 1410, 1560, 1720, 1870, 2010, 2160, 2320, 2480, 2630, 2790, 2950', rows: 3 }
    ],
    run: (vals) => {
      const clicks = clamp(Math.round(num(vals.clicks, 0)), 0, 20000);
      const dur = clamp(num(vals.duration, 10), 0.5, 120);
      const cps = safeDiv(clicks, dur, 0);
      const pct = clamp(100 / (1 + Math.exp(-(cps - 5.4) / 1.7)), 0.5, 99.5);
      const stamps = numList(vals.stamps).filter((x) => x >= 0).sort((a, b) => a - b);
      const out = [];
      out.push(head('CPS TEST ANALYSIS'));
      out.push('Result: ' + fmt(clicks, 0) + ' clicks in ' + dur + ' s');
      out.push(rule());
      out.push('SCORE');
      out.push('  Clicks per second:  ' + n2(cps) + ' CPS');
      out.push('  Clicks per minute:  ' + fmt(cps * 60, 0) + ' CPM');
      out.push('  Average gap:        ' + fmt(safeDiv(1000, cps, 0), 0) + ' ms per click');
      out.push('  Tier:               ' + tierOf(cps));
      out.push('  Estimated standing: faster than about ' + n1(pct) + '% of casual players');
      out.push('  (modelled from a typical casual distribution, not a live leaderboard)');
      out.push(rule());
      if (stamps.length >= 3) {
        const gaps = [];
        for (let i = 1; i < stamps.length; i += 1) {
          const g = stamps[i] - stamps[i - 1];
          if (g > 0) gaps.push(g);
        }
        if (gaps.length >= 2) {
          const third = Math.max(1, Math.floor(gaps.length / 3));
          const firstAvg = safeDiv(gaps.slice(0, third).reduce((s, x) => s + x, 0), third, 0);
          const lastAvg = safeDiv(gaps.slice(-third).reduce((s, x) => s + x, 0), third, 0);
          const fastest = Math.min.apply(null, gaps);
          const slowest = Math.max.apply(null, gaps);
          const avg = safeDiv(gaps.reduce((s, x) => s + x, 0), gaps.length, 0);
          const fatigue = safeDiv(lastAvg - firstAvg, firstAvg, 0) * 100;
          out.push('TIMESTAMP ANALYSIS (local parse of pasted millisecond marks)');
          out.push('  Intervals measured: ' + gaps.length);
          out.push('  Mean gap:           ' + fmt(avg, 0) + ' ms (' + n2(safeDiv(1000, avg, 0)) + ' CPS)');
          out.push('  Fastest gap:        ' + fmt(fastest, 0) + ' ms');
          out.push('  Slowest gap:        ' + fmt(slowest, 0) + ' ms');
          out.push('  First third avg:    ' + fmt(firstAvg, 0) + ' ms');
          out.push('  Last third avg:     ' + fmt(lastAvg, 0) + ' ms');
          out.push('  Fatigue shift:      ' + (fatigue >= 0 ? '+' : '') + n1(fatigue) + '% slower at the end');
          out.push('  Read: ' + (fatigue > 25 ? 'clear fade - your burst is strong but endurance is the limiter.' : fatigue > 8 ? 'mild fade - normal for 10 s or longer runs.' : fatigue < -8 ? 'you sped up, so warm-up cost you the first second.' : 'very even pacing across the attempt.'));
          out.push(rule());
        }
      } else {
        out.push('TIMESTAMP ANALYSIS');
        out.push('  Paste the millisecond mark of each click to see interval spread');
        out.push('  and fade. Two numbers are not enough; five or more works.');
        out.push(rule());
      }
      out.push('PACING GUIDE FOR THIS TEST LENGTH');
      const targets = [4, 6, 8, 10, 12];
      targets.forEach((t) => {
        const need = Math.ceil(t * dur);
        out.push('  ' + (t + ' CPS').padEnd(8) + 'needs ' + String(need).padStart(3, ' ') + ' clicks in ' + dur + ' s  (' + fmt(safeDiv(dur, t, 0), 2) + ' s per click)');
      });
      out.push('  You averaged one click every ' + fmt(safeDiv(dur, Math.max(clicks, 1), 0), 2) + ' s.');
      out.push(rule());
      out.push('BENCHMARK BANDS');
      CPS_TIERS.forEach((t) => {
        out.push('  ' + tierLabel(t).padEnd(12) + t[2]);
      });
      out.push(rule());
      out.push('WHAT HELPS');
      out.push('  Keep the wrist planted and let the finger do the travel; tense');
      out.push('  forearms lose more speed than slow fingers ever will. Short');
      out.push('  1-5 s runs reward a fast burst, 60 s runs reward rhythm.');
      out.push('  This panel computes CPS from a pasted count and duration, and');
      out.push('  analyses pasted timestamps. All of it stays in this page.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 9. ERA                                                            */
  /* ---------------------------------------------------------------- */
  const parseInnings = (s) => {
    const raw = String(s == null ? '' : s).trim().replace(/\s+/g, '');
    const m = /^(\d+)(?:\.(\d))?$/.exec(raw);
    if (!m) return null;
    const whole = +m[1];
    const frac = m[2] ? +m[2] : 0;
    if (frac > 2) return null;
    return { outs: whole * 3 + frac, ip: whole + frac / 3, display: m[2] ? whole + '.' + m[2] : String(whole) };
  };

  add({
    id: 'era-calculator',
    group: 'Sports',
    name: 'ERA Calculator',
    desc: 'Converts earned runs and innings pitched into earned run average per nine innings, with RA9 and an ERA+ style comparison.',
    fields: [
      { k: 'er', l: 'Earned runs', t: 'number', v: 34, step: 1 },
      { k: 'ip', l: 'Innings pitched (e.g. 78.2)', t: 'text', v: '78.2' },
      { k: 'runs', l: 'Total runs allowed', t: 'number', v: 41, step: 1 },
      { k: 'games', l: 'Games or starts', t: 'number', v: 14, step: 1 },
      { k: 'lg', l: 'League average ERA', t: 'number', v: 4.20, step: 0.01 }
    ],
    run: (vals) => {
      const er = clamp(num(vals.er, 0), 0, 500);
      const ipObj = parseInnings(vals.ip) || parseInnings('78.2');
      const runs = clamp(num(vals.runs, er), 0, 800);
      const games = clamp(num(vals.games, 1), 0, 80);
      const lg = clamp(num(vals.lg, 4.2), 1, 12);
      const ip = Math.max(ipObj.ip, 0.333);
      const era = safeDiv(9 * er, ip, 0);
      const ra9 = safeDiv(9 * runs, ip, 0);
      const eraPlus = safeDiv(100 * lg, Math.max(era, 0.01), 0);
      const unearned = Math.max(0, runs - er);
      const perStart = safeDiv(ip, games, 0);
      const proj180 = safeDiv(er, ip, 0) * 180;
      const out = [];
      out.push(head('ERA CALCULATOR'));
      out.push('Line: ' + fmt(er, 0) + ' earned runs in ' + ipObj.display + ' IP (' + ipObj.outs + ' outs) over ' + fmt(games, 0) + ' games');
      out.push(rule());
      out.push('INNINGS CHECK');
      out.push('  Baseball notation: ' + ipObj.display + ' = ' + Math.floor(ipObj.outs / 3) + ' innings and ' + (ipObj.outs % 3) + ' outs');
      out.push('  Decimal innings used in the math: ' + n2(ipObj.ip));
      out.push('  Outs: ' + ipObj.outs);
      out.push(rule());
      out.push('RESULTS');
      out.push('  ERA:        ' + n2(era) + ' earned runs per 9 innings');
      out.push('  RA9:        ' + n2(ra9) + ' total runs per 9 innings');
      out.push('  Unearned:   ' + fmt(unearned, 0) + ' runs (not part of ERA)');
      out.push('  ERA+:       ' + fmt(eraPlus, 0) + ' (100 = league average of ' + n2(lg) + ')');
      out.push('  Innings/GP: ' + n2(perStart));
      out.push('  Pace over 180 IP: ' + n1(proj180) + ' earned runs');
      out.push(rule());
      out.push('WORKING');
      out.push('  ERA = 9 x earned runs / innings pitched');
      out.push('      = 9 x ' + fmt(er, 0) + ' / ' + n2(ipObj.ip));
      out.push('      = ' + fmt(9 * er, 0) + ' / ' + n2(ipObj.ip) + ' = ' + n2(era));
      out.push('  RA9 = 9 x ' + fmt(runs, 0) + ' / ' + n2(ipObj.ip) + ' = ' + n2(ra9));
      out.push('  ERA+ = 100 x league ERA / ERA = 100 x ' + n2(lg) + ' / ' + n2(era) + ' = ' + fmt(eraPlus, 0));
      out.push(rule());
      out.push('READING THE NUMBER');
      const band = era < 2.5 ? 'elite, ace-level rate' : era < 3.5 ? 'front-of-rotation quality' : era < 4.2 ? 'above league average' : era < 4.7 ? 'around league average' : era < 5.5 ? 'below average, innings still matter' : era < 7 ? 'struggling rate' : 'well outside a usable range';
      out.push('  ' + n2(era) + ' is ' + band + '.');
      out.push('  Difference from league average: ' + (era <= lg ? '-' : '+') + n2(Math.abs(era - lg)) + ' runs per 9.');
      out.push('  Allowed rate per 27 outs is the same thing as ERA, so use it to');
      out.push('  compare pitchers with very different workloads.');
      out.push('  Small samples swing hard: under 30 IP, one bad outing moves ERA');
      out.push('  by more than a run.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 10. Fortune cookie                                                */
  /* ---------------------------------------------------------------- */
  const FORTUNES = {
    Mixed: [
      'A door you keep walking past is already unlocked.',
      'The slow route is the one you will still remember in ten years.',
      'Someone is quietly rooting for you and has not said so yet.',
      'You will solve it the week you stop calling it a problem.',
      'A small favour you do this month returns larger than you expect.',
      'The answer arrives while you are doing something else.',
      'What feels like a delay is a re-draft, not a rejection.',
      'You are closer to finished than the mess on your desk suggests.'
    ],
    Wisdom: [
      'You cannot rush a thing that is still deciding what to become.',
      'Ask the question twice: once for the answer, once for the reason.',
      'The habit you keep when nobody watches is the one that pays.',
      'Knowing when to stop is a skill, not a surrender.',
      'A calm mind notices what an anxious one runs over.',
      'You learn more from the edit than from the first draft.',
      'Silence is not an empty answer.',
      'The person who can explain it simply has done the hard part.'
    ],
    Love: [
      'Say the kind thing out loud; the thought does not travel.',
      'The right person likes the version of you that is not performing.',
      'Old warmth returns from an unexpected direction this month.',
      'A shared plan beats a grand gesture every time.',
      'You are allowed to want what you want without justifying it.',
      'Someone needs your attention more than your advice.',
      'The conversation you are avoiding is the one that brings you closer.',
      'Choose the person who makes ordinary days feel well spent.'
    ],
    Success: [
      'Ship the smaller version; the audience will tell you what to build next.',
      'Your next opportunity will look like extra work on a Tuesday.',
      'Price the work for the result, not for the hours.',
      'One clear offer beats five vague ones.',
      'You are one boring follow-up away from a yes.',
      'The skill you are embarrassed to practise is the one that compounds.',
      'Let the results speak before you explain them.',
      'Build the thing you keep wishing existed.'
    ],
    Luck: [
      'Luck prefers people who are easy to reach and quick to reply.',
      'A number you keep seeing this week is a nudge, not a guarantee.',
      'Say yes to the small invitation; the big one comes through it.',
      'Your lucky hour is early morning; spend it on your own work.',
      'A coincidence this month is worth following for one more step.',
      'Keep the receipt, the note, and the contact; one of them matters later.',
      'The detour you take on purpose is where the good story is.',
      'Good timing comes from being ready early.'
    ],
    Health: [
      'Sleep is the cheapest performance upgrade you have.',
      'Ten minutes outside resets more than an hour of scrolling.',
      'The body keeps the score of your calendar; lighten the schedule.',
      'Water first, then coffee, then decisions.',
      'A walk counts as thinking time if you let it.',
      'Strength you build slowly is strength you keep.',
      'Rest is part of the training, not a break from it.',
      'You do not need a new plan, only three repeatable days.'
    ],
    Friendship: [
      'Message the friend you keep meaning to message.',
      'A good listener is rarer than good advice.',
      'Show up for the boring parts of someone else year.',
      'Old jokes are a form of maintenance.',
      'You are remembered for the times you replied quickly.',
      'Some friendships only need an annual walk and a long lunch.',
      'Ask about the thing they mentioned once, months ago.',
      'Let people help you; it is how they stay close.'
    ]
  };
  const CN_WORDS = [
    { w: 'Fu', cn: '\u798f', p: 'fu', m: 'fortune, blessing' },
    { w: 'Le', cn: '\u4e50', p: 'le', m: 'joy, happiness' },
    { w: 'Ren', cn: '\u5fcd', p: 'ren', m: 'patience, endurance' },
    { w: 'Yong', cn: '\u52c7', p: 'yong', m: 'courage' },
    { w: 'He', cn: '\u548c', p: 'he', m: 'harmony, together' },
    { w: 'Ming', cn: '\u660e', p: 'ming', m: 'clarity, brightness' },
    { w: 'Xin', cn: '\u4fe1', p: 'xin', m: 'trust, also the heart' },
    { w: 'Guang', cn: '\u5149', p: 'guang', m: 'light' },
    { w: 'An', cn: '\u5b89', p: 'an', m: 'peace, safety' },
    { w: 'Cheng', cn: '\u8bda', p: 'cheng', m: 'sincerity, completion' }
  ];
  const COOKIE_COLORS = ['jade green', 'deep indigo', 'warm terracotta', 'soft gold', 'misty blue', 'plum', 'coral red', 'sandalwood'];
  const COOKIE_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  add({
    id: 'fortune-cookie-generator',
    group: 'Fun & Astrology',
    name: 'Fortune Cookie Generator',
    desc: 'Cracks a virtual cookie for an original fortune, six lucky numbers, a lucky colour, a lucky day and a Chinese word to learn.',
    fields: [
      { k: 'theme', l: 'Fortune theme', t: 'select', v: 'Mixed', opts: ['Mixed', 'Wisdom', 'Love', 'Success', 'Luck', 'Health', 'Friendship'] },
      { k: 'seed', l: 'Your name or a word (optional)', t: 'text', v: 'Asha' }
    ],
    run: (vals) => {
      const theme = String(vals.theme || 'Mixed');
      const pool = FORTUNES[theme] || FORTUNES.Mixed;
      const fortune = pickOne(pool);
      const nums = shuffle(Array.from({ length: 49 }, (x, i) => i + 1)).slice(0, 6).sort((a, b) => a - b);
      const word = pickOne(CN_WORDS);
      const color = pickOne(COOKIE_COLORS);
      const day = pickOne(COOKIE_DAYS);
      const seed = String(vals.seed || '').trim();
      const out = [];
      out.push(head('FORTUNE COOKIE'));
      out.push('Theme: ' + theme + (seed ? '   Opened by: ' + seed : ''));
      out.push(rule());
      out.push('THE SLIP');
      out.push('  "' + fortune + '"');
      out.push(rule());
      out.push('LUCKY NUMBERS   ' + nums.map((x) => pad(x)).join('  '));
      out.push('  Sum: ' + nums.reduce((s, x) => s + x, 0) + '   Spread: ' + (nums[5] - nums[0]) + '   Odd/even: ' + nums.filter((x) => x % 2).length + '/' + nums.filter((x) => x % 2 === 0).length);
      out.push(rule());
      out.push('A WORD TO LEARN');
      out.push('  ' + word.cn + '  ' + word.w + ' (' + word.p + ') - ' + word.m);
      out.push('  Use it in one sentence today and it will stick.');
      out.push(rule());
      out.push('LUCKY DETAILS');
      out.push('  Colour: ' + color);
      out.push('  Day:    ' + day);
      out.push('  Hour:   ' + pad(rnd(6, 11)) + ':00 or ' + pad(rnd(17, 21)) + ':00 (pick one and use it well)');
      out.push(rule());
      out.push('HOUSE RULES');
      out.push('  One cookie per question. Read it once, then act on the part');
      out.push('  you already knew was true. The numbers are for fun, not for');
      out.push('  betting, and fortunes are entertainment rather than forecast.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 11. Gamertag                                                      */
  /* ---------------------------------------------------------------- */
  const TAG_STYLES = {
    Cyberpunk: { pre: ['Neon', 'Chrome', 'Glitch', 'Void', 'Hex', 'Nyx'], suf: ['Runner', 'Protocol', 'Cipher', 'Jack', 'Drive', 'Core'] },
    Retro: { pre: ['Pixel', 'Arcade', 'Turbo', 'VHS', 'Laser', 'Coin'], suf: ['Kid', 'Quest', 'Zone', 'Blaster', 'Wave', 'Op'] },
    Cute: { pre: ['Mochi', 'Bubble', 'Peach', 'Sprout', 'Cloud', 'Pudding'], suf: ['Bear', 'Bun', 'Pop', 'Puff', 'Bean', 'Kit'] },
    Competitive: { pre: ['Apex', 'Fatal', 'Rapid', 'Prime', 'Iron', 'Zero'], suf: ['Strike', 'Edge', 'Clutch', 'Ace', 'Fury', 'Scope'] },
    Minimal: { pre: ['', '', '', 'The', 'Just', ''], suf: ['x', 'gg', 'one', 'ish', 'oid', ''] },
    Mythic: { pre: ['Ashen', 'Elder', 'Rune', 'Storm', 'Ember', 'Titan'], suf: ['Warden', 'Sage', 'Bane', 'Crest', 'Oath', 'Forge'] },
    Developer: { pre: ['Syntax', 'Stack', 'Byte', 'Loop', 'Null', 'Debug'], suf: ['Wizard', 'Smith', 'Monk', 'Pilot', 'Ghost', 'Ops'] }
  };
  const PLATFORM_LIMITS = { PC: 20, PlayStation: 16, Xbox: 12, Mobile: 15, Switch: 10 };

  add({
    id: 'gamertag-generator',
    group: 'Social',
    name: 'Gamertag Generator',
    desc: 'Builds handles in cyberpunk, retro, cute, competitive, minimal, mythic and developer styles, scored for length and platform fit.',
    fields: [
      { k: 'word', l: 'Favourite word or name', t: 'text', v: 'Nova' },
      { k: 'style', l: 'Style', t: 'select', v: 'Cyberpunk', opts: ['Cyberpunk', 'Retro', 'Cute', 'Competitive', 'Minimal', 'Mythic', 'Developer'] },
      { k: 'platform', l: 'Platform', t: 'select', v: 'PlayStation', opts: ['PC', 'PlayStation', 'Xbox', 'Mobile', 'Switch'] },
      { k: 'count', l: 'How many tags', t: 'number', v: 12, step: 1 }
    ],
    run: (vals) => {
      const base = (String(vals.word || 'Nova').replace(/[^A-Za-z0-9]/g, '').trim() || 'Nova');
      const style = String(vals.style || 'Cyberpunk');
      const platform = String(vals.platform || 'PlayStation');
      const count = clamp(Math.round(num(vals.count, 12)), 1, 30);
      const limit = PLATFORM_LIMITS[platform] || 16;
      const cfg = TAG_STYLES[style] || TAG_STYLES.Cyberpunk;
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      const leet = (s) => s.replace(/a/gi, '4').replace(/e/gi, '3').replace(/i/gi, '1').replace(/o/gi, '0').replace(/s/gi, '5');
      const forms = [
        (b) => pickOne(cfg.pre) + cap(b),
        (b) => cap(b) + pickOne(cfg.suf),
        (b) => pickOne(cfg.pre) + cap(b) + String(rnd(2, 99)),
        (b) => cap(leet(b)) + pickOne(cfg.suf),
        (b) => 'Its' + cap(b),
        (b) => cap(b) + 'x' + String(rnd(1, 9)),
        (b) => pickOne(cfg.pre) + '_' + cap(b),
        (b) => cap(b) + pickOne(cfg.suf).slice(0, 3),
        (b) => pickOne(cfg.pre).toLowerCase() + cap(b),
        (b) => cap(b) + '.' + pickOne(cfg.suf).toLowerCase(),
        (b) => 'The' + pickOne(cfg.suf) + cap(b),
        (b) => cap(b) + String(rnd(10, 99))
      ];
      const tags = [];
      const seen = {};
      let guard = 0;
      while (tags.length < count && guard < 4000) {
        guard += 1;
        const k = rnd(0, forms.length - 1);
        let t = forms[k](base);
        t = t.replace(/^_+|_+$/g, '') || base;
        if (seen[t.toLowerCase()]) continue;
        seen[t.toLowerCase()] = true;
        tags.push(t);
      }
      const out = [];
      out.push(head('GAMERTAG IDEAS'));
      out.push('Base word: ' + base + '   Style: ' + style + '   Platform: ' + platform + ' (limit ' + limit + ' characters)');
      out.push(rule());
      tags.forEach((t, i) => {
        const fits = t.length <= limit;
        const clean = /^[A-Za-z0-9._-]+$/.test(t);
        const readable = t.length <= 14 ? 'easy to say' : t.length <= 18 ? 'a mouthful' : 'hard to call out';
        out.push('  ' + pad(i + 1) + '. ' + t);
        out.push('      ' + t.length + ' chars | ' + (fits ? 'fits ' + platform : 'too long for ' + platform + ', cut ' + (t.length - limit)) + ' | ' + (clean ? 'platform-safe characters' : 'check allowed characters') + ' | ' + readable);
      });
      out.push(rule());
      out.push('SCORING KEY');
      out.push('  Brandable tags are short, sayable in one breath, and free of');
      out.push('  double meanings in your language. Numbers help uniqueness but');
      out.push('  usually hurt memorability, so keep at most two digits.');
      out.push('  Check availability on the platform itself before you commit, and');
      out.push('  reuse one handle across platforms so people can find you.');
      out.push(rule());
      out.push('SHORTLIST ADVICE');
      out.push('  Pick one tag for ranked play, one for stream branding, and keep');
      out.push('  a backup in case the first is taken. Avoid names containing');
      out.push('  other trademarks, and do not use someone else handle with a');
      out.push('  single letter changed.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 12. Height percentile                                             */
  /* ---------------------------------------------------------------- */
  const erf = (x) => {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    const t = 1 / (1 + p * ax);
    const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
    return sign * y;
  };
  const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

  add({
    id: 'height-percentile-calculator',
    group: 'Health & Fitness',
    name: 'Height Percentile Calculator',
    desc: 'Places a height on a normal height distribution for adults by sex, with z-score, percentile and comparison ranges.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'Female', opts: ['Female', 'Male'] },
      { k: 'unit', l: 'Units', t: 'select', v: 'cm', opts: ['cm', 'ft + in'] },
      { k: 'cm', l: 'Height (cm)', t: 'number', v: 163, step: 0.5 },
      { k: 'ft', l: 'Height (feet part)', t: 'number', v: 5, step: 1 },
      { k: 'inch', l: 'Height (inches part)', t: 'number', v: 4, step: 0.5 }
    ],
    run: (vals) => {
      const sex = String(vals.sex || 'Female');
      const unit = String(vals.unit || 'cm');
      const cmInput = num(vals.cm, 163);
      const ft = num(vals.ft, 5);
      const inch = num(vals.inch, 4);
      const cm = unit === 'cm' ? cmInput : (ft * 12 + inch) * 2.54;
      const h = clamp(cm, 60, 260);
      const mean = sex === 'Male' ? 176.5 : 163.0;
      const sd = sex === 'Male' ? 7.4 : 6.8;
      const z = safeDiv(h - mean, sd, 0);
      const pct = clamp(phi(z) * 100, 0.1, 99.9);
      const totalIn = h / 2.54;
      const feet = Math.floor(totalIn / 12);
      const inches = totalIn - feet * 12;
      const out = [];
      out.push(head('HEIGHT PERCENTILE'));
      out.push('Sex: ' + sex + '   Height: ' + n1(h) + ' cm / ' + feet + ' ft ' + n1(inches) + ' in');
      out.push('Reference: mean ' + n1(mean) + ' cm, SD ' + n1(sd) + ' cm (approximate adult population model)');
      out.push(rule());
      out.push('RESULT');
      out.push('  Z-score:    ' + n2(z) + ' (standard deviations from the mean)');
      out.push('  Percentile: ' + n1(pct) + 'th');
      out.push('  Meaning:    taller than about ' + n1(pct) + ' in 100 ' + (sex === 'Male' ? 'men' : 'women') + ' in this reference.');
      out.push(rule());
      out.push('WHERE YOU SIT');
      out.push('  1st percentile:   ' + n1(mean - 2.33 * sd) + ' cm');
      out.push('  5th percentile:   ' + n1(mean - 1.64 * sd) + ' cm');
      out.push('  25th percentile:  ' + n1(mean - 0.67 * sd) + ' cm');
      out.push('  50th percentile:  ' + n1(mean) + ' cm');
      out.push('  75th percentile:  ' + n1(mean + 0.67 * sd) + ' cm');
      out.push('  95th percentile:  ' + n1(mean + 1.64 * sd) + ' cm');
      out.push('  99th percentile:  ' + n1(mean + 2.33 * sd) + ' cm');
      out.push('  Your height is ' + (h >= mean ? '+' : '') + n1(h - mean) + ' cm against the mean.');
      out.push(rule());
      out.push('CATEGORY');
      const cat = pct < 3 ? 'very short for the reference group' : pct < 16 ? 'shorter than most' : pct < 49.5 ? 'below the midpoint' : pct <= 50.5 ? 'right at the midpoint for this reference' : pct < 84 ? 'above the midpoint' : pct < 97 ? 'taller than most' : 'very tall for the reference group';
      out.push('  ' + cat + '.');
      out.push('  Height percentiles describe a population, not health. Growth');
      out.push('  history, family pattern and age matter far more than one number.');
      out.push(rule());
      out.push('NOTES AND LIMITS');
      out.push('  This uses a normal distribution with adult mean and standard');
      out.push('  deviation, not a bone-age or paediatric growth chart. For children');
      out.push('  and teenagers, percentile must come from age-and-sex specific');
      out.push('  CDC or WHO reference tables, because the spread changes yearly.');
      out.push('  Population means also differ by country, so treat the reference');
      out.push('  line as approximate.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 13. Instagram engagement rate                                     */
  /* ---------------------------------------------------------------- */
  const igBench = (f) => {
    if (f < 1000) return { tier: 'nano (under 1k)', bench: 5.0 };
    if (f < 10000) return { tier: 'nano (1k-10k)', bench: 4.0 };
    if (f < 50000) return { tier: 'micro (10k-50k)', bench: 3.0 };
    if (f < 100000) return { tier: 'mid (50k-100k)', bench: 2.5 };
    if (f < 1000000) return { tier: 'macro (100k-1M)', bench: 2.0 };
    return { tier: 'mega (1M+)', bench: 1.5 };
  };

  add({
    id: 'instagram-engagement-rate-calculator',
    group: 'Social',
    name: 'Instagram Engagement Rate Calculator',
    desc: 'Turns likes, comments, saves and shares into engagement rate by followers and reach, then compares it with a benchmark for that account size.',
    fields: [
      { k: 'followers', l: 'Followers', t: 'number', v: 12400, step: 1 },
      { k: 'likes', l: 'Likes on the post', t: 'number', v: 480, step: 1 },
      { k: 'comments', l: 'Comments', t: 'number', v: 32, step: 1 },
      { k: 'saves', l: 'Saves', t: 'number', v: 65, step: 1 },
      { k: 'shares', l: 'Shares', t: 'number', v: 12, step: 1 },
      { k: 'reach', l: 'Reach (0 if unknown)', t: 'number', v: 0, step: 1 }
    ],
    run: (vals) => {
      const followers = clamp(num(vals.followers, 0), 0, 1e9);
      const likes = clamp(num(vals.likes, 0), 0, 1e9);
      const comments = clamp(num(vals.comments, 0), 0, 1e8);
      const saves = clamp(num(vals.saves, 0), 0, 1e8);
      const shares = clamp(num(vals.shares, 0), 0, 1e8);
      const reach = clamp(num(vals.reach, 0), 0, 1e9);
      const inter = likes + comments + saves + shares;
      const b = igBench(followers);
      const out = [];
      out.push(head('INSTAGRAM ENGAGEMENT RATE'));
      out.push('Followers: ' + fmt(followers, 0) + '   Interactions on this post: ' + fmt(inter, 0));
      out.push(rule());
      out.push('INTERACTIONS');
      out.push('  Likes:     ' + fmt(likes, 0));
      out.push('  Comments:  ' + fmt(comments, 0));
      out.push('  Saves:     ' + fmt(saves, 0));
      out.push('  Shares:    ' + fmt(shares, 0));
      out.push('  Total:     ' + fmt(inter, 0));
      out.push(rule());
      out.push('RATES');
      if (followers > 0) {
        const er = safeDiv(inter, followers, 0) * 100;
        out.push('  Engagement rate by followers: ' + n2(er) + '%');
        out.push('  Like rate:      ' + n2(safeDiv(likes, followers, 0) * 100) + '%');
        out.push('  Comment rate:   ' + n3(safeDiv(comments, followers, 0) * 100) + '%');
        out.push('  Save rate:      ' + n3(safeDiv(saves, followers, 0) * 100) + '%');
        out.push('  Share rate:     ' + n3(safeDiv(shares, followers, 0) * 100) + '%');
        out.push('');
        out.push('BENCHMARK');
        out.push('  Account tier: ' + b.tier + '   Typical rate: about ' + n1(b.bench) + '%');
        const ratio = safeDiv(er, b.bench, 0);
        out.push('  You are at ' + n2(ratio) + 'x the tier benchmark (' + (er >= b.bench ? '+' : '') + n1(er - b.bench) + ' points).');
        out.push('  Verdict: ' + (ratio >= 2 ? 'well above the tier, this post is working' : ratio >= 1.2 ? 'above the tier, keep this format' : ratio >= 0.8 ? 'in line with the tier' : ratio >= 0.5 ? 'under the tier, check hook and timing' : 'far under the tier for the audience size'));
        out.push('');
        out.push('MIX DIAGNOSIS');
        const cRatio = safeDiv(comments, Math.max(likes, 1), 0) * 100;
        const sRatio = safeDiv(saves, Math.max(likes, 1), 0) * 100;
        out.push('  Comments per 100 likes: ' + n1(cRatio));
        out.push('  Saves per 100 likes:    ' + n1(sRatio));
        out.push('  ' + (cRatio > 6 ? 'Strong conversation signal: the caption or question is doing work.' : 'Comment rate is modest, so a direct question in the first line may help.'));
        out.push('  ' + (sRatio > 12 ? 'High save rate: people are keeping this as reference, which is a durable signal.' : 'Save rate is low; make the post more obviously worth keeping.'));
        out.push('  Likes per follower: ' + n2(safeDiv(likes, followers, 0) * 100) + '%');
      } else {
        out.push('  Followers is zero, so follower-based rates cannot be computed.');
        out.push('  Add the follower count to get engagement rate.');
      }
      out.push(rule());
      if (reach > 0) {
        out.push('REACH VIEW');
        out.push('  Reach: ' + fmt(reach, 0) + ' accounts');
        out.push('  Engagement rate by reach: ' + n2(safeDiv(inter, reach, 0) * 100) + '%');
        out.push('  Reach as a share of followers: ' + n1(safeDiv(reach, Math.max(followers, 1), 0) * 100) + '%');
        out.push('  ' + (safeDiv(reach, Math.max(followers, 1), 0) < 0.5 ? 'Reach is under half the audience, so distribution is the bottleneck, not content.' : 'Reach is healthy for this audience size.'));
      } else {
        out.push('REACH VIEW');
        out.push('  Add reach from Insights to separate distribution problems from');
        out.push('  content problems. Without it only the follower rate is available.');
      }
      out.push(rule());
      out.push('WHAT MOVES THIS NUMBER');
      out.push('  Hooks in the first line, a clear reason to save, one direct');
      out.push('  question, and posting when your audience is actually awake.');
      out.push('  Compare like with like: reels, carousels and single images have');
      out.push('  different baselines, so track a rolling median of five posts.');
      return out.join('\n');
    }
  });
  function n3(x) { return fmt(x, 3); }

  /* ---------------------------------------------------------------- */
  /* 14. Interval timer                                                */
  /* ---------------------------------------------------------------- */
  const INTERVAL_PRESETS = {
    Custom: null,
    'Tabata 20/10 x8': { work: 20, rest: 10, rounds: 8, sets: 1, setRest: 0, prep: 10, note: 'Tabata: 20 s all-out, 10 s off, 8 rounds, 4 minutes total.' },
    'HIIT 40/20 x10': { work: 40, rest: 20, rounds: 10, sets: 1, setRest: 0, prep: 10, note: 'Classic 2:1 HIIT block, 10 minutes of work.' },
    'Boxing 3:00/1:00 x12': { work: 180, rest: 60, rounds: 12, sets: 1, setRest: 0, prep: 10, note: 'Twelve three-minute rounds with one minute between.' },
    'EMOM 60/0 x10': { work: 60, rest: 0, rounds: 10, sets: 1, setRest: 0, prep: 10, note: 'Every minute on the minute: finish the work, rest the remainder.' },
    'Strength 5x5': { work: 45, rest: 150, rounds: 5, sets: 1, setRest: 0, prep: 30, note: 'Five heavy sets with long rest and full recovery.' }
  };

  add({
    id: 'interval-timer',
    group: 'Health & Fitness',
    name: 'Interval Timer Planner',
    desc: 'Builds a HIIT, Tabata or boxing interval schedule with work, rest, rounds and sets, and shows the exact timeline and work density.',
    fields: [
      { k: 'preset', l: 'Preset', t: 'select', v: 'HIIT 40/20 x10', opts: ['Custom', 'Tabata 20/10 x8', 'HIIT 40/20 x10', 'Boxing 3:00/1:00 x12', 'EMOM 60/0 x10', 'Strength 5x5'] },
      { k: 'work', l: 'Work per round (s)', t: 'number', v: 40, step: 5 },
      { k: 'rest', l: 'Rest between rounds (s)', t: 'number', v: 20, step: 5 },
      { k: 'rounds', l: 'Rounds per set', t: 'number', v: 10, step: 1 },
      { k: 'sets', l: 'Sets', t: 'number', v: 1, step: 1 },
      { k: 'setrest', l: 'Rest between sets (s)', t: 'number', v: 120, step: 15 },
      { k: 'prep', l: 'Get-ready countdown (s)', t: 'number', v: 10, step: 5 },
      { k: 'weight', l: 'Body weight (kg, for estimate)', t: 'number', v: 70, step: 0.5 }
    ],
    run: (vals) => {
      const presetName = String(vals.preset || 'Custom');
      const preset = INTERVAL_PRESETS[presetName];
      const work = clamp(preset ? preset.work : num(vals.work, 40), 5, 900);
      const rest = clamp(preset ? preset.rest : num(vals.rest, 20), 0, 600);
      const rounds = clamp(Math.round(preset ? preset.rounds : num(vals.rounds, 10)), 1, 60);
      const sets = clamp(Math.round(preset ? preset.sets : num(vals.sets, 1)), 1, 12);
      const setRest = clamp(preset ? preset.setRest : num(vals.setrest, 120), 0, 900);
      const prep = clamp(preset ? preset.prep : num(vals.prep, 10), 0, 120);
      const kg = clamp(num(vals.weight, 70), 30, 200);
      const workTotal = work * rounds * sets;
      const restTotal = rest * (rounds - 1) * sets + setRest * (sets - 1);
      const total = prep + workTotal + restTotal;
      const density = safeDiv(workTotal, total, 0) * 100;
      const met = work >= 120 ? 6.5 : rest <= 15 && work <= 30 ? 11 : work >= 40 && rest <= 20 ? 8.5 : 7;
      const kcal = met * 3.5 * kg / 200 * (workTotal / 60) + met * 1.2 * 3.5 * kg / 200 * (restTotal / 60);
      const out = [];
      out.push(head('INTERVAL TIMER PLAN'));
      out.push('Preset: ' + presetName + (preset ? '  (' + preset.note + ')' : '  (custom intervals)'));
      out.push(rule());
      out.push('STRUCTURE');
      out.push('  Work per round:   ' + work + ' s');
      out.push('  Rest per round:   ' + rest + ' s');
      out.push('  Rounds per set:   ' + rounds);
      out.push('  Sets:             ' + sets);
      out.push('  Rest between sets: ' + (setRest ? setRest + ' s' : 'none'));
      out.push('  Get ready:        ' + prep + ' s');
      out.push(rule());
      out.push('TOTAL TIME');
      out.push('  Work:      ' + mmss(workTotal) + '  (' + fmt(workTotal, 0) + ' s)');
      out.push('  Rest:      ' + mmss(restTotal) + '  (' + fmt(restTotal, 0) + ' s)');
      out.push('  Session:   ' + mmss(total) + '  (' + fmt(total, 0) + ' s)');
      out.push('  Work density: ' + n1(density) + '% of the clock is work');
      out.push('  Work to rest ratio: 1:' + n2(safeDiv(rest, Math.max(work, 1), 0)));
      out.push('  Rounds total: ' + (rounds * sets));
      out.push(rule());
      out.push('TIMELINE');
      const ev = [];
      let t = 0;
      if (prep > 0) { ev.push({ at: t, label: 'Get ready', d: prep }); t += prep; }
      for (let s = 0; s < sets; s += 1) {
        if (sets > 1) ev.push({ at: t, label: 'SET ' + (s + 1) + ' begins', d: 0 });
        for (let r = 0; r < rounds; r += 1) {
          ev.push({ at: t, label: 'Work ' + (r + 1) + '/' + rounds + ' (set ' + (s + 1) + ')', d: work });
          t += work;
          if (r < rounds - 1 && rest > 0) { ev.push({ at: t, label: 'Rest', d: rest }); t += rest; }
        }
        if (s < sets - 1 && setRest > 0) { ev.push({ at: t, label: 'Set break', d: setRest }); t += setRest; }
      }
      const shown = ev.length <= 26 ? ev : ev.slice(0, 14).concat([{ at: -1, label: '... ' + (ev.length - 24) + ' more intervals ...', d: 0 }]).concat(ev.slice(-10));
      shown.forEach((e) => {
        if (e.at < 0) { out.push('  ' + e.label); return; }
        out.push('  ' + mmss(e.at).padStart(6, ' ') + '  ' + e.label + (e.d ? '  [' + e.d + ' s]' : ''));
      });
      out.push(rule());
      out.push('EFFORT PROFILE');
      out.push('  Estimated MET: about ' + n1(met) + ' (vigorous)');
      out.push('  Estimated burn: about ' + fmt(kcal, 0) + ' kcal for a ' + n1(kg) + ' kg person (rough)');
      out.push('  Protocol shape: ' + (work <= 30 && rest <= 15 ? 'short maximal efforts - quality over quantity, stop when power drops' : work <= 60 ? 'short-to-medium efforts - keep each round repeatable' : 'long efforts - pace the first two rounds conservatively'));
      out.push('  Compare: Tabata is 20/10 in 8 rounds (4 min). This plan runs ' + mmss(total) + '.');
      out.push(rule());
      out.push('COACHING NOTES');
      out.push('  Warm up 5 minutes before the first work interval.');
      out.push('  If the last round cannot match the first, cut a round rather than');
      out.push('  grind a bad one. Write down reps or watts each round.');
      out.push('  Beeps and voice cues in the suite follow this same work/rest/round');
      out.push('  structure, so the numbers here match what the timer shows.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 15. L-system fractal                                              */
  /* ---------------------------------------------------------------- */
  const LSYS_PRESETS = {
    'Koch snowflake': { axiom: 'F--F--F', rules: { F: 'F+F--F+F' }, angle: 60, iters: 3 },
    'Sierpinski triangle': { axiom: 'F-G-G', rules: { F: 'F-G+F+G-F', G: 'GG' }, angle: 120, iters: 4 },
    'Dragon curve': { axiom: 'FX', rules: { X: 'X+YF+', Y: '-FX-Y' }, angle: 90, iters: 9 },
    'Fractal plant': { axiom: 'X', rules: { X: 'F+[[X]-X]-F[-FX]+X', F: 'FF' }, angle: 25, iters: 4 },
    'Hilbert curve': { axiom: 'A', rules: { A: '+BF-AFA-FB+', B: '-AF+BFB+FA-' }, angle: 90, iters: 4 },
    'Levy C curve': { axiom: 'F', rules: { F: '+F--F+' }, angle: 45, iters: 9 },
    'Gosper curve': { axiom: 'A', rules: { A: 'A-B--B+A++AA+B-', B: '+A-BB--B-A++A+B' }, angle: 60, iters: 3 }
  };

  add({
    id: 'l-system-fractal-generator',
    group: 'Math & Art',
    name: 'L-System Fractal Generator',
    desc: 'Expands real Lindenmayer rewriting rules, walks the turtle geometry and prints ASCII statistics and a small rendered preview.',
    fields: [
      { k: 'preset', l: 'Preset curve', t: 'select', v: 'Koch snowflake', opts: ['Koch snowflake', 'Sierpinski triangle', 'Dragon curve', 'Fractal plant', 'Hilbert curve', 'Levy C curve', 'Gosper curve', 'Custom'] },
      { k: 'iters', l: 'Iterations', t: 'number', v: 3, step: 1 },
      { k: 'angle', l: 'Turn angle (degrees)', t: 'number', v: 60, step: 1 },
      { k: 'axiom', l: 'Custom axiom', t: 'text', v: 'F--F--F' },
      { k: 'ruleset', l: 'Custom rules (one per line, F=...)', t: 'textarea', v: 'F=F+F--F+F', rows: 3 }
    ],
    run: (vals) => {
      const presetName = String(vals.preset || 'Koch snowflake');
      const preset = LSYS_PRESETS[presetName];
      let iters = clamp(Math.round(preset ? preset.iters : num(vals.iters, 3)), 1, 6);
      if (!preset) iters = clamp(Math.round(num(vals.iters, 3)), 1, 6);
      const angle = clamp(preset ? preset.angle : num(vals.angle, 60), 1, 179);
      let axiom = preset ? preset.axiom : (String(vals.axiom || 'F').replace(/\s/g, '') || 'F');
      let rules = {};
      if (preset) {
        rules = preset.rules;
      } else {
        linesList(vals.ruleset).forEach((line) => {
          const m = /^\s*([A-Za-z])\s*(?:=|->|:)\s*([A-Za-z+\-\[\]<>().]+)\s*$/.exec(String(line));
          if (m) rules[m[1]] = m[2];
        });
      }
      let s = axiom;
      let capped = false;
      for (let i = 0; i < iters; i += 1) {
        let next = '';
        for (let j = 0; j < s.length; j += 1) {
          const ch = s.charAt(j);
          next += rules[ch] || ch;
          if (next.length > 160000) { capped = true; break; }
        }
        s = next;
        if (capped) break;
      }
      const counts = {};
      for (let i = 0; i < s.length; i += 1) { const c = s.charAt(i); counts[c] = (counts[c] || 0) + 1; }

      const pts = [];
      let x = 0, y = 0, hd = 0;
      let minX = 0, maxX = 0, minY = 0, maxY = 0;
      const rad = angle * Math.PI / 180;
      let draws = 0;
      const stack = [];
      for (let i = 0; i < s.length; i += 1) {
        const c = s.charAt(i);
        if (c === 'F' || c === 'G') {
          const nx = x + Math.cos(hd);
          const ny = y + Math.sin(hd);
          pts.push([x, y, nx, ny]);
          x = nx; y = ny; draws += 1;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        } else if (c === '+') hd += rad;
        else if (c === '-') hd -= rad;
        else if (c === '[') stack.push([x, y, hd]);
        else if (c === ']') { const st = stack.pop(); if (st) { x = st[0]; y = st[1]; hd = st[2]; } }
      }
      const w = Math.max(1e-9, maxX - minX);
      const hgt = Math.max(1e-9, maxY - minY);
      const GW = 62, GH = 26;
      const grid = [];
      for (let r = 0; r < GH; r += 1) grid.push(new Array(GW).fill(' '));
      let over = 0;
      pts.forEach((p) => {
        const sx0 = (p[0] - minX) / w * (GW - 1);
        const sy0 = (p[1] - minY) / hgt * (GH - 1);
        const sx1 = (p[2] - minX) / w * (GW - 1);
        const sy1 = (p[3] - minY) / hgt * (GH - 1);
        const steps = Math.min(60, Math.max(1, Math.ceil(Math.max(Math.abs(sx1 - sx0), Math.abs(sy1 - sy0)))));
        for (let k = 0; k <= steps; k += 1) {
          const gx = clamp(Math.round(sx0 + (sx1 - sx0) * k / steps), 0, GW - 1);
          const gy = clamp(Math.round((GH - 1) - (sy0 + (sy1 - sy0) * k / steps)), 0, GH - 1);
          if (grid[gy][gx] === ' ') grid[gy][gx] = '#';
          else over += 1;
        }
      });
      const filled = grid.reduce((a, row) => a + row.filter((c) => c === '#').length, 0);

      const out = [];
      out.push(head('L-SYSTEM FRACTAL'));
      out.push('Preset: ' + presetName + '   Iterations: ' + iters + '   Turn angle: ' + angle + ' deg');
      out.push('Axiom: ' + axiom);
      out.push('Rules: ' + (Object.keys(rules).length ? Object.keys(rules).map((k) => k + ' -> ' + rules[k]).join('   ') : 'none (identity)'));
      out.push(rule());
      out.push('REWRITING');
      out.push('  Final string length: ' + fmt(s.length, 0) + ' symbols' + (capped ? ' (capped while expanding)' : ''));
      out.push('  Drawing symbols:     ' + fmt(draws, 0) + ' ( F and G each draw one unit segment )');
      out.push('  Symbol census:');
      Object.keys(counts).sort().forEach((c) => {
        out.push('    "' + c + '" x ' + fmt(counts[c], 0));
      });
      out.push('  Expansion preview: ' + s.slice(0, 96) + (s.length > 96 ? ' ...' : ''));
      out.push(rule());
      out.push('TURTLE GEOMETRY');
      out.push('  Bounding box: ' + n2(w) + ' x ' + n2(hgt) + ' units (step length 1)');
      out.push('  Aspect ratio: ' + n2(safeDiv(w, hgt, 0)));
      out.push('  Total ink length: ' + fmt(draws, 0) + ' units');
      out.push('  Branch stack depth used: ' + stack.length + ' open at end (0 = fully closed)');
      out.push('  Bounding box area: ' + n2(w * hgt) + ' square units');
      out.push(rule());
      out.push('ASCII PREVIEW (' + GW + 'x' + GH + ' cells)');
      grid.forEach((row) => out.push('  ' + row.join('')));
      out.push('  Filled cells: ' + filled + ' of ' + (GW * GH) + ' (' + n1(safeDiv(filled, GW * GH, 0) * 100) + '%), overlaps: ' + over);
      out.push(rule());
      out.push('HOW TO READ IT');
      out.push('  F and G move forward one step and draw, + and - turn by the');
      out.push('  angle, [ and ] push and pop the turtle state so branches do not');
      out.push('  disturb the main path. Letters like X, Y, A and B are placeholders');
      out.push('  that only carry the rewriting forward.');
      out.push('  Each extra iteration multiplies the drawing length, so the ASCII');
      out.push('  preview is rescaled to the bounding box rather than to single steps.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 16. Love compatibility                                            */
  /* ---------------------------------------------------------------- */
  add({
    id: 'love-compatibility-calculator',
    group: 'Fun & Astrology',
    name: 'Love Compatibility Calculator',
    desc: 'Scores two birthdays on sign element, zodiac aspect, life path and optional name numbers, with the component breakdown shown.',
    fields: [
      { k: 'name1', l: 'First name', t: 'text', v: 'Asha' },
      { k: 'dob1', l: 'First birth date', t: 'text', v: '1990-05-14' },
      { k: 'name2', l: 'Second name', t: 'text', v: 'Rohan' },
      { k: 'dob2', l: 'Second birth date', t: 'text', v: '1988-11-03' }
    ],
    run: (vals) => {
      const d1 = parseDate(vals.dob1) || { y: 1990, m: 5, d: 14 };
      const d2 = parseDate(vals.dob2) || { y: 1988, m: 11, d: 3 };
      const n1s = String(vals.name1 || 'Person A').trim() || 'Person A';
      const n2s = String(vals.name2 || 'Person B').trim() || 'Person B';
      const s1 = sunSign(d1.m, d1.d);
      const s2 = sunSign(d2.m, d2.d);
      const e1 = elemOfSign(s1);
      const e2 = elemOfSign(s2);
      const diff = Math.abs(s1 - s2);
      const sep = Math.min(diff, 12 - diff);
      const compatible = (e1 === 'Fire' && e2 === 'Air') || (e1 === 'Air' && e2 === 'Fire') || (e1 === 'Earth' && e2 === 'Water') || (e1 === 'Water' && e2 === 'Earth');
      const tense = (e1 === 'Fire' && e2 === 'Water') || (e1 === 'Water' && e2 === 'Fire') || (e1 === 'Earth' && e2 === 'Air') || (e1 === 'Air' && e2 === 'Earth');
      let elemPts = 22;
      if (e1 === e2) elemPts = 30;
      else if (compatible) elemPts = 35;
      else if (tense) elemPts = 12;
      let aspName = 'semisextile';
      let aspPts = 10;
      if (sep === 0) { aspName = 'same sign (conjunction by sign)'; aspPts = 20; }
      else if (sep === 2 || sep === 10) { aspName = 'sextile'; aspPts = 22; }
      else if (sep === 4 || sep === 8) { aspName = 'trine'; aspPts = 25; }
      else if (sep === 3 || sep === 9) { aspName = 'square'; aspPts = 8; }
      else if (sep === 6) { aspName = 'opposition'; aspPts = 15; }
      else { aspName = 'quincunx'; aspPts = 6; }
      const lp1 = reduceNum(String(d1.y) + pad(d1.m) + pad(d1.d), true).value;
      const lp2 = reduceNum(String(d2.y) + pad(d2.m) + pad(d2.d), true).value;
      const lpDiff = Math.abs(lp1 - lp2);
      let lifePts = 10;
      if (lp1 === lp2) lifePts = 25;
      else if (lpDiff === 2 || lpDiff === 4) lifePts = 18;
      else if (lpDiff === 1 || lpDiff === 3) lifePts = 14;
      else lifePts = 8;
      if ((lp1 === 11 || lp1 === 22 || lp1 === 33) || (lp2 === 11 || lp2 === 22 || lp2 === 33)) lifePts = Math.min(25, lifePts + 3);
      const pn1 = reduceNum(letterSum(n1s, PY_MAP), true).value;
      const pn2 = reduceNum(letterSum(n2s, PY_MAP), true).value;
      const pnDiff = Math.abs(pn1 - pn2);
      const namePts = pnDiff <= 1 ? 15 : pnDiff <= 3 ? 11 : pnDiff <= 5 ? 7 : 4;
      const total = clamp(elemPts + aspPts + lifePts + namePts, 5, 99);
      const verdict = total >= 85 ? 'very strong match on paper' : total >= 70 ? 'strong match with different rhythms' : total >= 55 ? 'workable, needs translation' : total >= 40 ? 'mixed signals' : 'opposite wiring, high friction';
      const out = [];
      out.push(head('LOVE COMPATIBILITY'));
      out.push(n1s + ' (' + dateKey(d1) + ')  x  ' + n2s + ' (' + dateKey(d2) + ')');
      out.push(rule());
      out.push('CHART PIECES');
      out.push('  ' + (n1s + '      ').slice(0, 12) + SIGN_NAMES[s1] + ' (' + e1 + ', ' + modalityOfSign(s1) + ')  Life Path ' + lp1 + '  Name number ' + pn1);
      out.push('  ' + (n2s + '      ').slice(0, 12) + SIGN_NAMES[s2] + ' (' + e2 + ', ' + modalityOfSign(s2) + ')  Life Path ' + lp2 + '  Name number ' + pn2);
      out.push('  Sign separation: ' + sep + ' signs apart -> ' + aspName);
      out.push(rule());
      out.push('SCORE BUILD');
      out.push('  Element pairing (' + e1 + ' + ' + e2 + '): ' + elemPts + ' of 35');
      out.push('  Sign aspect (' + aspName + '): ' + aspPts + ' of 25');
      out.push('  Life Path ' + lp1 + ' with ' + lp2 + ': ' + lifePts + ' of 25');
      out.push('  Name numbers ' + pn1 + ' with ' + pn2 + ': ' + namePts + ' of 15');
      out.push('  TOTAL: ' + total + ' / 100  (' + verdict + ')');
      out.push(bar(total, 100, 40) + ' ' + total + '%');
      out.push(rule());
      out.push('HOW YOU TWO TEND TO WORK');
      const elemPair = {
        'Fire+Fire': 'Two starters: fast, loud, generous, and quick to burn out together. Rotate who leads.',
        'Earth+Earth': 'Two builders: slow to commit and then extremely hard to move. Watch the routine becoming the relationship.',
        'Air+Air': 'Two talkers: ideas, plans and jokes flow; someone still has to book the tickets.',
        'Water+Water': 'Two absorbers: deep attunement and a risk of drowning in the same mood.',
        'Fire+Air': 'Air feeds Fire: exciting, social and fast-moving. Air keeps the ideas, Fire keeps the momentum.',
        'Earth+Water': 'Water softens Earth: steady and nurturing. Practical care is the shared language.',
        'Fire+Water': 'Steam: intense attraction and quick reactions. Name the feeling before it becomes a fight.',
        'Earth+Air': 'Different speeds: one wants proof, one wants options. Agree on small experiments.',
        'Fire+Earth': 'One wants to go, one wants to build. Take turns and both get their way.',
        'Air+Water': 'Head and heart: Air can explain, Water can sense. Do not let Air rationalise feelings away.'
      };
      const key = e1 + '+' + e2;
      const key2 = e2 + '+' + e1;
      out.push('  ' + (elemPair[key] || elemPair[key2] || 'Different elements, different pacing: the work is translation, not agreement.'));
      out.push('  Life Path ' + lp1 + ' (' + (NUM_MEAN[lp1] || NUM_MEAN[9]).t + ') meets ' + lp2 + ' (' + (NUM_MEAN[lp2] || NUM_MEAN[9]).t + ').');
      out.push('  ' + (lpDiff === 0 ? 'Same number: you recognise each other immediately and can also mirror the same blind spot.' : lpDiff <= 2 ? 'Close numbers: similar instincts, small arguments about method.' : 'Different numbers: what one finds obvious the other finds optional. Say the expectation out loud.'));
      out.push(rule());
      out.push('THREE THINGS THAT ACTUALLY HELP');
      out.push('  1. Agree on a weekly check-in that is not a fight: 15 minutes,');
      out.push('     same day, no screens.');
      out.push('  2. Name your own element need before blaming theirs: ' + e1 + ' needs ' + (e1 === 'Fire' ? 'movement and visible enthusiasm' : e1 === 'Earth' ? 'predictability and follow-through' : e1 === 'Air' ? 'conversation and options' : 'emotional honesty and downtime') + '.');
      out.push('  3. Keep one shared project that is not about the relationship.');
      out.push(rule());
      out.push('  This is an entertainment score built from sun-sign, element and');
      out.push('  numerology conventions. It is not a psychological assessment and');
      out.push('  says nothing reliable about whether a relationship will work.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 17. MAC address generator                                         */
  /* ---------------------------------------------------------------- */
  const hex2 = (n) => {
    const v = Math.max(0, Math.min(255, Math.round(num(n, 0))));
    const h = v.toString(16);
    return h.length < 2 ? '0' + h : h;
  };
  const MAC_SEPS = { 'Colon 00:1A:2B': ':', 'Hyphen 00-1A-2B': '-', 'Cisco 001a.2b3c.4d5e': 'cisco', 'Plain 001A2B3C4D5E': '' };

  add({
    id: 'mac-address-generator',
    group: 'Auto & Tech',
    name: 'MAC Address Generator',
    desc: 'Generates correctly formatted 48-bit unicast or locally administered MAC addresses with your choice of separator, case and prefix.',
    fields: [
      { k: 'count', l: 'How many addresses', t: 'number', v: 5, step: 1 },
      { k: 'format', l: 'Format', t: 'select', v: 'Colon 00:1A:2B', opts: ['Colon 00:1A:2B', 'Hyphen 00-1A-2B', 'Cisco 001a.2b3c.4d5e', 'Plain 001A2B3C4D5E'] },
      { k: 'case', l: 'Letter case', t: 'select', v: 'Upper', opts: ['Upper', 'Lower'] },
      { k: 'prefix', l: 'Prefix (optional, up to 3 bytes)', t: 'text', v: '02:1A:2B' },
      { k: 'type', l: 'Address type', t: 'select', v: 'Locally administered unicast', opts: ['Locally administered unicast', 'Global OUI unicast', 'Multicast'] }
    ],
    run: (vals) => {
      const count = clamp(Math.round(num(vals.count, 5)), 1, 50);
      const format = String(vals.format || 'Colon 00:1A:2B');
      const upper = String(vals.case || 'Upper') === 'Upper';
      const type = String(vals.type || 'Locally administered unicast');
      const preHex = String(vals.prefix || '').replace(/[^0-9a-fA-F]/g, '').slice(0, 6).toUpperCase();
      const preBytes = [];
      for (let i = 0; i < preHex.length; i += 2) {
        preBytes.push(parseInt(preHex.slice(i, i + 2).padEnd(2, '0'), 16));
      }
      const fmtMac = (bytes) => {
        const hexes = bytes.map(hex2);
        let out;
        if (format.indexOf('Cisco') === 0) out = hexes.join('').replace(/(.{4})(?=.)/g, '$1.') + (hexes.join('').length % 4 === 0 ? '' : '');
        else if (format.indexOf('Hyphen') === 0) out = hexes.join('-');
        else if (format.indexOf('Plain') === 0) out = hexes.join('');
        else out = hexes.join(':');
        if (format.indexOf('Cisco') === 0) {
          const raw = hexes.join('');
          out = raw.slice(0, 4) + '.' + raw.slice(4, 8) + '.' + raw.slice(8, 12);
        }
        return upper ? out.toUpperCase() : out.toLowerCase();
      };
      const list = [];
      for (let i = 0; i < count; i += 1) {
        const bytes = [0, 0, 0, 0, 0, 0];
        for (let b = 0; b < 6; b += 1) {
          bytes[b] = b < preBytes.length ? preBytes[b] : rnd(0, 255);
        }
        if (type === 'Multicast') bytes[0] = (bytes[0] | 1) & 0xFF;
        else if (type === 'Locally administered unicast') bytes[0] = (bytes[0] & 0xFC) | 0x02;
        else bytes[0] = bytes[0] & 0xFE;
        list.push(fmtMac(bytes));
      }
      const out = [];
      out.push(head('MAC ADDRESS GENERATOR'));
      out.push('Type: ' + type + '   Format: ' + format + '   Prefix: ' + (preHex ? preHex.match(/.{1,2}/g).join(':') : 'none (fully random)'));
      out.push(rule());
      out.push('GENERATED (' + count + ')');
      list.forEach((m, i) => out.push('  ' + pad(i + 1) + '. ' + m));
      out.push(rule());
      out.push('WHY THESE ARE VALID');
      out.push('  A MAC address is 48 bits as six octets, usually written in hex.');
      out.push('  The least significant bit of the first octet is the I/G bit:');
      out.push('  0 = unicast (one recipient), 1 = multicast (group).');
      out.push('  The next bit is the U/L bit: 0 = globally unique OUI,');
      out.push('  1 = locally administered (set by software or a VM).');
      out.push('  Your selection forces those bits, so byte one is ' + (type === 'Multicast' ? 'odd (multicast)' : type === 'Global OUI unicast' ? 'even with bit 2 clear (global unicast)' : 'even with bit 2 set (local unicast)') + '.');
      out.push('  Locally administered addresses are the safe choice for VM labs,');
      out.push('  containers and test fixtures because they cannot collide with a');
      out.push('  real vendor allocation.');
      out.push(rule());
      out.push('USING THEM SAFELY');
      out.push('  All of these are samples for development, network simulation and');
      out.push('  documentation. Do not assign a generated global-looking address');
      out.push('  to real hardware on a production network.');
      out.push('  Vendor identity is carried by the first three octets (the OUI);');
      out.push('  a random prefix does not correspond to a real manufacturer here.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 18. Master number                                                 */
  /* ---------------------------------------------------------------- */
  add({
    id: 'master-number-calculator',
    group: 'Fun & Astrology',
    name: 'Master Number Calculator',
    desc: 'Derives Life Path from a birth date, keeps master numbers 11, 22 and 33 unreduced, and shows both reduction methods.',
    fields: [
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'name', l: 'Full name (optional)', t: 'text', v: 'Asha Verma' }
    ],
    run: (vals) => {
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const name = String(vals.name || '').trim();
      const digitSum = String(dt.y).split('').concat(pad(dt.m).split(''), pad(dt.d).split('')).reduce((s, c) => s + Number(c), 0);
      const lpDigit = reduceNum(digitSum, true);
      const mR = reduceNum(dt.m, true).value;
      const dR = reduceNum(dt.d, true).value;
      const yR = reduceNum(dt.y, true).value;
      const lpComp = reduceNum(mR + dR + yR, true);
      const out = [];
      out.push(head('MASTER NUMBER CALCULATOR'));
      out.push('Birth date: ' + dateKey(dt));
      out.push(rule());
      out.push('LIFE PATH - METHOD 1 (all digits)');
      out.push('  ' + (String(dt.y) + pad(dt.m) + pad(dt.d)).split('').join('+') + ' = ' + digitSum);
      out.push('  ' + lpDigit.steps.join(' -> ') + '  =>  ' + lpDigit.value);
      out.push('LIFE PATH - METHOD 2 (month, day, year separately)');
      out.push('  Month ' + dt.m + ' -> ' + mR + '   Day ' + dt.d + ' -> ' + dR + '   Year ' + dt.y + ' -> ' + yR);
      out.push('  ' + mR + ' + ' + dR + ' + ' + yR + ' = ' + (mR + dR + yR) + ' -> ' + lpComp.steps.join(' -> ') + '  =>  ' + lpComp.value);
      out.push('  ' + (lpDigit.value === lpComp.value ? 'Both methods agree.' : 'Methods differ here (a known quirk when a component is itself a master number). Traditional practice favours the component method: ' + lpComp.value + '.'));
      const lifePath = lpComp.value;
      out.push(rule());
      out.push('YOUR LIFE PATH: ' + lifePath);
      const isMaster = lifePath === 11 || lifePath === 22 || lifePath === 33;
      if (isMaster) {
        const base = lifePath === 11 ? 2 : lifePath === 22 ? 4 : 6;
        out.push('  ' + lifePath + ' is a master number and is left unreduced.');
        out.push('  Reduced base: ' + base + ' - the everyday expression of the same energy.');
        out.push('  ' + (NUM_MEAN[lifePath] || NUM_MEAN[9]).t + ': ' + (NUM_MEAN[lifePath] || NUM_MEAN[9]).k + '.');
        out.push('  Master numbers are read as a higher-voltage version of ' + base + ':');
        out.push('  more potential, more internal pressure, and a longer runway before');
        out.push('  the pattern settles.');
      } else {
        out.push('  No master number in the Life Path itself. ' + lifePath + ' - ' + (NUM_MEAN[lifePath] || NUM_MEAN[9]).t + '.');
        out.push('  Keywords: ' + (NUM_MEAN[lifePath] || NUM_MEAN[9]).k + '.');
      }
      out.push(rule());
      out.push('OTHER MASTER CHECKS');
      const checks = [];
      const dayNum = reduceNum(dt.d, true).value;
      checks.push(['Birth day number', String(dt.d), dayNum]);
      const yr = reduceNum(dt.y, true).value;
      checks.push(['Birth year number', String(dt.y), yr]);
      if (name) {
        const ex = reduceNum(letterSum(name, PY_MAP), true).value;
        checks.push(['Expression (name)', String(letterSum(name, PY_MAP)), ex]);
        const vow = reduceNum(letterSum(vowelsOf(name), PY_MAP), true).value;
        checks.push(['Soul urge (vowels)', vowelsOf(name), vow]);
      }
      checks.forEach((c) => {
        const hit = c[2] === 11 || c[2] === 22 || c[2] === 33;
        out.push('  ' + (c[0] + '                    ').slice(0, 21) + String(c[1]).padEnd(12) + '-> ' + c[2] + (hit ? '  MASTER' : ''));
      });
      out.push(rule());
      out.push('MEANINGS');
      out.push('  11 - Illuminator: intuition, inspiration, nervous sensitivity.');
      out.push('  22 - Master builder: large-scale practical vision, heavy self-expectation.');
      out.push('  33 - Master teacher: compassion at scale, often carries others first.');
      out.push('  In practice, 11/2, 22/4 and 33/6 people live both layers, and the');
      out.push('  lower number usually shows up in ordinary weeks.');
      out.push(rule());
      out.push('Numerology is a traditional symbolic system, not a measurement.');
      out.push('Use the reading as a prompt for reflection rather than a forecast.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 19. Name number                                                   */
  /* ---------------------------------------------------------------- */
  add({
    id: 'name-number-calculator',
    group: 'Fun & Astrology',
    name: 'Name Number Calculator',
    desc: 'Scores each letter of a name with Pythagorean or Chaldean values, sums it, reduces it and explains the resulting number.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Asha Verma' },
      { k: 'system', l: 'Letter system', t: 'select', v: 'Pythagorean', opts: ['Pythagorean', 'Chaldean'] }
    ],
    run: (vals) => {
      const name = String(vals.name || 'Asha Verma').trim() || 'Asha Verma';
      const system = String(vals.system || 'Pythagorean');
      const map = system === 'Chaldean' ? CH_MAP : PY_MAP;
      const clean = name.toUpperCase().replace(/[^A-Z]/g, '');
      const valsArr = letterVals(name, map);
      const total = valsArr.reduce((s, x) => s + x.v, 0);
      const red = reduceNum(total, true);
      const vow = vowelsOf(name);
      const cons = clean.split('').filter((c) => vow.indexOf(c) < 0).join('');
      const soul = reduceNum(letterSum(vow, map), true).value;
      const pers = reduceNum(letterSum(cons, map), true).value;
      const out = [];
      out.push(head('NAME NUMBER'));
      out.push('Name: ' + name + '   System: ' + system);
      out.push('Letters counted: ' + clean.length + ' (spaces and punctuation are skipped)');
      out.push(rule());
      out.push('LETTER VALUES');
      for (let i = 0; i < valsArr.length; i += 9) {
        const chunk = valsArr.slice(i, i + 9);
        out.push('  ' + chunk.map((x) => x.ch).join(' ').padEnd(20) + chunk.map((x) => String(x.v)).join(' '));
      }
      out.push('  Sum: ' + valsArr.map((x) => x.v).join(' + ') + ' = ' + total);
      out.push(rule());
      out.push('RESULT');
      out.push('  Expression number: ' + red.value);
      out.push('  Reduction: ' + red.steps.join(' -> '));
      out.push('  ' + (NUM_MEAN[red.value] || NUM_MEAN[9]).t + ' - ' + (NUM_MEAN[red.value] || NUM_MEAN[9]).k);
      out.push('  Vowels (' + (vow || 'none') + '): ' + soul + ' - the inner want');
      out.push('  Consonants: ' + pers + ' - the outer impression');
      out.push(rule());
      out.push('BREAKDOWN BY WORD');
      name.split(/\s+/).filter(Boolean).forEach((word) => {
        const wv = letterVals(word, map);
        const wsum = wv.reduce((s, x) => s + x.v, 0);
        out.push('  ' + word.padEnd(14) + 'sum ' + String(wsum).padEnd(5) + '-> ' + reduceNum(wsum, true).value + '   (' + wv.map((x) => x.ch + x.v).join(' ') + ')');
      });
      out.push(rule());
      out.push('INTERPRETATION');
      out.push('  ' + (NUM_MEAN[red.value] || NUM_MEAN[9]).g);
      out.push('  Career tone: ' + (NUM_MEAN[red.value] || NUM_MEAN[9]).c);
      out.push('  Watch-out: ' + (NUM_MEAN[red.value] || NUM_MEAN[9]).w);
      out.push('  ' + (system === 'Chaldean' ? 'Chaldean values skip the 9, which is why sums land differently from Pythagorean counts.' : 'Pythagorean values repeat 1-9 across the alphabet in blocks.'));
      out.push('  Try your birth-certificate spelling and your everyday name: the');
      out.push('  difference between them is often the interesting part.');
      out.push(rule());
      out.push('Symbolic system only. This is not a validated personality measure.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 20. Nickname                                                      */
  /* ---------------------------------------------------------------- */
  const NICK_STYLES = {
    Mixed: ['Cute', 'Funny', 'Gamer', 'Classic', 'Short'],
    Cute: ['-y', '-ie', 'Bub', 'Little'],
    Funny: ['-zilla', 'Sir', 'Captain', '-o-matic'],
    Gamer: ['xX', 'Pro', '2K', '-sniper'],
    Classic: ['-ster', 'Old', 'Big', 'Young'],
    Short: ['first-3', 'initials', '-s', 'one-syllable']
  };

  add({
    id: 'nickname-generator',
    group: 'Social',
    name: 'Nickname Generator',
    desc: 'Builds nicknames from a name in cute, funny, gamer, classic and short styles, with the construction recipe for each suggestion.',
    fields: [
      { k: 'name', l: 'Name', t: 'text', v: 'Rohan' },
      { k: 'style', l: 'Style', t: 'select', v: 'Mixed', opts: ['Mixed', 'Cute', 'Funny', 'Gamer', 'Classic', 'Short'] },
      { k: 'count', l: 'How many', t: 'number', v: 12, step: 1 }
    ],
    run: (vals) => {
      const raw = String(vals.name || 'Rohan').trim() || 'Rohan';
      const parts = raw.split(/\s+/).filter(Boolean);
      const first = parts[0] || 'Rohan';
      const last = parts.length > 1 ? parts[parts.length - 1] : '';
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
      const low = first.toLowerCase();
      const style = String(vals.style || 'Mixed');
      const count = clamp(Math.round(num(vals.count, 12)), 1, 24);
      const vowelEnd = /[aeiou]$/.test(low);
      const cut = (n) => cap(low.slice(0, Math.min(low.length, n)));
      const builders = [
        { tag: 'Cute', text: (vowelEnd ? cap(low.slice(0, -1)) : cap(low)) + 'y', recipe: 'name + y' },
        { tag: 'Cute', text: cap(low) + 'ie', recipe: 'name + ie' },
        { tag: 'Cute', text: 'Little ' + cap(low), recipe: 'Little + name' },
        { tag: 'Cute', text: cap(low.slice(0, 2)) + 'b' + (vowelEnd ? 'y' : 'o'), recipe: 'first two letters + bubbly ending' },
        { tag: 'Funny', text: cap(low) + 'zilla', recipe: 'name + zilla' },
        { tag: 'Funny', text: 'Sir ' + cap(low), recipe: 'Sir + name' },
        { tag: 'Funny', text: 'Captain ' + cap(low), recipe: 'Captain + name' },
        { tag: 'Funny', text: cap(low) + '-o-matic', recipe: 'name + o-matic' },
        { tag: 'Funny', text: cap(low) + ' the ' + pickOne(['Unstoppable', 'Late', 'Hungry', 'Quiet', 'Bold']), recipe: 'name + a mock title' },
        { tag: 'Gamer', text: 'xX' + cap(low) + 'Xx', recipe: 'xX prefix and suffix' },
        { tag: 'Gamer', text: cap(low) + 'Pro', recipe: 'name + Pro' },
        { tag: 'Gamer', text: cap(low) + '_2K', recipe: 'name + _2K' },
        { tag: 'Classic', text: cap(low) + 'ster', recipe: 'name + ster' },
        { tag: 'Classic', text: 'Big ' + cap(low), recipe: 'Big + name' },
        { tag: 'Classic', text: 'Young ' + cap(low), recipe: 'Young + name' },
        { tag: 'Classic', text: last ? cap(low.charAt(0)) + '. ' + cap(last) : cap(low), recipe: 'initial + surname' },
        { tag: 'Short', text: cut(3), recipe: 'first three letters' },
        { tag: 'Short', text: (first.charAt(0) + (last ? last.charAt(0) : low.charAt(1))).toUpperCase(), recipe: 'initials' },
        { tag: 'Short', text: cap(low) + 's', recipe: 'name + s' },
        { tag: 'Short', text: cap(low.slice(0, Math.max(2, Math.floor(low.length / 2)))), recipe: 'first half of the name' },
        { tag: 'Short', text: cap(low.slice(-3)), recipe: 'last three letters' },
        { tag: 'Cute', text: cap(low) + 'pop', recipe: 'name + pop' }
      ];
      const allowed = style === 'Mixed' ? builders : builders.filter((b) => b.tag === style);
      const pool = allowed.length ? allowed : builders;
      const shuffled = shuffle(pool);
      const out = [];
      out.push(head('NICKNAMES FOR ' + raw.toUpperCase()));
      out.push('Style: ' + style + '   Suggestions: ' + Math.min(count, shuffled.length));
      out.push(rule());
      shuffled.slice(0, count).forEach((b, i) => {
        const vibe = b.text.length <= 6 ? 'snappy' : b.text.length <= 12 ? 'easy to call across a room' : 'a bit long for shouting';
        out.push('  ' + pad(i + 1) + '. ' + b.text);
        out.push('      recipe: ' + b.recipe + ' | ' + b.tag + ' | ' + vibe);
      });
      out.push(rule());
      out.push('PICKING ONE');
      out.push('  A nickname sticks when it is short, easy to say in a noisy room,');
      out.push('  and not mean-spirited. Test it by calling it out once; if you feel');
      out.push('  silly, so will they.');
      out.push('  Nicknames from affection last; nicknames from an embarrassing');
      out.push('  moment rarely do.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 21. Octane mix                                                    */
  /* ---------------------------------------------------------------- */
  add({
    id: 'octane-mix-calculator',
    group: 'Auto & Tech',
    name: 'Octane Mix Calculator',
    desc: 'Blends two fuels by volume to find the resulting octane, or works out how much of the higher-rated fuel a target needs.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'Blend result', opts: ['Blend result', 'Target octane'] },
      { k: 'volA', l: 'Fuel A volume (litres)', t: 'number', v: 10, step: 0.5 },
      { k: 'octA', l: 'Fuel A octane', t: 'number', v: 91, step: 0.1 },
      { k: 'volB', l: 'Fuel B volume (litres)', t: 'number', v: 10, step: 0.5 },
      { k: 'octB', l: 'Fuel B octane', t: 'number', v: 100, step: 0.1 },
      { k: 'target', l: 'Target octane', t: 'number', v: 95, step: 0.1 },
      { k: 'scale', l: 'Rating scale', t: 'select', v: 'RON', opts: ['RON', 'MON', 'AKI (R+M)/2'] }
    ],
    run: (vals) => {
      const mode = String(vals.mode || 'Blend result');
      const va = clamp(num(vals.volA, 0), 0, 5000);
      const oa = clamp(num(vals.octA, 91), 50, 130);
      const vb = clamp(num(vals.volB, 0), 0, 5000);
      const ob = clamp(num(vals.octB, 100), 50, 130);
      const target = clamp(num(vals.target, 95), 50, 130);
      const scale = String(vals.scale || 'RON');
      const out = [];
      out.push(head('OCTANE MIX'));
      out.push('Mode: ' + mode + '   Rating scale: ' + scale);
      out.push('Fuel A: ' + n1(va) + ' L at ' + n1(oa) + '   Fuel B: ' + n1(vb) + ' L at ' + n1(ob));
      out.push(rule());
      if (mode === 'Blend result') {
        const totalV = va + vb;
        if (totalV <= 0) {
          out.push('RESULT');
          out.push('  Both volumes are zero, so there is nothing to blend.');
          out.push('  Enter at least one volume in litres to get an octane result.');
          return out.join('\n');
        }
        const oct = safeDiv(va * oa + vb * ob, totalV, 0);
        out.push('BLEND RESULT');
        out.push('  Total volume:     ' + n2(totalV) + ' L');
        out.push('  Resulting octane: ' + n2(oct) + ' ' + scale);
        out.push('  Fuel A share:     ' + n1(safeDiv(va, totalV, 0) * 100) + '%');
        out.push('  Fuel B share:     ' + n1(safeDiv(vb, totalV, 0) * 100) + '%');
        out.push('  Change vs A:      ' + (oct - oa >= 0 ? '+' : '') + n2(oct - oa) + ' points');
        out.push('  Change vs B:      ' + (oct - ob >= 0 ? '+' : '') + n2(oct - ob) + ' points');
        out.push('');
        out.push('WORKING');
        out.push('  octane = (V_A x O_A + V_B x O_B) / (V_A + V_B)');
        out.push('         = (' + n2(va) + ' x ' + n1(oa) + ' + ' + n2(vb) + ' x ' + n1(ob) + ') / ' + n2(totalV));
        out.push('         = ' + n2(va * oa + vb * ob) + ' / ' + n2(totalV) + ' = ' + n2(oct));
        out.push('');
        out.push('POUR TABLE');
        [5, 10, 15, 20].forEach((litres) => {
          const shareB = clamp(safeDiv(litres, totalV, 0), 0, 1);
          out.push('  Adding ' + pad(litres) + ' L of B into the mix as it stands would shift the blend by about ' + (shareB >= 0 ? '+' : '') + n2(shareB * (ob - oct)) + ' points.');
        });
      } else {
        const volA = Math.max(va, 0.1);
        if (ob <= target && oa <= target) {
          out.push('TARGET ' + n1(target) + ' ' + scale);
          out.push('  Neither fuel reaches the target, so no blend of them can.');
          out.push('  You would need a fuel above ' + n1(target) + ' or an additive.');
        } else if (oa >= target) {
          out.push('TARGET ' + n1(target) + ' ' + scale);
          out.push('  Fuel A alone already meets the target (' + n1(oa) + ').');
          out.push('  Use 100% A: ' + n1(volA) + ' L, no B required.');
        } else if (ob <= oa) {
          out.push('TARGET ' + n1(target) + ' ' + scale);
          out.push('  Fuel B is not the higher-rated fuel here, so raising the mix');
          out.push('  above A is impossible with these two. Swap the rating values');
          out.push('  so that B is the higher-octane component.');
        } else {
          const needB = volA * (target - oa) / (ob - target);
          const totalV = volA + needB;
          out.push('TARGET ' + n1(target) + ' ' + scale);
          out.push('  Keep Fuel A at ' + n2(volA) + ' L and add Fuel B:');
          out.push('  Fuel B needed: ' + n2(needB) + ' L');
          out.push('  Final volume:  ' + n2(totalV) + ' L');
          out.push('  Mix ratio:     ' + n1(safeDiv(volA, totalV, 0) * 100) + '% A / ' + n1(safeDiv(needB, totalV, 0) * 100) + '% B');
          out.push('');
          out.push('WORKING');
          out.push('  V_B = V_A x (target - O_A) / (O_B - target)');
          out.push('      = ' + n2(volA) + ' x (' + n1(target) + ' - ' + n1(oa) + ') / (' + n1(ob) + ' - ' + n1(target) + ')');
          out.push('      = ' + n2(volA) + ' x ' + n2(target - oa) + ' / ' + n2(ob - target) + ' = ' + n2(needB) + ' L');
          out.push('  Check: ' + n2((volA * oa + needB * ob) / totalV) + ' ' + scale + ' (should equal ' + n1(target) + ')');
          out.push('');
          out.push('SENSITIVITY');
          out.push('  One extra litre of B moves the blend to ' + n2((volA * oa + (needB + 1) * ob) / (totalV + 1)) + ' ' + scale + '.');
          out.push('  One extra litre of A moves it to ' + n2(((volA + 1) * oa + needB * ob) / (totalV + 1)) + ' ' + scale + '.');
        }
      }
      out.push(rule());
      out.push('IMPORTANT');
      out.push('  This is a volume-weighted linear model, which is the usual shop');
      out.push('  approximation. Real blends are not perfectly linear, especially');
      out.push('  with ethanol, and never mix RON with AKI: RON is roughly 4-6');
      out.push('  points higher than AKI for the same fuel. Use one scale');
      out.push('  throughout, and follow the engine manufacturer requirement.');
      out.push('  Mixing fuels does not raise the knock resistance beyond the higher');
      out.push('  component, and it does not add octane by itself.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 22. Pace to calories                                              */
  /* ---------------------------------------------------------------- */
  const parsePace = (s) => {
    const raw = String(s == null ? '' : s).trim();
    const m = /^(\d{1,3}):([0-5]?\d)$/.exec(raw);
    if (m) return +m[1] + (+m[2]) / 60;
    const d = parseFloat(raw);
    return Number.isFinite(d) ? d : NaN;
  };

  add({
    id: 'pace-to-calories-calculator',
    group: 'Health & Fitness',
    name: 'Pace to Calories Calculator',
    desc: 'Converts activity, body weight, distance and pace into speed, METs and gross or net calorie estimates using ACSM-style oxygen cost.',
    fields: [
      { k: 'activity', l: 'Activity', t: 'select', v: 'Run', opts: ['Run', 'Walk', 'Trail run', 'Cycle', 'Swim', 'Rowing'] },
      { k: 'unit', l: 'Distance unit', t: 'select', v: 'km', opts: ['km', 'mi'] },
      { k: 'distance', l: 'Distance', t: 'number', v: 5, step: 0.1 },
      { k: 'pace', l: 'Pace (min per unit, e.g. 5:30)', t: 'text', v: '5:30' },
      { k: 'weight', l: 'Body weight (kg)', t: 'number', v: 70, step: 0.5 }
    ],
    run: (vals) => {
      const activity = String(vals.activity || 'Run');
      const unit = String(vals.unit || 'km');
      const dist = clamp(num(vals.distance, 5), 0.1, 500);
      let pace = parsePace(vals.pace);
      if (!Number.isFinite(pace) || pace <= 0) pace = unit === 'km' ? 5.5 : 8.9;
      pace = clamp(pace, 1, 60);
      const kg = clamp(num(vals.weight, 70), 30, 200);
      const distM = dist * (unit === 'km' ? 1000 : 1609.344);
      const durationMin = dist * pace;
      const speedMperMin = safeDiv(distM, Math.max(durationMin, 0.01), 0);
      const speedKmh = speedMperMin * 60 / 1000;
      let vo2 = 0;
      let met = 0;
      if (activity === 'Run' || activity === 'Trail run') {
        const grade = activity === 'Trail run' ? 0.02 : 0;
        vo2 = 0.2 * speedMperMin + 0.9 * speedMperMin * grade + 3.5;
        met = vo2 / 3.5;
      } else if (activity === 'Walk') {
        vo2 = 0.1 * speedMperMin + 3.5;
        met = vo2 / 3.5;
      } else if (activity === 'Cycle') {
        met = speedKmh < 16 ? 4 : speedKmh < 19 ? 6 : speedKmh < 22 ? 8 : speedKmh < 26 ? 10 : speedKmh < 30 ? 12 : 14;
        vo2 = met * 3.5;
      } else if (activity === 'Swim') {
        met = speedKmh < 1.5 ? 6 : speedKmh < 2.5 ? 8 : speedKmh < 3.5 ? 10 : 11;
        vo2 = met * 3.5;
      } else {
        met = speedKmh < 8 ? 5 : speedKmh < 12 ? 7 : 9;
        vo2 = met * 3.5;
      }
      const kcalPerMin = vo2 * kg / 1000 * 5;
      const gross = kcalPerMin * durationMin;
      const net = Math.max(0, gross - 1 * 3.5 * kg / 1000 * 5 * durationMin);
      const out = [];
      out.push(head('PACE TO CALORIES'));
      out.push(activity + ': ' + n2(dist) + ' ' + unit + ' at ' + Math.floor(pace) + ':' + pad(Math.round((pace - Math.floor(pace)) * 60)) + ' per ' + unit + '   Body weight ' + n1(kg) + ' kg');
      out.push(rule());
      out.push('THE RIDE IN NUMBERS');
      out.push('  Distance:        ' + n2(distM / 1000) + ' km (' + n2(distM / 1609.344) + ' mi)');
      out.push('  Duration:        ' + mmss(durationMin * 60) + '  (' + n2(durationMin) + ' min)');
      out.push('  Speed:           ' + n2(speedKmh) + ' km/h (' + n2(speedKmh / 1.609344) + ' mph)');
      out.push('  Speed:           ' + fmt(speedMperMin, 1) + ' m/min');
      out.push('  VO2 cost:        ' + n2(vo2) + ' ml/kg/min');
      out.push('  MET:             ' + n1(met) + ' (1 MET = resting)');
      out.push(rule());
      out.push('CALORIES');
      out.push('  Gross burn:      ' + fmt(gross, 0) + ' kcal');
      out.push('  Net burn:        ' + fmt(net, 0) + ' kcal (after resting expenditure)');
      out.push('  Per minute:      ' + n1(safeDiv(gross, durationMin, 0)) + ' kcal/min gross');
      out.push('  Per km:          ' + n1(safeDiv(gross, distM / 1000, 0)) + ' kcal/km');
      out.push('  Per kg per km:   ' + n2(safeDiv(gross, kg * distM / 1000, 0)) + ' kcal/kg/km');
      out.push('  Share of a 2000 kcal day: ' + n1(safeDiv(gross, 2000, 0) * 100) + '%');
      out.push(rule());
      out.push('HOW THIS IS CALCULATED');
      out.push('  Running oxygen cost: VO2 = 0.2 x speed(m/min) + 3.5');
      out.push('  Walking oxygen cost: VO2 = 0.1 x speed(m/min) + 3.5');
      out.push('  Energy: kcal = VO2 x weight(kg) / 1000 x 5.0 per minute');
      out.push('  Cycling, swimming and rowing use MET values because their oxygen');
      out.push('  cost depends on technique and equipment rather than pace alone.');
      out.push('  Plug-in: ' + n2(vo2) + ' x ' + n1(kg) + ' / 1000 x 5.0 = ' + n1(kcalPerMin) + ' kcal per minute.');
      out.push(rule());
      out.push('CONSISTENCY CHECKS');
      out.push('  The old rule of thumb says roughly 1 kcal per kg per km running.');
      out.push('  This estimate gives ' + n2(safeDiv(gross, kg * distM / 1000, 0)) + ' kcal/kg/km, which is in the expected band for running and higher than the rule for cycling.');
      out.push('  Paces slower than about 12 min/km are hard to run, so the walking');
      out.push('  equation is usually more honest at those speeds.');
      out.push('  Wearables add heart-rate and terrain data; expect them to differ');
      out.push('  by 10-20% from any formula, including this one.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 23. PER                                                           */
  /* ---------------------------------------------------------------- */
  const LG = { fg: 42.0, fga: 89.0, tpm: 12.5, ftm: 17.7, fta: 22.9, orb: 10.5, trb: 43.6, ast: 26.7, stl: 7.5, blk: 5.0, tov: 13.6, pf: 19.0, pts: 114.2, min: 240.5, pace: 99.0 };
  const uperOf = (l) => {
    const vop = LG.pts / (LG.fga - LG.orb + LG.tov + 0.44 * LG.fta);
    const drbp = (LG.trb - LG.orb) / LG.trb;
    const factor = (2 / 3) - (0.5 * (LG.ast / LG.fg)) / (2 * (LG.fg / LG.ftm));
    const mp = Math.max(l.mp, 1);
    const trb = l.orb + l.drb;
    const astFg = LG.ast / LG.fg;
    const t = l.tpm
      + (2 / 3) * l.ast
      + (2 - factor * astFg) * l.fg
      + l.ft * 0.5 * (1 + (1 - astFg) + (2 / 3) * astFg)
      - vop * l.tov
      - vop * drbp * (l.fga - l.fg)
      - vop * 0.44 * (0.44 + 0.56 * drbp) * (l.fta - l.ft)
      + vop * (1 - drbp) * (trb - l.orb)
      + vop * drbp * l.orb
      + vop * l.stl
      + vop * drbp * l.blk
      - l.pf * ((LG.ftm / LG.pf) - 0.44 * (LG.fta / LG.pf) * vop);
    return t / mp;
  };
  const lgUper = uperOf({ mp: LG.min / 5, fg: LG.fg / 5, fga: LG.fga / 5, tpm: LG.tpm / 5, ft: LG.ftm / 5, fta: LG.fta / 5, orb: LG.orb / 5, drb: (LG.trb - LG.orb) / 5, ast: LG.ast / 5, stl: LG.stl / 5, blk: LG.blk / 5, tov: LG.tov / 5, pf: LG.pf / 5 });

  add({
    id: 'per-calculator',
    group: 'Sports',
    name: 'PER Calculator (Basketball)',
    desc: 'Computes a Hollinger-style Player Efficiency Rating from box score totals with pace adjustment, plus true shooting and per-36 lines.',
    fields: [
      { k: 'mp', l: 'Minutes played', t: 'number', v: 32, step: 1 },
      { k: 'fg', l: 'Field goals made', t: 'number', v: 8, step: 1 },
      { k: 'fga', l: 'Field goals attempted', t: 'number', v: 17, step: 1 },
      { k: 'tpm', l: 'Three pointers made', t: 'number', v: 2, step: 1 },
      { k: 'ft', l: 'Free throws made', t: 'number', v: 4, step: 1 },
      { k: 'fta', l: 'Free throws attempted', t: 'number', v: 5, step: 1 },
      { k: 'orb', l: 'Offensive rebounds', t: 'number', v: 1, step: 1 },
      { k: 'drb', l: 'Defensive rebounds', t: 'number', v: 5, step: 1 },
      { k: 'ast', l: 'Assists', t: 'number', v: 6, step: 1 },
      { k: 'stl', l: 'Steals', t: 'number', v: 1, step: 1 },
      { k: 'blk', l: 'Blocks', t: 'number', v: 0.5, step: 0.5 },
      { k: 'tov', l: 'Turnovers', t: 'number', v: 3, step: 1 },
      { k: 'pf', l: 'Personal fouls', t: 'number', v: 2, step: 1 },
      { k: 'pace', l: 'Team pace (poss/48)', t: 'number', v: 99, step: 0.1 }
    ],
    run: (vals) => {
      const mp = clamp(num(vals.mp, 0), 0, 60);
      const fg = clamp(num(vals.fg, 0), 0, 80);
      const fga = clamp(num(vals.fga, fg), 0, 100);
      const tpm = clamp(num(vals.tpm, 0), 0, fg);
      const ft = clamp(num(vals.ft, 0), 0, 60);
      const fta = clamp(num(vals.fta, ft), 0, 80);
      const orb = clamp(num(vals.orb, 0), 0, 30);
      const drb = clamp(num(vals.drb, 0), 0, 30);
      const ast = clamp(num(vals.ast, 0), 0, 40);
      const stl = clamp(num(vals.stl, 0), 0, 20);
      const blk = clamp(num(vals.blk, 0), 0, 20);
      const tov = clamp(num(vals.tov, 0), 0, 25);
      const pf = clamp(num(vals.pf, 0), 0, 6);
      const pace = clamp(num(vals.pace, 99), 60, 130);
      const pts = 2 * fg + tpm + ft;
      const trb = orb + drb;
      const out = [];
      out.push(head('PLAYER EFFICIENCY RATING'));
      out.push('Line: ' + fmt(mp, 0) + ' MIN, ' + fmt(pts, 0) + ' PTS, ' + fmt(trb, 0) + ' REB, ' + fmt(ast, 0) + ' AST, ' + fmt(stl, 0) + ' STL, ' + fmt(blk, 1) + ' BLK, ' + fmt(tov, 0) + ' TO');
      out.push(rule());
      if (mp <= 0) {
        out.push('PER needs minutes played. With zero minutes a per-minute rate cannot be computed.');
        out.push('Enter at least one minute to get a rating.');
        return out.join('\n');
      }
      const l = { mp: mp, fg: fg, fga: fga, tpm: tpm, ft: ft, fta: fta, orb: orb, drb: drb, ast: ast, stl: stl, blk: blk, tov: tov, pf: pf };
      const u = uperOf(l);
      const aPer = u * safeDiv(LG.pace, pace, 1);
      const per = aPer * 15 / lgUper;
      const ts = safeDiv(pts, 2 * (fga + 0.44 * fta), 0) * 100;
      const efg = safeDiv(fg + 0.5 * tpm, fga, 0) * 100;
      const per36 = (x) => safeDiv(x * 36, mp, 0);
      out.push('RESULT');
      out.push('  PER: ' + n2(per) + '   (league average is set to 15)');
      out.push('  Raw per-minute value: ' + fmt(u, 4) + ' per minute');
      out.push('  Pace adjustment: ' + n2(safeDiv(LG.pace, pace, 1)) + 'x (team pace ' + n1(pace) + ' vs league ' + n1(LG.pace) + ')');
      out.push('  Grade: ' + (per >= 27 ? 'MVP-calibre season' : per >= 22 ? 'All-NBA level' : per >= 18 ? 'above-average starter' : per >= 15 ? 'average starter' : per >= 12 ? 'rotation player' : per >= 9 ? 'bench level' : 'replacement level or below'));
      out.push(rule());
      out.push('SUPPORTING RATES');
      out.push('  True shooting:   ' + n1(ts) + '%   (league average sits near 57%)');
      out.push('  Effective FG:    ' + n1(efg) + '%');
      out.push('  Points per shot: ' + n2(safeDiv(pts, Math.max(fga + 0.44 * fta, 1), 0)));
      out.push('  Assist to turnover: ' + n2(safeDiv(ast, Math.max(tov, 1), 0)));
      out.push('  Free throw rate: ' + n2(safeDiv(fta, Math.max(fga, 1), 0)) + ' FTA per FGA');
      out.push('  Per 36: ' + fmt(per36(pts), 1) + ' PTS, ' + fmt(per36(trb), 1) + ' REB, ' + fmt(per36(ast), 1) + ' AST');
      out.push('  Rebound share of the line: ' + n1(safeDiv(trb, Math.max(pts + trb + ast, 1), 0) * 100) + '%');
      out.push(rule());
      out.push('COMPONENTS (weights applied before the per-minute divide)');
      out.push('  Scoring value:  ' + n2(2 * fg + tpm + ft * 0.5));
      out.push('  Playmaking:     ' + n2((2 / 3) * ast));
      out.push('  Possession cost:' + n2(-(tov * 1.12) - ((fga - fg) * 0.759 * 1.12)));
      out.push('  Extra possessions from steals and blocks: ' + n2(stl * 1.12 + blk * 0.759 * 1.12));
      out.push('  Foul cost:      ' + n2(-pf * ((LG.ftm / LG.pf) - 0.44 * (LG.fta / LG.pf) * (LG.pts / (LG.fga - LG.orb + LG.tov + 0.44 * LG.fta)))));
      out.push(rule());
      out.push('WHAT PER DOES AND DOES NOT SAY');
      out.push('  PER is a box-score rate: it rewards volume scoring, rebounds and');
      out.push('  steals and has no idea who guarded the other team best player.');
      out.push('  It also ignores role, shot difficulty and minutes context beyond');
      out.push('  the pace adjustment. Use it with on-off and defensive data.');
      out.push('  League constants here are a fixed modern reference, so numbers');
      out.push('  will differ slightly from a live database by season.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 24. Perler bead pattern                                           */
  /* ---------------------------------------------------------------- */
  const inTriangle = (px, py, ax, ay, bx, by, cx, cy) => {
    const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
    const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
    const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
    const neg = (d1 < 0) || (d2 < 0) || (d3 < 0);
    const pos = (d1 > 0) || (d2 > 0) || (d3 > 0);
    return !(neg && pos);
  };
  const BEAD_COLORS = ['Cherry red', 'Sunflower', 'Sky blue', 'Mint green', 'Lavender'];
  const BEAD_SYMS = ['#', 'O', '+', 'x', '@'];

  const beadAt = (design, x, y, colours) => {
    const r = Math.hypot(x, y);
    const th = Math.atan2(y, x);
    const pick = (i) => Math.min(i, colours);
    if (design === 'Heart') {
      const hx = x * 1.15, hy = y * 1.15 + 0.1;
      if (Math.pow(hx * hx + hy * hy - 0.72, 3) - hx * hx * hy * hy * hy <= 0) {
        if (Math.hypot(x + 0.35, y - 0.38) < 0.17) return pick(2);
        return 1;
      }
      return 0;
    }
    if (design === 'Star') {
      const R = 0.55 + 0.45 * Math.cos(5 * th);
      if (r <= Math.max(R, 0.12) * 0.95) {
        if (r < 0.2) return pick(2);
        return 1;
      }
      return 0;
    }
    if (design === 'Mushroom') {
      const cap = Math.pow(x / 0.85, 2) + Math.pow((y - 0.3) / 0.5, 2);
      if (cap <= 1 && y > 0.12) {
        if (Math.hypot(x, y - 0.52) < 0.14 || Math.hypot(x + 0.48, y - 0.3) < 0.11 || Math.hypot(x - 0.48, y - 0.3) < 0.11) return pick(2);
        return 1;
      }
      if (Math.abs(x) <= 0.26 && y <= 0.14 && y >= -0.95) return pick(3);
      return 0;
    }
    if (design === 'Smiley') {
      if (r <= 0.88) {
        if (Math.hypot(x + 0.28, y - 0.24) < 0.1 || Math.hypot(x - 0.28, y - 0.24) < 0.1) return pick(3);
        const mouthR = Math.hypot(x, y + 0.08);
        if (mouthR > 0.48 && mouthR < 0.62 && y < -0.02) return pick(3);
        return 1;
      }
      return 0;
    }
    if (design === 'Cat') {
      const head = r <= 0.8;
      const earL = inTriangle(x, y, -0.42, 0.5, -0.78, 1.0, -0.1, 0.72);
      const earR = inTriangle(x, y, 0.42, 0.5, 0.78, 1.0, 0.1, 0.72);
      if (head || earL || earR) {
        if (Math.hypot(x + 0.27, y - 0.1) < 0.09 || Math.hypot(x - 0.27, y - 0.1) < 0.09) return pick(3);
        if (Math.hypot(x, y + 0.22) < 0.07) return pick(2);
        if (Math.abs(y + 0.36) < 0.05 && Math.abs(x) < 0.18) return pick(2);
        return 1;
      }
      return 0;
    }
    if (design === 'Diamond') {
      const d = Math.abs(x) + Math.abs(y);
      if (d <= 0.95) return d <= 0.42 ? pick(2) : 1;
      return 0;
    }
    if (design === 'Arrow') {
      if (inTriangle(x, y, 0, 1, -0.58, 0.12, 0.58, 0.12)) return 1;
      if (Math.abs(x) <= 0.22 && y <= 0.16 && y >= -0.95) return 1;
      return 0;
    }
    if (design === 'Flower') {
      const R = 0.3 + 0.55 * Math.abs(Math.cos(3 * th));
      if (r <= R) {
        if (r < 0.24) return pick(colours >= 3 ? 3 : 2);
        return 1;
      }
      if (r <= R + 0.06 && r > R - 0.02) return pick(2);
      return 0;
    }
    return 0;
  };

  add({
    id: 'perler-bead-pattern-maker',
    group: 'Craft & Art',
    name: 'Perler Bead Pattern Maker',
    desc: 'Turns a built-in motif into an ASCII bead grid with per-colour bead counts, pegboard coverage and ironing notes.',
    fields: [
      { k: 'design', l: 'Motif', t: 'select', v: 'Heart', opts: ['Heart', 'Star', 'Mushroom', 'Smiley', 'Cat', 'Diamond', 'Arrow', 'Flower'] },
      { k: 'size', l: 'Grid width (beads)', t: 'number', v: 20, step: 1 },
      { k: 'colours', l: 'Colours to use', t: 'select', v: '3', opts: ['3', '4', '5'] },
      { k: 'board', l: 'Pegboard size', t: 'select', v: '29 x 29', opts: ['14 x 14', '29 x 29', '58 x 58'] }
    ],
    run: (vals) => {
      const design = String(vals.design || 'Heart');
      const n = clamp(Math.round(num(vals.size, 20)), 8, 40);
      const colours = clamp(Math.round(num(vals.colours, 3)), 3, 5);
      const board = String(vals.board || '29 x 29');
      const bw = parseInt(board.split('x')[0], 10) || 29;
      const grid = [];
      for (let r = 0; r < n; r += 1) {
        const row = [];
        for (let c = 0; c < n; c += 1) {
          const x = (c - (n - 1) / 2) / (n / 2);
          const y = ((n - 1) / 2 - r) / (n / 2);
          row.push(clamp(beadAt(design, x, y, colours), 0, colours));
        }
        grid.push(row);
      }
      if (colours >= 3) {
        const base = grid.map((row) => row.slice());
        for (let r = 0; r < n; r += 1) {
          for (let c = 0; c < n; c += 1) {
            if (base[r][c] === 0 || base[r][c] === 3) continue;
            const edge = (r === 0 || base[r - 1][c] === 0) || (r === n - 1 || base[r + 1][c] === 0) || (c === 0 || base[r][c - 1] === 0) || (c === n - 1 || base[r][c + 1] === 0);
            if (edge) grid[r][c] = 3;
          }
        }
      }
      const counts = {};
      grid.forEach((row) => row.forEach((v) => { if (v > 0) counts[v] = (counts[v] || 0) + 1; }));
      const usedIdx = Object.keys(counts).map(Number).sort((a, b) => a - b);
      const total = usedIdx.reduce((sum, k) => sum + counts[k], 0);
      const out = [];
      out.push(head('PERLER BEAD PATTERN - ' + design.toUpperCase()));
      out.push('Grid: ' + n + ' x ' + n + ' beads   Colours: ' + colours + '   Pegboard: ' + board);
      out.push('Legend: ' + usedIdx.map((i) => BEAD_SYMS[i - 1] + ' = ' + BEAD_COLORS[i - 1]).join('   ') + '   . = empty peg');
      out.push(rule());
      out.push('PATTERN');
      out.push('    ' + Array.from({ length: n }, (x, i) => (i % 10)).join(''));
      grid.forEach((row, i) => {
        out.push('  ' + pad(i, 2) + ' ' + row.map((v) => (v > 0 ? BEAD_SYMS[v - 1] : '.')).join(''));
      });
      out.push(rule());
      out.push('BEAD COUNT');
      usedIdx.forEach((i) => {
        const c = counts[i] || 0;
        out.push('  ' + BEAD_SYMS[i - 1] + ' ' + (BEAD_COLORS[i - 1] + '              ').slice(0, 14) + fmt(c, 0).padStart(4, ' ') + ' beads   ' + n1(safeDiv(c, Math.max(total, 1), 0) * 100) + '%');
      });
      out.push('  ' + 'Total'.padEnd(16) + fmt(total, 0).padStart(4, ' ') + ' beads out of ' + (n * n) + ' pegs (' + n1(safeDiv(total, n * n, 0) * 100) + '% fill)');
      out.push('  Buy with 10% spares: ' + fmt(Math.ceil(total * 1.1), 0) + ' beads total');
      out.push(rule());
      out.push('BUILD NOTES');
      const boards = Math.ceil(n / bw) * Math.ceil(n / bw);
      out.push('  Pegboards needed: ' + boards + ' of ' + bw + ' x ' + bw);
      out.push('  Board coverage: ' + n1(safeDiv(n * n, bw * bw, 0) * 100) + '% of one board area');
      out.push('  Outer ring of the grid is ' + (grid[0].filter((v) => v > 0).length + grid[n - 1].filter((v) => v > 0).length > 0 ? 'used' : 'empty') + ', so a border is optional.');
      out.push('  Work one colour at a time, left to right, and tick off rows as');
      out.push('  you go; recounting is the main time sink in bead crafts.');
      out.push('  Iron on medium heat with baking paper, 10-15 seconds per side,');
      out.push('  until the holes just close. Let it cool flat under a book.');
      out.push('  Keep finished pieces out of direct sun and away from heat.');
      out.push(rule());
      out.push('  The motif is generated geometrically from the shape equations, so');
      out.push('  the counts are exact for the grid size chosen. Smaller grids lose');
      out.push('  detail fastest around the eyes and outline.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 25. Fake address                                                  */
  /* ---------------------------------------------------------------- */
  const ADDR_DATA = {
    'United States': {
      regions: ['CA', 'TX', 'NY', 'FL', 'IL', 'WA', 'CO', 'MA', 'OR', 'AZ'],
      cities: ['Fairhaven', 'Cedar Point', 'Ridgeway', 'Stonebridge', 'Millbrook', 'Northfield'],
      streets: ['Larkspur Hollow', 'Cobalt Crescent', 'Willow Bend', 'Juniper Row', 'Maple Crossing', 'Quarry Lane'],
      postal: () => pad(rnd(10000, 99999), 5),
      phone: () => '(' + pickOne(['212', '415', '312', '617', '702', '305']) + ') 555-01' + pad(rnd(0, 99)),
      line2: (r, c) => c + ', ' + r + ' ',
      note: 'ZIP codes and 555-01xx numbers are sample ranges'
    },
    'United Kingdom': {
      regions: ['Greater London', 'West Yorkshire', 'Devon', 'Fife', 'Gwynedd', 'Somerset'],
      cities: ['Ashcombe', 'Brentwold', 'Harrowgate', 'Marlowe', 'Penrose', 'Eastvale'],
      streets: ['Fenwick Row', 'Bramble Walk', 'Kingsway Mews', 'Hollow Lane', 'Abbotts Rise', 'Chandlers Close'],
      postal: () => 'AB' + rnd(1, 9) + ' ' + rnd(1, 9) + 'XY',
      phone: () => '01632 960' + pad(rnd(100, 999), 3),
      line2: (r, c) => c + ', ' + r + ' ',
      note: '01632 960xxx is the Ofcom drama range'
    },
    Canada: {
      regions: ['ON', 'BC', 'AB', 'QC', 'NS', 'MB'],
      cities: ['Alder Bay', 'Brookmere', 'Cardinal', 'Dunmore', 'Fernhill', 'Glacier Point'],
      streets: ['Aspen Trail', 'Birchwood Court', 'Ravine Road', 'Summit Crescent', 'Harbour Lane', 'Prairie Way'],
      postal: () => 'K' + rnd(1, 9) + 'A ' + rnd(1, 9) + 'B' + rnd(1, 9),
      phone: () => '(' + pickOne(['416', '604', '514', '403']) + ') 555-01' + pad(rnd(0, 99)),
      line2: (r, c) => c + ', ' + r + '  ',
      note: '555-01xx numbers are reserved for fiction'
    },
    Australia: {
      regions: ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS'],
      cities: ['Warramba', 'Ellerslie', 'Kurrajong Flats', 'Marla Bay', 'Bindarra', 'Stonehaven'],
      streets: ['Paperbark Lane', 'Wattle Grove', 'Sugarloaf Road', 'Bottlebrush Way', 'Ironbark Rise', 'Coral Circuit'],
      postal: () => pad(rnd(200, 7999), 4),
      phone: () => '0491 570 ' + pad(rnd(100, 999), 3),
      line2: (r, c) => c + ' ' + r + ' ',
      note: '0491 570 xxx is a reserved drama range'
    },
    Germany: {
      regions: ['BY', 'NW', 'BW', 'HE', 'SN', 'HH'],
      cities: ['Lindenau', 'Rosenthal', 'Birkenfeld', 'Hohenau', 'Westerbach', 'Steinfurt'],
      streets: ['Ahornweg', 'Lindenstrasse', 'Feldgasse', 'Birkenallee', 'Muehlenweg', 'Rosenplatz'],
      postal: () => pad(rnd(10000, 99999), 5),
      phone: () => '030 23125' + pad(rnd(10, 99)),
      line2: (r, c) => r + '-Dorf ' + c + ' ',
      note: 'sample postcodes and the Berlin fiction block'
    },
    France: {
      regions: ['Ile-de-France', 'Occitanie', 'Bretagne', 'Normandie', 'Auvergne', 'Provence'],
      cities: ['Villeneuve-les-Pins', 'Saint-Aubin', 'Montereau', 'Beaulieu', 'La Chapelle', 'Rochefort'],
      streets: ['rue des Lilas', 'avenue du Parc', 'chemin des Vignes', 'place du Marche', 'allee des Chenes', 'quai des Brumes'],
      postal: () => pad(rnd(10000, 95999), 5),
      phone: () => '01 99 00 ' + pad(rnd(10, 99)) + ' ' + pad(rnd(10, 99)),
      line2: (r, c) => c + ', ' + r + ' ',
      note: '01 99 00 xx xx is a reserved fiction block'
    },
    Japan: {
      regions: ['Tokyo', 'Osaka', 'Kyoto', 'Hokkaido', 'Fukuoka', 'Nara'],
      cities: ['Sakuragaoka', 'Hinode', 'Midorigaoka', 'Asahikawa-minami', 'Kogane', 'Shiomi'],
      streets: ['1-2-3 Aobadai', '4-5-6 Momijizaka', '2-8-1 Hanamizuki', '3-1-9 Tsukimidai', '5-4-2 Kazehara', '1-7-4 Yamanote'],
      postal: () => pad(rnd(100, 999), 3) + '-' + pad(rnd(1000, 9999), 4),
      phone: () => '090-0000-' + pad(rnd(1000, 9999)),
      line2: (r, c) => c + ', ' + r,
      note: '090-0000-xxxx is a sample format, not an allocated block'
    },
    India: {
      regions: ['Rajasthan', 'Maharashtra', 'Kerala', 'Punjab', 'Gujarat', 'Odisha'],
      cities: ['Bhainsrorgarh', 'Nandgaon', 'Kolavai', 'Sundarpur', 'Ratanpura', 'Devgarh'],
      streets: ['Lane 4, Vasant Vihar', 'Sector 12, Palm Enclave', 'Gali 7, Moti Bagh', 'Block C, Sunrise Park', 'Road 3, Green Meadows', 'Chowk 2, Old Market'],
      postal: () => pad(rnd(110000, 899999), 6),
      phone: () => '+91 90000 ' + pad(rnd(10000, 99999), 5),
      line2: (r, c) => c + ', ' + r + ' ',
      note: 'format-only test data; India has no reserved fiction number block'
    }
  };
  const FIRST_NAMES = ['Asha', 'Rohan', 'Meera', 'Kabir', 'Nina', 'Tom', 'Sofia', 'Liam', 'Ada', 'Jonas', 'Priya', 'Omar', 'Elena', 'Noah', 'Yuki', 'Zara'];
  const LAST_NAMES = ['Verma', 'Sharma', 'Patel', 'Iyer', 'Bennett', 'Keller', 'Moreau', 'Sato', 'Novak', 'Duarte', 'Hansen', 'Ali', 'Costa', 'Reed', 'Larsen', 'Mehta'];

  add({
    id: 'random-fake-address-generator',
    group: 'Randomness',
    name: 'Random Fake Address Generator',
    desc: 'Produces clearly fictional, test-only address records for eight countries in text, JSON or CSV, with optional mock names and phone numbers.',
    fields: [
      { k: 'country', l: 'Country', t: 'select', v: 'United States', opts: ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Japan', 'India'] },
      { k: 'count', l: 'How many records', t: 'number', v: 3, step: 1 },
      { k: 'names', l: 'Include names', t: 'select', v: 'Yes', opts: ['Yes', 'No'] },
      { k: 'phone', l: 'Include phone', t: 'select', v: 'Yes', opts: ['Yes', 'No'] },
      { k: 'format', l: 'Output format', t: 'select', v: 'Text', opts: ['Text', 'JSON', 'CSV'] }
    ],
    run: (vals) => {
      const country = String(vals.country || 'United States');
      const data = ADDR_DATA[country] || ADDR_DATA['United States'];
      const count = clamp(Math.round(num(vals.count, 3)), 1, 25);
      const withNames = String(vals.names || 'Yes') === 'Yes';
      const withPhone = String(vals.phone || 'Yes') === 'Yes';
      const format = String(vals.format || 'Text');
      const recs = [];
      for (let i = 0; i < count; i += 1) {
        const first = pickOne(FIRST_NAMES);
        const last = pickOne(LAST_NAMES);
        const region = pickOne(data.regions);
        const city = pickOne(data.cities);
        const street = pickOne(data.streets);
        recs.push({
          name: first + ' ' + last,
          line1: rnd(1, 999) + ' ' + street,
          line2: data.line2(region, city),
          country: country,
          postal: data.postal(),
          phone: withPhone ? data.phone() : ''
        });
      }
      const out = [];
      out.push(head('FAKE ADDRESS RECORDS - TEST DATA ONLY'));
      out.push('Country: ' + country + '   Records: ' + count + '   Format: ' + format);
      out.push('These are invented records for mock datasets, form testing and');
      out.push('demos. They are not real addresses and will not reach a person.');
      out.push('Note for this country: ' + data.note + '.');
      out.push(rule());
      if (format === 'JSON') {
        const arr = recs.map((r) => {
          const o = {};
          if (withNames) o.fullName = r.name;
          o.addressLine1 = r.line1;
          o.cityRegion = r.line2.trim().replace(/,$/, '');
          o.country = r.country;
          o.postalCode = r.postal;
          if (withPhone) o.phone = r.phone;
          return o;
        });
        out.push(JSON.stringify(arr, null, 2));
      } else if (format === 'CSV') {
        const cols = [];
        if (withNames) cols.push('full_name');
        cols.push('address_line_1', 'city_region', 'country', 'postal_code');
        if (withPhone) cols.push('phone');
        out.push(cols.join(','));
        recs.forEach((r) => {
          const row = [];
          if (withNames) row.push('"' + r.name + '"');
          row.push('"' + r.line1 + '"', '"' + r.line2.trim().replace(/,$/, '') + '"', '"' + r.country + '"', '"' + r.postal + '"');
          if (withPhone) row.push('"' + r.phone + '"');
          out.push(row.join(','));
        });
      } else {
        recs.forEach((r, i) => {
          out.push('Record ' + pad(i + 1));
          if (withNames) out.push('  ' + r.name);
          out.push('  ' + r.line1);
          out.push('  ' + r.line2.trim());
          out.push('  ' + r.country + ' ' + r.postal);
          if (withPhone) out.push('  Phone: ' + r.phone);
          out.push('');
        });
      }
      out.push(rule());
      out.push('USING THIS SAFELY');
      out.push('  Keep generated records clearly labelled as test data in your');
      out.push('  fixtures, and do not merge them into a production contact list.');
      out.push('  Phone numbers use reserved fiction blocks where they exist; the');
      out.push('  India and Japan examples are format samples only.');
      out.push('  For load tests, seed from these patterns rather than copying a');
      out.push('  real dataset, which avoids carrying personal data around.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 26. IMEI                                                          */
  /* ---------------------------------------------------------------- */
  const luhnCheckDigit = (digits) => {
    const base = String(digits);
    for (let d = 0; d <= 9; d += 1) {
      if (luhnValid(base + String(d))) return d;
    }
    return 0;
  };
  const luhnValid = (digits) => {
    const s = String(digits);
    let sum = 0;
    for (let i = 0; i < s.length; i += 1) {
      const posFromRight = s.length - i;
      let d = s.charCodeAt(i) - 48;
      if (posFromRight % 2 === 0) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
    }
    return sum % 10 === 0;
  };
  const IMEI_BRANDS = {
    'Any / test lab': null,
    'Apple-style (35)': '35',
    'Samsung-style (35)': '35',
    'Nokia-style (35)': '35',
    'Generic test (49)': '49'
  };

  add({
    id: 'random-imei-generator',
    group: 'Randomness',
    name: 'Random IMEI Generator',
    desc: 'Generates test-only 15-digit IMEI mock values with a real Luhn check digit and a breakdown of each field.',
    fields: [
      { k: 'count', l: 'How many IMEIs', t: 'number', v: 5, step: 1 },
      { k: 'brand', l: 'Prefix profile', t: 'select', v: 'Any / test lab', opts: ['Any / test lab', 'Apple-style (35)', 'Samsung-style (35)', 'Nokia-style (35)', 'Generic test (49)'] },
      { k: 'validate', l: 'IMEI to validate (optional)', t: 'text', v: '490154203237518' }
    ],
    run: (vals) => {
      const count = clamp(Math.round(num(vals.count, 5)), 1, 50);
      const brand = String(vals.brand || 'Any / test lab');
      const pre = IMEI_BRANDS[brand];
      const list = [];
      for (let i = 0; i < count; i += 1) {
        let tac = '';
        if (pre) tac = pre;
        else tac = pickOne(['35', '35', '86', '01', '99']);
        while (tac.length < 8) tac += String(rnd(0, 9));
        tac = tac.slice(0, 8);
        let serial = '';
        while (serial.length < 6) serial += String(rnd(0, 9));
        const base = tac + serial;
        const check = luhnCheckDigit(base);
        const imei = base + String(check);
        list.push({ tac: tac, rbi: tac.slice(0, 2), alloc: tac.slice(2), serial: serial, check: check, imei: imei, ok: luhnValid(imei) });
      }
      const out = [];
      out.push(head('RANDOM IMEI - TEST DATA ONLY'));
      out.push('Profile: ' + brand + '   Count: ' + count);
      out.push('Every value below is a mock identifier for software testing.');
      out.push('It is not tied to a real device and does not identify hardware.');
      out.push(rule());
      list.forEach((x, i) => {
        out.push('  ' + pad(i + 1) + '. ' + x.imei + '   Luhn: ' + (x.ok ? 'valid' : 'invalid'));
        out.push('      TAC ' + x.tac + ' | reporting body ' + x.rbi + ' | allocation ' + x.alloc + ' | serial ' + x.serial + ' | check ' + x.check);
      });
      out.push(rule());
      out.push('STRUCTURE OF A 15-DIGIT IMEI');
      out.push('  Digits 1-2:  reporting body identifier (type approval group)');
      out.push('  Digits 1-8:  TAC, the type allocation code for the model');
      out.push('  Digits 9-14: serial number');
      out.push('  Digit 15:    Luhn check digit');
      out.push('  Older phones used 14 digits plus a check digit only on request.');
      out.push(rule());
      out.push('LUHN CHECK');
      out.push('  From the right, double every second digit and subtract 9 when the');
      out.push('  result is over 9, then add everything. A valid IMEI totals a');
      out.push('  multiple of 10, which is exactly how the last digit was derived.');
      const sample = list[0];
      out.push('  Example ' + sample.imei + ': sum of the weighted digits plus the');
      out.push('  check digit is divisible by 10, so the string passes.');
      out.push(rule());
      const vRaw = String(vals.validate || '').replace(/\D/g, '');
      out.push('VALIDATE YOUR OWN');
      if (vRaw.length === 15 || vRaw.length === 14) {
        const ok = luhnValid(vRaw);
        out.push('  ' + vRaw + ' has ' + vRaw.length + ' digits and a ' + (ok ? 'VALID' : 'INVALID') + ' Luhn checksum.');
        out.push('  ' + (ok ? 'Structurally consistent, though only a real database can confirm the TAC.' : 'One digit is likely mistyped; the weighted sum is not a multiple of 10.'));
      } else {
        out.push('  Enter 14 or 15 digits to check its Luhn checksum.');
      }
      out.push(rule());
      out.push('  Do not use generated IMEIs to register, spoof or clone devices.');
      out.push('  Changing a device identity is illegal in most countries and breaks');
      out.push('  network integrity rules. Use these only in test harnesses and');
      out.push('  sample payloads.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 27. IP address generator                                          */
  /* ---------------------------------------------------------------- */
  const ipv4 = (a, b, c, d) => a + '.' + b + '.' + c + '.' + d;
  const compressIpv6 = (groups) => {
    const g = groups.map((x) => {
      const t = String(x).replace(/^0+/, '');
      return t === '' ? '0' : t;
    });
    let best = -1, bestLen = 0, cur = -1, curLen = 0;
    for (let i = 0; i < 8; i += 1) {
      if (g[i] === '0') {
        if (cur < 0) { cur = i; curLen = 0; }
        curLen += 1;
        if (curLen > bestLen) { best = cur; bestLen = curLen; }
      } else {
        cur = -1; curLen = 0;
      }
    }
    if (bestLen < 2) return g.join(':');
    const left = g.slice(0, best).join(':');
    const right = g.slice(best + bestLen).join(':');
    return left + '::' + right;
  };

  add({
    id: 'random-ip-address-generator',
    group: 'Randomness',
    name: 'Random IP Address Generator',
    desc: 'Creates valid IPv4 or IPv6 addresses inside documented, private or test scopes, with compression and CIDR notes.',
    fields: [
      { k: 'version', l: 'Address family', t: 'select', v: 'IPv4', opts: ['IPv4', 'IPv6'] },
      { k: 'scope', l: 'Scope', t: 'select', v: 'Documentation / test', opts: ['Documentation / test', 'Private', 'Loopback / link-local', 'Global unicast'] },
      { k: 'count', l: 'How many addresses', t: 'number', v: 6, step: 1 },
      { k: 'compress', l: 'IPv6 style', t: 'select', v: 'Compressed', opts: ['Compressed', 'Full'] }
    ],
    run: (vals) => {
      const version = String(vals.version || 'IPv4');
      const scope = String(vals.scope || 'Documentation / test');
      const count = clamp(Math.round(num(vals.count, 6)), 1, 40);
      const compress = String(vals.compress || 'Compressed') === 'Compressed';
      const list = [];
      for (let i = 0; i < count; i += 1) {
        if (version === 'IPv4') {
          if (scope === 'Private') {
            const which = rnd(1, 3);
            if (which === 1) list.push(ipv4(10, rnd(0, 255), rnd(0, 255), rnd(1, 254)));
            else if (which === 2) list.push(ipv4(172, rnd(16, 31), rnd(0, 255), rnd(1, 254)));
            else list.push(ipv4(192, 168, rnd(0, 255), rnd(1, 254)));
          } else if (scope === 'Loopback / link-local') {
            if (rnd(0, 1)) list.push(ipv4(127, 0, 0, rnd(1, 254)));
            else list.push(ipv4(169, 254, rnd(0, 255), rnd(1, 254)));
          } else if (scope === 'Global unicast') {
            list.push(ipv4(pickOne([3, 8, 23, 34, 45, 52, 61, 66, 81, 92, 103, 118, 124, 136, 151, 167, 176, 185, 193, 202, 211, 218]), rnd(0, 255), rnd(0, 255), rnd(1, 254)));
          } else {
            list.push(pickOne(['192.0.2.', '198.51.100.', '203.0.113.']) + rnd(1, 254));
          }
        } else {
          const groups = [];
          if (scope === 'Private') {
            groups.push('fd');
            groups.push(hex4(rnd(0, 0xFFFF)));
            for (let g = 2; g < 8; g += 1) groups.push(hex4(rnd(0, 0xFFFF)));
          } else if (scope === 'Loopback / link-local') {
            if (rnd(0, 4) > 0) {
              groups.push('fe80', '0000', '0000', '0000');
              for (let g = 4; g < 8; g += 1) groups.push(hex4(rnd(0, 0xFFFF)));
            } else {
              groups.push('0000', '0000', '0000', '0000', '0000', '0000', '0000', '0001');
            }
          } else if (scope === 'Global unicast') {
            groups.push(hex4(rnd(0x2000, 0x3FFF)));
            for (let g = 1; g < 8; g += 1) groups.push(hex4(rnd(0, 0xFFFF)));
          } else {
            groups.push('2001', '0db8');
            for (let g = 2; g < 8; g += 1) groups.push(hex4(rnd(0, 0xFFFF)));
          }
          const full = groups.join(':');
          list.push(compress ? compressIpv6(groups) : full);
        }
      }
      const out = [];
      out.push(head('RANDOM IP ADDRESSES'));
      out.push('Family: ' + version + '   Scope: ' + scope + '   Count: ' + count);
      out.push(rule());
      out.push('GENERATED');
      list.forEach((ip, i) => out.push('  ' + pad(i + 1) + '. ' + ip));
      out.push(rule());
      out.push('WHAT THIS SCOPE MEANS');
      if (version === 'IPv4') {
        if (scope === 'Documentation / test') {
          out.push('  192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24 are reserved');
          out.push('  for documentation by RFC 5737. They route nowhere, which makes');
          out.push('  them the safest choice for examples, screenshots and fixtures.');
        } else if (scope === 'Private') {
          out.push('  RFC 1918 space: 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16.');
          out.push('  Usable inside a LAN or lab, never routable on the public internet.');
        } else if (scope === 'Loopback / link-local') {
          out.push('  127.0.0.0/8 is the loopback block and 169.254.0.0/16 is the');
          out.push('  link-local block a device uses when DHCP fails.');
        } else {
          out.push('  A global unicast address from the public space. This is only a');
          out.push('  sample value: it is not checked for allocation and it will not');
          out.push('  be reachable or yours to use.');
        }
      } else {
        if (scope === 'Documentation / test') {
          out.push('  2001:db8::/32 is the IPv6 documentation prefix (RFC 3849).');
          out.push('  Use it in examples and tests; it is never routed publicly.');
        } else if (scope === 'Private') {
          out.push('  fd00::/8 is the unique local address range, the IPv6');
          out.push('  equivalent of private space.');
        } else if (scope === 'Loopback / link-local') {
          out.push('  fe80::/10 is link-local, and ::1 is loopback. Link-local');
          out.push('  addresses need a zone index such as %eth0 when used.');
        } else {
          out.push('  2000::/3 is the global unicast range. Addresses are samples,');
          out.push('  not allocated to you and not routable as written.');
        }
      }
      out.push(rule());
      out.push('FORMAT NOTES');
      if (version === 'IPv6') {
        out.push('  An IPv6 address is eight groups of four hex digits.');
        out.push('  Compressed form replaces the longest run of zero groups with ::');
        out.push('  and drops leading zeros inside a group. Only one :: per address.');
        out.push('  Example: 2001:0db8:0000:0000:0000:0000:0000:0001 becomes 2001:db8::1.');
        out.push('  A /64 subnet is the normal size for a single network.');
      } else {
        out.push('  Four octets, 0-255 each, so 32 bits total. The mask decides the');
        out.push('  network: /24 means the first three octets identify the subnet.');
        out.push('  A /24 holds 254 usable hosts after network and broadcast.');
      }
      out.push('  These are generated samples, not a list of available hosts.');
      return out.join('\n');
    }
  });
  function hex4(v) {
    const h = Math.max(0, Math.min(0xFFFF, Math.round(num(v, 0)))).toString(16);
    return h.length < 4 ? '0'.repeat(4 - h.length) + h : h;
  }

  /* ---------------------------------------------------------------- */
  /* 28. Random movie picker                                           */
  /* ---------------------------------------------------------------- */
  const MOVIES = [
    { t: 'The Godfather', y: 1972, g: 'Crime', m: 'Dark', h: 'a family business story where every favour has a price' },
    { t: 'Jaws', y: 1975, g: 'Thriller', m: 'Dark', h: 'the original reason a beach can feel like a threat' },
    { t: 'Star Wars', y: 1977, g: 'Sci-Fi', m: 'Fun', h: 'farm boy, used spaceship, galaxy-sized stakes' },
    { t: 'Alien', y: 1979, g: 'Horror', m: 'Dark', h: 'a locked-door monster film with perfect production design' },
    { t: 'Apocalypse Now', y: 1979, g: 'Drama', m: 'Dark', h: 'a river trip that becomes a descent' },
    { t: 'Back to the Future', y: 1985, g: 'Sci-Fi', m: 'Fun', h: 'the cleanest time-travel plot ever built' },
    { t: 'Die Hard', y: 1988, g: 'Action', m: 'Fun', h: 'one building, one barefoot hero, endless escalation' },
    { t: 'When Harry Met Sally', y: 1989, g: 'Romance', m: 'Light', h: 'talky romance with jokes that still land' },
    { t: 'Goodfellas', y: 1990, g: 'Crime', m: 'Dark', h: 'the fastest three hours in cinema' },
    { t: 'Groundhog Day', y: 1993, g: 'Comedy', m: 'Light', h: 'a time loop used as a personality test' },
    { t: 'Jurassic Park', y: 1993, g: 'Sci-Fi', m: 'Fun', h: 'practical effects that still beat most CGI' },
    { t: 'The Shawshank Redemption', y: 1994, g: 'Drama', m: 'Thought-provoking', h: 'patience as a survival strategy' },
    { t: 'Pulp Fiction', y: 1994, g: 'Crime', m: 'Dark', h: 'structure as a punchline' },
    { t: 'The Lion King', y: 1994, g: 'Animation', m: 'Light', h: 'Shakespeare with better songs' },
    { t: 'Toy Story', y: 1995, g: 'Animation', m: 'Light', h: 'the film that made animated features inevitable' },
    { t: 'Fargo', y: 1996, g: 'Crime', m: 'Dark', h: 'snow, manners and a woodchipper' },
    { t: 'Titanic', y: 1997, g: 'Romance', m: 'Dark', h: 'a disaster film wearing a romance costume' },
    { t: 'The Matrix', y: 1999, g: 'Sci-Fi', m: 'Thought-provoking', h: 'a philosophy lecture with bullet time' },
    { t: 'Gladiator', y: 2000, g: 'Action', m: 'Dark', h: 'revenge with a proper sense of scale' },
    { t: 'Amelie', y: 2001, g: 'Romance', m: 'Light', h: 'a Paris where small kindnesses compound' },
    { t: 'Spirited Away', y: 2001, g: 'Animation', m: 'Thought-provoking', h: 'a bathhouse of spirits and a brave child' },
    { t: 'City of God', y: 2002, g: 'Crime', m: 'Dark', h: 'a coming-of-age story with a body count' },
    { t: 'Finding Nemo', y: 2003, g: 'Animation', m: 'Light', h: 'a father learning to loosen his grip' },
    { t: 'Eternal Sunshine of the Spotless Mind', y: 2004, g: 'Romance', m: 'Thought-provoking', h: 'a breakup told from the inside' },
    { t: 'Pride and Prejudice', y: 2005, g: 'Romance', m: 'Light', h: 'long looks, sharp dialogue, excellent coats' },
    { t: 'Pan Labyrinth', y: 2006, g: 'Drama', m: 'Dark', h: 'a fairy tale that refuses to comfort' },
    { t: 'The Dark Knight', y: 2008, g: 'Action', m: 'Dark', h: 'a crime epic disguised as a superhero film' },
    { t: 'Up', y: 2009, g: 'Animation', m: 'Light', h: 'the first ten minutes are a complete short film' },
    { t: 'Inception', y: 2010, g: 'Sci-Fi', m: 'Thought-provoking', h: 'a heist movie with nested deadlines' },
    { t: 'The Social Network', y: 2010, g: 'Drama', m: 'Dark', h: 'the founding story as a series of depositions' },
    { t: 'Drive', y: 2011, g: 'Crime', m: 'Dark', h: 'minimal dialogue, maximal tension' },
    { t: 'The Grand Budapest Hotel', y: 2014, g: 'Comedy', m: 'Light', h: 'symmetry, pastry and a vanished world' },
    { t: 'Whiplash', y: 2014, g: 'Drama', m: 'Dark', h: 'ambition as a contact sport' },
    { t: 'Interstellar', y: 2014, g: 'Sci-Fi', m: 'Thought-provoking', h: 'time dilation with a parental ache' },
    { t: 'Mad Max: Fury Road', y: 2015, g: 'Action', m: 'Fun', h: 'one long chase with actual stunts' },
    { t: 'Arrival', y: 2016, g: 'Sci-Fi', m: 'Thought-provoking', h: 'first contact solved by linguistics' },
    { t: 'La La Land', y: 2016, g: 'Romance', m: 'Light', h: 'a musical about the cost of the dream' },
    { t: 'Get Out', y: 2017, g: 'Horror', m: 'Dark', h: 'social discomfort sharpened into horror' },
    { t: 'Paddington 2', y: 2017, g: 'Comedy', m: 'Light', h: 'unreasonably good, genuinely kind' },
    { t: 'Coco', y: 2017, g: 'Animation', m: 'Light', h: 'family memory with a guitar' },
    { t: 'Spider-Man: Into the Spider-Verse', y: 2018, g: 'Animation', m: 'Fun', h: 'animation that moves like a comic page' },
    { t: 'Parasite', y: 2019, g: 'Thriller', m: 'Dark', h: 'a house that turns into a machine' },
    { t: 'Knives Out', y: 2019, g: 'Crime', m: 'Fun', h: 'a whodunit with excellent manners and knives' },
    { t: 'Dune', y: 2021, g: 'Sci-Fi', m: 'Dark', h: 'desert scale and a slow-burn prophecy' },
    { t: 'Top Gun: Maverick', y: 2022, g: 'Action', m: 'Fun', h: 'practical flight photography and a real ending' },
    { t: 'Everything Everywhere All at Once', y: 2022, g: 'Sci-Fi', m: 'Fun', h: 'chaos that resolves into a family argument' },
    { t: 'Oppenheimer', y: 2023, g: 'Drama', m: 'Thought-provoking', h: 'a committee room drama about consequences' }
  ];

  add({
    id: 'random-movie-picker',
    group: 'Randomness',
    name: 'Random Movie Picker',
    desc: 'Picks from a curated film list by genre, decade and mood, with a one-line reason for each suggestion.',
    fields: [
      { k: 'genre', l: 'Genre', t: 'select', v: 'Any', opts: ['Any', 'Drama', 'Comedy', 'Action', 'Sci-Fi', 'Thriller', 'Romance', 'Animation', 'Crime', 'Horror'] },
      { k: 'decade', l: 'Era', t: 'select', v: 'Any', opts: ['Any', 'Before 1980', '1980s', '1990s', '2000s', '2010s', '2020s'] },
      { k: 'mood', l: 'Mood', t: 'select', v: 'Any', opts: ['Any', 'Light', 'Dark', 'Thought-provoking', 'Fun'] },
      { k: 'count', l: 'How many picks', t: 'number', v: 3, step: 1 }
    ],
    run: (vals) => {
      const genre = String(vals.genre || 'Any');
      const decade = String(vals.decade || 'Any');
      const mood = String(vals.mood || 'Any');
      const count = clamp(Math.round(num(vals.count, 3)), 1, 8);
      const inDecade = (y) => {
        if (decade === 'Any') return true;
        if (decade === 'Before 1980') return y < 1980;
        const d = parseInt(decade, 10);
        return y >= d && y <= d + 9;
      };
      let pool = MOVIES.filter((m) => (genre === 'Any' || m.g === genre) && (mood === 'Any' || m.m === mood) && inDecade(m.y));
      let note = '';
      if (!pool.length) {
        pool = MOVIES.filter((m) => genre === 'Any' || m.g === genre);
        note = 'No film matched all three filters, so the genre filter alone was used.';
      }
      if (!pool.length) {
        pool = MOVIES.slice();
        note = 'That genre is not in the curated list, so the full list was used.';
      }
      const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
      const out = [];
      out.push(head('MOVIE NIGHT PICK'));
      out.push('Filters: genre ' + genre + ' | era ' + decade + ' | mood ' + mood);
      out.push('Matched ' + pool.length + ' films in the curated list.');
      if (note) out.push(note);
      out.push(rule());
      picked.forEach((m, i) => {
        out.push('  ' + pad(i + 1) + '. ' + m.t + ' (' + m.y + ')');
        out.push('      ' + m.g + ' | ' + m.m + ' | ' + m.h);
      });
      out.push(rule());
      out.push('HOW TO ACTUALLY CHOOSE');
      out.push('  Watch the first pick. If the trailer-level premise does not land');
      out.push('  in ten minutes, switch to the runner-up and do not feel bad.');
      out.push('  Set a hard start time: indecision costs more evening than a bad film.');
      out.push('  Subtitles on, phone in another room.');
      out.push(rule());
      out.push('Runner-up pool: ' + pool.slice(0, 5).map((m) => m.t).join('; ') + '.');
      out.push('  This is a hand-picked list of well-known films, not a rating feed.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 29. Random number picker                                          */
  /* ---------------------------------------------------------------- */
  add({
    id: 'random-number-picker',
    group: 'Randomness',
    name: 'Random Number Picker',
    desc: 'Draws numbers from your own list, with optional repeats, sorting and a record of what is left.',
    fields: [
      { k: 'numbers', l: 'Your numbers (comma or line separated)', t: 'textarea', v: '3, 7, 11, 19, 23, 42, 88, 105, 144, 256', rows: 3 },
      { k: 'count', l: 'How many to draw', t: 'number', v: 3, step: 1 },
      { k: 'repeat', l: 'Allow repeats', t: 'select', v: 'No', opts: ['No', 'Yes'] },
      { k: 'sort', l: 'Sort the result', t: 'select', v: 'No', opts: ['No', 'Ascending', 'Descending'] }
    ],
    run: (vals) => {
      const nums = numList(vals.numbers);
      const count = clamp(Math.round(num(vals.count, 3)), 1, 100);
      const repeat = String(vals.repeat || 'No') === 'Yes';
      const sortMode = String(vals.sort || 'No');
      const pool = nums.length ? nums : Array.from({ length: 49 }, (x, i) => i + 1);
      const source = nums.length ? 'your list (' + pool.length + ' values)' : 'fallback 1-49 (your list was empty)';
      const picks = [];
      if (repeat) {
        for (let i = 0; i < count; i += 1) picks.push(pickOne(pool));
      } else {
        const sh = shuffle(pool);
        const take = Math.min(count, sh.length);
        for (let i = 0; i < take; i += 1) picks.push(sh[i]);
      }
      const ordered = sortMode === 'Ascending' ? picks.slice().sort((a, b) => a - b) : sortMode === 'Descending' ? picks.slice().sort((a, b) => b - a) : picks;
      const remaining = pool.filter((x) => picks.indexOf(x) < 0);
      const out = [];
      out.push(head('RANDOM NUMBER DRAW'));
      out.push('Source: ' + source + '   Draw: ' + count + '   Repeats: ' + (repeat ? 'allowed' : 'not allowed'));
      out.push(rule());
      out.push('DRAWN');
      ordered.forEach((x, i) => out.push('  ' + pad(i + 1) + '. ' + fmt(x, 0)));
      out.push(rule());
      out.push('STATS');
      out.push('  Sum: ' + fmt(ordered.reduce((s, x) => s + x, 0), 0));
      out.push('  Mean: ' + n2(safeDiv(ordered.reduce((s, x) => s + x, 0), Math.max(ordered.length, 1), 0)));
      out.push('  Smallest: ' + fmt(Math.min.apply(null, ordered), 0) + '   Largest: ' + fmt(Math.max.apply(null, ordered), 0));
      out.push('  Unique values drawn: ' + uniq(ordered).length + ' of ' + ordered.length);
      out.push('  Source range: ' + fmt(Math.min.apply(null, pool), 0) + ' to ' + fmt(Math.max.apply(null, pool), 0));
      out.push(rule());
      if (!repeat && remaining.length) {
        out.push('LEFT IN THE POOL (' + remaining.length + ')');
        out.push('  ' + remaining.slice(0, 40).map((x) => fmt(x, 0)).join(', ') + (remaining.length > 40 ? ' ...' : ''));
        out.push(rule());
      }
      out.push('FAIRNESS NOTES');
      out.push('  Without repeats each draw is a shuffle of the pool, so every item');
      out.push('  has the same chance of appearing once. With repeats each pick is');
      out.push('  an independent uniform draw, so duplicates are expected.');
      out.push('  For a lottery, the draw here is fine for fun but cannot improve');
      out.push('  the odds of any real ticket.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 30. Phone numbers                                                 */
  /* ---------------------------------------------------------------- */
  const PHONE_COUNTRIES = {
    'United States': { code: '+1', gen: () => '(' + pickOne(['212', '415', '312', '617', '702', '305', '206', '303']) + ') 555-01' + pad(rnd(0, 99)), note: '555-0100 to 555-0199 is reserved for fiction' },
    'Canada': { code: '+1', gen: () => '(' + pickOne(['416', '604', '514', '403', '902', '204']) + ') 555-01' + pad(rnd(0, 99)), note: 'shares the North American 555-01xx fiction block' },
    'United Kingdom': { code: '+44', gen: () => '01632 960' + pad(rnd(100, 999), 3), note: '01632 960xxx is the Ofcom drama range' },
    'Australia': { code: '+61', gen: () => '0491 570 ' + pad(rnd(100, 999), 3), note: '0491 570 006-019 is a reserved drama range' },
    'France': { code: '+33', gen: () => '01 99 00 ' + pad(rnd(10, 99)) + ' ' + pad(rnd(10, 99)), note: '01 99 00 xx xx is a reserved fiction block' },
    'Germany': { code: '+49', gen: () => '030 23125' + pad(rnd(10, 99)), note: 'Berlin 030 23125xx is a sample fiction block' },
    'India': { code: '+91', gen: () => '90000 ' + pad(rnd(10000, 99999), 5), note: 'format-only test data; India has no reserved fiction block' },
    'Japan': { code: '+81', gen: () => '090-0000-' + pad(rnd(1000, 9999)), note: '090-0000-xxxx is a sample format, not an allocated block' }
  };

  add({
    id: 'random-phone-number-generator',
    group: 'Randomness',
    name: 'Random Phone Number Generator',
    desc: 'Generates test-only phone numbers in reserved fiction blocks for eight countries, with the caveat for each block shown.',
    fields: [
      { k: 'country', l: 'Country', t: 'select', v: 'India', opts: ['United States', 'Canada', 'United Kingdom', 'Australia', 'France', 'Germany', 'India', 'Japan'] },
      { k: 'count', l: 'How many numbers', t: 'number', v: 6, step: 1 },
      { k: 'intl', l: 'Show country code', t: 'select', v: 'Yes', opts: ['Yes', 'No'] }
    ],
    run: (vals) => {
      const country = String(vals.country || 'India');
      const cfg = PHONE_COUNTRIES[country] || PHONE_COUNTRIES.India;
      const count = clamp(Math.round(num(vals.count, 6)), 1, 30);
      const intl = String(vals.intl || 'Yes') === 'Yes';
      const out = [];
      out.push(head('RANDOM PHONE NUMBERS - TEST DATA ONLY'));
      out.push('Country: ' + country + '   Count: ' + count);
      out.push('These are fictional numbers for mocking forms, SMS templates and');
      out.push('test datasets. They are not real subscribers.');
      out.push(rule());
      for (let i = 0; i < count; i += 1) {
        out.push('  ' + pad(i + 1) + '. ' + (intl ? cfg.code + ' ' : '') + cfg.gen());
      }
      out.push(rule());
      out.push('NUMBER RANGE NOTE');
      out.push('  ' + cfg.note + '.');
      out.push('  Reserved fiction blocks exist so that film, TV and test data do');
      out.push('  not ring a real person. Where a country has no such block, this');
      out.push('  tool produces format-valid samples only.');
      out.push(rule());
      out.push('USING THEM');
      out.push('  Keep them out of production CRMs and never send SMS to them.');
      out.push('  If a test needs a live number, use a number you control.');
      out.push('  Strip the country code when a form validates locally, and keep');
      out.push('  the spacing consistent in fixtures so assertions stay stable.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 31. Random picker                                                 */
  /* ---------------------------------------------------------------- */
  add({
    id: 'random-picker',
    group: 'Randomness',
    name: 'Random Picker',
    desc: 'Picks winners or options from a pasted list, with optional unique draws, and shows what is left over.',
    fields: [
      { k: 'items', l: 'Entries (one per line)', t: 'textarea', v: 'Asha\nRohan\nMeera\nKabir\nNina\nTom', rows: 5 },
      { k: 'count', l: 'How many picks', t: 'number', v: 2, step: 1 },
      { k: 'unique', l: 'Allow duplicates', t: 'select', v: 'No', opts: ['No', 'Yes'] }
    ],
    run: (vals) => {
      const items = itemsList(vals.items);
      const count = clamp(Math.round(num(vals.count, 2)), 1, 50);
      const unique = String(vals.unique || 'No') === 'No';
      const pool = items.length ? items : ['Entry one', 'Entry two', 'Entry three'];
      const srcNote = items.length ? pool.length + ' entries read from your list' : 'your list was empty, so three placeholder entries were used';
      const picks = [];
      const remain = pool.slice();
      for (let i = 0; i < count; i += 1) {
        if (!remain.length && unique) break;
        const arr = unique ? remain : pool;
        const chosen = pickOne(arr);
        picks.push(chosen);
        if (unique) {
          const idx = remain.indexOf(chosen);
          if (idx >= 0) remain.splice(idx, 1);
        }
      }
      const out = [];
      out.push(head('RANDOM PICK'));
      out.push('Source: ' + srcNote + '.   Draws: ' + count + '   Duplicates: ' + (unique ? 'not allowed' : 'allowed'));
      out.push(rule());
      out.push('WINNERS');
      picks.forEach((p, i) => out.push('  ' + (i === 0 ? '1st' : i === 1 ? '2nd' : i === 2 ? '3rd' : pad(i + 1) + 'th') + ': ' + p));
      out.push(rule());
      out.push('DRAW MATH');
      const n = pool.length;
      if (unique) {
        let ways = 1;
        for (let i = 0; i < picks.length; i += 1) ways *= Math.max(1, n - i);
        out.push('  Ordered draws without replacement: ' + fmt(ways, 0) + ' possible result orders.');
        out.push('  Chance any single entry is picked first: 1 in ' + fmt(n, 0) + '.');
      } else {
        out.push('  Each draw is independent, so every entry always has a 1 in ' + fmt(n, 0) + ' chance.');
        out.push('  Chance of a repeat in ' + picks.length + ' draws: ' + n1((1 - Math.pow((n - 1) / n, Math.max(picks.length - 1, 1))) * 100) + '%.');
      }
      if (unique && remain.length) {
        out.push('  Left in the pool: ' + remain.slice(0, 30).join(', ') + (remain.length > 30 ? ' ...' : ''));
      }
      out.push(rule());
      out.push('USE IT FAIRLY');
      out.push('  Decide the rules before the draw: are repeats allowed, and is the');
      out.push('  first name drawn the winner or is it a full random order?');
      out.push('  For anything with stakes, record the entry list and the result.');
      out.push('  Random here means uniform selection in this page, not a certified');
      out.push('  lottery draw.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 32. Playing cards                                                 */
  /* ---------------------------------------------------------------- */
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const SUITS = ['S', 'H', 'D', 'C'];
  const SUIT_CHAR = { S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' };
  const RANK_VAL = (r) => RANKS.indexOf(r) + 2;
  const buildDeck = (jokers) => {
    const d = [];
    SUITS.forEach((s) => RANKS.forEach((r) => d.push({ r: r, s: s })));
    if (jokers) { d.push({ r: 'Joker', s: 'J1' }); d.push({ r: 'Joker', s: 'J2' }); }
    return d;
  };
  const cardName = (c) => (c.r === 'Joker' ? 'Joker' : c.r + SUIT_CHAR[c.s]);
  const combos = (arr, k) => {
    const res = [];
    const rec = (start, cur) => {
      if (cur.length === k) { res.push(cur.slice()); return; }
      for (let i = start; i < arr.length; i += 1) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
    };
    rec(0, []);
    return res;
  };
  const handRank = (cards) => {
    if (cards.some((c) => c.r === 'Joker')) return { name: 'Hand with a joker (wild)', score: 0 };
    const vals = cards.map((c) => RANK_VAL(c.r)).sort((a, b) => a - b);
    const flush = cards.every((c) => c.s === cards[0].s);
    const uniqV = uniq(vals);
    let straight = false;
    let high = vals[4];
    if (uniqV.length === 5) {
      if (vals[4] - vals[0] === 4) straight = true;
      if (vals.join(',') === '2,3,4,5,14') { straight = true; high = 5; }
    }
    const counts = {};
    vals.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
    const groups = Object.keys(counts).map((k) => ({ v: Number(k), n: counts[k] })).sort((a, b) => b.n - a.n || b.v - a.v);
    const shape = groups.map((g) => g.n).join('');
    const top = groups[0] ? groups[0].v : 0;
    if (straight && flush) return { name: high === 14 ? 'Royal flush' : 'Straight flush', score: high === 14 ? 100 : 90, top: high };
    if (shape === '41') return { name: 'Four of a kind', score: 80, top: top };
    if (shape === '32') return { name: 'Full house', score: 70, top: top };
    if (flush) return { name: 'Flush', score: 60, top: vals[4] };
    if (straight) return { name: 'Straight', score: 50, top: high };
    if (shape === '311') return { name: 'Three of a kind', score: 40, top: top };
    if (shape === '221') return { name: 'Two pair', score: 30, top: top };
    if (shape === '2111') return { name: 'One pair', score: 20, top: top };
    return { name: 'High card ' + RANKS[vals[4] - 2], score: 10, top: vals[4] };
  };

  add({
    id: 'random-playing-card-generator',
    group: 'Randomness',
    name: 'Random Playing Card Generator',
    desc: 'Deals cards from a standard 52-card deck with optional jokers, checks the probabilities and names the best poker hand.',
    fields: [
      { k: 'count', l: 'Cards to deal', t: 'number', v: 5, step: 1 },
      { k: 'jokers', l: 'Include jokers', t: 'select', v: 'No', opts: ['No', 'Yes'] },
      { k: 'repeat', l: 'Allow duplicate cards', t: 'select', v: 'No', opts: ['No', 'Yes'] }
    ],
    run: (vals) => {
      const count = clamp(Math.round(num(vals.count, 5)), 1, 20);
      const jokers = String(vals.jokers || 'No') === 'Yes';
      const repeat = String(vals.repeat || 'No') === 'Yes';
      const deck = buildDeck(jokers);
      let picked = [];
      if (repeat) {
        for (let i = 0; i < count; i += 1) picked.push(pickOne(deck));
      } else {
        picked = shuffle(deck).slice(0, Math.min(count, deck.length));
      }
      const out = [];
      out.push(head('PLAYING CARD DRAW'));
      out.push('Deck: ' + deck.length + ' cards (' + (jokers ? '52 plus 2 jokers' : 'standard 52') + ')   Requested: ' + count + '   Duplicates: ' + (repeat ? 'allowed' : 'not allowed'));
      out.push(rule());
      out.push('HAND');
      out.push('  ' + picked.map(cardName).join('   '));
      picked.forEach((c, i) => {
        const suit = c.r === 'Joker' ? 'joker' : { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }[c.s];
        out.push('  ' + pad(i + 1) + '. ' + cardName(c) + ' - ' + (c.r === 'Joker' ? 'wild card' : c.r + ' of ' + suit));
      });
      out.push(rule());
      out.push('SUIT AND RANK SHAPE');
      SUITS.forEach((s) => {
        const n = picked.filter((c) => c.s === s).length;
        if (n > 0) out.push('  ' + SUIT_CHAR[s] + ' ' + ({ S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }[s]) + ': ' + n + ' card' + (n > 1 ? 's' : ''));
      });
      const reds = picked.filter((c) => c.s === 'H' || c.s === 'D').length;
      out.push('  Red / black: ' + reds + ' / ' + (picked.length - reds - picked.filter((c) => c.r === 'Joker').length));
      const highCard = picked.filter((c) => c.r !== 'Joker').sort((a, b) => RANK_VAL(b.r) - RANK_VAL(a.r))[0];
      if (highCard) out.push('  High card: ' + cardName(highCard));
      out.push(rule());
      if (picked.length >= 5 && picked.every((c) => c.r !== 'Joker')) {
        const groups = picked.length === 5 ? [picked] : combos(picked, 5);
        let best = null;
        groups.forEach((g) => {
          const r = handRank(g);
          if (!best || r.score > best.r.score || (r.score === best.r.score && (r.top || 0) > (best.r.top || 0))) best = { g: g, r: r };
        });
        out.push('BEST FIVE-CARD HAND');
        out.push('  ' + best.r.name + ' (' + best.g.map(cardName).join(' ') + ')');
        out.push('  Hand classes in order: royal flush, straight flush, four of a kind,');
        out.push('  full house, flush, straight, three of a kind, two pair, pair, high card.');
        out.push('');
      } else if (picked.length >= 5) {
        out.push('BEST FIVE-CARD HAND');
        out.push('  A joker is wild, so hand ranking is skipped in this draw.');
        out.push('');
      }
      out.push('PROBABILITY');
      const n = deck.length;
      if (repeat) {
        out.push('  With replacement, any specific card has a 1 in ' + n + ' chance per draw.');
      } else {
        let ways = 1;
        for (let i = 0; i < picked.length; i += 1) ways *= (n - i);
        out.push('  Ordered deals of ' + picked.length + ' from ' + n + ': ' + fmt(ways, 0) + ' equally likely outcomes.');
        out.push('  Chance of this exact ordered deal: 1 in ' + fmt(ways, 0) + '.');
        out.push('  Chance of any Ace as the first card: ' + n1(safeDiv(4, n, 0) * 100) + '%.');
      }
      out.push(rule());
      out.push('  A shuffled deck in this page is uniform selection, which is fine');
      out.push('  for games and study. Do not use it for anything that needs a');
      out.push('  certified random source.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 33. Random quote                                                  */
  /* ---------------------------------------------------------------- */
  const QUOTES = {
    Motivation: [
      ['Start before the plan is perfect, then let the first version teach you.', 'Studio Notes'],
      ['The work you repeat on a bad day is the work that becomes yours.', 'Studio Notes'],
      ['Momentum is easier to keep than to rebuild.', 'Studio Notes'],
      ['Do the small version today; the big version needs a precedent.', 'Studio Notes'],
      ['You do not need more time, you need fewer open loops.', 'Studio Notes'],
      ['Skill is what remains after the enthusiasm drains away.', 'Studio Notes']
    ],
    Perspective: [
      ['Most emergencies are deadlines wearing a costume.', 'Studio Notes'],
      ['You are allowed to change your mind with new information.', 'Studio Notes'],
      ['A bad week is data, not a verdict.', 'Studio Notes'],
      ['What you tolerate quietly becomes the standard.', 'Studio Notes'],
      ['Some problems dissolve when you stop solving them for other people.', 'Studio Notes'],
      ['Distance turns a crisis into a paragraph.', 'Studio Notes']
    ],
    Humour: [
      ['My to-do list and I have agreed to see other people.', 'Studio Notes'],
      ['I am not procrastinating, I am pre-loading the guilt.', 'Studio Notes'],
      ['The meeting could have been a two-line message and a nap.', 'Studio Notes'],
      ['I have the confidence of someone who has not read the documentation.', 'Studio Notes'],
      ['My calendar is a group project I never agreed to join.', 'Studio Notes'],
      ['Nothing builds character like a printer with opinions.', 'Studio Notes']
    ],
    Creativity: [
      ['Steal the structure, never the words.', 'Studio Notes'],
      ['The first idea is usually the obvious one wearing a nice jacket.', 'Studio Notes'],
      ['Constraints are a favour: they end the infinite options.', 'Studio Notes'],
      ['Make it badly, then make it specific.', 'Studio Notes'],
      ['Good taste is mostly a long list of things you refused to ship.', 'Studio Notes'],
      ['Every draft is a question you are asking the material.', 'Studio Notes']
    ],
    Focus: [
      ['One task, one tab, one hour.', 'Studio Notes'],
      ['Notifications are other people deciding your priorities.', 'Studio Notes'],
      ['Write the next physical action, not the project name.', 'Studio Notes'],
      ['Protect the first hour and the day protects itself.', 'Studio Notes'],
      ['Finished beats impressive when the deadline is real.', 'Studio Notes'],
      ['Slow is smooth, and smooth is fast enough.', 'Studio Notes']
    ],
    Kindness: [
      ['Reply quickly; it costs a minute and buys trust.', 'Studio Notes'],
      ['Assume they are tired before assuming they are careless.', 'Studio Notes'],
      ['Praise in public, correct in private, always.', 'Studio Notes'],
      ['The kindest thing is often a clear answer.', 'Studio Notes'],
      ['Remember the small detail they mentioned once.', 'Studio Notes'],
      ['Leave people with more energy than you found them.', 'Studio Notes']
    ],
    Courage: [
      ['Say the number out loud before you talk yourself down.', 'Studio Notes'],
      ['The awkward conversation is cheaper than the silent resentment.', 'Studio Notes'],
      ['Ask for what the work is worth, once, clearly.', 'Studio Notes'],
      ['You can be scared and still be the one who speaks first.', 'Studio Notes'],
      ['A no is information; silence is only delay.', 'Studio Notes'],
      ['Do it while your hands are still shaking.', 'Studio Notes']
    ]
  };

  add({
    id: 'random-quote-generator',
    group: 'Randomness',
    name: 'Random Quote Generator',
    desc: 'Draws original short lines by theme for a standup, caption or note, with a reflection prompt rather than borrowed quotations.',
    fields: [
      { k: 'theme', l: 'Theme', t: 'select', v: 'Motivation', opts: ['Motivation', 'Perspective', 'Humour', 'Creativity', 'Focus', 'Kindness', 'Courage'] },
      { k: 'count', l: 'How many quotes', t: 'number', v: 3, step: 1 },
      { k: 'mode', l: 'Display style', t: 'select', v: 'Quote only', opts: ['Quote only', 'Quote with prompt'] }
    ],
    run: (vals) => {
      const theme = String(vals.theme || 'Motivation');
      const pool = QUOTES[theme] || QUOTES.Motivation;
      const count = clamp(Math.round(num(vals.count, 3)), 1, 6);
      const mode = String(vals.mode || 'Quote only');
      const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
      const prompts = [
        'Where could this be true this week?',
        'Which line would you send to a colleague?',
        'What would change tomorrow if you acted on it?',
        'What is the smallest version you could try today?',
        'Where are you currently doing the opposite?',
        'Who needs to hear this from you, in your own words?'
      ];
      const out = [];
      out.push(head('QUOTES - ' + theme.toUpperCase()));
      out.push('Every line here is original text written for this suite.');
      out.push(rule());
      picked.forEach((q, i) => {
        out.push('  ' + pad(i + 1) + '. "' + q[0] + '"');
        out.push('     - ' + q[1]);
        if (mode === 'Quote with prompt') out.push('     Prompt: ' + prompts[i % prompts.length]);
        out.push('');
      });
      out.push(rule());
      out.push('USING A LINE');
      out.push('  Attribute it as "Studio Notes" if you repost it, and add your own');
      out.push('  example. A quote without a concrete story reads as filler.');
      out.push('  For a caption, keep the line under 140 characters and put the');
      out.push('  point in the first clause.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 34. Truth or dare                                                 */
  /* ---------------------------------------------------------------- */
  const TOD = {
    Mild: {
      Truth: [
        'What is the last thing you searched for on your phone?',
        'Which app do you open without thinking?',
        'What is a small habit you are quietly proud of?',
        'Who in this room would you call first in a crisis?',
        'What is the most recent photo in your camera roll?',
        'What is a compliment you remember word for word?'
      ],
      Dare: [
        'Speak in an accent of your choice until your next turn.',
        'Show the group your most-used emoji and explain it.',
        'Do ten seconds of your best dance move with no music.',
        'Give the person on your left a genuine compliment.',
        'Read your last sent message out loud in a dramatic voice.',
        'Balance a shoe on your head for one full minute.'
      ]
    },
    Medium: {
      Truth: [
        'What is a story you tell about yourself that is not quite true?',
        'Which piece of advice do you give but never follow?',
        'What was your most embarrassing moment at school?',
        'Who did you last avoid replying to, and why?',
        'What is something you pretended to understand?',
        'What is the pettiest reason you have ever disliked someone?'
      ],
      Dare: [
        'Let the group pick your profile picture for ten minutes.',
        'Call or message a friend and sing them two lines of a song.',
        'Do your best impression of someone in the room until guessed.',
        'Say the alphabet backwards with a straight face.',
        'Post a selfie with the caption the group chooses, for one minute.',
        'Do a one-minute stand-up set about your day.'
      ]
    },
    Bold: {
      Truth: [
        'What is the biggest risk you have taken for someone else?',
        'Which opinion would you defend even if it cost you friends?',
        'What is something you have never told your family?',
        'What is the last thing that made you cry, and why?',
        'Whose approval do you still chase?',
        'What is the kindest thing anyone has ever done for you?'
      ],
      Dare: [
        'Text someone you have not spoken to in a year and say you were thinking of them.',
        'Tell the group one genuine fear and let them ask follow-ups.',
        'Give a two-minute speech on why the person on your right is great.',
        'Show the last five photos you took and explain them.',
        'Reveal one goal you have told nobody about.',
        'Sing the chorus of a song you claim to hate.'
      ]
    }
  };

  add({
    id: 'random-truth-or-dare-generator',
    group: 'Randomness',
    name: 'Truth or Dare Generator',
    desc: 'Deals clean truth or dare prompts by intensity for a party game, with house rules and a pass rule.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'Mixed', opts: ['Mixed', 'Truth only', 'Dare only'] },
      { k: 'level', l: 'Intensity', t: 'select', v: 'Medium', opts: ['Mild', 'Medium', 'Bold'] },
      { k: 'count', l: 'Prompts per round', t: 'number', v: 4, step: 1 },
      { k: 'players', l: 'Players (optional, comma separated)', t: 'text', v: 'Asha, Rohan, Meera, Kabir' }
    ],
    run: (vals) => {
      const mode = String(vals.mode || 'Mixed');
      const level = String(vals.level || 'Medium');
      const count = clamp(Math.round(num(vals.count, 4)), 1, 12);
      const names = itemsList(vals.players);
      const bank = TOD[level] || TOD.Medium;
      const types = mode === 'Truth only' ? ['Truth'] : mode === 'Dare only' ? ['Dare'] : ['Truth', 'Dare'];
      const out = [];
      out.push(head('TRUTH OR DARE - ' + level.toUpperCase()));
      out.push('Mode: ' + mode + (names.length ? '   Players: ' + names.join(', ') : ''));
      out.push('All prompts are original and written to stay clean at every level.');
      out.push(rule());
      const usedPrompts = {};
      for (let i = 0; i < count; i += 1) {
        const t = pickOne(types);
        let p = pickOne(bank[t]);
        let guard = 0;
        while (usedPrompts[t + '|' + p] && guard < 200) { p = pickOne(bank[t]); guard += 1; }
        usedPrompts[t + '|' + p] = true;
        const who = names.length ? names[i % names.length] : '';
        out.push('  ' + pad(i + 1) + '. ' + (who ? who + ' - ' : '') + t.toUpperCase());
        out.push('      ' + p);
      }
      out.push(rule());
      out.push('HOUSE RULES');
      out.push('  1. Every prompt gets one free pass per player, no questions asked.');
      out.push('  2. Nothing illegal, nothing that touches someone body, nothing');
      out.push('     that gets shared outside the room.');
      out.push('  3. Truth answers can be a single sentence. Pressing for more is');
      out.push('     bad manners, not good hosting.');
      out.push('  4. The group votes on the next level; anyone can call it back down.');
      out.push('  5. Stop when someone stops laughing.');
      out.push(rule());
      out.push('RUNNING ORDER');
      if (names.length >= 2) {
        out.push('  Order in this round: ' + names.join(' -> ') + ' -> back to ' + names[0] + '.');
        out.push('  Rounds drafted: ' + Math.ceil(count / Math.max(names.length, 1)) + ' at ' + count + ' prompts per round.');
      } else {
        out.push('  Add player names to get a turn order and one prompt each.');
      }
      out.push('  For larger groups, deal one prompt per person and keep the timer');
      out.push('  at 30 seconds so the game keeps moving.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 35. Saturn return                                                 */
  /* ---------------------------------------------------------------- */
  const addDays = (dt, days) => new Date(Date.UTC(dt.y, dt.m - 1, dt.d) + days * 86400000);
  const fmtDate = (d) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const SATURN_PERIOD = 10759.22;
  const SATURN_ELEM_TEXT = {
    Fire: 'Saturn in a fire sign asks you to build a structure that can hold your ambition without burning it out.',
    Earth: 'Saturn in an earth sign asks you to make the practical thing real: money, routines, foundations, commitments.',
    Air: 'Saturn in an air sign asks you to put language and agreements around what you actually think.',
    Water: 'Saturn in a water sign asks you to give feelings a form: boundaries, honesty, a habit that holds the tide.'
  };

  add({
    id: 'saturn-return-calculator',
    group: 'Fun & Astrology',
    name: 'Saturn Return Calculator',
    desc: 'Uses the 29.457-year Saturn orbital cycle to date the first three Saturn returns and reads the birth sign of Saturn.',
    fields: [
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'time', l: 'Birth time (24h)', t: 'text', v: '08:30' }
    ],
    run: (vals) => {
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const tm = /^(\d{1,2}):(\d{2})/.exec(String(vals.time || '08:30'));
      const hh = tm ? clamp(+tm[1], 0, 23) : 8;
      const birth = addDays(dt, 0);
      const days = (jdn(dt.y, dt.m, dt.d) - 2451545) + (hh - 12) / 24;
      const sat = bodyLongitude(BODIES[6], days);
      const sIdx = Math.floor(sat / 30) % 12;
      const elem = elemOfSign(sIdx);
      const ageNow = (Date.now() - birth.getTime()) / (365.2425 * 86400000);
      const out = [];
      out.push(head('SATURN RETURN'));
      out.push('Birth: ' + dateKey(dt) + '   Saturn cycle used: 29.457 years (' + fmt(SATURN_PERIOD, 2) + ' days)');
      out.push(rule());
      out.push('NATAL SATURN');
      out.push('  Approximate position: ' + n2(sat) + ' deg, in ' + SIGN_NAMES[sIdx] + ' (' + elem + ')');
      out.push('  ' + SATURN_ELEM_TEXT[elem]);
      out.push('  A Saturn return happens when transiting Saturn comes back to this');
      out.push('  same zodiac degree, roughly every 29 and a half years.');
      out.push(rule());
      out.push('RETURN TIMELINE');
      for (let k = 1; k <= 3; k += 1) {
        const exact = addDays(dt, SATURN_PERIOD * k);
        const from = new Date(exact.getTime() - 160 * 86400000);
        const to = new Date(exact.getTime() + 120 * 86400000);
        const age = 29.457 * k;
        out.push('  Return ' + k + ': exact around ' + fmtDate(exact) + ' (age ' + n1(age) + ')');
        out.push('    window roughly ' + fmtDate(from) + ' to ' + fmtDate(to));
      }
      out.push('');
      out.push('  First return age range in practice: 28-31, because the Moon and');
      out.push('  the exact birth degree shift the crossing by months.');
      out.push(rule());
      out.push('WHERE YOU ARE NOW');
      out.push('  Current age: ' + n1(ageNow) + ' years');
      const nextK = Math.max(1, Math.ceil(ageNow / 29.457));
      const nextExact = addDays(dt, SATURN_PERIOD * nextK);
      out.push('  Next return: #' + nextK + ' around ' + fmtDate(nextExact));
      out.push('  Time from today: about ' + n1(Math.abs((nextExact.getTime() - Date.now()) / (365.2425 * 86400000))) + ' years');
      out.push('  ' + (ageNow >= 28 && ageNow <= 31 ? 'You are inside the first-return window now: this is the classic "rebuild the foundations" stretch.' : ageNow < 28 ? 'The first return is still ahead: the useful preparation is deciding which commitments you actually want to carry.' : 'You are past the first return, heading toward the second at about 59.'));
      out.push(rule());
      out.push('WHAT THE RETURN USUALLY LOOKS LIKE');
      out.push('  Not an event, a review: work, relationships, home and identity get');
      out.push('  audited at once. Things that were borrowed from other people');
      out.push('  tend to fall away, and things you actually chose get heavier.');
      out.push('  Practical use: write down the three commitments you would renew');
      out.push('  on purpose, and the one you are only maintaining out of inertia.');
      out.push(rule());
      out.push('  Dates here use a mean orbital period, so the exact return needs an');
      out.push('  ephemeris with the natal chart. Astrology is a symbolic frame for');
      out.push('  reflection, not a prediction of events.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 36. Secret Santa                                                 */
  /* ---------------------------------------------------------------- */
  add({
    id: 'secret-santa-generator',
    group: 'Randomness',
    name: 'Secret Santa Generator',
    desc: 'Draws a full derangement so nobody picks themselves, keeps listed couples apart, and prints private message lines.',
    fields: [
      { k: 'people', l: 'Participants (one per line)', t: 'textarea', v: 'Asha\nRohan\nMeera\nKabir\nNina\nTom', rows: 6 },
      { k: 'couples', l: 'Couples to keep apart (e.g. Asha & Rohan)', t: 'textarea', v: 'Asha & Rohan\nMeera & Kabir', rows: 3 },
      { k: 'budget', l: 'Gift budget', t: 'text', v: '500' },
      { k: 'date', l: 'Exchange date', t: 'text', v: '2027-12-24' }
    ],
    run: (vals) => {
      const names = uniq(itemsList(vals.people).map((s) => s.trim())).filter(Boolean);
      const coupleLines = itemsList(vals.couples);
      const couples = [];
      coupleLines.forEach((line) => {
        const parts = line.split(/&|\+|\/| and /i).map((s) => s.trim()).filter(Boolean);
        if (parts.length >= 2) couples.push([parts[0], parts[1]]);
      });
      const budget = String(vals.budget || '').trim() || 'not set';
      const date = String(vals.date || '').trim() || 'not set';
      const out = [];
      out.push(head('SECRET SANTA DRAW'));
      out.push('Participants: ' + (names.length ? names.join(', ') : 'none'));
      out.push('Budget: ' + budget + '   Exchange date: ' + date);
      if (couples.length) out.push('Kept apart: ' + couples.map((c) => c[0] + ' & ' + c[1]).join('; '));
      out.push(rule());
      if (names.length < 3) {
        out.push('A Secret Santa draw needs at least three people so that nobody is');
        out.push('forced to pick a single available person.');
        out.push('Add more names and run it again.');
        return out.join('\n');
      }
      const isCouple = (a, b) => couples.some((c) => (c[0] === a && c[1] === b) || (c[0] === b && c[1] === a));
      const valid = (map) => names.every((p) => map[p] !== p && !isCouple(p, map[p]));
      let assignment = null;
      let attempts = 0;
      while (attempts < 4000) {
        attempts += 1;
        const receivers = shuffle(names);
        const map = {};
        names.forEach((p, i) => { map[p] = receivers[i]; });
        if (valid(map)) { assignment = map; break; }
      }
      if (!assignment) {
        // deterministic fallback: rotate the list by one and repair couples by swapping
        const rot = {};
        names.forEach((p, i) => { rot[p] = names[(i + 1) % names.length]; });
        const arr = names.map((p) => rot[p]);
        for (let i = 0; i < names.length && !valid(rot); i += 1) {
          for (let j = i + 1; j < names.length; j += 1) {
            const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
            const cand = {};
            names.forEach((p, k) => { cand[p] = arr[k]; });
            if (valid(cand)) { assignment = cand; break; }
            const t2 = arr[i]; arr[i] = arr[j]; arr[j] = t2;
          }
          if (assignment) break;
        }
        if (!assignment) {
          out.push('No arrangement satisfies every exclusion with this group.');
          out.push('Couple rules can make a draw logically impossible. If A is paired');
          out.push('with B and B is paired with C, then B has no legal receiver left.');
          out.push('Remove one couple rule or add another participant and run it again.');
          return out.join('\n');
        }
      }
      const givers = shuffle(names);
      out.push('DRAW (' + attempts + ' shuffle attempt' + (attempts === 1 ? '' : 's') + ')');
      givers.forEach((g, i) => {
        out.push('  ' + pad(i + 1) + '. ' + (g + '                    ').slice(0, 20) + 'buys for ' + assignment[g]);
      });
      out.push(rule());
      out.push('CHECKS');
      const self = names.filter((p) => assignment[p] === p);
      const pairHits = [];
      names.forEach((p) => { if (isCouple(p, assignment[p])) pairHits.push(p + ' -> ' + assignment[p]); });
      out.push('  Self-picks: ' + self.length + ' (must be zero)');
      out.push('  Couple pairs: ' + pairHits.length + ' (must be zero)');
      out.push('  Everyone buys exactly once and receives exactly once: ' + (uniq(names.map((p) => assignment[p])).length === names.length ? 'yes' : 'no'));
      out.push('  Draw is a derangement by construction, retried until the couple');
      out.push('  rules also hold.');
      out.push(rule());
      out.push('PRIVATE MESSAGE TEMPLATE');
      out.push('  "Secret Santa: you are buying for ' + assignment[givers[0]] + '. Budget ' + budget + ', exchange on ' + date + '. Keep it quiet and do not tell them."');
      out.push('  Send each line privately, one person at a time, and do not paste the');
      out.push('  full table into a group chat.');
      out.push(rule());
      out.push('IF SOMEONE DROPS OUT');
      out.push('  Re-run the draw for the whole group rather than patching it, so the');
      out.push('  derangement and the couple rules still hold.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 37. Spirit animal                                                 */
  /* ---------------------------------------------------------------- */
  const ANIMALS = {
    Wolf: { elem: 'Earth', traits: 'loyalty, strategy, quiet leadership', strength: 'you protect the group without needing the credit', msg: 'Choose the pack that chooses you back.', month: 'January' },
    Eagle: { elem: 'Air', traits: 'perspective, independence, precision', strength: 'you see the shape of a problem before others finish describing it', msg: 'Rise once before you decide; the view changes the question.', month: 'February' },
    Dolphin: { elem: 'Water', traits: 'play, empathy, communication', strength: 'you read tone faster than words and lighten rooms by accident', msg: 'Joy is a strategy, not a reward.', month: 'March' },
    Bear: { elem: 'Earth', traits: 'endurance, protection, solitude', strength: 'you can hold a difficult season without becoming difficult', msg: 'Rest is part of the strength, not a pause from it.', month: 'April' },
    Fox: { elem: 'Fire', traits: 'adaptability, wit, timing', strength: 'you find the side door while everyone queues at the front', msg: 'Cleverness compounds only when you finish things.', month: 'May' },
    Owl: { elem: 'Air', traits: 'insight, patience, observation', strength: 'you notice what people say when they are not being watched', msg: 'Speak the finding; insight kept private helps nobody.', month: 'June' },
    Horse: { elem: 'Fire', traits: 'freedom, momentum, loyalty', strength: 'you move when movement is needed and carry others with you', msg: 'Run toward something, not away from everything.', month: 'July' },
    Turtle: { elem: 'Water', traits: 'steadiness, memory, boundaries', strength: 'you outlast situations that exhaust louder people', msg: 'Slow is only a problem if you stop.', month: 'August' }
  };
  const QUIZ = [
    { q: 'A free Saturday appears. You would rather...', a: [['Head for a trail alone', ['Wolf', 'Bear']], ['Meet friends somewhere busy', ['Fox', 'Dolphin']], ['Stay in with a book or a project', ['Owl', 'Turtle']]] },
    { q: 'Someone upsets you in a meeting. Your instinct is...', a: [['Say it directly, then move on', ['Wolf', 'Bear']], ['Defuse it with humour and revisit later', ['Fox', 'Dolphin']], ['Go quiet, think, and write it down', ['Owl', 'Turtle']]] },
    { q: 'How do you get hard work done?', a: [['Short intense sprints, then real rest', ['Horse', 'Wolf']], ['Alongside people, talking it through', ['Dolphin', 'Eagle']], ['Alone, with a plan and a checklist', ['Owl', 'Turtle']]] },
    { q: 'Which element feels most like home?', a: [['Sun and open sky', ['Eagle', 'Horse']], ['Water, rain, or a long bath', ['Dolphin', 'Turtle']], ['Forest floor and stone', ['Bear', 'Fox']]] },
    { q: 'What drains you fastest?', a: [['Constant noise and small talk', ['Owl', 'Wolf']], ['Being overlooked or unheard', ['Eagle', 'Horse']], ['Sitting still with nothing to solve', ['Dolphin', 'Fox']]] },
    { q: 'A friend is in trouble. You show up with...', a: [['Practical help and a plan', ['Bear', 'Horse']], ['A clear strategy and a push', ['Eagle', 'Wolf']], ['Space, presence, and no advice', ['Turtle', 'Dolphin']]] },
    { q: 'Pick the superpower you would actually use.', a: [['Reading any room instantly', ['Fox', 'Owl']], ['Enduring anything without breaking', ['Bear', 'Turtle']], ['Seeing the whole picture at once', ['Eagle', 'Dolphin']]] }
  ];

  add({
    id: 'spirit-animal-quiz',
    group: 'Fun & Astrology',
    name: 'Spirit Animal Quiz',
    desc: 'Seven quick multiple-choice questions score eight animals and return the matching traits, element, strengths and message.',
    fields: QUIZ.map((item, i) => ({
      k: 'q' + (i + 1),
      l: (i + 1) + '. ' + item.q,
      t: 'select',
      v: item.a[0][0],
      opts: item.a.map((x) => x[0])
    })),
    run: (vals) => {
      const scores = {};
      Object.keys(ANIMALS).forEach((a) => { scores[a] = 0; });
      QUIZ.forEach((item, i) => {
        const chosen = String(vals['q' + (i + 1)] || item.a[0][0]);
        const opt = item.a.find((x) => x[0] === chosen) || item.a[0];
        opt[1].forEach((animal) => { scores[animal] = (scores[animal] || 0) + 1; });
      });
      const ranked = Object.keys(scores).sort((a, b) => scores[b] - scores[a] || a.localeCompare(b));
      const top = ranked[0];
      const a = ANIMALS[top];
      const maxScore = Math.max.apply(null, Object.keys(scores).map((k) => scores[k]));
      const out = [];
      out.push(head('YOUR SPIRIT ANIMAL'));
      out.push('Answers scored: ' + QUIZ.length + '   Highest possible score: 7');
      out.push(rule());
      out.push('  ' + top.toUpperCase() + ' - element ' + a.elem);
      out.push('  Traits: ' + a.traits);
      out.push('  Strength: ' + a.strength);
      out.push('  Message: "' + a.msg + '"');
      out.push(rule());
      out.push('SCORES');
      ranked.forEach((k) => {
        const s = scores[k];
        out.push('  ' + (k + '        ').slice(0, 9) + bar(s, Math.max(maxScore, 1), 14) + ' ' + s);
      });
      out.push(rule());
      out.push('RUNNER-UP');
      out.push('  ' + ranked[1] + ' - ' + ANIMALS[ranked[1]].traits + '.');
      out.push('  ' + (scores[ranked[1]] === scores[top] ? 'A tie means both animals describe you; read the pair as one answer.' : 'Read the runner-up as the secondary mode you use under pressure.'));
      out.push(rule());
      out.push('BIRTH MONTH CHART');
      Object.keys(ANIMALS).forEach((k) => {
        out.push('  ' + ANIMALS[k].month.padEnd(11) + k);
      });
      out.push(rule());
      out.push('  This is a playful personality quiz written for the suite, not a');
      out.push('  cultural tradition and not a psychological test. The animals are');
      out.push('  metaphors, and the scoring simply adds up your choices.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 38. Sun, Moon and Rising                                          */
  /* ---------------------------------------------------------------- */
  const SIGN_TEXT = {
    Aries: 'direct, fast to act, allergic to waiting',
    Taurus: 'steady, sensory, slow to move and hard to rush',
    Gemini: 'curious, verbal, quick to switch lanes',
    Cancer: 'protective, memory-led, tuned to atmosphere',
    Leo: 'warm, expressive, wants the work to be seen',
    Virgo: 'precise, useful, quietly self-critical',
    Libra: 'relational, aesthetic, weighing both sides',
    Scorpio: 'intense, private, all-or-nothing loyal',
    Sagittarius: 'expansive, blunt, in it for the meaning',
    Capricorn: 'structured, ambitious, playing a long game',
    Aquarius: 'independent, principled, slightly outside the room',
    Pisces: 'porous, imaginative, fluent in mood'
  };

  add({
    id: 'sun-moon-rising-sign-calculator',
    group: 'Fun & Astrology',
    name: 'Sun, Moon and Rising Sign Calculator',
    desc: 'Computes an accurate sun sign, an approximate Moon sign from lunar mean motion and a rising sign from birth time, latitude and longitude.',
    fields: [
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'time', l: 'Birth time (24h)', t: 'text', v: '08:30' },
      { k: 'lat', l: 'Latitude', t: 'number', v: 28.61, step: 0.01 },
      { k: 'lon', l: 'Longitude (east +)', t: 'number', v: 77.21, step: 0.01 },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: 5.5, step: 0.5 }
    ],
    run: (vals) => {
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const tm = /^(\d{1,2}):(\d{2})/.exec(String(vals.time || '08:30'));
      const hh = tm ? clamp(+tm[1], 0, 23) : 8;
      const mi = tm ? clamp(+tm[2], 0, 59) : 30;
      const lat = clamp(num(vals.lat, 28.61), -66, 66);
      const lon = clamp(num(vals.lon, 77.21), -180, 180);
      const tz = clamp(num(vals.tz, 5.5), -12, 14);
      const days = (jdn(dt.y, dt.m, dt.d) - 2451545) + (hh + mi / 60 - 12) / 24;
      const sunIdx = sunSign(dt.m, dt.d);
      const moonLon = bodyLongitude(BODIES[1], days);
      const moonIdx = Math.floor(moonLon / 30) % 12;
      const jdUt = jdn(dt.y, dt.m, dt.d) - 0.5 + (hh + mi / 60 - tz) / 24;
      const t = (jdUt - 2451545) / 36525;
      const gmst = mod(280.46061837 + 360.98564736629 * (jdUt - 2451545) + 0.000387933 * t * t, 360);
      const lst = mod(gmst + lon, 360);
      const ascDeg = ascendant(lst, lat);
      const ascIdx = Math.floor(ascDeg / 30) % 12;
      const sunE = elemOfSign(sunIdx);
      const moonE = elemOfSign(moonIdx);
      const ascE = elemOfSign(ascIdx);
      const out = [];
      out.push(head('SUN, MOON AND RISING'));
      out.push('Born ' + dateKey(dt) + ' at ' + pad(hh) + ':' + pad(mi) + '  grid ' + n2(lat) + ', ' + n2(lon) + '  UTC' + (tz >= 0 ? '+' : '') + tz);
      out.push(rule());
      out.push('THE BIG THREE');
      out.push('  Sun:     ' + SIGN_NAMES[sunIdx] + ' (' + sunE + ')');
      out.push('  Moon:    ' + SIGN_NAMES[moonIdx] + ' (' + moonE + ') - approximate, ' + n1(moonLon) + ' deg');
      out.push('  Rising:  ' + SIGN_NAMES[ascIdx] + ' (' + ascE + ') - ' + n1(ascDeg) + ' deg');
      out.push(rule());
      out.push('WHAT EACH ONE SAYS');
      out.push('  Sun in ' + SIGN_NAMES[sunIdx] + ': ' + SIGN_TEXT[SIGN_NAMES[sunIdx]] + '.');
      out.push('  This is the core identity people describe when asked what they are.');
      out.push('  Moon in ' + SIGN_NAMES[moonIdx] + ': ' + SIGN_TEXT[SIGN_NAMES[moonIdx]] + '.');
      out.push('  This is the private weather: what you need to feel settled.');
      out.push('  Rising in ' + SIGN_NAMES[ascIdx] + ': ' + SIGN_TEXT[SIGN_NAMES[ascIdx]] + '.');
      out.push('  This is the front door: how you land in a room before you speak.');
      out.push(rule());
      out.push('ELEMENT MIX OF THE BIG THREE');
      const ec = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
      [sunE, moonE, ascE].forEach((e) => { ec[e] += 1; });
      Object.keys(ec).forEach((e) => {
        out.push('  ' + (e + '      ').slice(0, 8) + bar(ec[e], 3, 12) + ' ' + ec[e] + ' of 3');
      });
      const dom = Object.keys(ec).sort((a2, b2) => ec[b2] - ec[a2])[0];
      out.push('  Dominant: ' + dom + '. ' + (dom === 'Fire' ? 'You lead with action and need visible momentum.' : dom === 'Earth' ? 'You lead with practicality and need proof.' : dom === 'Air' ? 'You lead with words and need options.' : 'You lead with feeling and need honesty.'));
      out.push(rule());
      out.push('HOW THEY FIT');
      const combo = (sunE === moonE && moonE === ascE) ? 'triple ' + sunE + ': unusually consistent, and easier to read than most people.' : sunE === moonE ? 'Sun and Moon share an element: what you want and what you need are aligned.' : moonE === ascE ? 'Moon and Rising share an element: your mood is visible before you explain it.' : sunE === ascE ? 'Sun and Rising share an element: your first impression matches your intent.' : 'Three different instincts, so you often explain yourself in layers.';
      out.push('  ' + combo);
      out.push('  Sun ' + SIGN_NAMES[sunIdx] + ' with Moon ' + SIGN_NAMES[moonIdx] + ' is a common pairing in charts');
      out.push('  because the Moon moves about 13 degrees a day.');
      out.push(rule());
      out.push('ACCURACY NOTES');
      out.push('  The Sun sign uses standard cusp dates and is reliable to about a day.');
      out.push('  The Moon moves 12-15 degrees per day, so a four-hour birth-time error');
      out.push('  can move it into a neighbouring sign. The mean-motion value used');
      out.push('  here can be off by several degrees.');
      out.push('  The Rising sign uses local sidereal time, latitude and obliquity, but');
      out.push('  it is very sensitive to the birth time: 15 minutes is roughly a');
      out.push('  quarter of a sign near the horizon. Exact Moon and Ascendant need an');
      out.push('  ephemeris and a verified birth time, not a guess.');
      out.push('  Astrology is a symbolic system, not a measured personality model.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 39. Tarot                                                         */
  /* ---------------------------------------------------------------- */
  const TAROT_MAJORS = [
    ['The Fool', 'a start taken before you feel ready', 'hesitation, or a start that keeps being postponed'],
    ['The Magician', 'skill applied deliberately', 'scattered talent, or talk without a build'],
    ['The High Priestess', 'knowledge held quietly until it is needed', 'ignoring an instinct you already had'],
    ['The Empress', 'growth that needs tending, not forcing', 'depletion from giving without refilling'],
    ['The Emperor', 'structure, boundaries, a clear rule', 'rigidity, or authority used carelessly'],
    ['The Hierophant', 'learning from a tradition worth keeping', 'convention followed past its usefulness'],
    ['The Lovers', 'a choice that defines the relationship', 'avoiding the choice and letting it be made'],
    ['The Chariot', 'forward motion held by discipline', 'effort moving in two directions at once'],
    ['Strength', 'patience as a form of power', 'force used where gentleness would work'],
    ['The Hermit', 'deliberate time alone to think', 'isolation that stopped being useful'],
    ['Wheel of Fortune', 'a cycle turning whether you like it or not', 'resisting a change that is already happening'],
    ['Justice', 'consequence, balance, a fair reckoning', 'a decision dodged or unevenly applied'],
    ['The Hanged Man', 'a pause that changes the angle', 'waiting without purpose'],
    ['Death', 'a clean ending that makes room', 'clinging to something already finished'],
    ['Temperance', 'blending patience and proportion', 'extremes that keep cancelling out'],
    ['The Devil', 'a comfortable trap you can name', 'breaking a pattern, or refusing to see it'],
    ['The Tower', 'a sudden clearing of what was unstable', 'a warning you are choosing to ignore'],
    ['The Star', 'quiet repair and long-range hope', 'hope withheld from yourself'],
    ['The Moon', 'uncertainty, dreams, half-information', 'confusion starting to lift'],
    ['The Sun', 'clarity, warmth, a visible result', 'a delay in something already earned'],
    ['Judgement', 'an honest review, a call you finally answer', 'self-judgement instead of assessment'],
    ['The World', 'completion, a cycle closed properly', 'one loose end keeping the cycle open']
  ];
  const TAROT_SUITS = {
    Wands: 'work, drive, and creative fire',
    Cups: 'feeling, relationships, and intuition',
    Swords: 'thought, conflict, and truth-telling',
    Pentacles: 'money, body, and slow craft'
  };
  const TAROT_RANKS = [
    ['Ace', 'a first seed of'], ['Two', 'a choice within'], ['Three', 'first results in'], ['Four', 'stability within'],
    ['Five', 'friction within'], ['Six', 'balance within'], ['Seven', 'an assessment of'], ['Eight', 'steady practice in'],
    ['Nine', 'near-completion in'], ['Ten', 'a full cycle of'], ['Page', 'a message about'], ['Knight', 'a push toward'],
    ['Queen', 'mastery of'], ['King', 'authority over']
  ];
  const mulberry32 = (a) => () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const seedFrom = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  const tarotDeck = () => {
    const d = [];
    TAROT_MAJORS.forEach((m, i) => d.push({ name: m[0], up: m[1], rev: m[2], arc: 'Major ' + (i + 1) }));
    Object.keys(TAROT_SUITS).forEach((s) => {
      TAROT_RANKS.forEach((r) => {
        d.push({ name: r[0] + ' of ' + s, up: (r[1] + ' ' + TAROT_SUITS[s]), rev: 'blocked or overdone: ' + r[1] + ' ' + TAROT_SUITS[s], arc: s });
      });
    });
    return d;
  };

  add({
    id: 'tarot-card-reading',
    group: 'Fun & Astrology',
    name: 'Tarot Card Reading',
    desc: 'Draws from a full 78-card deck with upright and reversed positions, using a same-question, same-day seed for repeatable readings.',
    fields: [
      { k: 'question', l: 'Your question', t: 'text', v: 'What should I focus on this month?' },
      { k: 'spread', l: 'Spread', t: 'select', v: 'Three cards - situation, action, outcome', opts: ['One card - daily draw', 'Three cards - situation, action, outcome', 'Five cards - deep dive'] },
      { k: 'note', l: 'Your name (optional)', t: 'text', v: 'Asha' }
    ],
    run: (vals) => {
      const question = String(vals.question || 'What should I focus on?').trim() || 'What should I focus on?';
      const spread = String(vals.spread || 'Three cards');
      const note = String(vals.note || '').trim();
      const n = spread.indexOf('One') === 0 ? 1 : spread.indexOf('Five') === 0 ? 5 : 3;
      const positions = n === 1 ? ['Today'] : n === 5 ? ['Situation', 'Obstacle', 'Advice', 'Outcome', 'Wildcard'] : ['Situation', 'Action', 'Outcome'];
      const today = new Date();
      const dayKey = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
      const rand = mulberry32(seedFrom(question.toLowerCase() + '|' + dayKey + '|' + n));
      const deck = tarotDeck();
      const drawn = [];
      const used = {};
      while (drawn.length < n && drawn.length < deck.length) {
        const idx = Math.floor(rand() * deck.length);
        if (used[idx]) continue;
        used[idx] = true;
        const card = deck[idx];
        const reversed = rand() < 0.34;
        drawn.push({ card: card, reversed: reversed });
      }
      const out = [];
      out.push(head('TAROT READING'));
      out.push('Question: ' + question);
      if (note) out.push('Querent: ' + note);
      out.push('Spread: ' + spread + '   Date: ' + dayKey);
      out.push('Seed: the same question on the same day returns the same cards.');
      out.push(rule());
      drawn.forEach((d, i) => {
        out.push('  ' + positions[i] + ': ' + d.card.name + (d.reversed ? ' (reversed)' : ' (upright)'));
        out.push('      ' + (d.reversed ? d.card.rev : d.card.up));
        out.push('      arcana: ' + d.card.arc);
        out.push('');
      });
      out.push(rule());
      out.push('READING THE SPREAD');
      const first = drawn[0];
      const last = drawn[drawn.length - 1];
      out.push('  The opening card sets the theme: ' + first.card.name + ' asks about ' + (first.reversed ? first.card.rev : first.card.up) + '.');
      if (n >= 3) {
        const act = drawn[1];
        out.push('  The middle card is the move: ' + act.card.name + (act.reversed ? ' reversed suggests naming what is stuck.' : ' suggests acting on the obvious next step.'));
      }
      out.push('  The closing card is the direction, not a guarantee: ' + last.card.name + ', ' + (last.reversed ? last.card.rev : last.card.up) + '.');
      out.push(rule());
      out.push('SYNTHESIS');
      const majorCount = drawn.filter((d) => d.card.arc.indexOf('Major') === 0).length;
      const suitCounts = {};
      drawn.forEach((d) => {
        if (d.card.arc.indexOf('Major') < 0) suitCounts[d.card.arc] = (suitCounts[d.card.arc] || 0) + 1;
      });
      out.push('  Major arcana in this draw: ' + majorCount + ' of ' + n + (majorCount >= 2 ? ' - a bigger-than-usual turning point is in play.' : ' - mostly everyday material.'));
      if (Object.keys(suitCounts).length) {
        out.push('  Suit presence: ' + Object.keys(suitCounts).map((s) => s + ' x' + suitCounts[s]).join(', '));
      }
      const revCount = drawn.filter((d) => d.reversed).length;
      out.push('  Reversed cards: ' + revCount + ' of ' + n + (revCount > n / 2 ? ' - the reading is more about blocks than events.' : ' - the reading leans forward.'));
      out.push('  Practical next step: write one sentence answering your own question,');
      out.push('  then pick the smallest action that would make it more true this week.');
      out.push(rule());
      out.push('  Tarot is a reflective storytelling tool. Nothing here predicts the');
      out.push('  future or replaces advice from a doctor, lawyer or accountant.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 40. Vertical jump                                                 */
  /* ---------------------------------------------------------------- */
  add({
    id: 'vertical-jump-calculator',
    group: 'Health & Fitness',
    name: 'Vertical Jump Calculator',
    desc: 'Gets jump height from two reach values, flight time or a direct measure, then estimates peak power with Sayers and Bahamonde equations.',
    fields: [
      { k: 'mode', l: 'Measurement method', t: 'select', v: 'Reach difference', opts: ['Reach difference', 'Flight time', 'Direct height'] },
      { k: 'unit', l: 'Units', t: 'select', v: 'cm', opts: ['cm', 'in'] },
      { k: 'stand', l: 'Standing reach', t: 'number', v: 220, step: 0.5 },
      { k: 'jumpReach', l: 'Jumping reach', t: 'number', v: 278, step: 0.5 },
      { k: 'flight', l: 'Flight time (s)', t: 'number', v: 0.55, step: 0.01 },
      { k: 'direct', l: 'Direct jump height', t: 'number', v: 55, step: 0.5 },
      { k: 'mass', l: 'Body mass (kg)', t: 'number', v: 70, step: 0.5 },
      { k: 'height', l: 'Standing height (cm)', t: 'number', v: 175, step: 0.5 }
    ],
    run: (vals) => {
      const mode = String(vals.mode || 'Reach difference');
      const unit = String(vals.unit || 'cm');
      const toCm = (v) => (unit === 'in' ? v * 2.54 : v);
      const stand = clamp(num(vals.stand, 220), 100, 300);
      const jumpReach = clamp(num(vals.jumpReach, 278), 100, 400);
      const flight = clamp(num(vals.flight, 0.55), 0.2, 1.5);
      const direct = clamp(num(vals.direct, 55), 5, 150);
      const mass = clamp(num(vals.mass, 70), 30, 200);
      const heightCm = clamp(num(vals.height, 175), 120, 230);
      let jump = 0;
      if (mode === 'Reach difference') jump = Math.max(0, toCm(jumpReach - stand));
      else if (mode === 'Flight time') jump = (9.81 * flight * flight / 8) * 100;
      else jump = toCm(direct);
      const jumpM = jump / 100;
      const flightFromJump = Math.sqrt(8 * jumpM / 9.81);
      const sayers = 60.7 * jump + 45.3 * mass - 2055;
      const bahamonde = 78.6 * jump + 60.3 * mass - 15.3 * heightCm - 1308;
      const relative = safeDiv(sayers, mass, 0);
      const band = jump < 25 ? 'below typical recreational range' : jump < 35 ? 'recreational' : jump < 45 ? 'decent for most team sports' : jump < 55 ? 'good, above average for recreational athletes' : jump < 65 ? 'excellent' : 'elite level';
      const out = [];
      out.push(head('VERTICAL JUMP'));
      out.push('Method: ' + mode + '   Units: ' + unit + '   Body mass: ' + n1(mass) + ' kg');
      out.push(rule());
      out.push('JUMP HEIGHT');
      out.push('  Result: ' + n1(jump) + ' cm (' + n1(jump / 2.54) + ' in)');
      if (mode === 'Reach difference') {
        out.push('  Standing reach ' + n1(stand) + ' -> jumping reach ' + n1(jumpReach) + ' = ' + n1(jumpReach - stand) + (unit === 'in' ? ' in' : ' cm'));
        out.push('  Difference in cm: ' + n1(jump) + ' (best of three attempts is the usual protocol)');
      } else if (mode === 'Flight time') {
        out.push('  Flight time ' + n2(flight) + ' s gives h = g*t^2/8 = ' + n1(jump) + ' cm');
        out.push('  This assumes the phone or mat measured only the airborne phase.');
      } else {
        out.push('  Direct measurement entered: ' + n1(jump) + ' cm');
        out.push('  Estimated flight time for this height: ' + n2(flightFromJump) + ' s');
      }
      out.push(rule());
      out.push('POWER ESTIMATES');
      out.push('  Sayers peak power:      ' + fmt(sayers, 0) + ' W');
      out.push('  Bahamonde peak power:   ' + fmt(bahamonde, 0) + ' W');
      out.push('  Relative power:         ' + n1(relative) + ' W/kg (Sayers)');
      out.push('  Average of the two:     ' + fmt((sayers + bahamonde) / 2, 0) + ' W');
      out.push('');
      out.push('  Sayers:     P = 60.7 x jump(cm) + 45.3 x mass(kg) - 2055');
      out.push('  Bahamonde:  P = 78.6 x jump(cm) + 60.3 x mass(kg) - 15.3 x height(cm) - 1308');
      out.push('  Both are jump-and-reach regressions: they estimate peak power from');
      out.push('  a countermovement jump and are not a force plate measurement.');
      out.push(rule());
      out.push('BANDS FOR ADULTS (rough)');
      out.push('  under 25 cm   below recreational range');
      out.push('  25-35 cm      recreational');
      out.push('  35-45 cm      decent for most team sports');
      out.push('  45-55 cm      good');
      out.push('  55-65 cm      excellent');
      out.push('  over 65 cm    elite');
      out.push('  Your jump is ' + band + '.');
      out.push(rule());
      out.push('TESTING NOTES');
      out.push('  Warm up, then take three attempts with full recovery and record the');
      out.push('  best. A standing reach measured flat-footed is the reference; if you');
      out.push('  measure it on tiptoe the jump will look 3-5 cm smaller.');
      out.push('  Consistency matters more than the daily number: track a weekly best.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 41. WAR                                                           */
  /* ---------------------------------------------------------------- */
  const POS_ADJ = { C: 12.5, SS: 7.5, '2B': 2.5, '3B': 2.0, CF: 2.5, LF: -7.5, RF: -7.5, '1B': -12.5, DH: -17.5 };
  const WOBA_W = { bb: 0.69, hbp: 0.72, b1: 0.88, b2: 1.27, b3: 1.62, hr: 2.10 };

  add({
    id: 'war-calculator',
    group: 'Sports',
    name: 'WAR Calculator (Baseball)',
    desc: 'Estimates wins above replacement for a position player or pitcher, showing batting, fielding, positional and replacement components.',
    fields: [
      { k: 'mode', l: 'Player type', t: 'select', v: 'Position player', opts: ['Position player', 'Pitcher'] },
      { k: 'pa', l: 'Plate appearances', t: 'number', v: 600, step: 1 },
      { k: 'b1', l: 'Singles', t: 'number', v: 90, step: 1 },
      { k: 'b2', l: 'Doubles', t: 'number', v: 25, step: 1 },
      { k: 'b3', l: 'Triples', t: 'number', v: 3, step: 1 },
      { k: 'hr', l: 'Home runs', t: 'number', v: 20, step: 1 },
      { k: 'bb', l: 'Walks', t: 'number', v: 60, step: 1 },
      { k: 'hbp', l: 'Hit by pitch', t: 'number', v: 5, step: 1 },
      { k: 'sb', l: 'Stolen bases', t: 'number', v: 10, step: 1 },
      { k: 'cs', l: 'Caught stealing', t: 'number', v: 4, step: 1 },
      { k: 'drs', l: 'Defensive runs saved', t: 'number', v: 5, step: 1 },
      { k: 'pos', l: 'Position', t: 'select', v: 'SS', opts: ['C', 'SS', '2B', '3B', 'CF', 'LF', 'RF', '1B', 'DH'] },
      { k: 'ip', l: 'Pitcher: innings (e.g. 180.1)', t: 'text', v: '180.1' },
      { k: 'pk', l: 'Pitcher: strikeouts', t: 'number', v: 180, step: 1 },
      { k: 'pbb', l: 'Pitcher: walks', t: 'number', v: 50, step: 1 },
      { k: 'phr', l: 'Pitcher: home runs allowed', t: 'number', v: 20, step: 1 },
      { k: 'pruns', l: 'Pitcher: runs allowed', t: 'number', v: 75, step: 1 },
      { k: 'lg', l: 'League runs per game', t: 'number', v: 4.5, step: 0.01 }
    ],
    run: (vals) => {
      const mode = String(vals.mode || 'Position player');
      const lgRPG = clamp(num(vals.lg, 4.5), 2.5, 8);
      const rpw = 1.5 * lgRPG + 3;
      const out = [];
      out.push(head('WAR ESTIMATE - ' + mode.toUpperCase()));
      out.push('League: ' + n2(lgRPG) + ' runs per game   Runs per win used: ' + n2(rpw));
      out.push(rule());
      let war = 0;
      if (mode === 'Position player') {
        const pa = clamp(num(vals.pa, 0), 0, 800);
        const b1 = clamp(num(vals.b1, 0), 0, 300);
        const b2 = clamp(num(vals.b2, 0), 0, 100);
        const b3 = clamp(num(vals.b3, 0), 0, 40);
        const hr = clamp(num(vals.hr, 0), 0, 80);
        const bb = clamp(num(vals.bb, 0), 0, 200);
        const hbp = clamp(num(vals.hbp, 0), 0, 40);
        const sb = clamp(num(vals.sb, 0), 0, 100);
        const cs = clamp(num(vals.cs, 0), 0, 50);
        const drs = clamp(num(vals.drs, -30), -40, 40);
        const pos = POS_ADJ[String(vals.pos || 'SS')] !== undefined ? String(vals.pos || 'SS') : 'SS';
        const hits = b1 + b2 + b3 + hr;
        const ab = Math.max(1, pa - bb - hbp);
        const wobaNum = WOBA_W.bb * bb + WOBA_W.hbp * hbp + WOBA_W.b1 * b1 + WOBA_W.b2 * b2 + WOBA_W.b3 * b3 + WOBA_W.hr * hr;
        const woba = safeDiv(wobaNum, ab + bb + hbp, 0.315);
        const lgWoba = 0.315;
        const wRAA = (woba - lgWoba) / 1.22 * pa;
        const bsr = 0.2 * sb - 0.42 * cs;
        const bat = wRAA + bsr;
        const posAdj = POS_ADJ[pos] * pa / 600;
        const rep = 20 * pa / 600;
        const rar = bat + drs + posAdj + rep;
        war = rar / rpw;
        out.push('BATTING LINE');
        out.push('  PA ' + fmt(pa, 0) + ' | ' + fmt(hits, 0) + ' hits: ' + fmt(b1, 0) + ' 1B, ' + fmt(b2, 0) + ' 2B, ' + fmt(b3, 0) + ' 3B, ' + fmt(hr, 0) + ' HR');
        out.push('  Walks ' + fmt(bb, 0) + ' | HBP ' + fmt(hbp, 0) + ' | SB/CS ' + fmt(sb, 0) + '/' + fmt(cs, 0));
        out.push('  AVG ' + n3(safeDiv(hits, ab, 0)) + ' | OBP ' + n3(safeDiv(hits + bb + hbp, ab + bb + hbp, 0)) + ' | SLG ' + n3(safeDiv(b1 + 2 * b2 + 3 * b3 + 4 * hr, ab, 0)));
        out.push('  wOBA ' + n3(woba) + ' (league 0.315)');
        out.push(rule());
        out.push('RUNS ABOVE REPLACEMENT');
        out.push('  Batting (wRAA)      ' + (wRAA >= 0 ? '+' : '') + n1(wRAA));
        out.push('  Baserunning         ' + (bsr >= 0 ? '+' : '') + n1(bsr));
        out.push('  Fielding (DRS)      ' + (drs >= 0 ? '+' : '') + n1(drs));
        out.push('  Position (' + pos + ')      ' + (posAdj >= 0 ? '+' : '') + n1(posAdj));
        out.push('  Replacement level   +' + n1(rep));
        out.push('  Total RAR           ' + (rar >= 0 ? '+' : '') + n1(rar));
        out.push(rule());
        out.push('  wRAA = ((wOBA - lgwOBA) / 1.22) x PA');
        out.push('  Positional runs are the standard per-1350-inning values, scaled to PA.');
        out.push('  Replacement level is 20 runs per 600 PA, the usual planning figure.');
      } else {
        const ipObj = parseInnings(vals.ip) || parseInnings('180.1');
        const ip = Math.max(ipObj.ip, 1);
        const k = clamp(num(vals.pk, 0), 0, 400);
        const bbp = clamp(num(vals.pbb, 0), 0, 200);
        const hrp = clamp(num(vals.phr, 0), 0, 80);
        const runs = clamp(num(vals.pruns, 0), 0, 300);
        const ra9 = 9 * runs / ip;
        const fip = (13 * hrp + 3 * (bbp + 6) - 2 * k) / ip + 3.15;
        const lgRA9 = lgRPG * 1.0;
        const pitchRuns = (lgRA9 - ra9) / 9 * ip;
        const fipRuns = (lgRA9 - fip) / 9 * ip;
        const rep = ip / 9 * 1.2;
        const rar = pitchRuns + rep;
        war = rar / rpw;
        out.push('PITCHING LINE');
        out.push('  ' + ipObj.display + ' IP (' + fmt(ip, 2) + '), ' + fmt(k, 0) + ' K, ' + fmt(bbp, 0) + ' BB, ' + fmt(hrp, 0) + ' HR, ' + fmt(runs, 0) + ' R');
        out.push('  RA9 ' + n2(ra9) + ' | league RA9 about ' + n2(lgRA9));
        out.push('  FIP ' + n2(fip) + ' (13*HR + 3*BB - 2*K)/IP + 3.15, a defence-independent check');
        out.push(rule());
        out.push('RUNS ABOVE REPLACEMENT');
        out.push('  Runs prevented vs average  ' + (pitchRuns >= 0 ? '+' : '') + n1(pitchRuns));
        out.push('  FIP-based equivalent       ' + (fipRuns >= 0 ? '+' : '') + n1(fipRuns));
        out.push('  Replacement level          +' + n1(rep));
        out.push('  Total RAR                  ' + (rar >= 0 ? '+' : '') + n1(rar));
        out.push(rule());
        out.push('  Replacement level here assumes a fringe pitcher is about 1.2 runs');
        out.push('  per nine worse than league average. Leverage, defence and park are');
        out.push('  not included, so closers and extreme parks will read low.');
      }
      out.push(rule());
      out.push('WAR');
      out.push('  Estimated WAR: ' + n2(war));
      out.push('  Grade: ' + (war >= 7 ? 'MVP-level season' : war >= 5 ? 'star' : war >= 3.5 ? 'All-Star calibre' : war >= 2 ? 'good regular' : war >= 1 ? 'solid contributor' : war >= 0 ? 'bench / replacement level' : 'below replacement'));
      out.push('  Approximate market value: ' + fmt(war * 8, 1) + ' million dollars at 8M per win (illustrative only)');
      out.push(rule());
      out.push('WHY YOUR NUMBER MAY DIFFER');
      out.push('  WAR has no single official formula. FanGraphs and Baseball');
      out.push('  Reference use different defensive inputs, different replacement');
      out.push('  levels and different park adjustments, so the same season can');
      out.push('  differ by a win or more between systems.');
      out.push('  This estimate uses linear weights for batting, your DRS figure for');
      out.push('  fielding, standard positional adjustments and a 20-runs-per-600-PA');
      out.push('  replacement level. It is a transparent approximation, not an');
      out.push('  official leaderboard value.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 42. Weight loss                                                   */
  /* ---------------------------------------------------------------- */
  const ACTIVITY = { Sedentary: 1.2, Light: 1.375, Moderate: 1.55, Very: 1.725, Athlete: 1.9 };
  const bmrOf = (w, h, age, sex) => 10 * w + 6.25 * h - 5 * age + (sex === 'Male' ? 5 : -161);
  const simulateLoss = (startW, goalW, deficit, sex, age, h, act) => {
    const tdee0 = bmrOf(startW, h, age, sex) * act;
    const intake = Math.max(tdee0 - deficit, sex === 'Male' ? 1500 : 1200);
    let w = startW;
    let weeks = 0;
    let totalLoss = 0;
    while (w > goalW && weeks < 260) {
      weeks += 1;
      for (let d = 0; d < 7; d += 1) {
        if (w <= goalW) break;
        const tdee = bmrOf(w, h, age, sex) * act;
        const delta = (intake - tdee) / 7700;
        w += delta;
        totalLoss -= delta;
      }
    }
    return { weeks: weeks, intake: intake, final: w, tdee0: tdee0, totalLoss: totalLoss };
  };

  add({
    id: 'weight-loss-calculator',
    group: 'Health & Fitness',
    name: 'Weight Loss Calculator',
    desc: 'Projects a goal timeline from body measurements and a calorie deficit, recomputing energy needs as weight falls.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'Female', opts: ['Female', 'Male'] },
      { k: 'age', l: 'Age', t: 'number', v: 32, step: 1 },
      { k: 'height', l: 'Height (cm)', t: 'number', v: 165, step: 0.5 },
      { k: 'weight', l: 'Current weight (kg)', t: 'number', v: 78, step: 0.5 },
      { k: 'goal', l: 'Goal weight (kg)', t: 'number', v: 70, step: 0.5 },
      { k: 'activity', l: 'Activity level', t: 'select', v: 'Moderate', opts: ['Sedentary', 'Light', 'Moderate', 'Very', 'Athlete'] },
      { k: 'deficit', l: 'Daily deficit (kcal)', t: 'number', v: 500, step: 50 },
      { k: 'protein', l: 'Protein target (g per kg)', t: 'number', v: 1.6, step: 0.1 }
    ],
    run: (vals) => {
      const sex = String(vals.sex || 'Female');
      const age = clamp(num(vals.age, 32), 14, 90);
      const h = clamp(num(vals.height, 165), 120, 220);
      const w0 = clamp(num(vals.weight, 78), 35, 250);
      const goal = clamp(num(vals.goal, 70), 30, 250);
      const actKey = String(vals.activity || 'Moderate');
      const act = ACTIVITY[actKey] || 1.55;
      const deficit = clamp(num(vals.deficit, 500), 0, 1500);
      const protPerKg = clamp(num(vals.protein, 1.6), 0.8, 3);
      const bmr = bmrOf(w0, h, age, sex);
      const tdee = bmr * act;
      const bmi = safeDiv(w0, Math.pow(h / 100, 2), 0);
      const out = [];
      out.push(head('WEIGHT LOSS PROJECTION'));
      out.push(sex + ', ' + fmt(age, 0) + ' years, ' + n1(h) + ' cm, ' + n1(w0) + ' kg -> goal ' + n1(goal) + ' kg');
      out.push('Activity: ' + actKey + ' (x' + n2(act) + ')   Deficit: ' + fmt(deficit, 0) + ' kcal/day');
      out.push(rule());
      out.push('ENERGY NOW');
      out.push('  BMR (Mifflin-St Jeor): ' + fmt(bmr, 0) + ' kcal/day');
      out.push('  TDEE with activity:    ' + fmt(tdee, 0) + ' kcal/day');
      out.push('  BMI: ' + n1(bmi) + ' (' + (bmi < 18.5 ? 'underweight' : bmi < 25 ? 'normal range' : bmi < 30 ? 'overweight range' : 'obese range') + ')');
      out.push('  Difference to goal: ' + n1(Math.abs(w0 - goal)) + ' kg');
      out.push('');
      out.push('  BMR = 10 x weight + 6.25 x height - 5 x age ' + (sex === 'Male' ? '+ 5' : '- 161'));
      out.push(rule());
      if (goal >= w0) {
        out.push('GOAL CHECK');
        out.push('  Your goal is at or above your current weight, so a deficit plan');
        out.push('  cannot take you there. Set the goal below current weight, or use');
        out.push('  the maintenance number above as the starting point for a surplus.');
        return out.join('\n');
      }
      const sim = simulateLoss(w0, goal, deficit, sex, age, h, act);
      const days = sim.weeks * 7;
      const target = new Date(Date.now() + days * 86400000);
      const firstWeek = deficit * 7 / 7700;
      const pctWeek = safeDiv(firstWeek, w0, 0) * 100;
      out.push('PROJECTION');
      out.push('  Starting deficit: ' + fmt(deficit, 0) + ' kcal/day = ' + fmt(deficit * 7, 0) + ' kcal/week');
      out.push('  Expected loss, week one: ' + n2(firstWeek) + ' kg (' + n2(pctWeek) + '% of body weight)');
      out.push('  Intake used in the model: ' + fmt(sim.intake, 0) + ' kcal/day (held constant)');
      out.push('  Time to goal: ' + fmt(sim.weeks, 0) + ' weeks (' + fmt(days, 0) + ' days)');
      out.push('  Date if you start today: ' + target.getFullYear() + '-' + pad(target.getMonth() + 1) + '-' + pad(target.getDate()));
      out.push('  Total loss modelled: ' + n1(sim.totalLoss) + ' kg');
      out.push('');
      out.push('WHY IT SLOWS DOWN');
      out.push('  A fixed intake meets a falling TDEE as you get lighter, so the real');
      out.push('  deficit shrinks. Week one is almost always the fastest week.');
      out.push(rule());
      out.push('SCENARIOS FROM TODAY');
      [250, 500, 750].forEach((d) => {
        const s2 = simulateLoss(w0, goal, d, sex, age, h, act);
        out.push('  Deficit ' + pad(d, 3) + ' kcal/day -> ' + fmt(s2.weeks, 0) + ' weeks (' + fmt(s2.weeks * 7, 0) + ' days), intake ' + fmt(s2.intake, 0) + ' kcal/day');
      });
      out.push(rule());
      out.push('AT GOAL');
      const bmrG = bmrOf(goal, h, age, sex);
      const tdeeG = bmrG * act;
      out.push('  New BMR: ' + fmt(bmrG, 0) + ' kcal/day');
      out.push('  Maintenance calories at goal: ' + fmt(tdeeG, 0) + ' kcal/day');
      out.push('  To keep losing at that weight you would need intake below that.');
      out.push(rule());
      out.push('MACROS AT THE MODELLED INTAKE');
      const proteinG = Math.round(protPerKg * w0);
      const proteinKcal = proteinG * 4;
      const fatKcal = sim.intake * 0.27;
      const carbKcal = Math.max(0, sim.intake - proteinKcal - fatKcal);
      out.push('  Protein: ' + proteinG + ' g (' + fmt(proteinKcal, 0) + ' kcal)');
      out.push('  Fat:     ' + fmt(fatKcal / 9, 0) + ' g (' + fmt(fatKcal, 0) + ' kcal)');
      out.push('  Carbs:   ' + fmt(carbKcal / 4, 0) + ' g (' + fmt(carbKcal, 0) + ' kcal)');
      out.push('  Protein at ' + n1(protPerKg) + ' g/kg helps keep muscle while losing fat.');
      out.push(rule());
      out.push('SAFETY CHECKS');
      out.push('  ' + (sim.intake < (sex === 'Male' ? 1500 : 1200) + 1 ? 'Intake hit the safety floor: the plan was capped at ' + (sex === 'Male' ? 1500 : 1200) + ' kcal/day.' : 'Intake stays above the usual floor of ' + (sex === 'Male' ? 1500 : 1200) + ' kcal/day.'));
      out.push('  ' + (pctWeek > 1 ? 'Week one is faster than 1% of body weight, which is quick; expect more muscle loss and more hunger.' : 'Loss rate is within about 1% of body weight per week, which is the usual sustainable band.'));
      out.push('  Very low intakes need medical supervision, especially with any');
      out.push('  medication, pregnancy, diabetes or a history of disordered eating.');
      out.push('  Projections are models, not promises: water, glycogen, adherence and');
      out.push('  measurement error all move the scale week to week.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 43. Lucky number                                                  */
  /* ---------------------------------------------------------------- */
  const LUCKY_ATTR = {
    1: { c: 'gold', d: 'Sunday', t: 'start something you have been postponing' },
    2: { c: 'silver', d: 'Monday', t: 'make the call you are dreading' },
    3: { c: 'yellow', d: 'Thursday', t: 'say the idea out loud to one person' },
    4: { c: 'green', d: 'Saturday', t: 'fix the small broken thing at home' },
    5: { c: 'turquoise', d: 'Wednesday', t: 'change one routine on purpose' },
    6: { c: 'rose', d: 'Friday', t: 'do a favour with no receipt' },
    7: { c: 'violet', d: 'Monday', t: 'take an hour with no input at all' },
    8: { c: 'charcoal', d: 'Tuesday', t: 'ask for the number in writing' },
    9: { c: 'white', d: 'Thursday', t: 'finish and close one loop' }
  };

  add({
    id: 'what-is-my-lucky-number',
    group: 'Fun & Astrology',
    name: 'What Is My Lucky Number',
    desc: 'Combines Life Path, birth day and name numerology into a single lucky number with a colour, day and number set.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Asha Verma' },
      { k: 'dob', l: 'Birth date', t: 'text', v: '1990-05-14' },
      { k: 'method', l: 'Blend', t: 'select', v: 'Life Path + Name', opts: ['Life Path + Name', 'Life Path only', 'Name only'] }
    ],
    run: (vals) => {
      const name = String(vals.name || 'Asha Verma').trim() || 'Asha Verma';
      const dt = parseDate(vals.dob) || { y: 1990, m: 5, d: 14 };
      const method = String(vals.method || 'Life Path + Name');
      const lp = reduceNum(String(dt.y) + pad(dt.m) + pad(dt.d), true).value;
      const dayNum = reduceNum(dt.d, true).value;
      const nameNum = reduceNum(letterSum(name, PY_MAP), true).value;
      const single = (x) => reduceNum(x, false).value;
      const lpS = single(lp);
      const nmS = single(nameNum);
      const dyS = single(dayNum);
      let core = lpS;
      if (method === 'Name only') core = nmS;
      else if (method === 'Life Path only') core = lpS;
      else core = single(lpS + nmS + dyS);
      const attr = LUCKY_ATTR[core] || LUCKY_ATTR[7];
      const seedStr = name.toLowerCase() + '|' + dateKey(dt) + '|' + core;
      const rand = mulberry32(seedFrom(seedStr));
      const set = [];
      const used = {};
      while (set.length < 6) {
        const n = 1 + Math.floor(rand() * 49);
        if (used[n]) continue;
        used[n] = true;
        set.push(n);
      }
      set.sort((a, b) => a - b);
      const out = [];
      out.push(head('YOUR LUCKY NUMBER'));
      out.push('Name: ' + name + '   Birth date: ' + dateKey(dt) + '   Method: ' + method);
      out.push(rule());
      out.push('WORKING');
      out.push('  Life Path:   ' + String(dt.y) + pad(dt.m) + pad(dt.d) + ' -> ' + lp + (lp > 9 ? ' -> ' + lpS : ''));
      out.push('  Birth day:   ' + dt.d + ' -> ' + dayNum + (dayNum > 9 ? ' -> ' + dyS : ''));
      out.push('  Name number: ' + letterSum(name, PY_MAP) + ' -> ' + nameNum + (nameNum > 9 ? ' -> ' + nmS : ''));
      out.push('  Blend:       ' + lpS + ' + ' + nmS + ' + ' + dyS + ' = ' + (lpS + nmS + dyS) + ' -> ' + core);
      out.push(rule());
      out.push('LUCKY NUMBER: ' + core);
      out.push('  Colour:  ' + attr.c);
      out.push('  Day:     ' + attr.d);
      out.push('  Nudge:   ' + attr.t);
      out.push('  Element: ' + ['Fire', 'Earth', 'Air', 'Water'][mod(core - 1, 4)]);
      out.push(rule());
      out.push('YOUR NUMBER SET');
      out.push('  ' + set.map((x) => pad(x)).join('   '));
      out.push('  Sum: ' + set.reduce((s, x) => s + x, 0) + ' -> digit root ' + single(set.reduce((s, x) => s + x, 0)));
      out.push('  Bonus number: ' + pad(1 + (core * 7) % 20) + ' (kept in the 1-20 range)');
      out.push('  The set is generated deterministically from your name and date, so');
      out.push('  the same inputs always give the same numbers.');
      out.push(rule());
      out.push('HOW TO USE IT');
      out.push('  Treat the number as a prompt, not a probability. It cannot change');
      out.push('  lottery odds, and any system claiming otherwise is selling something.');
      out.push('  What it can do is give you a fixed day to make the call, send the');
      out.push('  message, or start the thing.');
      out.push(rule());
      out.push('Numerology is a traditional symbolic system with no predictive power');
      out.push('in tests. Enjoy it as a ritual, not as evidence.');
      return out.join('\n');
    }
  });

  /* ---------------------------------------------------------------- */
  /* 44. Word to phone number                                          */
  /* ---------------------------------------------------------------- */
  const T9 = { A: 2, B: 2, C: 2, D: 3, E: 3, F: 3, G: 4, H: 4, I: 4, J: 5, K: 5, L: 5, M: 6, N: 6, O: 6, P: 7, Q: 7, R: 7, S: 7, T: 8, U: 8, V: 8, W: 9, X: 9, Y: 9, Z: 9 };
  const WORD_BANK = ['ace', 'act', 'add', 'age', 'aid', 'aim', 'air', 'ale', 'all', 'and', 'ant', 'any', 'ape', 'apt', 'arc', 'are', 'arm', 'art', 'ash', 'ask', 'ate', 'awe', 'bad', 'bag', 'ban', 'bar', 'bat', 'bay', 'bed', 'bee', 'bet', 'bid', 'big', 'bin', 'bit', 'bow', 'box', 'boy', 'bud', 'bug', 'bus', 'buy', 'cab', 'cad', 'can', 'cap', 'car', 'cat', 'cod', 'cog', 'cop', 'cot', 'cow', 'cry', 'cub', 'cue', 'cup', 'cut', 'dad', 'dam', 'day', 'den', 'dew', 'did', 'dig', 'dim', 'din', 'dip', 'dog', 'dot', 'dry', 'dub', 'due', 'dug', 'ear', 'eat', 'eel', 'egg', 'ego', 'end', 'era', 'eve', 'eye', 'fad', 'fan', 'far', 'fat', 'fed', 'fee', 'few', 'fib', 'fig', 'fin', 'fir', 'fit', 'fix', 'flu', 'fly', 'fog', 'for', 'fox', 'fry', 'fun', 'fur', 'gap', 'gas', 'gel', 'gem', 'get', 'gig', 'gin', 'got', 'gum', 'gun', 'gut', 'gym', 'had', 'hag', 'ham', 'has', 'hat', 'hay', 'hem', 'hen', 'her', 'hid', 'him', 'hip', 'his', 'hit', 'hog', 'hop', 'hot', 'how', 'hub', 'hue', 'hug', 'hum', 'hut', 'ice', 'icy', 'ill', 'ink', 'inn', 'ion', 'ire', 'irk', 'its', 'ivy', 'jab', 'jam', 'jar', 'jaw', 'jay', 'jet', 'jig', 'job', 'jog', 'joy', 'jug', 'keg', 'key', 'kid', 'kin', 'kit', 'lab', 'lad', 'lag', 'lap', 'law', 'lay', 'led', 'leg', 'let', 'lid', 'lie', 'lip', 'lit', 'log', 'lot', 'low', 'mad', 'man', 'map', 'mat', 'may', 'men', 'met', 'mid', 'mix', 'mob', 'mop', 'mud', 'mug', 'nap', 'net', 'new', 'nil', 'nip', 'nod', 'nor', 'not', 'now', 'nut', 'oak', 'oar', 'oat', 'odd', 'ode', 'off', 'oil', 'old', 'one', 'opt', 'orb', 'ore', 'our', 'out', 'owe', 'owl', 'own', 'pad', 'pal', 'pan', 'par', 'pat', 'paw', 'pay', 'pea', 'peg', 'pen', 'pet', 'pie', 'pig', 'pin', 'pit', 'ply', 'pod', 'pop', 'pot', 'pro', 'pry', 'pub', 'pug', 'pun', 'pup', 'put', 'rag', 'ram', 'ran', 'rap', 'rat', 'raw', 'ray', 'red', 'ref', 'rib', 'rid', 'rig', 'rim', 'rip', 'rob', 'rod', 'rot', 'row', 'rub', 'rug', 'rum', 'run', 'rut', 'sad', 'sag', 'sap', 'sat', 'saw', 'say', 'sea', 'see', 'set', 'sew', 'she', 'shy', 'sin', 'sip', 'sir', 'sit', 'six', 'ski', 'sky', 'sly', 'sob', 'sod', 'son', 'sow', 'soy', 'spa', 'spy', 'sub', 'sue', 'sum', 'sun', 'tab', 'tag', 'tan', 'tap', 'tar', 'tax', 'tea', 'ten', 'the', 'tie', 'tin', 'tip', 'toe', 'ton', 'too', 'top', 'tow', 'toy', 'try', 'tub', 'tug', 'two', 'urn', 'use', 'van', 'vat', 'vet', 'via', 'vie', 'vow', 'wad', 'wag', 'war', 'was', 'wax', 'way', 'web', 'wed', 'wet', 'who', 'why', 'wig', 'win', 'wit', 'won', 'wry', 'yak', 'yam', 'yap', 'yes', 'yet', 'you', 'zap', 'zip', 'zoo'];
  const wordCode = (w) => w.toUpperCase().split('').map((c) => T9[c] || '').join('');
  const WORD_BY_CODE = {};
  WORD_BANK.forEach((w) => {
    const c = wordCode(w);
    if (!WORD_BY_CODE[c]) WORD_BY_CODE[c] = [];
    WORD_BY_CODE[c].push(w);
  });

  add({
    id: 'word-to-phone-number-converter',
    group: 'Auto & Tech',
    name: 'Word to Phone Number Converter',
    desc: 'Converts vanity text to T9 digits and back, with the keypad mapping, possible letter combinations and dictionary matches.',
    fields: [
      { k: 'mode', l: 'Direction', t: 'select', v: 'Words to digits', opts: ['Words to digits', 'Digits to words'] },
      { k: 'text', l: 'Words or phrase', t: 'text', v: '1-800-FLOWERS' },
      { k: 'digits', l: 'Digits to decode', t: 'text', v: '435569' }
    ],
    run: (vals) => {
      const mode = String(vals.mode || 'Words to digits');
      const text = String(vals.text || '').trim();
      const digitsIn = String(vals.digits || '').replace(/\D/g, '');
      const out = [];
      out.push(head('WORD TO PHONE NUMBER'));
      out.push('Keypad used: ABC 2, DEF 3, GHI 4, JKL 5, MNO 6, PQRS 7, TUV 8, WXYZ 9');
      out.push(rule());
      if (mode === 'Words to digits') {
        const src = text || '1-800-FLOWERS';
        const letters = src.toUpperCase().replace(/[^A-Z0-9]/g, '');
        let digits = '';
        let letterCount = 0;
        let combosCount = 1;
        const parts = [];
        for (let i = 0; i < letters.length; i += 1) {
          const c = letters.charAt(i);
          if (c >= '2' && c <= '9') { digits += c; parts.push({ ch: c, v: c, letter: false }); }
          else if (c === '0' || c === '1') { digits += c; parts.push({ ch: c, v: c, letter: false }); }
          else {
            const d = T9[c] ? String(T9[c]) : '';
            digits += d;
            parts.push({ ch: c, v: d, letter: true });
            letterCount += 1;
            combosCount *= (c === 'Q' || c === 'Z' || c === 'P' || c === 'R' || c === 'S') ? 4 : 3;
          }
        }
        out.push('INPUT: ' + src);
        out.push('LETTER MAP');
        parts.forEach((p) => out.push('  ' + p.ch + ' -> ' + p.v + (p.letter ? '  (key shared with ' + (p.v === '7' ? 'PQRS' : p.v === '9' ? 'WXYZ' : p.v === '2' ? 'ABC' : p.v === '3' ? 'DEF' : p.v === '4' ? 'GHI' : p.v === '5' ? 'JKL' : p.v === '6' ? 'MNO' : 'TUV') + ')' : '  (digit kept)')));
        out.push(rule());
        out.push('DIGITS: ' + digits);
        const groups = [];
        for (let i = 0; i < digits.length; i += 3) groups.push(digits.slice(i, i + 3));
        out.push('GROUPED: ' + groups.join(' '));
        out.push('LENGTH: ' + digits.length + ' digits');
        out.push('LETTERS CONVERTED: ' + letterCount);
        out.push('POSSIBLE LETTER COMBINATIONS: ' + fmt(combosCount, 0) + ' for the letter positions');
        out.push('  (each key covers 3 letters, and 7 and 9 cover 4, so the count is 3^n x 4^m)');
        out.push(rule());
        out.push('VANITY FORMS');
        let vanity = digits;
        if (digits.length === 11 && digits.charAt(0) === '1') vanity = digits.slice(0, 1) + '-' + digits.slice(1, 4) + '-' + digits.slice(4, 7) + '-' + digits.slice(7);
        else if (digits.length === 10) vanity = digits.slice(0, 3) + '-' + digits.slice(3, 6) + '-' + digits.slice(6);
        out.push('  ' + vanity);
        out.push('  ' + digits.replace(/(\d{3})(?=\d)/g, '$1 '));
        out.push(rule());
        out.push('  One phone number can spell many words. Before printing a vanity');
        out.push('  number, check the digit string against unfortunate word matches.');
      } else {
        const d = digitsIn || '435569';
        out.push('DIGITS: ' + d);
        out.push('LENGTH: ' + d.length + ' digits');
        let combosCount = 1;
        for (let i = 0; i < d.length; i += 1) {
          const c = d.charAt(i);
          if (c === '7' || c === '9') combosCount *= 4;
          else if (c >= '2' && c <= '8') combosCount *= 3;
        }
        out.push('POSSIBLE LETTER STRINGS: ' + fmt(combosCount, 0));
        out.push(rule());
        out.push('WHOLE-STRING MATCHES');
        const hits = WORD_BY_CODE[d] || [];
        if (hits.length) hits.forEach((w) => out.push('  ' + w.toUpperCase() + ' -> ' + d));
        else out.push('  No single dictionary word maps to all ' + d.length + ' digits.');
        if (d.length >= 4) {
          out.push('');
          out.push('SPLIT CANDIDATES');
          for (let cut = 2; cut <= d.length - 2; cut += 1) {
            const a = d.slice(0, cut);
            const b = d.slice(cut);
            const wa = WORD_BY_CODE[a] || [];
            const wb = WORD_BY_CODE[b] || [];
            if (wa.length && wb.length) {
              out.push('  ' + a + '-' + b + ': ' + wa.slice(0, 3).join('/') + ' + ' + wb.slice(0, 3).join('/'));
            }
          }
          out.push('  Each line is a two-word phrase that fits the digits exactly.');
        }
        out.push(rule());
        out.push('PER-DIGIT KEYS');
        for (let i = 0; i < d.length; i += 1) {
          const c = d.charAt(i);
          const keys = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' }[c] || '';
          out.push('  ' + c + ' -> ' + (keys || 'no letters on this key'));
        }
        out.push(rule());
        out.push('  Dictionary here is a small curated list, so absence of a match');
        out.push('  does not mean the digits cannot spell anything.');
      }
      out.push(rule());
      out.push('NOTE');
      out.push('  Phone keypads use the same T9 grouping worldwide, but a vanity');
      out.push('  number only works where the dialling plan makes it valid. Numbers');
      out.push('  starting with 1 in North America are for toll-free or long distance,');
      out.push('  so check the real number before using a phrase in a campaign.');
      return out.join('\n');
    }
  });
})();
