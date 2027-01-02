(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ------------------------------------------------------------------
     number + text layout helpers
     ------------------------------------------------------------------ */
  const nf = (x, d = 2) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return 'n/a';
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return n.toExponential(3);
    let s = n.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const money = (x, sym) => {
    const n = Number(x);
    const pre = String(sym == null ? '' : sym);
    if (!Number.isFinite(n)) return pre + '0.00';
    const neg = n < 0;
    const parts = Math.abs(n).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + pre + parts.join('.');
  };
  const plural = (n, word) => {
    const v = Number(n);
    const unit = Math.abs(v) === 1 ? word : word + 's';
    return nf(v, 2) + ' ' + unit;
  };
  const grp = (x) => {
    const n = Math.round(Number(x));
    if (!Number.isFinite(n)) return '0';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  const pct = (x, d = 1) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const pad2 = (n) => String(Math.trunc(Math.abs(Number(n) || 0))).padStart(2, '0');
  const pad3 = (n) => String(Math.trunc(Math.abs(Number(n) || 0))).padStart(3, '0');
  const pad = (s, w, right) => {
    const t = String(s == null ? '' : s);
    if (t.length >= w) return t;
    return right ? t.padStart(w) : t.padEnd(w);
  };
  const head = (t) => { const s = String(t); return s + '\n' + '='.repeat(clamp(s.length, 10, 62)); };
  const sub = (t) => { const s = String(t); return s + '\n' + '-'.repeat(clamp(s.length, 8, 62)); };
  const kv = (k, val, w = 32) => pad(k, w) + String(val);
  const bar = (f, w = 20) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * w);
    return '[' + '#'.repeat(n) + '.'.repeat(Math.max(0, w - n)) + '] ' + pct(x, 1);
  };

  /* ------------------------------------------------------------------
     deterministic pseudo random generator (seeded xorshift32)
     ------------------------------------------------------------------ */
  const hashStr = (s) => {
    let h = 2166136261 >>> 0;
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
  const hex8 = (s) => (hashStr(s) >>> 0).toString(16).padStart(8, '0');

  /* ------------------------------------------------------------------
     civil (proleptic Gregorian) calendar math, years 1 - 3999
     ------------------------------------------------------------------ */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dim = (y, m) => (m === 2 && isLeap(y) ? 29 : DIM[m - 1]);
  const daysFromCivil = (y, m, d) => {
    const yy = y - (m <= 2 ? 1 : 0);
    const era = Math.floor(yy / 400);
    const yoe = yy - era * 400;
    const mp = m + (m > 2 ? -3 : 9);
    const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  };
  const civilFromDays = (z) => {
    const zz = z + 719468;
    const era = Math.floor(zz / 146097);
    const doe = zz - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const y = yoe + era * 400;
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    const m = mp < 10 ? mp + 3 : mp - 9;
    return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };
  };
  const dowOf = (y, m, d) => ((((daysFromCivil(y, m, d) + 4) % 7) + 7) % 7); // 0 = Sunday
  const doyOf = (y, m, d) => daysFromCivil(y, m, d) - daysFromCivil(y, 1, 1) + 1;
  const ymd = (o) => String(o.y).padStart(4, '0') + '-' + pad2(o.m) + '-' + pad2(o.d);
  const dfmt = (y, m, d) => DAYS[dowOf(y, m, d)].slice(0, 3) + ' ' + pad2(d) + ' ' + MON[m - 1] + ' ' + String(y).padStart(4, '0');
  const dlong = (y, m, d) => DAYS[dowOf(y, m, d)] + ', ' + d + ' ' + MONF[m - 1] + ' ' + String(y).padStart(4, '0');
  const ord = (n) => {
    const k = Math.abs(Math.round(Number(n))) % 100;
    const v = k % 10;
    const suf = (k >= 11 && k <= 13) ? 'th' : (v === 1 ? 'st' : v === 2 ? 'nd' : v === 3 ? 'rd' : 'th');
    return String(Math.round(Number(n))) + suf;
  };
  const isoWeek = (y, m, d) => {
    const dn = daysFromCivil(y, m, d);
    const monIdx = ((((dn + 3) % 7) + 7) % 7); // 0 = Monday
    const thursday = dn - monIdx + 3;
    const c = civilFromDays(thursday);
    const week = Math.floor((thursday - daysFromCivil(c.y, 1, 1)) / 7) + 1;
    return {
      week: week, year: c.y, dowIndex: monIdx,
      start: civilFromDays(thursday - 3), end: civilFromDays(thursday + 3)
    };
  };
  const isoWeeksInYear = (y) => (isoWeek(y, 12, 28).week);
  const parseDate = (s) => {
    const p = String(s == null ? '' : s).trim().split(/[^0-9]+/).filter(Boolean).map(Number);
    if (p.length < 3) return null;
    let y, m, d;
    if (p[0] > 31) { y = p[0]; m = p[1]; d = p[2]; }
    else { d = p[0]; m = p[1]; y = p[2]; }
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
    if (y < 1 || y > 3999 || m < 1 || m > 12 || d < 1) return null;
    if (d > dim(y, m)) return null;
    return { y: y, m: m, d: d };
  };
  const parseTimeMins = (s) => {
    const t = String(s == null ? '' : s).trim();
    if (!t) return null;
    const p = t.split(/[^0-9]+/).filter(Boolean).map(Number);
    if (!p.length || !Number.isFinite(p[0])) return null;
    let h = p[0];
    const mi = p.length > 1 ? p[1] : 0;
    if (!Number.isFinite(mi) || h > 23 || mi > 59) return null;
    if (/pm/i.test(t) && h < 12) h += 12;
    if (/am/i.test(t) && h === 12) h = 0;
    return h * 60 + mi;
  };
  const parseDT = (s) => {
    const txt = String(s == null ? '' : s).trim();
    if (!txt) return null;
    const bits = txt.split(/[T\s,]+/).filter(Boolean);
    let dateBits = bits[0] || '';
    let timeBits = bits[1] || '';
    if (/\d:\d/.test(dateBits) && timeBits) { const t = dateBits; dateBits = timeBits; timeBits = t; }
    const dt = parseDate(dateBits);
    if (!dt) return null;
    let mins = 0;
    if (timeBits) {
      const mm = parseTimeMins(timeBits);
      if (mm === null) return null;
      mins = mm;
    }
    return { y: dt.y, m: dt.m, d: dt.d, mins: mins };
  };
  const dtfmt = (o) => dfmt(o.y, o.m, o.d) + ' ' + clock24((o.mins || 0) / 60);
  const absMin = (o) => daysFromCivil(o.y, o.m, o.d) * 1440 + (o.mins || 0);
  const fromAbsMin = (t) => {
    const day = Math.floor(t / 1440);
    const mins = t - day * 1440;
    const c = civilFromDays(day);
    return { y: c.y, m: c.m, d: c.d, mins: mins };
  };
  const clock24 = (hours) => {
    const n = Number(hours);
    if (!Number.isFinite(n)) return 'n/a';
    let total = Math.round(((n % 24) + 24) % 24 * 60);
    if (total === 1440) total = 0;
    return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
  };
  const clock12 = (hours) => {
    const n = Number(hours);
    if (!Number.isFinite(n)) return 'n/a';
    let total = Math.round(((n % 24) + 24) % 24 * 60);
    if (total === 1440) total = 0;
    const h = Math.floor(total / 60);
    const m = total % 60;
    const ap = h < 12 ? 'AM' : 'PM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return String(h12) + ':' + pad2(m) + ' ' + ap;
  };
  const hmText = (hours) => {
    const n = Number(hours);
    if (!Number.isFinite(n)) return 'n/a';
    const sign = n < 0 ? '-' : '';
    const mins = Math.round(Math.abs(n) * 60);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return sign + m + ' min';
    return sign + h + ' h ' + pad2(m) + ' m';
  };
  const hmsText = (hours) => {
    const n = Number(hours);
    if (!Number.isFinite(n)) return '-';
    const total = Math.round(Math.abs(n) * 3600);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    return (n < 0 ? '-' : '') + h + 'h ' + pad2(m) + 'm ' + pad2(sec) + 's';
  };
  const offTxt = (o) => {
    const v = Number(o);
    if (!Number.isFinite(v)) return 'UTC';
    const sign = v >= 0 ? '+' : '-';
    const a = Math.abs(v);
    const hh = Math.floor(a + 1e-9);
    const mm = Math.round((a - hh) * 60);
    return 'UTC' + sign + pad2(hh) + ':' + pad2(mm);
  };
  const durText = (mins) => {
    const n = Math.round(Number(mins) || 0);
    const sign = n < 0 ? '-' : '';
    const a = Math.abs(n);
    const d = Math.floor(a / 1440);
    const h = Math.floor((a % 1440) / 60);
    const m = a % 60;
    const out = [];
    if (d) out.push(d + 'd');
    if (h || d) out.push(h + 'h');
    out.push(m + 'm');
    return sign + out.join(' ');
  };

  /* ------------------------------------------------------------------
     solar geometry (used by prayer times, day length, solstice tools)
     ------------------------------------------------------------------ */
  const RAD = Math.PI / 180;
  const jdOf = (y, m, d, hours) => daysFromCivil(y, m, d) + 2440587.5 + (Number(hours) || 0) / 24;
  const sunPos = (jd) => {
    const n = jd - 2451545.0;
    const L = (((280.460 + 0.9856474 * n) % 360) + 360) % 360;
    const g = (357.528 + 0.9856003 * n) * RAD;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
    const eps = (23.439 - 0.0000004 * n) * RAD;
    const dec = Math.asin(clamp(Math.sin(eps) * Math.sin(lam), -1, 1)) / RAD;
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / RAD;
    let eot = L - ra;
    eot = ((eot + 540) % 360) - 180;
    return { dec: dec, eot: eot * 4 };
  };
  const solarNoon = (y, m, d, lon, tz) => {
    const s = sunPos(jdOf(y, m, d, 12 - tz));
    return { noon: 12 + tz - lon / 15 - s.eot / 60, dec: s.dec, eot: s.eot };
  };
  const altHourAngle = (alt, latDeg, decDeg) => {
    const c = (Math.sin(alt * RAD) - Math.sin(latDeg * RAD) * Math.sin(decDeg * RAD)) /
      (Math.cos(latDeg * RAD) * Math.cos(decDeg * RAD));
    if (!Number.isFinite(c) || c < -1 || c > 1) return null;
    return Math.acos(c) / RAD;
  };
  const dayLengthOf = (lat, dec) => {
    const ha = altHourAngle(-0.833, lat, dec);
    if (ha === null) return ((90 - Math.abs(lat - dec)) > -0.833) ? 24 : 0;
    return 2 * ha / 15;
  };
  const compass = (deg) => {
    const names = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east',
      'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'];
    const i = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
    return names[i];
  };

  /* ------------------------------------------------------------------
     zodiac + weekday cross-checks
     ------------------------------------------------------------------ */
  const ZOD = [[1, 20, 'Aquarius'], [2, 19, 'Pisces'], [3, 21, 'Aries'], [4, 20, 'Taurus'], [5, 21, 'Gemini'], [6, 21, 'Cancer'],
    [7, 23, 'Leo'], [8, 23, 'Virgo'], [9, 23, 'Libra'], [10, 23, 'Scorpio'], [11, 22, 'Sagittarius'], [12, 22, 'Capricorn']];
  const zodiacOf = (m, d) => {
    let name = 'Capricorn';
    for (let i = 0; i < ZOD.length; i++) {
      if (m > ZOD[i][0] || (m === ZOD[i][0] && d >= ZOD[i][1])) name = ZOD[i][2];
    }
    return name;
  };
  const STONES = ['Garnet', 'Amethyst', 'Aquamarine', 'Diamond', 'Emerald', 'Pearl / Alexandrite / Moonstone',
    'Ruby', 'Peridot / Spinel', 'Sapphire', 'Opal / Tourmaline', 'Topaz / Citrine', 'Turquoise / Zircon'];
  const ZD = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const zeller = (y, m, d) => {
    let yy = y, mm = m;
    if (mm < 3) { mm += 12; yy -= 1; }
    const K = yy % 100;
    const J = Math.floor(yy / 100);
    let h = (d + Math.floor((13 * (mm + 1)) / 5) + K + Math.floor(K / 4) + Math.floor(J / 4) + 5 * J) % 7;
    return ((h % 7) + 7) % 7;
  };
  const DOOMSDAY_DATES = { 1: [3, 4], 2: [28, 29], 3: [14, 14], 4: [4, 4], 5: [9, 9], 6: [6, 6], 7: [11, 11], 8: [8, 8], 9: [5, 5], 10: [10, 10], 11: [7, 7], 12: [12, 12] };
  const doomsdayDow = (y) => {
    const v = (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)) % 7;
    return ((v + 9) % 7 + 7) % 7; // 0 = Sunday
  };
  const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  const ageYMD = (b, r) => {
    let y = r.y - b.y, m = r.m - b.m, d = r.d - b.d;
    if (d < 0) {
      const pm = r.m === 1 ? 12 : r.m - 1;
      const py = r.m === 1 ? r.y - 1 : r.y;
      d += dim(py, pm);
      m -= 1;
    }
    if (m < 0) { y -= 1; m += 12; }
    return { y: y, m: m, d: d };
  };

  /* ================================================================
     1. yes or no wheel
     ================================================================ */
  add({
    id: 'yes-or-no-wheel',
    name: 'Yes or No Wheel',
    group: 'Randomness',
    desc: 'Spin a weighted yes / no / maybe wheel and see the exact odds behind the answer.',
    fields: [
      { k: 'question', l: 'Question', t: 'text', v: 'Should I launch the new pricing page this week?' },
      { k: 'options', l: 'Wheel options (comma separated)', t: 'text', v: 'Yes, No, Maybe later' },
      { k: 'weights', l: 'Weights (comma separated)', t: 'text', v: '3, 3, 1' },
      { k: 'spin', l: 'Spin number', t: 'number', v: '1' },
      {
        k: 'mode', l: 'Spin type', t: 'select', v: 'Weighted spin',
        opts: ['Weighted spin', 'Always yes', 'Always no'],
        o: ['Weighted spin', 'Always yes', 'Always no']
      }
    ],
    run(v) {
      const q = String(v.question == null ? '' : v.question).trim() || 'Untitled question';
      let opts = itemsList(v.options).slice(0, 12);
      if (opts.length < 2) opts = ['Yes', 'No'];
      const wRaw = numList(v.weights);
      const wts = opts.map((o, i) => {
        const x = wRaw[i];
        return Number.isFinite(x) && x > 0 ? x : 1;
      });
      const tot = wts.reduce((a, b) => a + b, 0);
      const probs = wts.map((x) => x / tot);
      const mode = String(v.mode == null ? 'Weighted spin' : v.mode);
      const spin = Math.max(1, Math.round(num(v.spin, 1)));
      const decide = (n) => {
        const draw = rngOf(q + '|' + opts.join('|') + '|' + n)();
        if (/always yes/i.test(mode)) return { idx: 0, draw: draw };
        if (/always no/i.test(mode)) return { idx: Math.min(1, opts.length - 1), draw: draw };
        let acc = 0;
        for (let i = 0; i < opts.length; i++) {
          acc += probs[i];
          if (draw < acc) return { idx: i, draw: draw };
        }
        return { idx: opts.length - 1, draw: draw };
      };
      const pick = decide(spin);
      let lo = 0;
      for (let i = 0; i < pick.idx; i++) lo += probs[i];
      const lines = [];
      lines.push(head('YES OR NO WHEEL'));
      lines.push(kv('Question', q));
      lines.push(kv('Spin', '#' + spin + '  (' + mode + ')'));
      lines.push(kv('Options on the wheel', opts.length + '  (weights ' + wts.join(' / ') + ')'));
      lines.push('');
      lines.push(sub('THE ODDS'));
      lines.push(pad('#', 3) + pad('Option', 22) + pad('Weight', 8, true) + pad('Chance', 9, true) + '   Share');
      opts.forEach((o, i) => {
        const mark = i === pick.idx ? '  <- landed here' : '';
        lines.push(pad(String(i + 1), 3) + pad(o.slice(0, 21), 22) + pad(nf(wts[i], 2), 8, true) + pad(pct(probs[i], 1), 9, true) + '   ' + bar(probs[i], 12) + mark);
      });
      lines.push('');
      lines.push(sub('THE WHEEL SAYS'));
      lines.push('  ' + opts[pick.idx]);
      lines.push('  That option holds ' + pct(probs[pick.idx], 1) + ' of the wheel - roughly 1 spin in ' + nf(safeDiv(1, probs[pick.idx], 1), 2) + '.');
      lines.push('');
      lines.push(sub('WHY THIS ANSWER'));
      lines.push(kv('  Fixed seed', hex8(q + '|' + spin) + '  (question text + spin number)'));
      lines.push(kv('  Random draw', nf(pick.draw, 6) + ' of 1.000000'));
      lines.push(kv('  Winning band', nf(lo, 3) + ' to ' + nf(lo + probs[pick.idx], 3)));
      lines.push('  The same question and spin number always return this answer, so any spin can be replayed and checked.');
      lines.push('');
      lines.push(sub('IF YOU SPUN AGAIN'));
      for (let k = 1; k <= 3; k++) {
        const p = decide(spin + k);
        lines.push('  Spin #' + (spin + k) + '  ->  ' + opts[p.idx]);
      }
      if (wRaw.length && wRaw.length < opts.length) {
        lines.push('');
        lines.push('Note: ' + (opts.length - wRaw.length) + ' option(s) had no weight listed and were given weight 1.');
      }
      lines.push('');
      lines.push('A random answer settles indecision, not facts: spin first, then check the option you hoped it would pick.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     2. birth day of the week calculator
     ================================================================ */
  add({
    id: 'birth-day-of-the-week-calculator',
    name: 'Birth Day of the Week Calculator',
    group: 'Date Tools',
    desc: 'Find the weekday you were born on, plus birthstone, zodiac and upcoming birthday weekdays.',
    fields: [
      { k: 'dob', l: 'Date of birth (yyyy-mm-dd or dd/mm/yyyy)', t: 'text', v: '1995-06-15' },
      { k: 'ref', l: 'Reference date (today)', t: 'text', v: '2027-01-02' }
    ],
    run(v) {
      const b = parseDate(v.dob);
      if (!b) return 'Birth date not recognised.\nUse a full date such as 1995-06-15 or 15/06/1995, with a year from 1 to 3999.';
      const ref = parseDate(v.ref) || { y: 2027, m: 1, d: 2 };
      const dow = dowOf(b.y, b.m, b.d);
      const doy = doyOf(b.y, b.m, b.d);
      const yearLen = isLeap(b.y) ? 366 : 365;
      const wk = isoWeek(b.y, b.m, b.d);
      const z = zeller(b.y, b.m, b.d);
      const age = ageYMD(b, ref);
      const gap = daysFromCivil(ref.y, ref.m, ref.d) - daysFromCivil(b.y, b.m, b.d);
      const dd = doomsdayDow(b.y);
      const doomDay = DOOMSDAY_DATES[b.m][isLeap(b.y) ? 1 : 0];
      const doomGap = daysFromCivil(b.y, b.m, b.d) - daysFromCivil(b.y, b.m, doomDay);
      const doomCheck = (((dd + doomGap) % 7) + 7) % 7;
      const lines = [];
      lines.push(head('BIRTH DAY OF THE WEEK'));
      lines.push(kv('Birth date', dlong(b.y, b.m, b.d)));
      lines.push(kv('Weekday you were born', DAYS[dow]));
      lines.push(kv('Day of the year', doy + ' of ' + yearLen + (isLeap(b.y) ? '  (leap year)' : '')));
      lines.push(kv('ISO week', wk.week + ' of ' + wk.year));
      lines.push(kv('Days lived to reference date', grp(gap) + ' days  (' + nf(safeDiv(gap, 365.2425, 0), 1) + ' years)'));
      lines.push(kv('Age at reference date', age.y + ' y ' + age.m + ' m ' + age.d + ' d'));
      lines.push('');
      lines.push(sub('TWO INDEPENDENT CHECKS'));
      lines.push(kv('  Zeller congruence gives', ZD[z] + (ZD[z] === DAYS[dow] ? '  - agrees' : '  - mismatch, check the date')));
      lines.push(kv('  Doomsday rule gives', DAYS[doomCheck] + '  (anchor ' + MON[b.m - 1] + ' ' + doomDay + ' = ' + DAYS[dd] + ')'));
      lines.push('');
      lines.push(sub('BIRTHDAY FACTS'));
      lines.push(kv('  Birthstone (' + MONF[b.m - 1] + ')', STONES[b.m - 1]));
      lines.push(kv('  Zodiac (tropical)', zodiacOf(b.m, b.d)));
      lines.push(kv('  Chinese zodiac', ANIMALS[((b.y - 4) % 12 + 12) % 12] + '  (' + b.y + ')'));
      lines.push(kv('  Season (northern half)', (b.m === 12 || b.m <= 2) ? 'Winter' : b.m <= 5 ? 'Spring' : b.m <= 8 ? 'Summer' : 'Autumn'));
      lines.push(kv('  Season (southern half)', (b.m === 12 || b.m <= 2) ? 'Summer' : b.m <= 5 ? 'Autumn' : b.m <= 8 ? 'Winter' : 'Spring'));
      lines.push(kv('  Leap-day birthday', (b.m === 2 && b.d === 29) ? 'Yes - officially 29 Feb, celebrated 28 Feb or 1 Mar in common years' : 'No'));
      lines.push('');
      lines.push(sub('NEXT BIRTHDAYS'));
      lines.push('  Year   Age  Date              Weekday     Moves by');
      let prevDow = dow;
      for (let k = 0; k <= 5; k++) {
        const yr = ref.y + k;
        let bm = b.m, bd = b.d, note = '';
        if (b.m === 2 && b.d === 29 && !isLeap(yr)) { bm = 3; bd = 1; note = ' (29 Feb -> 1 Mar)'; }
        const dn = daysFromCivil(yr, bm, bd);
        const passed = dn < daysFromCivil(ref.y, ref.m, ref.d);
        const wd = dowOf(yr, bm, bd);
        lines.push('  ' + pad(String(yr), 6) + pad(String(yr - b.y), 4, true) + '  ' + pad(dfmt(yr, bm, bd), 17) + pad(DAYS[wd], 11, false) +
          (k === 0 ? '' : '+' + (((wd - prevDow) + 7) % 7)) + note + (passed ? '  (already passed)' : ''));
        prevDow = wd;
      }
      lines.push('');
      lines.push('Each birthday moves forward 1 weekday, or 2 when a 29 February falls in between.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     3. calendar
     ================================================================ */
  add({
    id: 'calendar',
    name: 'Calendar',
    group: 'Date Tools',
    desc: 'Print a clean month or full-year Gregorian calendar for any year from 1 to 3999.',
    fields: [
      { k: 'year', l: 'Year (1 - 3999)', t: 'number', v: '2027' },
      {
        k: 'month', l: 'Month', t: 'select', v: 'All months',
        opts: ['All months'].concat(MONF),
        o: ['All months'].concat(MONF)
      },
      {
        k: 'weekstart', l: 'Week starts on', t: 'select', v: 'Monday first',
        opts: ['Monday first', 'Sunday first'],
        o: ['Monday first', 'Sunday first']
      }
    ],
    run(v) {
      const y = Math.round(num(v.year, 2027));
      if (!(y >= 1 && y <= 3999)) return 'Year out of range.\nThis calendar covers years 1 to 3999 of the proleptic Gregorian calendar.';
      const startMon = /monday/i.test(String(v.weekstart || 'Monday first'));
      const monthSel = String(v.month || 'All months');
      const mOnly = MONF.indexOf(monthSel) + 1;
      const block = (m) => {
        const out = [];
        const title = MONF[m - 1] + ' ' + y;
        out.push(pad('', Math.max(0, Math.floor((20 - title.length) / 2))) + title);
        out.push(startMon ? 'Mo Tu We Th Fr Sa Su' : 'Su Mo Tu We Th Fr Sa');
        const off = startMon ? (dowOf(y, m, 1) + 6) % 7 : dowOf(y, m, 1);
        const nd = dim(y, m);
        const cells = [];
        for (let i = 0; i < off; i++) cells.push('  ');
        for (let d = 1; d <= nd; d++) cells.push(pad2(d));
        while (cells.length % 7) cells.push('  ');
        for (let i = 0; i < cells.length; i += 7) out.push(cells.slice(i, i + 7).join(' ').replace(/\s+$/, ''));
        return out;
      };
      if (mOnly >= 1) {
        const lines = [];
        lines.push(head('CALENDAR  ' + MONF[mOnly - 1].toUpperCase() + ' ' + y));
        lines.push('Length of month        ' + dim(y, mOnly) + ' days');
        lines.push('Month starts on        ' + DAYS[dowOf(y, mOnly, 1)]);
        lines.push('Month ends on          ' + DAYS[dowOf(y, mOnly, dim(y, mOnly))]);
        lines.push('ISO week of the 1st    ' + isoWeek(y, mOnly, 1).week);
        lines.push('');
        block(mOnly).forEach((l) => lines.push('  ' + l));
        lines.push('');
        lines.push(sub('NEIGHBOURS'));
        const pm = mOnly === 1 ? 12 : mOnly - 1;
        const py = mOnly === 1 ? y - 1 : y;
        const nm = mOnly === 12 ? 1 : mOnly + 1;
        const ny = mOnly === 12 ? y + 1 : y;
        lines.push(kv('  Previous month', MONF[pm - 1] + ' ' + py + ' - ' + dim(py, pm) + ' days'));
        lines.push(kv('  Next month', MONF[nm - 1] + ' ' + ny + ' - ' + dim(ny, nm) + ' days'));
        return lines.join('\n');
      }
      const lines = [];
      lines.push(head('CALENDAR  ' + y));
      lines.push(kv('Year length', (isLeap(y) ? 366 : 365) + ' days  (' + (isLeap(y) ? 'leap year' : 'common year') + ')'));
      lines.push(kv('1 January falls on', DAYS[dowOf(y, 1, 1)]));
      lines.push(kv('31 December falls on', DAYS[dowOf(y, 12, 31)]));
      lines.push(kv('ISO weeks in year', isoWeeksInYear(y)));
      lines.push('');
      for (let g = 1; g <= 12; g += 3) {
        const bl = [block(g), block(g + 1), block(g + 2)];
        const hgt = Math.max(bl[0].length, bl[1].length, bl[2].length);
        lines.push(sub(MONF[g - 1] + '  -  ' + MONF[g + 1]));
        for (let i = 0; i < hgt; i++) {
          lines.push(bl.map((b) => pad(b[i] || '', 20)).join('   ').replace(/\s+$/, ''));
        }
        lines.push('');
      }
      lines.push(sub('MONTH LENGTHS'));
      lines.push([0, 1, 2, 3, 4, 5].map((i) => pad(MON[i], 8, true)).join(''));
      lines.push([0, 1, 2, 3, 4, 5].map((i) => pad(String(dim(y, i + 1)), 8, true)).join(''));
      lines.push([6, 7, 8, 9, 10, 11].map((i) => pad(MON[i], 8, true)).join(''));
      lines.push([6, 7, 8, 9, 10, 11].map((i) => pad(String(dim(y, i + 1)), 8, true)).join(''));
      lines.push('');
      lines.push('Years before 1582 follow the proleptic Gregorian rules, so dates will differ from Julian calendars in use at the time.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     4. day of the week calculator
     ================================================================ */
  add({
    id: 'day-of-the-week-calculator',
    name: 'Day of the Week Calculator',
    group: 'Date Tools',
    desc: 'Look up the weekday of any date with calendar, week-number and doomsday cross-checks.',
    fields: [
      { k: 'date', l: 'Date', t: 'text', v: '2027-01-02' },
      { k: 'ref', l: 'Compare with (today)', t: 'text', v: '2027-01-02' }
    ],
    run(v) {
      const dt = parseDate(v.date);
      if (!dt) return 'Date not recognised.\nUse a full date such as 2027-01-02 or 02/01/2027, year 1 to 3999.';
      const ref = parseDate(v.ref) || { y: 2027, m: 1, d: 2 };
      const dow = dowOf(dt.y, dt.m, dt.d);
      const doy = doyOf(dt.y, dt.m, dt.d);
      const ylen = isLeap(dt.y) ? 366 : 365;
      const wk = isoWeek(dt.y, dt.m, dt.d);
      const gap = daysFromCivil(dt.y, dt.m, dt.d) - daysFromCivil(ref.y, ref.m, ref.d);
      const dd = doomsdayDow(dt.y);
      const doomDay = DOOMSDAY_DATES[dt.m][isLeap(dt.y) ? 1 : 0];
      const doomGap = daysFromCivil(dt.y, dt.m, dt.d) - daysFromCivil(dt.y, dt.m, doomDay);
      const lines = [];
      lines.push(head('DAY OF THE WEEK'));
      lines.push(kv('Date', dlong(dt.y, dt.m, dt.d)));
      lines.push(kv('Weekday', DAYS[dow] + '  (' + DAYS[dow].slice(0, 3).toUpperCase() + ')'));
      lines.push(kv('Weekday number', (dow === 0 ? 7 : dow) + ' of the week, with Monday as day 1'));
      lines.push(kv('Days from reference date', (gap >= 0 ? '+' : '') + grp(gap) + ' days  (' + nf(safeDiv(gap, 7, 0), 1) + ' weeks)'));
      lines.push('');
      lines.push(sub('CALENDAR POSITION'));
      lines.push(kv('  Day of the year', doy + ' of ' + ylen));
      lines.push(kv('  Day of the month', ord(dt.d) + ' day of ' + MONF[dt.m - 1]));
      lines.push(kv('  ISO week', wk.week + ' of ' + wk.year + '  (' + dfmt(wk.start.y, wk.start.m, wk.start.d) + ' to ' + dfmt(wk.end.y, wk.end.m, wk.end.d) + ')'));
      lines.push(kv('  Quarter', Math.ceil(dt.m / 3) + ' of ' + dt.y));
      lines.push(kv('  Season (northern)', (dt.m === 12 || dt.m <= 2) ? 'Winter' : dt.m <= 5 ? 'Spring' : dt.m <= 8 ? 'Summer' : 'Autumn'));
      lines.push(kv('  Zodiac (tropical)', zodiacOf(dt.m, dt.d)));
      lines.push('');
      lines.push(sub('DOOMSDAY CHECK'));
      lines.push(kv('  Anchor weekday for ' + dt.y, DAYS[dd] + ', so ' + MON[dt.m - 1] + ' ' + doomDay + ' is also a ' + DAYS[dd]));
      lines.push(kv('  Days from that anchor', grp(doomGap)));
      lines.push(kv('  Result', DAYS[(((dd + doomGap) % 7) + 7) % 7]));
      lines.push('');
      lines.push(sub(MONF[dt.m - 1].toUpperCase() + ' ' + dt.y));
      const off = (dowOf(dt.y, dt.m, 1) + 6) % 7;
      lines.push('  Mo Tu We Th Fr Sa Su');
      const cells = [];
      for (let i = 0; i < off; i++) cells.push('  ');
      for (let d = 1; d <= dim(dt.y, dt.m); d++) cells.push(d === dt.d ? '[' + pad2(d) + ']' : pad2(d));
      while (cells.length % 7) cells.push('  ');
      for (let i = 0; i < cells.length; i += 7) lines.push(('  ' + cells.slice(i, i + 7).join(' ')).replace(/\s+$/, ''));
      lines.push('  (' + dt.d + ' ' + MON[dt.m - 1] + ' marked in brackets)');
      lines.push('');
      lines.push(sub('SAME WEEKDAY, LATER YEARS'));
      for (let k = 1; k <= 4; k++) {
        const yr = dt.y + k;
        if (dt.m === 2 && dt.d === 29 && !isLeap(yr)) {
          lines.push('  ' + yr + '  -  29 February does not exist');
          continue;
        }
        lines.push('  ' + yr + '  ' + dfmt(yr, dt.m, dt.d) + '  ' + DAYS[dowOf(yr, dt.m, dt.d)]);
      }
      return lines.join('\n');
    }
  });

  /* ================================================================
     5. day of the year calculator
     ================================================================ */
  add({
    id: 'day-of-the-year-calculator',
    name: 'Day of the Year Calculator',
    group: 'Date Tools',
    desc: 'Show the day number, ISO week and days remaining for any date in the year.',
    fields: [
      { k: 'date', l: 'Date', t: 'text', v: '2027-01-02' }
    ],
    run(v) {
      const dt = parseDate(v.date);
      if (!dt) return 'Date not recognised.\nUse a full date such as 2027-01-02 or 02/01/2027, year 1 to 3999.';
      const y = dt.y;
      const doy = doyOf(y, dt.m, dt.d);
      const ylen = isLeap(y) ? 366 : 365;
      const remaining = ylen - doy;
      const wk = isoWeek(y, dt.m, dt.d);
      const jan1Dow = dowOf(y, 1, 1);
      const usWeek = Math.ceil((doy + jan1Dow) / 7);
      const sinceMonthStart = dt.d;
      const mlen = dim(y, dt.m);
      const lines = [];
      lines.push(head('DAY OF THE YEAR'));
      lines.push(kv('Date', dlong(y, dt.m, dt.d)));
      lines.push(kv('Day of the year', doy + ' of ' + ylen));
      lines.push(kv('Ordinal name', ord(doy) + ' day of ' + y));
      lines.push(kv('Days remaining', remaining + '  (' + (remaining === 0 ? 'final day of the year' : ord(remaining) + ' from the end') + ')'));
      lines.push(kv('Year elapsed', bar(safeDiv(doy, ylen, 0), 26)));
      lines.push(kv('Year remaining', pct(safeDiv(remaining, ylen, 0), 1)));
      lines.push('');
      lines.push(sub('WEEK POSITION'));
      lines.push(kv('  ISO week', wk.week + ' of ' + wk.year + '  (' + dfmt(wk.start.y, wk.start.m, wk.start.d) + ' to ' + dfmt(wk.end.y, wk.end.m, wk.end.d) + ')'));
      lines.push(kv('  Weekday index in ISO week', wk.dowIndex + 1 + ' of 7  (' + DAYS[dowOf(y, dt.m, dt.d)] + ')'));
      lines.push(kv('  Sunday-based week number', usWeek + ' (weeks counted from the week of 1 January)'));
      lines.push(kv('  Whole weeks done', Math.floor((doy - 1) / 7) + ' completed, day ' + (((doy - 1) % 7) + 1) + ' of the current week'));
      lines.push('');
      lines.push(sub('MONTH CONTEXT'));
      lines.push(kv('  Position in ' + MONF[dt.m - 1], 'day ' + sinceMonthStart + ' of ' + mlen + '  (' + pct(safeDiv(sinceMonthStart, mlen, 0), 0) + ' through the month)'));
      lines.push(kv('  Quarter', 'Q' + Math.ceil(dt.m / 3) + ', day ' + (doy - daysFromCivil(y, (Math.ceil(dt.m / 3) - 1) * 3 + 1, 1) + daysFromCivil(y, 1, 1)) + ' of the quarter'));
      lines.push(kv('  Leap year', isLeap(y) ? 'yes - February has 29 days' : 'no - February has 28 days'));
      lines.push('');
      lines.push(sub('YEAR MILESTONES'));
      lines.push('  Day   Date              Days from your date');
      [1, 50, 100, 150, 200, 250, 300, 350, ylen].forEach((dnum) => {
        const c = civilFromDays(daysFromCivil(y, 1, 1) + dnum - 1);
        const diff = dnum - doy;
        lines.push(('  ' + pad3(dnum) + '   ' + pad(dfmt(c.y, c.m, c.d), 17) + pad(diff === 0 ? 'today' : (diff > 0 ? '+' + diff : String(diff)), 9, true)).replace(/\s+$/, ''));
      });
      lines.push('');
      lines.push('Day numbers ignore time zones: the answer is the calendar date you enter.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     6. day of year calendar
     ================================================================ */
  add({
    id: 'day-of-year-calendar',
    name: 'Day of Year Calendar',
    group: 'Date Tools',
    desc: 'Label every date of a year with its sequential day number, 001 to 365 or 366.',
    fields: [
      { k: 'year', l: 'Year (1 - 3999)', t: 'number', v: '2027' },
      {
        k: 'month', l: 'Month', t: 'select', v: 'All months',
        opts: ['All months'].concat(MONF),
        o: ['All months'].concat(MONF)
      }
    ],
    run(v) {
      const y = Math.round(num(v.year, 2027));
      if (!(y >= 1 && y <= 3999)) return 'Year out of range.\nEnter a year from 1 to 3999.';
      const ylen = isLeap(y) ? 366 : 365;
      const mSel = MONF.indexOf(String(v.month || 'All months')) + 1;
      const months = mSel >= 1 ? [mSel] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      const block = (m) => {
        const out = [];
        const first = doyOf(y, m, 1);
        const last = first + dim(y, m) - 1;
        out.push(sub(MONF[m - 1].toUpperCase() + '   days ' + pad3(first) + ' to ' + pad3(last)));
        out.push(' MON TUE WED THU FRI SAT SUN');
        const off = (dowOf(y, m, 1) + 6) % 7;
        const cells = [];
        for (let i = 0; i < off; i++) cells.push('   ');
        for (let d = 1; d <= dim(y, m); d++) cells.push(pad3(first + d - 1));
        while (cells.length % 7) cells.push('   ');
        for (let i = 0; i < cells.length; i += 7) out.push((' ' + cells.slice(i, i + 7).join(' ')).replace(/\s+$/, ''));
        return out;
      };
      const lines = [];
      lines.push(head('DAY OF YEAR CALENDAR  ' + y));
      lines.push(kv('Year length', ylen + ' days  (' + (isLeap(y) ? 'leap year' : 'common year') + ')'));
      lines.push(kv('Each cell holds', 'the day number of the year, 001 = 1 January'));
      lines.push(kv('1 January', dfmt(y, 1, 1) + '  = 001'));
      lines.push(kv('31 December', dfmt(y, 12, 31) + '  = ' + pad3(ylen)));
      lines.push('');
      lines.push(sub('MONTH START NUMBERS'));
      for (let r = 0; r < 2; r++) {
        const idxs = [0, 1, 2, 3, 4, 5].map((i) => i + r * 6);
        lines.push(idxs.map((i) => pad(MON[i] + ' 1st', 10)).join('').replace(/\s+$/, ''));
        lines.push(idxs.map((i) => pad(pad3(doyOf(y, i + 1, 1)), 10)).join('').replace(/\s+$/, ''));
      }
      lines.push('');
      months.forEach((m) => {
        block(m).forEach((l) => lines.push(l));
        lines.push('');
      });
      lines.push('Conversion: date -> day number = days since 1 January + 1. Day number -> date = 1 January plus that many days less one.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     7. days in month
     ================================================================ */
  add({
    id: 'days-in-month',
    name: 'Days in Month',
    group: 'Date Tools',
    desc: 'Report how many days a month has, plus weekday counts and a year overview.',
    fields: [
      {
        k: 'month', l: 'Month', t: 'select', v: 'February',
        opts: MONF, o: MONF
      },
      { k: 'year', l: 'Year (1 - 3999)', t: 'number', v: '2028' }
    ],
    run(v) {
      const y = Math.round(num(v.year, 2028));
      if (!(y >= 1 && y <= 3999)) return 'Year out of range.\nEnter a year from 1 to 3999.';
      const m = MONF.indexOf(String(v.month || 'February')) + 1;
      const mi = m >= 1 ? m : 2;
      const nd = dim(y, mi);
      const firstDow = dowOf(y, mi, 1);
      const lastDow = dowOf(y, mi, nd);
      const counts = [0, 0, 0, 0, 0, 0, 0];
      for (let d = 1; d <= nd; d++) counts[dowOf(y, mi, d)]++;
      const lines = [];
      lines.push(head('DAYS IN MONTH'));
      lines.push(kv('Month', MONF[mi - 1] + ' ' + y));
      lines.push(kv('Days in the month', nd));
      lines.push(kv('Starts on', DAYS[firstDow]));
      lines.push(kv('Ends on', DAYS[lastDow]));
      lines.push(kv('Weekends in month', counts[0] + counts[6] + ' days  (' + (counts[0] + counts[6]) * 24 + ' hours)'));
      lines.push(kv('Working weekdays', nd - counts[0] - counts[6] + ' days'));
      lines.push('');
      lines.push(sub('WEEKDAY BREAKDOWN'));
      DAYS.forEach((name, i) => {
        lines.push('  ' + pad(name, 11) + pad(String(counts[i]), 3, true) + '  ' + bar(safeDiv(counts[i], nd, 0), 18) + ' of the month');
      });
      lines.push('');
      lines.push(sub(MONF[mi - 1].toUpperCase() + ' ' + y));
      lines.push('  Mo Tu We Th Fr Sa Su');
      const off = (firstDow + 6) % 7;
      const cells = [];
      for (let i = 0; i < off; i++) cells.push('  ');
      for (let d = 1; d <= nd; d++) cells.push(pad2(d));
      while (cells.length % 7) cells.push('  ');
      for (let i = 0; i < cells.length; i += 7) lines.push(('  ' + cells.slice(i, i + 7).join(' ')).replace(/\s+$/, ''));
      lines.push('');
      lines.push(sub('YEAR ' + y + ' AT A GLANCE'));
      lines.push('  Month        Days  Starts on  Total so far');
      let acc = 0;
      for (let mth = 1; mth <= 12; mth++) {
        const d2 = dim(y, mth);
        acc += d2;
        lines.push('  ' + pad(MONF[mth - 1], 12) + pad(String(d2), 5, true) + '     ' + pad(DAYS[dowOf(y, mth, 1)].slice(0, 3), 4) + '      ' + pad(String(acc), 3, true));
      }
      lines.push('  ' + pad('Total', 12) + pad(String(acc), 5, true));
      lines.push('');
      lines.push(isLeap(y)
        ? 'February has 29 days: ' + y + ' is divisible by 4 and is not a skipped century year.'
        : (y % 100 === 0 && y % 400 !== 0
          ? y + ' is divisible by 100 but not by 400, so it is a common year and February keeps 28 days.'
          : y + ' is not divisible by 4, so it is a common year and February keeps 28 days.'));
      return lines.join('\n');
    }
  });

  /* ================================================================
     8. prayer times
     ================================================================ */
  const PRAYER_METHODS = {
    'Muslim World League': { fajr: 18, isha: 17, note: 'Fajr 18 deg, Isha 17 deg' },
    'Islamic Society of North America': { fajr: 15, isha: 15, note: 'Fajr 15 deg, Isha 15 deg' },
    'Egyptian General Authority': { fajr: 19.5, isha: 17.5, note: 'Fajr 19.5 deg, Isha 17.5 deg' },
    'Umm al-Qura, Makkah': { fajr: 18.5, ishaMin: 90, note: 'Fajr 18.5 deg, Isha 90 min after Maghrib' },
    'University of Karachi': { fajr: 18, isha: 18, note: 'Fajr 18 deg, Isha 18 deg' },
    'Institute of Geophysics, Tehran': { fajr: 17.7, isha: 14, note: 'Fajr 17.7 deg, Isha 14 deg' }
  };
  const KAABA = { lat: 21.4225, lon: 39.8262 };
  add({
    id: 'prayer-times',
    name: 'Prayer Times',
    group: 'Date Tools',
    desc: 'Compute the five daily prayer times from solar geometry, with Qibla bearing and countdown.',
    fields: [
      { k: 'city', l: 'City label', t: 'text', v: 'Bhilwara' },
      { k: 'lat', l: 'Latitude (degrees, north +)', t: 'number', v: '25.34' },
      { k: 'lon', l: 'Longitude (degrees, east +)', t: 'number', v: '74.63' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' },
      { k: 'date', l: 'Date', t: 'text', v: '2027-01-02' },
      { k: 'now', l: 'Clock time now (HH:MM)', t: 'text', v: '09:00' },
      {
        k: 'method', l: 'Calculation method', t: 'select', v: 'Muslim World League',
        opts: ['Muslim World League', 'Islamic Society of North America', 'Egyptian General Authority', 'Umm al-Qura, Makkah', 'University of Karachi', 'Institute of Geophysics, Tehran'],
        o: ['Muslim World League', 'Islamic Society of North America', 'Egyptian General Authority', 'Umm al-Qura, Makkah', 'University of Karachi', 'Institute of Geophysics, Tehran']
      },
      {
        k: 'asr', l: 'Asr shadow rule', t: 'select', v: 'Standard (Shafi, Maliki, Hanbali)',
        opts: ['Standard (Shafi, Maliki, Hanbali)', 'Hanafi (twice the shadow)'],
        o: ['Standard (Shafi, Maliki, Hanbali)', 'Hanafi (twice the shadow)']
      }
    ],
    run(v) {
      const city = String(v.city == null ? '' : v.city).trim() || 'Selected location';
      const lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
      const lon = clamp(num(v.lon, 74.63), -180, 180);
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const dt = parseDate(v.date) || { y: 2027, m: 1, d: 2 };
      const methodName = PRAYER_METHODS[v.method] ? String(v.method) : 'Muslim World League';
      const params = PRAYER_METHODS[methodName];
      const hanafi = /hanafi/i.test(String(v.asr || ''));
      const sun = solarNoon(dt.y, dt.m, dt.d, lon, tz);
      const noon = sun.noon;
      const dec = sun.dec;
      const latDec = Math.abs(lat - dec);
      const asrAlt = Math.atan(1 / ((hanafi ? 2 : 1) + Math.tan(latDec * RAD))) / RAD;
      const asrHA = altHourAngle(asrAlt, lat, dec);
      const build = (p) => {
        const sunsetHA = altHourAngle(-0.833, lat, dec);
        const fajrHA = altHourAngle(-p.fajr, lat, dec);
        const ishaHA = p.ishaMin ? null : altHourAngle(-p.isha, lat, dec);
        const sunrise = sunsetHA === null ? null : noon - sunsetHA / 15;
        const maghrib = sunsetHA === null ? null : noon + sunsetHA / 15;
        let isha = null;
        if (p.ishaMin && maghrib !== null) isha = maghrib + p.ishaMin / 60;
        else if (ishaHA !== null) isha = noon + ishaHA / 15;
        return {
          fajr: fajrHA === null ? null : noon - fajrHA / 15,
          sunrise: sunrise,
          dhuhr: noon + 2 / 60,
          asr: asrHA === null ? null : noon + asrHA / 15,
          maghrib: maghrib,
          isha: isha
        };
      };
      const set = build(params);
      const lines = [];
      lines.push(head('PRAYER TIMES'));
      lines.push(kv('Location', city + '  (' + nf(Math.abs(lat), 4) + ' deg ' + (lat >= 0 ? 'N' : 'S') + ', ' + nf(Math.abs(lon), 4) + ' deg ' + (lon >= 0 ? 'E' : 'W') + ')'));
      lines.push(kv('Date', dlong(dt.y, dt.m, dt.d)));
      lines.push(kv('Clock zone', offTxt(tz) + '  (all times below are local clock time)'));
      lines.push(kv('Method', methodName + ' - ' + params.note));
      lines.push(kv('Asr rule', hanafi ? 'Hanafi - shadow twice the object height' : 'Standard - shadow equal to object height'));
      lines.push(kv('Solar declination', nf(dec, 2) + ' deg  |  equation of time ' + nf(sun.eot, 1) + ' min'));
      lines.push(kv('Solar noon', clock24(noon) + '  (sun at ' + nf(90 - Math.abs(lat - dec), 1) + ' deg altitude)'));
      lines.push('');
      lines.push(sub('THE FIVE PRAYERS'));
      lines.push('  Prayer       24-hour   12-hour');
      const prow = (nm, t) => '  ' + pad(nm, 12) + pad(t === null || !Number.isFinite(t) ? '-' : clock24(t), 10) + (t === null || !Number.isFinite(t) ? 'not visible here' : clock12(t));
      lines.push(prow('Fajr', set.fajr));
      lines.push(prow('Sunrise', set.sunrise));
      lines.push(prow('Dhuhr', set.dhuhr));
      lines.push(prow('Asr', set.asr));
      lines.push(prow('Maghrib', set.maghrib));
      lines.push(prow('Isha', set.isha));
      const nowM = parseTimeMins(v.now);
      lines.push('');
      lines.push(sub('NEXT PRAYER'));
      const order = [['Fajr', set.fajr], ['Sunrise', set.sunrise], ['Dhuhr', set.dhuhr], ['Asr', set.asr], ['Maghrib', set.maghrib], ['Isha', set.isha]];
      if (nowM === null) {
        lines.push('  Enter the current clock time as HH:MM to get a countdown to the next prayer.');
      } else {
        let chosen = null;
        for (let i = 0; i < order.length; i++) {
          const t = order[i][1];
          if (t === null || !Number.isFinite(t)) continue;
          const mins = Math.round(((t % 24) + 24) % 24 * 60);
          if (mins > nowM) { chosen = { name: order[i][0], mins: mins, t: t }; break; }
        }
        if (!chosen) {
          const f = set.fajr;
          if (f === null || !Number.isFinite(f)) {
            lines.push('  No prayer times are computable for this date and latitude.');
          } else {
            const mins = Math.round(((f % 24) + 24) % 24 * 60);
            chosen = { name: 'Fajr (tomorrow)', mins: mins + 1440, t: f };
          }
        }
        if (chosen) {
          const wait = chosen.mins - nowM;
          lines.push(kv('  Now', clock24(nowM / 60) + '  ' + clock12(nowM / 60)));
          lines.push(kv('  Next', chosen.name + ' at ' + clock24(chosen.t)));
          lines.push(kv('  Time remaining', hmText(wait / 60) + '  (' + wait + ' minutes)'));
        }
      }
      const dLon = (KAABA.lon - lon) * RAD;
      const p1 = lat * RAD, p2 = KAABA.lat * RAD;
      let bearing = Math.atan2(Math.sin(dLon), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dLon)) / RAD;
      bearing = ((bearing % 360) + 360) % 360;
      const hav = Math.pow(Math.sin((p2 - p1) / 2), 2) + Math.cos(p1) * Math.cos(p2) * Math.pow(Math.sin(dLon / 2), 2);
      const dist = 2 * 6371 * Math.asin(clamp(Math.sqrt(hav), 0, 1));
      lines.push('');
      lines.push(sub('QIBLA'));
      lines.push(kv('  Bearing from true north', nf(bearing, 1) + ' deg  (' + compass(bearing) + ')'));
      lines.push(kv('  Great-circle distance', grp(dist) + ' km to the Kaaba'));
      lines.push(kv('  Practical hint', 'Aim ' + nf(bearing, 0) + ' deg clockwise from true north; add your local magnetic declination for a compass'));
      lines.push('');
      lines.push(sub('OTHER METHODS, SAME DAY'));
      lines.push('  Method                               Fajr      Isha');
      Object.keys(PRAYER_METHODS).forEach((k) => {
        const s2 = build(PRAYER_METHODS[k]);
        lines.push('  ' + pad(k, 36) + pad(Number.isFinite(s2.fajr) ? clock24(s2.fajr) : '-', 8) + '  ' + (Number.isFinite(s2.isha) ? clock24(s2.isha) : '-'));
      });
      lines.push('');
      lines.push(sub('NOTES'));
      const sunsetHA = altHourAngle(-0.833, lat, dec);
      if (sunsetHA === null) {
        lines.push('  At this latitude and date the sun does not rise or set, so angle-based times cannot be computed.');
        lines.push('  Local communities use the nearest normal latitude or a fixed time during this period.');
      } else {
        lines.push('  Times come from solar declination and hour angles, accurate to about 1-2 minutes for civil use.');
        lines.push('  Add 2-5 minutes of safety before Fajr ends and after Maghrib begins if you follow a local calendar.');
      }
      lines.push('  Dhuhr is shown 2 minutes after solar noon; confirm with your mosque for congregational times.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     9. week number calculator
     ================================================================ */
  add({
    id: 'week-number-calculator',
    name: 'Week Number Calculator',
    group: 'Date Tools',
    desc: 'Convert a date to its ISO week number, or turn an ISO week back into its seven dates.',
    fields: [
      {
        k: 'mode', l: 'Direction', t: 'select', v: 'Date to week',
        opts: ['Date to week', 'Week to date'],
        o: ['Date to week', 'Week to date']
      },
      { k: 'date', l: 'Date', t: 'text', v: '2027-01-02' },
      { k: 'year', l: 'Week year (for week to date)', t: 'number', v: '2027' },
      { k: 'week', l: 'Week number (for week to date)', t: 'number', v: '27' }
    ],
    run(v) {
      const mode = /week to date/i.test(String(v.mode || 'Date to week')) ? 'w2d' : 'd2w';
      const dt = parseDate(v.date) || { y: 2027, m: 1, d: 2 };
      const lines = [];
      if (mode === 'd2w') {
        const wk = isoWeek(dt.y, dt.m, dt.d);
        const total = isoWeeksInYear(wk.year);
        lines.push(head('WEEK NUMBER'));
        lines.push(kv('Date', dlong(dt.y, dt.m, dt.d)));
        lines.push(kv('ISO week', 'W' + pad2(wk.week) + ' of ' + wk.year + '  (' + wk.week + ' of ' + total + ' weeks)'));
        lines.push(kv('Week begins (Monday)', dfmt(wk.start.y, wk.start.m, wk.start.d)));
        lines.push(kv('Week ends (Sunday)', dfmt(wk.end.y, wk.end.m, wk.end.d)));
        lines.push(kv('Day within the week', (wk.dowIndex + 1) + ' of 7  (' + DAYS[dowOf(dt.y, dt.m, dt.d)] + ')'));
        lines.push(kv('Weeks left in week-year', (total - wk.week) + '  (' + bar(safeDiv(wk.week, total, 0), 22) + ')'));
        lines.push(kv('Quarter of week-year', 'Q' + Math.min(4, Math.ceil(wk.week / 13)) + '  (13 weeks per quarter)'));
        lines.push('');
        lines.push(sub('THE WEEK, DAY BY DAY'));
        lines.push('  Pos  Date              Weekday    Day no.');
        for (let i = 0; i < 7; i++) {
          const c = civilFromDays(daysFromCivil(wk.start.y, wk.start.m, wk.start.d) + i);
          const isSel = c.y === dt.y && c.m === dt.m && c.d === dt.d;
          lines.push('  ' + pad(String(i + 1), 5) + pad(dfmt(c.y, c.m, c.d), 18) + pad(DAYS[dowOf(c.y, c.m, c.d)], 11) + pad(String(doyOf(c.y, c.m, c.d)), 4, true) + (isSel ? '   <- your date' : ''));
        }
        const prev = civilFromDays(daysFromCivil(wk.start.y, wk.start.m, wk.start.d) - 7);
        const next = civilFromDays(daysFromCivil(wk.start.y, wk.start.m, wk.start.d) + 7);
        const pw = isoWeek(prev.y, prev.m, prev.d);
        const nw = isoWeek(next.y, next.m, next.d);
        lines.push('');
        lines.push(sub('NEIGHBOURING WEEKS'));
        lines.push(kv('  Previous', 'W' + pad2(pw.week) + '/' + pw.year + '  starts ' + dfmt(pw.start.y, pw.start.m, pw.start.d)));
        lines.push(kv('  Next', 'W' + pad2(nw.week) + '/' + nw.year + '  starts ' + dfmt(nw.start.y, nw.start.m, nw.start.d)));
        lines.push('  ISO weeks start on Monday; week 1 is the week containing the first Thursday of the year.');
      } else {
        const y = clamp(Math.round(num(v.year, 2027)), 1, 3999);
        const wkNo = clamp(Math.round(num(v.week, 1)), 1, 53);
        const jan4dn = daysFromCivil(y, 1, 4);
        const jan4Mon = jan4dn - ((((jan4dn + 3) % 7) + 7) % 7);
        const monday = jan4Mon + (wkNo - 1) * 7;
        const chk = isoWeek(civilFromDays(monday + 3).y, civilFromDays(monday + 3).m, civilFromDays(monday + 3).d);
        const valid = chk.week === wkNo && chk.year === y;
        lines.push(head('WEEK TO DATE'));
        lines.push(kv('Requested week', 'W' + pad2(wkNo) + ' of ' + y));
        lines.push(kv('Weeks available in ' + y, isoWeeksInYear(y) + '  (53 only when 1 January is a Thursday, or a Wednesday in a leap year)'));
        lines.push(kv('Status', valid ? 'valid ISO week' : 'that week does not exist in this year - showing the nearest real week'));
        lines.push(kv('Monday', dfmt(chk.start.y, chk.start.m, chk.start.d)));
        lines.push(kv('Sunday', dfmt(chk.end.y, chk.end.m, chk.end.d)));
        const sdDoy = doyOf(chk.start.y, chk.start.m, chk.start.d);
        const edDoy = doyOf(chk.end.y, chk.end.m, chk.end.d);
        lines.push(kv('Day range of the year', chk.start.y === chk.end.y ? sdDoy + ' to ' + edDoy : sdDoy + ' of ' + chk.start.y + ' through ' + edDoy + ' of ' + chk.end.y));
        lines.push('');
        lines.push(sub('DATES IN W' + pad2(chk.week) + ' / ' + chk.year));
        lines.push('  Pos  Date              Weekday    Day no.');
        for (let i = 0; i < 7; i++) {
          const c = civilFromDays(daysFromCivil(chk.start.y, chk.start.m, chk.start.d) + i);
          lines.push('  ' + pad(String(i + 1), 5) + pad(dfmt(c.y, c.m, c.d), 18) + pad(DAYS[dowOf(c.y, c.m, c.d)], 11) + pad(String(doyOf(c.y, c.m, c.d)), 4, true));
        }
        lines.push('');
        lines.push(sub('ALSO WORTH KNOWING'));
        lines.push(kv('  Weeks in ' + (y - 1), isoWeeksInYear(y - 1)));
        lines.push(kv('  Weeks in ' + (y + 1), isoWeeksInYear(y + 1)));
        lines.push(kv('  Mid-year week', 'W' + pad2(isoWeek(y, 6, 30).week) + ' holds 30 June'));
        lines.push('  Use week-to-date mode for scheduling: it always returns real calendar dates, never a placeholder.');
      }
      return lines.join('\n');
    }
  });

  /* ================================================================
     10. world clock
     ================================================================ */
  const ZONES = [
    { city: 'Auckland', zone: 'Pacific/Auckland', off: 13 },
    { city: 'Sydney', zone: 'Australia/Sydney', off: 11 },
    { city: 'Tokyo', zone: 'Asia/Tokyo', off: 9 },
    { city: 'Singapore', zone: 'Asia/Singapore', off: 8 },
    { city: 'New Delhi', zone: 'Asia/Kolkata', off: 5.5 },
    { city: 'Dubai', zone: 'Asia/Dubai', off: 4 },
    { city: 'Moscow', zone: 'Europe/Moscow', off: 3 },
    { city: 'Nairobi', zone: 'Africa/Nairobi', off: 3 },
    { city: 'Berlin', zone: 'Europe/Berlin', off: 1 },
    { city: 'London', zone: 'Europe/London', off: 0 },
    { city: 'Reykjavik', zone: 'Atlantic/Reykjavik', off: 0 },
    { city: 'Sao Paulo', zone: 'America/Sao_Paulo', off: -3 },
    { city: 'New York', zone: 'America/New_York', off: -5 },
    { city: 'Chicago', zone: 'America/Chicago', off: -6 },
    { city: 'Los Angeles', zone: 'America/Los_Angeles', off: -8 }
  ];
  const zonePartsOf = (instant, tz) => {
    try {
      if (typeof Intl === 'undefined' || !Intl.DateTimeFormat || !Intl.DateTimeFormat.prototype.formatToParts) return null;
      const f = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz, hour12: false, weekday: 'short',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
      });
      const parts = f.formatToParts(instant);
      const o = {};
      parts.forEach((p) => { if (p.type !== 'literal') o[p.type] = p.value; });
      let hh = parseInt(o.hour, 10);
      if (hh === 24) hh = 0;
      const out = { y: parseInt(o.year, 10), m: parseInt(o.month, 10), d: parseInt(o.day, 10), mins: hh * 60 + parseInt(o.minute, 10), wd: o.weekday };
      if (![out.y, out.m, out.d, out.mins].every((n) => Number.isFinite(n))) return null;
      return out;
    } catch (e) { return null; }
  };
  add({
    id: 'world-clock',
    name: 'World Clock',
    group: 'Date Tools',
    desc: 'Translate one instant into local clock times across fifteen major cities, with offsets and date changes.',
    fields: [
      { k: 'date', l: 'Date at the reference zone (UTC)', t: 'text', v: '2027-01-02' },
      { k: 'time', l: 'Clock time at UTC (HH:MM)', t: 'text', v: '12:00' }
    ],
    run(v) {
      const dt = parseDate(v.date) || { y: 2027, m: 1, d: 2 };
      const minsRaw = parseTimeMins(v.time);
      const baseMins = minsRaw === null ? 720 : minsRaw;
      const utcDn = daysFromCivil(dt.y, dt.m, dt.d);
      const instant = new Date(0);
      instant.setUTCFullYear(dt.y, dt.m - 1, dt.d);
      instant.setUTCHours(Math.floor(baseMins / 60), baseMins % 60, 0, 0);
      const rows = [];
      ZONES.forEach((z) => {
        const p = zonePartsOf(instant, z.zone);
        let localMins, localDn, wd;
        if (p) {
          localMins = p.mins;
          localDn = daysFromCivil(p.y, p.m, p.d);
          wd = p.wd;
        } else {
          const total = utcDn * 1440 + baseMins + Math.round(z.off * 60);
          const day = Math.floor(total / 1440);
          localMins = total - day * 1440;
          localDn = day;
          wd = DAYS[(((day + 4) % 7) + 7) % 7].slice(0, 3);
        }
        const dayDiff = localDn - utcDn;
        const offset = (localMins - baseMins) / 60 + dayDiff * 24;
        rows.push({ city: z.city, zone: z.zone, mins: localMins, dayDiff: dayDiff, offset: offset, wd: wd });
      });
      rows.sort((a, b) => (b.offset - a.offset) || a.city.localeCompare(b.city));
      const lines = [];
      lines.push(head('WORLD CLOCK'));
      lines.push(kv('Reference instant', dfmt(dt.y, dt.m, dt.d) + ' ' + clock24(baseMins / 60) + ' UTC'));
      lines.push(kv('Reading', 'Each row shows that city clock at the same moment'));
      lines.push('');
      lines.push('  City          Local      Day             Offset     Vs reference');
      rows.forEach((r) => {
        const dayLabel = (r.dayDiff === 0 ? 'same day' : r.dayDiff === 1 ? 'next day' : r.dayDiff === -1 ? 'previous day' : r.dayDiff + ' days');
        const diff = r.dayDiff * 1440 + r.mins - baseMins;
        const diffTxt = diff === 0 ? 'same clock' : (diff > 0 ? '+' : '-') + hmText(Math.abs(diff) / 60);
        lines.push('  ' + pad(r.city, 14) + pad(clock24(r.mins / 60), 9) + pad(dayLabel, 16) + pad(offTxt(r.offset), 10) + '   ' + diffTxt);
      });
      lines.push('');
      lines.push(sub('DATE CHECK'));
      const ahead = rows.filter((r) => r.dayDiff > 0).map((r) => r.city);
      const behind = rows.filter((r) => r.dayDiff < 0).map((r) => r.city);
      lines.push(kv('  Already tomorrow', ahead.length ? ahead.slice(0, 6).join(', ') + (ahead.length > 6 ? ' and ' + (ahead.length - 6) + ' more' : '') : 'none of these cities'));
      lines.push(kv('  Still yesterday', behind.length ? behind.slice(0, 6).join(', ') + (behind.length > 6 ? ' and ' + (behind.length - 6) + ' more' : '') : 'none of these cities'));
      lines.push(kv('  Spread of clocks', hmText((Math.max.apply(null, rows.map((r) => r.mins)) - Math.min.apply(null, rows.map((r) => r.mins))) / 60)));
      lines.push('');
      const ny = rows.filter((r) => r.city === 'New York')[0];
      const ld = rows.filter((r) => r.city === 'London')[0];
      const tk = rows.filter((r) => r.city === 'Tokyo')[0];
      if (ny && ld && tk) {
        lines.push(sub('CALL WINDOW HINTS'));
        lines.push(kv('  London to New York', 'London is ' + hmText(((ld.mins - ny.mins + 1440) % 1440) / 60) + ' ahead'));
        lines.push(kv('  Tokyo to London', 'Tokyo is ' + hmText(((tk.mins - ld.mins + 1440) % 1440) / 60) + ' ahead'));
        lines.push('  A 09:00-17:00 overlap works best when both ends sit inside business hours, not at the extremes.');
      }
      lines.push('');
      const usedIntl = !!zonePartsOf(instant, 'UTC');
      lines.push(usedIntl
        ? 'Local times include each zone daylight-saving rule for this date where the browser time-zone database has it.'
        : 'Local times use fixed standard offsets, so summer-time shifts may differ by one hour.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     11. is it leap year
     ================================================================ */
  add({
    id: 'is-it-leap-year',
    name: 'Is it Leap Year?',
    group: 'Leap Year Calculators',
    desc: 'Test any year against the Gregorian leap rule and see February and the year length.',
    fields: [
      { k: 'year', l: 'Year (1 - 3999)', t: 'number', v: '2027' }
    ],
    run(v) {
      const y = Math.round(num(v.year, 2027));
      if (!(y >= 1 && y <= 3999)) return 'Year out of range.\nEnter a year from 1 to 3999.';
      const leap = isLeap(y);
      const prev = y - 1 >= 1 ? (isLeap(y - 1) ? y - 1 : null) : null;
      let prevLeap = null;
      for (let k = y - 1; k >= Math.max(1, y - 12); k--) { if (isLeap(k)) { prevLeap = k; break; } }
      let nextLeap = null;
      for (let k = y + 1; k <= Math.min(3999, y + 12); k++) { if (isLeap(k)) { nextLeap = k; break; } }
      const lines = [];
      lines.push(head('LEAP YEAR CHECK'));
      lines.push(kv('Year', y));
      lines.push(kv('Verdict', leap ? 'LEAP YEAR - 366 days' : 'COMMON YEAR - 365 days'));
      lines.push('');
      lines.push(sub('THE THREE TESTS'));
      lines.push('  Rule                          Result        Effect');
      lines.push('  Divisible by 4                ' + pad(y % 4 === 0 ? 'yes' : 'no', 14) + (y % 4 === 0 ? 'enters the leap cycle' : 'common year, stop here'));
      lines.push('  Divisible by 100              ' + pad(y % 100 === 0 ? 'yes' : 'no', 14) + (y % 100 === 0 ? 'candidate to skip' : 'leap kept if test 1 passed'));
      lines.push('  Divisible by 400              ' + pad(y % 400 === 0 ? 'yes' : 'no', 14) + (y % 400 === 0 ? 'rescue - it stays a leap year' : 'skip applies if test 2 passed'));
      lines.push('');
      lines.push(sub('CALENDAR EFFECT'));
      lines.push(kv('  February', (leap ? 29 : 28) + ' days'));
      lines.push(kv('  Year length', (leap ? 366 : 365) + ' days'));
      lines.push(kv('  1 January falls on', DAYS[dowOf(y, 1, 1)]));
      lines.push(kv('  31 December falls on', DAYS[dowOf(y, 12, 31)]));
      lines.push(kv('  29 February', leap ? 'exists - ' + dfmt(y, 2, 29) : 'does not exist in this year'));
      lines.push(kv('  ISO weeks in year', isoWeeksInYear(y)));
      lines.push('');
      lines.push(sub('NEAREST LEAP YEARS'));
      lines.push(kv('  Previous leap year', prevLeap === null ? 'none within 12 years' : prevLeap + '  (' + plural(y - prevLeap, 'year') + ' back)'));
      lines.push(kv('  Next leap year', nextLeap === null ? 'none within 12 years' : nextLeap + '  (' + plural(nextLeap - y, 'year') + ' ahead)'));
      if (leap) lines.push(kv('  This year is itself', 'a leap year, so no need to look further'));
      lines.push('');
      lines.push(sub('WHY THE RULE EXISTS'));
      lines.push('  A tropical year is about 365.2422 days, close to 365 + 1/4 - 1/100 + 1/400 = 365.2425 days.');
      lines.push('  The Gregorian rule keeps the calendar within about one day of the seasons every 3,000 years.');
      lines.push('  Century years such as 1700, 1800 and 1900 were not leap years; 2000 was, because 2000 is divisible by 400.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     12. leap years list
     ================================================================ */
  add({
    id: 'leap-years-list',
    name: 'Leap Years List',
    group: 'Leap Year Calculators',
    desc: 'List every leap year inside a chosen range, with counts and gap analysis.',
    fields: [
      { k: 'start', l: 'Start year', t: 'number', v: '1900' },
      { k: 'end', l: 'End year', t: 'number', v: '2048' }
    ],
    run(v) {
      let a = Math.round(num(v.start, 1900));
      let b = Math.round(num(v.end, 2048));
      if (!(a >= 1 && a <= 3999 && b >= 1 && b <= 3999)) return 'Years out of range.\nBoth years must sit between 1 and 3999.';
      if (b < a) { const t = a; a = b; b = t; }
      if (b - a > 900) b = a + 900;
      const list = [];
      for (let y = a; y <= b; y++) if (isLeap(y)) list.push(y);
      const skipped = [];
      for (let y = a; y <= b; y++) if (y % 4 === 0 && !isLeap(y)) skipped.push(y);
      const gaps = {};
      for (let i = 1; i < list.length; i++) {
        const g = list[i] - list[i - 1];
        gaps[g] = (gaps[g] || 0) + 1;
      }
      const lines = [];
      lines.push(head('LEAP YEARS ' + a + ' - ' + b));
      lines.push(kv('Years in range', (b - a + 1) + '  (' + (b - a + 1) + ' calendar years)'));
      lines.push(kv('Leap years found', list.length + '  (' + pct(safeDiv(list.length, b - a + 1, 0), 1) + ' of the range)'));
      lines.push(kv('Extra February days', list.length + ' days'));
      lines.push('');
      lines.push(sub('THE LIST'));
      if (!list.length) {
        lines.push('  No leap years fall inside this range - it is shorter than the four-year cycle.');
      } else {
        let row = '  ';
        list.forEach((y, i) => {
          row += pad(String(y), 6, true);
          if ((i + 1) % 8 === 0 || i === list.length - 1) { lines.push(row.replace(/\s+$/, '')); row = '  '; }
        });
      }
      lines.push('');
      lines.push(sub('GAPS BETWEEN LEAP YEARS'));
      const keys = Object.keys(gaps).map(Number).sort((x, y2) => x - y2);
      if (!keys.length) lines.push('  Need at least two leap years in the range to compare gaps.');
      keys.forEach((g) => {
        lines.push(kv('  ' + g + '-year gap', gaps[g] + ' time(s)'));
      });
      if (skipped.length) {
        lines.push('');
        lines.push(sub('CENTURY YEARS SKIPPED IN RANGE'));
        lines.push('  ' + skipped.join(', '));
        lines.push('  These are divisible by 100 but not by 400, so the 29 February is dropped.');
      }
      lines.push('');
      lines.push(sub('HOW THE COUNT IS DERIVED'));
      const F = (n) => Math.floor(n);
      if (b >= 1) {
        lines.push(kv('  Leap years from 1 to ' + b, (F(b / 4) - F(b / 100) + F(b / 400))));
        lines.push(kv('  Leap years from 1 to ' + (a - 1), a > 1 ? (F((a - 1) / 4) - F((a - 1) / 100) + F((a - 1) / 400)) : 0));
        lines.push(kv('  Difference (matches list)', list.length + (b - a > 900 ? ' within the 900-year display cap' : '')));
      }
      return lines.join('\n');
    }
  });

  /* ================================================================
     13. next leap year calculator
     ================================================================ */
  add({
    id: 'next-leap-year',
    name: 'Next Leap Year Calculator',
    group: 'Leap Year Calculators',
    desc: 'Find the next leap year and the exact number of days until the next 29 February.',
    fields: [
      { k: 'year', l: 'Starting year', t: 'number', v: '2027' },
      { k: 'date', l: 'Counting from this date', t: 'text', v: '2027-01-02' },
      { k: 'count', l: 'How many to list', t: 'number', v: '6' }
    ],
    run(v) {
      const y = clamp(Math.round(num(v.year, 2027)), 1, 3999);
      const from = parseDate(v.date) || { y: 2027, m: 1, d: 2 };
      const n = clamp(Math.round(num(v.count, 6)), 1, 20);
      let next = null;
      for (let k = y; k <= Math.min(3999, y + 40); k++) {
        if (isLeap(k)) { next = k; break; }
      }
      let prev = null;
      for (let k = y - 1; k >= Math.max(1, y - 40); k--) {
        if (isLeap(k)) { prev = k; break; }
      }
      const lines = [];
      lines.push(head('NEXT LEAP YEAR'));
      lines.push(kv('Starting year', y + (isLeap(y) ? '  (already a leap year)' : '  (common year)')));
      lines.push(kv('Next leap year', next === null ? 'beyond 3999' : String(next)));
      lines.push(kv('Years to wait', next === null ? 'beyond the 3999 calendar limit' : plural(next - y, 'year')));
      lines.push(kv('Previous leap year', prev === null ? 'before year 1' : String(prev) + '  (' + plural(y - prev, 'year') + ' back)'));
      lines.push('');
      if (next !== null) {
        const feb29 = { y: next, m: 2, d: 29 };
        const days = daysFromCivil(feb29.y, feb29.m, feb29.d) - daysFromCivil(from.y, from.m, from.d);
        lines.push(sub('NEXT 29 FEBRUARY'));
        lines.push(kv('  Date', dfmt(feb29.y, feb29.m, feb29.d) + '  (' + DAYS[dowOf(feb29.y, feb29.m, feb29.d)] + ')'));
        lines.push(kv('  Days from ' + dfmt(from.y, from.m, from.d), grp(days) + ' days'));
        lines.push(kv('  That is', nf(safeDiv(days, 7, 0), 1) + ' weeks, or ' + nf(safeDiv(days, 30.44, 0), 1) + ' months'));
        lines.push('');
      }
      lines.push(sub('UPCOMING LEAP YEARS'));
      lines.push('  Year   Month gap from previous   Year length   29 Feb weekday');
      let last = prev;
      let shown = 0;
      for (let k = y; k <= 3999 && shown < n; k++) {
        if (!isLeap(k)) continue;
        const gap = last === null ? 'first shown' : (k - last) + ' years';
        lines.push('  ' + pad(String(k), 6) + '  ' + pad(String(gap), 22) + '  ' + pad(String(366), 12, true) + '   ' + DAYS[dowOf(k, 2, 29)]);
        last = k;
        shown++;
      }
      lines.push('');
      lines.push(sub('WHY THE GAP IS SOMETIMES 8 YEARS'));
      lines.push('  Normally a leap year lands every 4 years.');
      lines.push('  A century year that is not divisible by 400 (1700, 1800, 1900, 2100) breaks the pattern, so 2096 to 2104 is an 8-year gap.');
      lines.push('  The next such gap after that one starts from 2196 and lands on 2204.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     14. when is leap year
     ================================================================ */
  add({
    id: 'when-is-leap-year',
    name: 'When is Leap Year?',
    group: 'Leap Year Calculators',
    desc: 'Place a year in the leap cycle, with a 12-year window and the nearby century rule.',
    fields: [
      { k: 'year', l: 'Year to inspect', t: 'number', v: '2027' }
    ],
    run(v) {
      const y = clamp(Math.round(num(v.year, 2027)), 1, 3999);
      const leap = isLeap(y);
      const pos = ((y % 4) + 4) % 4;
      const toNext = (4 - pos) % 4;
      const lines = [];
      lines.push(head('WHEN IS LEAP YEAR?'));
      lines.push(kv('Year inspected', y));
      lines.push(kv('Status', leap ? 'leap year (366 days)' : 'common year (365 days)'));
      lines.push(kv('Position in the 4-year cycle', pos === 0 ? 'final year - it is the leap year' : ord(pos + 1) + ' year of the cycle'));
      lines.push(kv('Years until the next cycle leap', pos === 0 ? 'this year' : String(toNext)));
      lines.push(kv('Leap years from year 1 to ' + y, Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)));
      lines.push(kv('Share of all years', pct(safeDiv(Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400), y, 0), 2)));
      lines.push('');
      lines.push(sub('12-YEAR WINDOW'));
      lines.push('  Year   Days   February   29 Feb exists   1 Jan weekday');
      for (let k = Math.max(1, y - 5); k <= Math.min(3999, y + 6); k++) {
        const lp = isLeap(k);
        lines.push('  ' + pad(String(k), 6) + pad(String(lp ? 366 : 365), 6, true) + pad(String(lp ? 29 : 28), 8, true) + pad(lp ? 'yes' : 'no', 13, true) + '     ' + pad(DAYS[dowOf(k, 1, 1)].slice(0, 3), 4) + (k === y ? '  <- inspected year' : ''));
      }
      lines.push('');
      lines.push(sub('CENTURY YEARS NEARBY'));
      const century = Math.floor(y / 100) * 100;
      const cands = [century - 100, century, century + 100, century + 200].filter((c) => c >= 1 && c <= 3999);
      cands.forEach((c) => {
        lines.push(kv('  ' + c, isLeap(c) ? 'leap - divisible by 400' : (c % 100 === 0 ? 'common year - century skip applies' : 'common year - not divisible by 4')));
      });
      lines.push('');
      lines.push(sub('RULE IN ONE LINE'));
      lines.push('  A year is a leap year when it divides by 4, unless it divides by 100 but not by 400.');
      lines.push('  So 2000 was a leap year, 1900 was not, and 2100 will not be.');
      lines.push('  Adding a 29 February keeps the calendar locked to the seasons; skipping three century leap days every 400 years fine-tunes it.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     15. longest day of the year
     ================================================================ */
  add({
    id: 'longest-day-of-the-year',
    name: 'Longest Day of the Year',
    group: 'Season Calculators',
    desc: 'Find the solstice date with the most daylight at a given latitude, with sunrise and sunset.',
    fields: [
      { k: 'place', l: 'Place label', t: 'text', v: 'Bhilwara, Rajasthan' },
      { k: 'lat', l: 'Latitude (degrees, north +)', t: 'number', v: '25.34' },
      { k: 'lon', l: 'Longitude (degrees, east +)', t: 'number', v: '74.63' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' },
      { k: 'year', l: 'Year', t: 'number', v: '2027' }
    ],
    run(v) {
      const place = String(v.place == null ? '' : v.place).trim() || 'Selected latitude';
      const lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
      const lon = clamp(num(v.lon, 74.63), -180, 180);
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const y = clamp(Math.round(num(v.year, 2027)), 1, 3999);
      const north = lat >= 0;
      const scan = (m1, d1, m2) => {
        const a = daysFromCivil(y, m1, d1);
        const b = daysFromCivil(y, m2, 31);
        const out = [];
        for (let t = a; t <= b; t++) {
          const c = civilFromDays(t);
          const s = solarNoon(c.y, c.m, c.d, lon, tz);
          out.push({ c: c, dec: s.dec, noon: s.noon, len: dayLengthOf(lat, s.dec) });
        }
        return out;
      };
      const summer = north ? scan(6, 12, 6) : scan(12, 12, 12);
      const winter = north ? scan(12, 12, 12) : scan(6, 12, 6);
      let best = summer[0], worst = winter[0];
      summer.forEach((r) => { if (r.len > best.len) best = r; });
      winter.forEach((r) => { if (r.len < worst.len) worst = r; });
      const polarDay = best.len >= 23.99;
      const polarNight = worst.len <= 0.01;
      const rise = best.noon - best.len / 2;
      const set = best.noon + best.len / 2;
      const lines = [];
      lines.push(head('LONGEST DAY OF THE YEAR'));
      lines.push(kv('Place', place + '  (' + nf(Math.abs(lat), 4) + ' deg ' + (lat >= 0 ? 'N' : 'S') + ')'));
      lines.push(kv('Year', y));
      lines.push(kv('Solstice type', north ? 'June solstice - summer begins in the northern hemisphere' : 'December solstice - summer begins in the southern hemisphere'));
      lines.push(kv('Longest day', dlong(best.c.y, best.c.m, best.c.d)));
      lines.push(kv('Daylight', hmText(best.len) + '  (' + nf(best.len, 2) + ' hours)'));
      lines.push(kv('Sunrise / sunset', polarDay ? 'sun stays up all day' : clock24(rise) + ' / ' + clock24(set) + '  (' + clock12(rise) + ' / ' + clock12(set) + ')'));
      lines.push(kv('Solar noon', clock24(best.noon) + '  (sun ' + nf(90 - Math.abs(lat - best.dec), 1) + ' deg above the horizon)'));
      lines.push(kv('Solar declination', nf(best.dec, 2) + ' deg'));
      lines.push('');
      lines.push(sub('CONTRAST WITH THE SHORTEST DAY'));
      lines.push(kv('  Shortest day', dlong(worst.c.y, worst.c.m, worst.c.d)));
      lines.push(kv('  Daylight then', polarNight ? 'none - polar night' : hmText(worst.len)));
      lines.push(kv('  Swing across the year', hmText(best.len - worst.len) + '  (' + nf((best.len - worst.len) * 60, 0) + ' minutes)'));
      lines.push(kv('  Ratio', nf(safeDiv(best.len, Math.max(worst.len, 0.01), 0), 2) + ' to 1'));
      lines.push('');
      lines.push(sub('RUN-UP TO THE LONGEST DAY'));
      lines.push('  Date              Daylight   Sunrise   Sunset');
      const idx = summer.indexOf(best);
      summer.slice(Math.max(0, idx - 3), idx + 4).forEach((r) => {
        lines.push('  ' + pad(dfmt(r.c.y, r.c.m, r.c.d), 18) + pad(hmsText(r.len), 13) + pad(r.len >= 23.99 ? 'always up' : clock24(r.noon - r.len / 2), 10) + (r.len >= 23.99 ? 'always up' : clock24(r.noon + r.len / 2)) + (r === best ? '   <- longest' : '   ' + nf((r.len - best.len) * 60, 0) + ' s short'));
      });
      lines.push('');
      lines.push(sub('WHAT DRIVES IT'));
      lines.push('  Daylight length depends on latitude and the sun declination: cos(H) = -tan(latitude) x tan(declination).');
      lines.push('  The solstice is simply the day the declination peaks, so the exact date can shift by a day with the year.');
      lines.push('  At the equator the swing is only minutes; at 60 deg latitude it exceeds 9 hours.');
      if (polarDay) {
        lines.push('  At this latitude the sun never sets around the solstice, so "longest day" is the whole polar day period.');
      }
      return lines.join('\n');
    }
  });

  /* ================================================================
     16. shortest day of the year
     ================================================================ */
  add({
    id: 'shortest-day-of-the-year',
    name: 'Shortest Day of the Year',
    group: 'Season Calculators',
    desc: 'Find the date with the least daylight at a given latitude, with the exact sunrise and sunset.',
    fields: [
      { k: 'place', l: 'Place label', t: 'text', v: 'Bhilwara, Rajasthan' },
      { k: 'lat', l: 'Latitude (degrees, north +)', t: 'number', v: '25.34' },
      { k: 'lon', l: 'Longitude (degrees, east +)', t: 'number', v: '74.63' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' },
      { k: 'year', l: 'Year', t: 'number', v: '2027' }
    ],
    run(v) {
      const place = String(v.place == null ? '' : v.place).trim() || 'Selected latitude';
      const lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
      const lon = clamp(num(v.lon, 74.63), -180, 180);
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const y = clamp(Math.round(num(v.year, 2027)), 1, 3999);
      const north = lat >= 0;
      const scan = (m1, d1, m2) => {
        const a = daysFromCivil(y, m1, d1);
        const b = daysFromCivil(y, m2, 31);
        const out = [];
        for (let t = a; t <= b; t++) {
          const c = civilFromDays(t);
          const s = solarNoon(c.y, c.m, c.d, lon, tz);
          out.push({ c: c, dec: s.dec, noon: s.noon, len: dayLengthOf(lat, s.dec) });
        }
        return out;
      };
      const winter = north ? scan(12, 8, 12) : scan(6, 12, 6);
      const summer = north ? scan(6, 12, 6) : scan(12, 12, 12);
      let worst = winter[0], best = summer[0];
      winter.forEach((r) => { if (r.len < worst.len) worst = r; });
      summer.forEach((r) => { if (r.len > best.len) best = r; });
      const polarNight = worst.len <= 0.01;
      const rise = worst.noon - worst.len / 2;
      const set = worst.noon + worst.len / 2;
      const dark = 24 - worst.len;
      const lines = [];
      lines.push(head('SHORTEST DAY OF THE YEAR'));
      lines.push(kv('Place', place + '  (' + nf(Math.abs(lat), 4) + ' deg ' + (lat >= 0 ? 'N' : 'S') + ')'));
      lines.push(kv('Year', y));
      lines.push(kv('Solstice type', north ? 'December solstice - winter begins in the northern hemisphere' : 'June solstice - winter begins in the southern hemisphere'));
      lines.push(kv('Shortest day', dlong(worst.c.y, worst.c.m, worst.c.d)));
      lines.push(kv('Daylight', polarNight ? 'none - polar night' : hmText(worst.len) + '  (' + nf(worst.len, 2) + ' hours)'));
      lines.push(kv('Darkness', hmText(dark) + '  (' + nf(dark, 2) + ' hours)'));
      lines.push(kv('Sunrise / sunset', polarNight ? 'sun never rises' : clock24(rise) + ' / ' + clock24(set) + '  (' + clock12(rise) + ' / ' + clock12(set) + ')'));
      lines.push(kv('Solar noon', clock24(worst.noon) + '  (sun only ' + nf(Math.max(0, 90 - Math.abs(lat - worst.dec)), 1) + ' deg above the horizon)'));
      lines.push(kv('Solar declination', nf(worst.dec, 2) + ' deg'));
      lines.push('');
      lines.push(sub('CONTRAST WITH THE LONGEST DAY'));
      lines.push(kv('  Longest day', dlong(best.c.y, best.c.m, best.c.d)));
      lines.push(kv('  Daylight then', hmText(best.len)));
      lines.push(kv('  Minutes between extremes', nf((best.len - worst.len) * 60, 0) + ' minutes between the two dates'));
      lines.push(kv('  Average change per day', nf((best.len - worst.len) * 60 / 182, 1) + ' min across the year; near the solstice it drops to seconds per day'));
      lines.push('');
      lines.push(sub('THE WEEK AROUND IT'));
      lines.push('  Date              Daylight   Sunrise   Sunset');
      const idx = winter.indexOf(worst);
      winter.slice(Math.max(0, idx - 3), idx + 4).forEach((r) => {
        lines.push('  ' + pad(dfmt(r.c.y, r.c.m, r.c.d), 18) + pad(r.len <= 0.01 ? 'none' : hmsText(r.len), 13) + pad(r.len <= 0.01 ? 'never up' : clock24(r.noon - r.len / 2), 10) + (r.len <= 0.01 ? 'never up' : clock24(r.noon + r.len / 2)) + (r === worst ? '   <- shortest' : '   +' + nf((r.len - worst.len) * 60, 0) + ' s'));
      });
      lines.push('');
      lines.push(sub('PRACTICAL NOTES'));
      lines.push('  Sunrise and sunset use the standard -0.833 deg horizon allowance (refraction plus the solar disc).');
      lines.push('  Real clock times can differ by a few minutes with elevation, haze and the local time-zone meridian.');
      lines.push('  Daylight changes slowest right at the solstice: the date can land on 21 or 22 December depending on the year and your time zone.');
      if (polarNight) lines.push('  At this latitude the sun stays below the horizon all day, so no sunrise or sunset is defined.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     17. countdown timer
     ================================================================ */
  add({
    id: 'countdown-timer',
    name: '⏱️ Countdown Timer',
    group: 'Time Calculators',
    desc: 'Measure the time left to an event, with progress, working days and milestone dates.',
    fields: [
      { k: 'label', l: 'Event name', t: 'text', v: 'New Year 2028' },
      { k: 'target', l: 'Target date and time', t: 'text', v: '2028-01-01 00:00' },
      { k: 'now', l: 'Current date and time', t: 'text', v: '2027-01-02 09:00' },
      { k: 'start', l: 'Countdown started (optional)', t: 'text', v: '2027-01-01 00:00' }
    ],
    run(v) {
      const label = String(v.label == null ? '' : v.label).trim() || 'Your event';
      const target = parseDT(v.target);
      const now = parseDT(v.now);
      const start = parseDT(v.start);
      if (!target) return 'Target date and time not recognised.\nUse a form like 2028-01-01 00:00 (year 1 to 3999).';
      if (!now) return 'Current date and time not recognised.\nUse a form like 2027-01-02 09:00.';
      const tMin = absMin(target);
      const nMin = absMin(now);
      const diff = tMin - nMin;
      const past = diff < 0;
      const total = Math.abs(diff);
      const days = Math.floor(total / 1440);
      const hours = Math.floor((total % 1440) / 60);
      const mins = total % 60;
      const lines = [];
      lines.push(head('COUNTDOWN'));
      lines.push(kv('Event', label));
      lines.push(kv('Target', dtfmt(target) + '  (' + DAYS[dowOf(target.y, target.m, target.d)] + ')'));
      lines.push(kv('Now', dtfmt(now) + '  (' + DAYS[dowOf(now.y, now.m, now.d)] + ')'));
      lines.push('');
      lines.push(sub(past ? 'THIS EVENT HAS PASSED' : 'TIME REMAINING'));
      lines.push('  ' + days + ' days  ' + pad2(hours) + ' h  ' + pad2(mins) + ' m');
      const wordBits = [];
      if (days) wordBits.push(days + (days === 1 ? ' day' : ' days'));
      if (hours) wordBits.push(hours + (hours === 1 ? ' hour' : ' hours'));
      if (mins) wordBits.push(mins + (mins === 1 ? ' minute' : ' minutes'));
      lines.push(kv('  In words', past ? wordBits.join(' ') + ' ago' : wordBits.join(', ') || 'less than a minute'));
      lines.push(kv('  Total hours', grp(total / 60)));
      lines.push(kv('  Total minutes', grp(total)));
      lines.push(kv('  Whole weeks', Math.floor(days / 7) + ' weeks and ' + (days % 7) + ' days'));
      lines.push('');
      lines.push(sub('CALENDAR BREAKDOWN'));
      lines.push(kv('  Calendar days crossed', Math.abs(daysFromCivil(target.y, target.m, target.d) - daysFromCivil(now.y, now.m, now.d))));
      let workDays = 0;
      const step = past ? -1 : 1;
      const fromDn = daysFromCivil(now.y, now.m, now.d);
      const toDn = daysFromCivil(target.y, target.m, target.d);
      let span = Math.abs(toDn - fromDn);
      if (span <= 4000) {
        for (let i = 0; i <= span; i++) {
          const w = ((((fromDn + step * i) + 4) % 7) + 7) % 7;
          if (w !== 0 && w !== 6) workDays++;
        }
        lines.push(kv('  Weekdays in that span', workDays + ' of ' + (span + 1) + ' calendar days are Monday to Friday'));
      } else {
        lines.push(kv('  Weekdays in that span', 'about ' + grp(span * 5 / 7) + ' (span too long to count exactly)'));
      }
      if (start) {
        const sMin = absMin(start);
        const whole = tMin - sMin;
        const done = nMin - sMin;
        const frac = whole > 0 ? clamp(done / whole, 0, 1) : 1;
        const half = fromAbsMin(Math.round(sMin + whole / 2));
        lines.push('');
        lines.push(sub('PROGRESS'));
        lines.push(kv('  Started', dtfmt(start)));
        lines.push(kv('  Total window', hmText(whole / 60)));
        lines.push(kv('  Elapsed', bar(frac, 26)));
        lines.push(kv('  Halfway point', dtfmt(half)));
        lines.push(kv('  Three-quarter point', dtfmt(fromAbsMin(Math.round(sMin + whole * 0.75)))));
      }
      lines.push('');
      lines.push(sub('MILESTONES AHEAD'));
      const marks = [7, 30, 100, 365];
      marks.forEach((d) => {
        const at = fromAbsMin(tMin - d * 1440);
        lines.push('  ' + pad(String(d) + ' days before', 18) + dtfmt(at) + '  (' + DAYS[dowOf(at.y, at.m, at.d)] + ')');
      });
      lines.push('');
      lines.push('Recalculate after every midnight: the minute count depends on the clock time you enter, not on a live timer.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     18. online alarm clock
     ================================================================ */
  add({
    id: 'online-alarm-clock',
    name: '⏰ Online Alarm Clock',
    group: 'Time Calculators',
    desc: 'Plan an alarm: next ring time, snooze slots, sleep length and ideal bedtimes.',
    fields: [
      { k: 'alarm', l: 'Alarm time (HH:MM)', t: 'text', v: '06:30' },
      { k: 'now', l: 'Current time (HH:MM)', t: 'text', v: '22:45' },
      { k: 'date', l: 'Today\'s date', t: 'text', v: '2027-01-02' },
      {
        k: 'repeat', l: 'Repeat', t: 'select', v: 'Weekdays (Mon-Fri)',
        opts: ['Once', 'Every day', 'Weekdays (Mon-Fri)', 'Weekends (Sat-Sun)'],
        o: ['Once', 'Every day', 'Weekdays (Mon-Fri)', 'Weekends (Sat-Sun)']
      },
      { k: 'snooze', l: 'Snooze length (minutes)', t: 'number', v: '9' },
      { k: 'cycle', l: 'Sleep cycle length (minutes)', t: 'number', v: '90' }
    ],
    run(v) {
      const aM = parseTimeMins(v.alarm);
      const nM = parseTimeMins(v.now);
      const today = parseDate(v.date) || { y: 2027, m: 1, d: 2 };
      if (aM === null) return 'Alarm time not recognised.\nEnter a clock time such as 06:30 or 6:30 AM.';
      if (nM === null) return 'Current time not recognised.\nEnter a clock time such as 22:45 or 10:45 PM.';
      const repeat = String(v.repeat || 'Every day');
      const snooze = clamp(Math.round(num(v.snooze, 9)), 1, 60);
      const cycle = clamp(Math.round(num(v.cycle, 90)), 30, 180);
      const isWeekend = (dn) => { const w = ((((dn + 4) % 7) + 7) % 7); return w === 0 || w === 6; };
      const startDn = daysFromCivil(today.y, today.m, today.d);
      let offset = 0;
      let wait = aM - nM;
      if (wait <= 0) { wait += 1440; offset = 1; }
      let guard = 0;
      while (guard < 10) {
        const dn = startDn + offset;
        const weekend = isWeekend(dn);
        const needWeekday = /weekday/i.test(repeat) && weekend;
        const needWeekend = /weekend/i.test(repeat) && !weekend;
        if (needWeekday || needWeekend) { offset += 1; wait += 1440; guard++; continue; }
        break;
      }
      const ringDn = startDn + offset;
      const ringDate = civilFromDays(ringDn);
      const lines = [];
      lines.push(head('ALARM CLOCK'));
      lines.push(kv('Alarm', clock24(aM / 60) + '  (' + clock12(aM / 60) + ')'));
      lines.push(kv('Repeat', repeat));
      lines.push(kv('Now', clock24(nM / 60) + '  ' + clock12(nM / 60) + ' on ' + dfmt(today.y, today.m, today.d)));
      lines.push(kv('Rings at', clock24(aM / 60) + ' on ' + dlong(ringDate.y, ringDate.m, ringDate.d) + '  (' + DAYS[dowOf(ringDate.y, ringDate.m, ringDate.d)] + ')'));
      lines.push(kv('Time until ring', hmText(wait / 60) + '  (' + wait + ' min, ' + (offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : 'in ' + offset + ' days') + ')'));
      lines.push('');
      lines.push(sub('SLEEP PLAN'));
      const sleepNow = wait / 60;
      lines.push(kv('  Sleep if you go now', hmText(sleepNow) + '  (' + nf(sleepNow / cycle, 1) + ' sleep cycles)'));
      const bedPlan = (cycles) => {
        const back = cycles * cycle + 15;
        const bed = aM - back;
        return 'asleep by ' + clock24(bed / 60) + (bed < 0 ? ' the evening before' : ' that night') + ' for ' + hmText(back / 60) + ' in bed';
      };
      lines.push(kv('  6 cycles (' + (6 * cycle) + ' min)', bedPlan(6)));
      lines.push(kv('  5 cycles (' + (5 * cycle) + ' min)', bedPlan(5)));
      lines.push(kv('  4 cycles (' + (4 * cycle) + ' min)', bedPlan(4)));
      lines.push('  The 15 minutes allow for falling asleep; waking at the end of a cycle feels lighter than mid-cycle.');
      lines.push('');
      lines.push(sub('SNOOZE RUN'));
      lines.push('  Press   Ring time   Extra sleep');
      for (let k = 1; k <= 4; k++) {
        const t = aM + k * snooze;
        lines.push('  ' + pad(String(k), 7) + pad(clock24(t / 60), 12) + hmText(k * snooze / 60));
      }
      lines.push(kv('  If you snooze out', 'you could be ' + (4 * snooze) + ' minutes late'));
      lines.push('');
      lines.push(sub('NEXT RINGS'));
      let dn = ringDn;
      let rows = 0;
      while (rows < 6) {
        if (!(/weekday/i.test(repeat) && isWeekend(dn)) && !(/weekend/i.test(repeat) && !isWeekend(dn))) {
          const c = civilFromDays(dn);
          lines.push('  ' + pad(dlong(c.y, c.m, c.d), 32) + clock12(aM / 60));
          rows++;
        }
        dn += 1;
        if (/^once$/i.test(repeat)) break;
      }
      if (/^once$/i.test(repeat)) lines.push('  One-off alarm - it will not repeat after ringing.');
      lines.push('');
      lines.push(sub('BEFORE YOU SLEEP'));
      lines.push('  Set the alarm on a second device; a browser tab may sleep and delay the sound.');
      lines.push('  Keep the phone off silent and check the media volume, not just the ring volume.');
      lines.push('  A 20-30 minute wind-down with no screen shortens the time to fall asleep.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     19. online stopwatch
     ================================================================ */
  add({
    id: 'online-stopwatch',
    name: '⏱️ Online Stopwatch',
    group: 'Time Calculators',
    desc: 'Break down lap times into splits, pace and consistency, with the fastest and slowest lap.',
    fields: [
      { k: 'laps', l: 'Lap times (one per line, mm:ss.ss)', t: 'textarea', v: '00:12.45\n00:11.98\n00:12.30\n00:13.10\n00:12.02' },
      { k: 'dist', l: 'Lap distance (metres)', t: 'number', v: '400' }
    ],
    run(v) {
      const raw = linesList(v.laps).map((s) => s.trim()).filter(Boolean);
      const parseLap = (s) => {
        const t = String(s).replace(',', '.').replace(/[^0-9:.]/g, '');
        if (!t) return null;
        const parts = t.split(':');
        if (parts.length > 3) return null;
        const nums = parts.map(Number);
        if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;
        if (nums.length === 1) return nums[0];
        if (nums.length === 2) return nums[0] * 60 + nums[1];
        return nums[0] * 3600 + nums[1] * 60 + nums[2];
      };
      const laps = raw.map(parseLap).filter((n) => n !== null && Number.isFinite(n) && n > 0);
      if (!laps.length) return 'No lap times found.\nEnter one lap per line, for example 00:12.45 or 12.45 (seconds).';
      const dist = Math.max(0, num(v.dist, 400));
      const total = laps.reduce((a, b) => a + b, 0);
      const fast = Math.min.apply(null, laps);
      const slow = Math.max.apply(null, laps);
      const avg = total / laps.length;
      const variance = laps.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / laps.length;
      const sd = Math.sqrt(variance);
      const cv = safeDiv(sd, avg, 0);
      const fmtT = (s) => {
        if (!Number.isFinite(s)) return 'n/a';
        const m = Math.floor(s / 60);
        const sec = s - m * 60;
        return pad2(m) + ':' + (sec < 10 ? '0' : '') + sec.toFixed(2);
      };
      const grade = cv < 0.01 ? 'very even - metronome pacing' : cv < 0.03 ? 'consistent' : cv < 0.07 ? 'uneven - a fade or a fast start' : 'highly variable';
      const lines = [];
      lines.push(head('STOPWATCH ANALYSIS'));
      lines.push(kv('Laps recorded', laps.length));
      lines.push(kv('Total time', fmtT(total) + '  (' + nf(total, 2) + ' s)'));
      lines.push(kv('Average lap', fmtT(avg)));
      lines.push(kv('Fastest lap', fmtT(fast) + '  (lap ' + (laps.indexOf(fast) + 1) + ')'));
      lines.push(kv('Slowest lap', fmtT(slow) + '  (lap ' + (laps.indexOf(slow) + 1) + ')'));
      lines.push(kv('Spread', fmtT(slow - fast) + '  (' + nf((slow - fast) / avg * 100, 1) + '% of the average lap)'));
      lines.push(kv('Standard deviation', nf(sd, 3) + ' s'));
      lines.push(kv('Consistency', grade));
      lines.push('');
      lines.push(sub('SPLITS'));
      lines.push('  Lap   Split       Cumulative   vs average');
      let acc = 0;
      laps.forEach((t, i) => {
        acc += t;
        const d = t - avg;
        lines.push('  ' + pad(String(i + 1), 6) + pad(fmtT(t), 12) + pad(fmtT(acc), 13) + '   ' + (d === 0 ? 'level' : (d > 0 ? '+' : '-') + nf(Math.abs(d), 2) + ' s'));
      });
      lines.push('');
      lines.push(sub('PACE'));
      if (dist > 0) {
        const perLapM = dist;
        const speed = safeDiv(perLapM * laps.length, total, 0);
        lines.push(kv('  Distance covered', nf(perLapM * laps.length, 0) + ' m'));
        lines.push(kv('  Average speed', nf(speed, 2) + ' m/s  (' + nf(speed * 3.6, 1) + ' km/h)'));
        lines.push(kv('  Pace per km', fmtT(safeDiv(1000, speed, 0)) + ' min/km'));
        lines.push(kv('  Pace per lap', fmtT(avg)));
        lines.push(kv('  Fastest lap pace', fmtT(safeDiv(fast * 1000, perLapM, 0)) + ' min/km'));
      } else {
        lines.push('  Enter the lap distance in metres to get speed and pace figures.');
      }
      lines.push('');
      lines.push(sub('WHAT THE NUMBERS SAY'));
      const last = laps[laps.length - 1];
      const firstH = (laps[0] + laps[Math.min(1, laps.length - 1)]) / 2;
      const lastH = (last + laps[Math.max(0, laps.length - 2)]) / 2;
      if (laps.length >= 3) {
        lines.push('  Opening half vs closing half: ' + (lastH > firstH ? 'finished ' + nf((lastH - firstH) / firstH * 100, 1) + '% slower - a fade' : 'finished ' + nf((firstH - lastH) / firstH * 100, 1) + '% faster - good pacing'));
      }
      lines.push('  Target practice: aim for every lap within ' + nf(Math.max(0.5, avg * 0.02), 1) + ' s of ' + fmtT(avg) + ' before chasing a faster average.');
      lines.push('  Without the distance, only the timing pattern is graded - the pace block stays blank.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     20. time card calculator
     ================================================================ */
  add({
    id: 'time-card-calculator',
    name: '⏰ Time Card Calculator',
    group: 'Time Calculators',
    desc: 'Turn clock-in and clock-out lines into daily hours, overtime and pay for the week.',
    fields: [
      {
        k: 'entries', l: 'Time card (one line per day)', t: 'textarea',
        v: 'Mon 09:00-17:30 30\nTue 09:10-18:00 30\nWed 08:55-17:15 30\nThu 09:00-19:30 45\nFri 09:05-17:00 30'
      },
      { k: 'rate', l: 'Hourly rate', t: 'number', v: '450' },
      { k: 'currency', l: 'Currency symbol', t: 'text', v: '₹' },
      { k: 'otAfter', l: 'Overtime after (hours per day)', t: 'number', v: '8' },
      { k: 'otMul', l: 'Overtime multiplier', t: 'number', v: '1.5' }
    ],
    run(v) {
      const raw = linesList(v.entries).map((s) => s.trim()).filter(Boolean);
      if (!raw.length) return 'No time card lines found.\nEnter one line per day such as: Mon 09:00-17:30 30 (the last number is unpaid break minutes).';
      const rate = Math.max(0, num(v.rate, 0));
      const cur = String(v.currency == null ? '' : v.currency).trim() || '$';
      const otAfter = clamp(num(v.otAfter, 8), 0, 24);
      const otMul = clamp(num(v.otMul, 1.5), 1, 4);
      const rows = [];
      const bad = [];
      raw.forEach((line) => {
        const label = (line.match(/^[A-Za-z]{2,10}/) || [''])[0] || 'Shift';
        const re = /(\d{1,2}):(\d{2})\s*([ap]m)?/gi;
        const times = [];
        let m2;
        let badLine = false;
        while ((m2 = re.exec(line)) !== null) {
          let h = parseInt(m2[1], 10);
          const mi = parseInt(m2[2], 10);
          const ap = m2[3] ? m2[3].toLowerCase() : '';
          if (ap === 'pm' && h < 12) h += 12;
          if (ap === 'am' && h === 12) h = 0;
          if (h > 23 || mi > 59) badLine = true;
          times.push(h * 60 + mi);
        }
        if (badLine) { bad.push(line); return; }
        if (times.length >= 2 && times.length % 2 === 0) {
          const rest = line.replace(re, ' ');
          const nums = rest.split(/[^0-9.]+/).filter(Boolean).map(Number).filter((n) => Number.isFinite(n));
          let brk = nums.length ? nums[nums.length - 1] : 0;
          if (!(brk >= 0) || brk > 600) brk = 0;
          let worked = 0;
          for (let i = 0; i < times.length; i += 2) {
            let span = times[i + 1] - times[i];
            if (span < 0) span += 1440;
            worked += span;
          }
          worked -= brk;
          if (worked < 0) worked = 0;
          if (worked > 24 * 60) { worked = 24 * 60; }
          rows.push({
            label: label.slice(0, 10), inM: times[0], outM: times[times.length - 1],
            brk: brk, worked: worked, overtime: false
          });
          return;
        }
        const solo = parseFloat(line.replace(/[^0-9.]+/g, ' ').trim().split(/\s+/).filter(Boolean).pop());
        if (Number.isFinite(solo) && solo > 0 && solo <= 24) {
          rows.push({ label: label.slice(0, 10), inM: null, outM: null, brk: 0, worked: solo * 60, overtime: true });
          return;
        }
        bad.push(line);
      });
      if (!rows.length) return 'No usable time entries.\nUse "Mon 09:00-17:30 30" (start-end then unpaid break minutes), or "Mon 8.5" for decimal hours.';
      const lines = [];
      lines.push(head('TIME CARD'));
      lines.push(kv('Lines read', rows.length + ' of ' + raw.length + '  (' + (bad.length ? bad.length + ' skipped' : 'all valid') + ')'));
      lines.push(kv('Rate', money(rate, cur) + ' per hour'));
      lines.push(kv('Overtime rule', 'above ' + nf(otAfter, 2) + ' h/day at x' + nf(otMul, 2)));
      lines.push('');
      lines.push(sub('DAILY BREAKDOWN'));
      lines.push('  Day        In     Out    Break   Paid h    OT h     Regular        Total');
      let totalMin = 0, totalOT = 0, totalBreak = 0;
      rows.forEach((r) => {
        totalMin += r.worked;
        totalBreak += r.brk;
        const hrs = r.worked / 60;
        const ot = Math.max(0, hrs - otAfter);
        const reg = hrs - ot;
        totalOT += ot;
        const regPay = reg * rate;
        const otPay = ot * rate * otMul;
        lines.push(('  ' + pad(r.label, 10) + pad(r.inM === null ? 'hours' : clock24(r.inM / 60), 7) + pad(r.outM === null ? '-' : clock24(r.outM / 60), 7) +
          pad(r.brk ? String(r.brk) : '-', 8, true) + pad(nf(hrs, 2), 8, true) + pad(nf(ot, 2), 8, true) +
          pad(money(regPay, cur), 12, true) + pad(money(regPay + otPay, cur), 13, true)).replace(/\s+$/, ''));
      });
      const totalH = totalMin / 60;
      const regH = totalH - totalOT;
      const regularPay = regH * rate;
      const otPay = totalOT * rate * otMul;
      const gross = regularPay + otPay;
      lines.push(('  ' + pad('TOTAL', 10) + pad('', 14) + pad(nf(totalBreak, 0), 8, true) + pad(nf(totalH, 2), 8, true) + pad(nf(totalOT, 2), 8, true) +
        pad(money(regularPay, cur), 12, true) + pad(money(gross, cur), 13, true)).replace(/\s+$/, ''));
      lines.push('');
      lines.push(sub('WEEK SUMMARY'));
      lines.push(kv('  Paid hours', nf(totalH, 2) + ' h  (' + hmText(totalH) + ')'));
      lines.push(kv('  Regular hours', nf(regH, 2) + ' h at ' + money(rate, cur)));
      lines.push(kv('  Overtime hours', nf(totalOT, 2) + ' h at ' + money(rate * otMul, cur)));
      lines.push(kv('  Unpaid break', totalBreak + ' min  (' + hmText(totalBreak / 60) + ')'));
      lines.push(kv('  Days worked', rows.length + '  |  average ' + nf(totalH / rows.length, 2) + ' h/day'));
      lines.push(kv('  Regular pay', money(regularPay, cur)));
      lines.push(kv('  Overtime pay', money(otPay, cur)));
      lines.push(kv('  Gross for the week', money(gross, cur)));
      lines.push(kv('  Effective hourly rate', money(safeDiv(gross, totalH, 0), cur) + ' per paid hour'));
      lines.push('');
      lines.push(sub('SCALED UP'));
      lines.push('  Period        Hours      Gross');
      lines.push('  Week          ' + pad(nf(totalH, 2), 8, true) + '   ' + money(gross, cur));
      lines.push('  2 weeks       ' + pad(nf(totalH * 2, 2), 8, true) + '   ' + money(gross * 2, cur));
      lines.push('  4 weeks       ' + pad(nf(totalH * 4, 2), 8, true) + '   ' + money(gross * 4, cur));
      lines.push('  52 weeks      ' + pad(nf(totalH * 52, 2), 8, true) + '   ' + money(gross * 52, cur));
      if (bad.length) {
        lines.push('');
        lines.push(sub('LINES SKIPPED'));
        bad.slice(0, 6).forEach((b) => lines.push('  ' + b.slice(0, 54)));
        lines.push('  Each valid line needs two clock times (09:00-17:30) or a single decimal hour figure.');
      }
      lines.push('');
      lines.push('Break minutes are deducted from the shift; overtime is counted per day, not per week.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     21. time duration calculator
     ================================================================ */
  add({
    id: 'time-duration-calculator',
    name: 'Time Duration Calculator',
    group: 'Time Calculators',
    desc: 'Measure the gap between two date-times, with weekend exclusion and a working-day count.',
    fields: [
      { k: 'start', l: 'Start date and time', t: 'text', v: '2027-01-02 09:00' },
      { k: 'end', l: 'End date and time', t: 'text', v: '2027-01-05 17:30' },
      {
        k: 'exclude', l: 'Exclude weekends', t: 'select', v: 'No',
        opts: ['No', 'Yes'], o: ['No', 'Yes']
      },
      { k: 'brk', l: 'Break minutes per day', t: 'number', v: '0' }
    ],
    run(v) {
      let a = parseDT(v.start);
      let b = parseDT(v.end);
      if (!a || !b) return 'One of the date-times could not be read.\nUse a form like 2027-01-02 09:00 (date, space, 24-hour time).';
      let swapped = false;
      if (absMin(b) < absMin(a)) { const t = a; a = b; b = t; swapped = true; }
      const raw = absMin(b) - absMin(a);
      const exWeekend = /^yes$/i.test(String(v.exclude || 'No'));
      const brk = clamp(num(v.brk, 0), 0, 600);
      const startDn = daysFromCivil(a.y, a.m, a.d);
      const endDn = daysFromCivil(b.y, b.m, b.d);
      const spanDays = endDn - startDn;
      let weekendDays = 0;
      let businessDays = 0;
      for (let dn = startDn; dn <= endDn; dn++) {
        const wd = ((((dn + 4) % 7) + 7) % 7);
        const isWk = wd === 0 || wd === 6;
        if (isWk) weekendDays++;
        if (!isWk) businessDays++;
      }
      let innerWeekend = 0;
      for (let dn = startDn + 1; dn < endDn; dn++) {
        const wd = ((((dn + 4) % 7) + 7) % 7);
        if (wd === 0 || wd === 6) innerWeekend += 1440;
      }
      const breakDays = exWeekend ? Math.max(1, businessDays) : (spanDays + 1);
      const breakTotal = brk * breakDays;
      let net = raw - breakTotal - (exWeekend ? innerWeekend : 0);
      if (net < 0) net = 0;
      const days = Math.floor(net / 1440);
      const hours = Math.floor((net % 1440) / 60);
      const mins = net % 60;
      const lines = [];
      lines.push(head('TIME DURATION'));
      lines.push(kv('From', dtfmt(a) + '  (' + DAYS[dowOf(a.y, a.m, a.d)] + ')'));
      lines.push(kv('To', dtfmt(b) + '  (' + DAYS[dowOf(b.y, b.m, b.d)] + ')'));
      if (swapped) lines.push(kv('Note', 'the end was earlier than the start, so the two were swapped'));
      lines.push('');
      lines.push(sub('DURATION'));
      lines.push('  ' + days + ' d  ' + pad2(hours) + ' h  ' + pad2(mins) + ' m');
      lines.push(kv('  Clock form', days * 24 + hours + ':' + pad2(mins) + '  (hours:minutes)'));
      lines.push(kv('  Total hours', nf(net / 60, 2)));
      lines.push(kv('  Total minutes', grp(net)));
      lines.push(kv('  Total seconds', grp(net * 60)));
      lines.push(kv('  Weeks', nf(net / 10080, 2)));
      lines.push(kv('  Approx months (30.44 d)', nf(net / 43829.06, 2)));
      lines.push('');
      lines.push(sub('CALENDAR COUNT'));
      lines.push(kv('  Calendar days spanned', (spanDays + 1) + '  (inclusive of both end dates)'));
      lines.push(kv('  Nights between', spanDays + '  (checkout - checkin convention)'));
      lines.push(kv('  Weekdays in span', (spanDays + 1 - weekendDays) + '  |  weekend days ' + weekendDays));
      lines.push(kv('  Same weekday?', DAYS[dowOf(a.y, a.m, a.d)] === DAYS[dowOf(b.y, b.m, b.d)] ? 'yes - ' + DAYS[dowOf(a.y, a.m, a.d)] + ' to ' + DAYS[dowOf(b.y, b.m, b.d)] : 'no - ' + DAYS[dowOf(a.y, a.m, a.d)] + ' to ' + DAYS[dowOf(b.y, b.m, b.d)]));
      lines.push('');
      lines.push(sub('ADJUSTMENTS'));
      lines.push(kv('  Raw elapsed', hmText(raw / 60)));
      if (brk > 0) lines.push(kv('  Breaks ' + brk + ' min x ' + breakDays + ' days', '-' + hmText(breakTotal / 60)));
      if (exWeekend) lines.push(kv('  Whole weekend days removed', '-' + hmText(innerWeekend / 60) + '  (' + (innerWeekend / 1440) + ' day(s))'));
      if (brk === 0 && !exWeekend) lines.push(kv('  No adjustments applied', 'set break minutes or weekend exclusion to change the figure'));
      lines.push(kv('  Adjusted duration', hmText(net / 60)));
      lines.push('');
      lines.push(sub('EQUIVALENTS'));
      lines.push('  ' + pad('Working days at 8 h', 24) + pad(nf(safeDiv(net, 480, 0), 2), 8, true) + ' days');
      lines.push('  ' + pad('Working weeks at 40 h', 24) + pad(nf(safeDiv(net, 2400, 0), 2), 8, true) + ' weeks');
      lines.push('  ' + pad('Sleep nights at 8 h', 24) + pad(nf(safeDiv(net, 480, 0), 2), 8, true) + ' nights');
      lines.push('  ' + pad('Heartbeats at 70 bpm', 24) + pad(grp(net * 70), 12, true));
      lines.push('');
      lines.push('Daylight-saving changes are ignored: the result treats every day as exactly 24 hours, as most contracts do.');
      return lines.join('\n');
    }
  });

  /* ================================================================
     22. work hours calculator
     ================================================================ */
  add({
    id: 'work-hours-calculator',
    name: 'Work Hours Calculator',
    group: 'Time Calculators',
    desc: 'Convert a work pattern into weekly, monthly and yearly hours, with overtime and pay.',
    fields: [
      { k: 'hoursPerDay', l: 'Hours per day', t: 'number', v: '8' },
      { k: 'daysPerWeek', l: 'Days per week', t: 'number', v: '5' },
      { k: 'weeksPerYear', l: 'Paid weeks per year', t: 'number', v: '52' },
      { k: 'otHours', l: 'Overtime hours per week', t: 'number', v: '2' },
      { k: 'otMul', l: 'Overtime multiplier', t: 'number', v: '1.5' },
      { k: 'rate', l: 'Pay rate', t: 'number', v: '450' },
      {
        k: 'period', l: 'Rate period', t: 'select', v: 'Per hour',
        opts: ['Per hour', 'Per day', 'Per week', 'Per month', 'Per year'],
        o: ['Per hour', 'Per day', 'Per week', 'Per month', 'Per year']
      },
      { k: 'currency', l: 'Currency symbol', t: 'text', v: '₹' }
    ],
    run(v) {
      const hpd = clamp(num(v.hoursPerDay, 8), 0, 24);
      const dpw = clamp(num(v.daysPerWeek, 5), 0, 7);
      const wpy = clamp(num(v.weeksPerYear, 52), 1, 52.5);
      const otH = clamp(num(v.otHours, 0), 0, 60);
      const otMul = clamp(num(v.otMul, 1.5), 1, 4);
      const rate = Math.max(0, num(v.rate, 0));
      const cur = String(v.currency == null ? '' : v.currency).trim() || '$';
      const period = String(v.period || 'Per hour');
      const weekH = hpd * dpw;
      const yearH = weekH * wpy;
      let hourly = rate;
      if (/per day/i.test(period)) hourly = safeDiv(rate, hpd, 0);
      else if (/per week/i.test(period)) hourly = safeDiv(rate, weekH, 0);
      else if (/per month/i.test(period)) hourly = safeDiv(rate * 12, yearH, 0);
      else if (/per year/i.test(period)) hourly = safeDiv(rate, yearH, 0);
      const baseWeek = weekH * hourly;
      const otWeekPay = otH * hourly * otMul;
      const totalWeekH = weekH + otH;
      const totalWeekPay = baseWeek + otWeekPay;
      const monthlyH = totalWeekH * wpy / 12;
      const monthlyPay = totalWeekPay * wpy / 12;
      const yearPay = totalWeekPay * wpy;
      const lines = [];
      lines.push(head('WORK HOURS'));
      lines.push(kv('Pattern', nf(hpd, 2) + ' h/day x ' + nf(dpw, 2) + ' days/week'));
      lines.push(kv('Paid weeks per year', nf(wpy, 2)));
      lines.push(kv('Overtime', nf(otH, 2) + ' h/week at x' + nf(otMul, 2)));
      lines.push(kv('Rate given', money(rate, cur) + '  (' + period + ')'));
      lines.push(kv('Derived hourly rate', money(hourly, cur) + ' per hour'));
      lines.push('');
      lines.push(sub('HOURS'));
      lines.push('  Period        Hours        Days');
      lines.push('  Day           ' + pad(nf(hpd + safeDiv(otH, Math.max(dpw, 1), 0), 2), 10, true) + pad('1', 9, true));
      lines.push('  Week          ' + pad(nf(totalWeekH, 2), 10, true) + pad(nf(dpw, 2), 9, true));
      lines.push('  2 weeks       ' + pad(nf(totalWeekH * 2, 2), 10, true) + pad(nf(dpw * 2, 2), 9, true));
      lines.push('  Month (avg)   ' + pad(nf(monthlyH, 2), 10, true) + pad(nf(dpw * wpy / 12, 2), 9, true));
      lines.push('  Year          ' + pad(nf(totalWeekH * wpy, 2), 10, true) + pad(nf(dpw * wpy, 2), 9, true));
      lines.push(kv('  Base hours (no overtime)', nf(yearH, 2) + ' h/year'));
      lines.push(kv('  Overtime hours', nf(otH * wpy, 2) + ' h/year'));
      lines.push('');
      lines.push(sub('PAY'));
      lines.push('  Period        Pay');
      lines.push('  Hour          ' + money(hourly, cur));
      lines.push('  Day           ' + money(hourly * (hpd + safeDiv(otH, Math.max(dpw, 1), 0)), cur));
      lines.push('  Week          ' + money(totalWeekPay, cur));
      lines.push('  Month (avg)   ' + money(monthlyPay, cur));
      lines.push('  Year          ' + money(yearPay, cur));
      lines.push('');
      lines.push(sub('OVERTIME BREAKDOWN'));
      lines.push(kv('  Base weekly pay', money(baseWeek, cur)));
      lines.push(kv('  Overtime weekly pay', money(otWeekPay, cur)));
      lines.push(kv('  Overtime share of pay', pct(safeDiv(otWeekPay, totalWeekPay, 0), 1)));
      lines.push(kv('  Effective hourly rate', money(safeDiv(totalWeekPay, totalWeekH, 0), cur) + '  (blended across all hours)'));
      lines.push('');
      lines.push(sub('WHAT CHANGES THE NUMBER'));
      lines.push('  One extra hour per week adds ' + nf(wpy, 2) + ' h and ' + money(hourly * wpy, cur) + ' a year at the base rate.');
      lines.push('  Unpaid leave of 10 days removes ' + nf(hpd * 10, 2) + ' h and ' + money(hourly * hpd * 10, cur) + '.');
      lines.push('  A 52-week year is an accounting convention: 365 days is 52.14 weeks, so monthly averages use the annual total divided by 12.');
      if (hpd * dpw > 48) lines.push('  This pattern exceeds 48 hours a week, which many jurisdictions cap without a written agreement.');
      if (dpw === 0 || hpd === 0) lines.push('  Zero days or zero hours per day means no paid time - check the pattern if that was not intended.');
      return lines.join('\n');
    }
  });
})();
