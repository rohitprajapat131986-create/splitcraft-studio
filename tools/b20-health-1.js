(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- local formatting helpers ---------- */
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
  const kv = (k, val, w = 34) => {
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

  /* ---------- date helpers (all UTC so results never drift) ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const mkDate = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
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
  const ok = (d) => d instanceof Date && Number.isFinite(d.getTime());
  const dstr = (d) => (!ok(d) ? 'invalid date'
    : DAY[d.getUTCDay()] + ', ' + pad2(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear());
  const isoStr = (d) => (!ok(d) ? '' : d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()));
  const addDays = (d, n) => new Date(d.getTime() + Math.round(Number(n) || 0) * 86400000);
  const daysBetween = (a, b) => Math.round((b.getTime() - a.getTime()) / 86400000);
  const nowDay = () => {
    const t = new Date();
    return mkDate(t.getFullYear(), t.getMonth() + 1, t.getDate());
  };
  const clock = (mins) => {
    const t = ((Math.round(Number(mins) || 0) % 1440) + 1440) % 1440;
    return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
  };
  const parseClock = (s, fb = 0) => {
    const p = String(s == null ? '' : s).trim().split(/[^0-9]+/).filter(Boolean).map(Number);
    if (!p.length) return fb;
    if (p.length === 1) return clamp(p[0], 0, 23) * 60;
    return clamp(p[0], 0, 23) * 60 + clamp(p[1], 0, 59);
  };
  const parseDur = (s, fb = 0) => {
    const p = String(s == null ? '' : s).trim().split(':').map(Number);
    if (!p.length || p.some((n) => !Number.isFinite(n))) return fb;
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    if (p.length === 2) return p[0] * 60 + p[1];
    return p[0] * 60;
  };
  const hms = (secs) => {
    const x = Math.max(0, Math.round(Number(secs) || 0));
    const h = Math.floor(x / 3600);
    const m = Math.floor((x % 3600) / 60);
    return (h ? h + ':' + pad2(m) : String(m)) + ':' + pad2(x % 60);
  };
  const xfix = (n, d = 2) => (Number.isFinite(Number(n)) ? Number(n).toFixed(d) : '0.00');
  const dur = (mins) => {
    const m = Math.max(0, Math.round(Number(mins) || 0));
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60);
    const r = m % 60;
    return h + ' h' + (r ? ' ' + r + ' min' : '');
  };
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const sd = (arr) => {
    if (arr.length < 2) return 0;
    const m = avg(arr);
    return Math.sqrt(arr.reduce((a, b) => a + (b - m) * (b - m), 0) / (arr.length - 1));
  };

  /* ---------- field constructors ---------- */
  const F = (k, l, v) => ({ k, l, t: 'number', v: String(v) });
  const X = (k, l, v) => ({ k, l, t: 'text', v: String(v) });
  const TA = (k, l, v) => ({ k, l, t: 'textarea', v: String(v) });
  const S = (k, l, v, pairs) => {
    const o = pairs.map((p) => ({ v: p[0], l: p[1] }));
    return { k, l, t: 'select', v, opts: o, o };
  };
  const NOTE = 'Estimate for general information only - not medical advice. Confirm anything important with a qualified clinician.';

  /* ======================= FERTILITY CALCULATORS ======================= */

  add({
    id: 'conception-date-calculator',
    name: 'Conception Date Calculator',
    group: 'Fertility Calculators',
    desc: 'Back-calculate the most likely conception window, ovulation day and due date from the last period and cycle length.',
    fields: [
      X('lmp', 'First day of last period (YYYY-MM-DD)', '2026-11-18'),
      F('cycle', 'Average cycle length (days)', 28),
      F('luteal', 'Luteal phase (days)', 14)
    ],
    run(v) {
      const L = parseDay(v.lmp);
      if (!L) return 'Enter the first day of the last period as YYYY-MM-DD, for example 2026-11-18.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const lut = clamp(Math.round(num(v.luteal, 14)), 9, 18);
      const ovIdx = cyc - lut;
      const ov = addDays(L, ovIdx);
      const f0 = addDays(ov, -5);
      const f1 = addDays(ov, 1);
      const due = addDays(L, 280);
      const out = [];
      out.push(head('Estimated conception timeline'));
      out.push(kv('Last period start', dstr(L)));
      out.push(kv('Cycle length / luteal phase', cyc + ' days / ' + lut + ' days'));
      out.push(kv('Estimated ovulation', dstr(ov) + '  (cycle day ' + (ovIdx + 1) + ')'));
      out.push(kv('Fertile window (5 days before)', isoStr(f0) + '  to  ' + isoStr(f1)));
      out.push(kv('Most likely conception days', isoStr(addDays(ov, -1)) + '  to  ' + isoStr(ov)));
      out.push(kv('Estimated due date (280 days)', dstr(due)));
      out.push('');
      out.push(sub('Cycle days around ovulation'));
      out.push(row(['Day', 'Date', 'Weekday', 'Phase'], [-5, -12, -8, 14]));
      for (let i = ovIdx - 3; i <= ovIdx + 2; i++) {
        const d = addDays(L, i);
        const label = i < ovIdx - 1 ? 'fertile day'
          : i === ovIdx - 1 ? 'fertile (best odds)'
            : i === ovIdx ? 'ovulation (est.)'
              : i === ovIdx + 1 ? 'egg viable 12-24 h' : 'luteal phase';
        out.push(row([String(i + 1), isoStr(d), DAY[d.getUTCDay()], label], [-5, -12, -8, 14]));
      }
      out.push('');
      out.push('Conception is assumed to happen on the ovulation day or in the 5 days before it,');
      out.push('because sperm survive up to about 5 days while the egg lasts roughly 24 hours.');
      out.push('A 280-day (40-week) due date counts from the last period, not from conception.');
      out.push('Irregular cycles, illness or travel can move ovulation by several days.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'fertility-calculator',
    name: 'Fertility Calculator',
    group: 'Fertility Calculators',
    desc: 'Project ovulation and fertile days for the next few cycles and show the due date each cycle would produce.',
    fields: [
      X('lmp', 'First day of last period (YYYY-MM-DD)', '2026-11-18'),
      F('cycle', 'Average cycle length (days)', 28),
      F('luteal', 'Luteal phase (days)', 14),
      F('cycles', 'Cycles to project', 3)
    ],
    run(v) {
      const L = parseDay(v.lmp);
      if (!L) return 'Enter the first day of the last period as YYYY-MM-DD, for example 2026-11-18.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const lut = clamp(Math.round(num(v.luteal, 14)), 9, 18);
      const n = clamp(Math.round(num(v.cycles, 3)), 1, 12);
      const ovIdx = cyc - lut;
      const out = [];
      out.push(head('Fertility projection'));
      out.push(kv('Cycle start', dstr(L)));
      out.push(kv('Cycle / luteal phase', cyc + ' / ' + lut + ' days'));
      out.push(kv('Ovulation on cycle day', String(ovIdx + 1)));
      out.push('');
      out.push(sub('Projected cycles'));
      out.push(row(['#', 'Period from', 'Ovulation', 'Fertile window', 'Due date if conceived'], [2, -12, -12, -25, -12]));
      for (let i = 0; i < n; i++) {
        const start = addDays(L, i * cyc);
        const ov = addDays(start, ovIdx);
        out.push(row([
          String(i + 1),
          isoStr(start),
          isoStr(ov),
          isoStr(addDays(ov, -5)) + ' to ' + isoStr(addDays(ov, 1)),
          isoStr(addDays(start, 280))
        ], [2, -12, -12, -25, -12]));
      }
      out.push('');
      out.push(sub('How to read it'));
      out.push('Fertile days are the 5 days before ovulation plus ovulation day itself.');
      out.push('Two or three days before ovulation is usually the strongest single window.');
      out.push('Calendar maths assumes a regular cycle; it cannot confirm that ovulation occurred.');
      out.push('If cycles vary by more than a week, use ovulation tests or track cervical signs too.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'menstrual-cycle-calculator',
    name: 'Menstrual Cycle Calculator',
    group: 'Fertility Calculators',
    desc: 'Lay out six upcoming cycles with period days, ovulation day and fertile window from one period start date.',
    fields: [
      X('lmp', 'First day of last period (YYYY-MM-DD)', '2026-11-18'),
      F('cycle', 'Cycle length (days)', 28),
      F('period', 'Bleeding days', 5),
      F('count', 'Cycles to show', 6)
    ],
    run(v) {
      const L = parseDay(v.lmp);
      if (!L) return 'Enter the first day of the last period as YYYY-MM-DD, for example 2026-11-18.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const plen = clamp(Math.round(num(v.period, 5)), 1, 10);
      const n = clamp(Math.round(num(v.count, 6)), 1, 12);
      const ovIdx = cyc - 14;
      const out = [];
      out.push(head('Menstrual cycle plan'));
      out.push(kv('Cycle 1 start', dstr(L)));
      out.push(kv('Cycle length', cyc + ' days'));
      out.push(kv('Bleeding days', String(plen)));
      out.push('');
      out.push(row(['Cycle', 'Start', 'End (period)', 'Ovulation est.', 'Fertile window'], [5, -12, -12, -15, -23]));
      for (let i = 0; i < n; i++) {
        const start = addDays(L, i * cyc);
        const ov = addDays(start, ovIdx);
        out.push(row([
          String(i + 1),
          isoStr(start),
          isoStr(addDays(start, plen - 1)),
          isoStr(ov),
          isoStr(addDays(ov, -5)) + ' to ' + isoStr(addDays(ov, 1))
        ], [5, -12, -12, -15, -23]));
      }
      out.push('');
      out.push(kv('Next period expected', dstr(addDays(L, cyc))));
      out.push(kv('Cycle ends', dstr(addDays(L, cyc - 1))));
      out.push(kv('Luteal phase assumed', '14 days (typical 12-16)'));
      out.push('');
      out.push('Bleeding days and cycle length are your own inputs, so compare two or three months');
      out.push('of real dates before trusting the projection. Cycles that shift by more than');
      out.push('7-9 days are worth discussing with a clinician.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'menstrual-cycle-length-calculator',
    name: 'Menstrual Cycle Length Calculator',
    group: 'Fertility Calculators',
    desc: 'Measure the gap between two period start dates and use it to project the next period and ovulation.',
    fields: [
      X('date1', 'Earlier period start (YYYY-MM-DD)', '2026-10-21'),
      X('date2', 'Later period start (YYYY-MM-DD)', '2026-11-18'),
      F('luteal', 'Luteal phase (days)', 14),
      F('period', 'Bleeding days', 5)
    ],
    run(v) {
      const A = parseDay(v.date1);
      const B = parseDay(v.date2);
      if (!A || !B) return 'Enter both period start dates as YYYY-MM-DD, for example 2026-10-21 and 2026-11-18.';
      const len = daysBetween(A, B);
      if (len <= 0) return 'The later date must come after the earlier date. Check the two dates and try again.';
      if (len > 90) return 'Those dates are ' + len + ' days apart, which is too long for one cycle. Check for a mistyped month or year.';
      const lut = clamp(Math.round(num(v.luteal, 14)), 9, 18);
      const plen = clamp(Math.round(num(v.period, 5)), 1, 10);
      const next = addDays(B, len);
      const ov = addDays(B, Math.max(0, len - lut));
      const band = len < 21 ? 'short (below the usual 21-35 day range)'
        : len > 35 ? 'long (above the usual 21-35 day range)'
          : 'inside the usual 21-35 day range';
      const out = [];
      out.push(head('Menstrual cycle length'));
      out.push(kv('Earlier period start', dstr(A)));
      out.push(kv('Later period start', dstr(B)));
      out.push(kv('Measured cycle length', len + ' days'));
      out.push(kv('Range check', band));
      out.push('');
      out.push(sub('Projection from the latest period'));
      out.push(kv('Estimated ovulation', isoStr(ov) + '  (cycle day ' + (len - lut + 1) + ')'));
      out.push(kv('Fertile window', isoStr(addDays(ov, -5)) + ' to ' + isoStr(addDays(ov, 1))));
      out.push(kv('Expected next period', isoStr(next) + '  (' + dstr(next) + ')'));
      out.push(kv('Expected bleeding days', plen + ' (ends about ' + isoStr(addDays(next, plen - 1)) + ')'));
      out.push('');
      out.push('Cycle length is counted from the first day of bleeding to the day before the next');
      out.push('first day of bleeding, so a 21 Oct start and an 18 Nov start is 28 days, not 29.');
      out.push('Track three months and average the gaps before relying on the pattern.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'ovulation-calculator',
    name: 'Ovulation Calculator',
    group: 'Fertility Calculators',
    desc: 'Estimate the ovulation day, fertile days and a possible due date from a last-period date and cycle length.',
    fields: [
      X('lmp', 'First day of last period (YYYY-MM-DD)', '2026-11-18'),
      F('cycle', 'Cycle length (days)', 28),
      F('luteal', 'Luteal phase (days)', 14)
    ],
    run(v) {
      const L = parseDay(v.lmp);
      if (!L) return 'Enter the first day of the last period as YYYY-MM-DD, for example 2026-11-18.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const lut = clamp(Math.round(num(v.luteal, 14)), 9, 18);
      const ovIdx = cyc - lut;
      const ov = addDays(L, ovIdx);
      const out = [];
      out.push(head('Ovulation estimate'));
      out.push(kv('Last period start', dstr(L)));
      out.push(kv('Cycle length', cyc + ' days'));
      out.push(kv('Estimated ovulation date', isoStr(ov)));
      out.push(kv('Cycle day of ovulation', String(ovIdx + 1)));
      out.push(kv('Fertile window', isoStr(addDays(ov, -5)) + ' to ' + isoStr(addDays(ov, 1))));
      out.push(kv('Peak two days', isoStr(addDays(ov, -2)) + ' and ' + isoStr(addDays(ov, -1))));
      out.push(kv('LH surge expected around', isoStr(addDays(ov, -1)) + ' to ' + isoStr(ov)));
      out.push(kv('Due date if conceived', dstr(addDays(L, 280))));
      out.push('');
      out.push(sub('Chance of conception by cycle day'));
      const weights = [0.02, 0.08, 0.18, 0.32, 0.45, 0.30, 0.12, 0.04, 0.01];
      for (let i = -5; i <= 3; i++) {
        const d = addDays(ov, i);
        const w = weights[i + 5];
        out.push(kv('Day ' + (ovIdx + 1 + i) + '  ' + isoStr(d), bar(w, 18) + '  ' + nf(w * 100, 0) + '% relative', 26));
      }
      out.push('Relative values only - a rough shape, not a measured probability.');
      out.push('');
      out.push('Ovulation timing is inferred from cycle length and a 12-16 day luteal phase.');
      out.push('Stress, travel, illness and breastfeeding can all delay ovulation.');
      out.push('This tool cannot confirm ovulation and is not a method of contraception.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'ovulation-calendar',
    name: 'Ovulation Calendar',
    group: 'Fertility Calculators',
    desc: 'Draw a month grid marking predicted period days, fertile days and the estimated ovulation day.',
    fields: [
      X('lmp', 'First day of last period (YYYY-MM-DD)', '2026-11-18'),
      F('cycle', 'Cycle length (days)', 28),
      F('period', 'Bleeding days', 5),
      F('luteal', 'Luteal phase (days)', 14)
    ],
    run(v) {
      const L = parseDay(v.lmp);
      if (!L) return 'Enter the first day of the last period as YYYY-MM-DD, for example 2026-11-18.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const plen = clamp(Math.round(num(v.period, 5)), 1, 10);
      const lut = clamp(Math.round(num(v.luteal, 14)), 9, 18);
      const ovIdx = cyc - lut;
      const y = L.getUTCFullYear();
      const m = L.getUTCMonth();
      const first = new Date(Date.UTC(y, m, 1));
      const lastDate = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const out = [];
      out.push(head(MON[m] + ' ' + y + ' - estimated cycle calendar'));
      out.push('P = period   F = fertile   O = ovulation   . = other');
      out.push('');
      out.push(['  Su', ' Mo', ' Tu', ' We', ' Th', ' Fr', ' Sa'].map((x) => x.padStart(3)).join(' ').replace(/\s+$/, ''));
      let line = [];
      const blanks = first.getUTCDay();
      for (let i = 0; i < blanks; i++) line.push('   ');
      for (let d = 1; d <= lastDate; d++) {
        const cur = new Date(Date.UTC(y, m, d));
        const cd = ((daysBetween(L, cur) % cyc) + cyc) % cyc;
        let mark = ' . ';
        if (cd < plen) mark = ' P ';
        else if (cd === ovIdx) mark = ' O ';
        else if (cd >= ovIdx - 5 && cd <= ovIdx + 1) mark = ' F ';
        line.push(String(d).padStart(2, ' ') + mark.trim().charAt(0));
        if (line.length === 7) {
          out.push(line.join(' '));
          line = [];
        }
      }
      if (line.length) {
        while (line.length < 7) line.push('   ');
        out.push(line.join(' '));
      }
      out.push('');
      out.push(kv('Period starts', isoStr(L)));
      out.push(kv('Ovulation (cycle day ' + (ovIdx + 1) + ')', isoStr(addDays(L, ovIdx))));
      out.push(kv('Fertile window', isoStr(addDays(L, ovIdx - 5)) + ' to ' + isoStr(addDays(L, ovIdx + 1))));
      out.push(kv('Next period', isoStr(addDays(L, cyc))));
      out.push('');
      out.push('Marks follow a repeating ' + cyc + '-day cycle from the date you entered.');
      out.push('Fertile marks early in the month belong to the previous cycle, which is why');
      out.push('two ovulation days can appear when a period falls mid-month.');
      out.push('A cycle that runs long or short will shift every later mark in the grid.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'ovulation-predictor',
    name: 'Ovulation Predictor',
    group: 'Fertility Calculators',
    desc: 'Look six cycles ahead with predicted ovulation days, fertile windows and best trying days.',
    fields: [
      X('lmp', 'First day of last period (YYYY-MM-DD)', '2026-11-18'),
      F('cycle', 'Cycle length (days)', 28),
      F('luteal', 'Luteal phase (days)', 14),
      F('cycles', 'Cycles ahead', 6)
    ],
    run(v) {
      const L = parseDay(v.lmp);
      if (!L) return 'Enter the first day of the last period as YYYY-MM-DD, for example 2026-11-18.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const lut = clamp(Math.round(num(v.luteal, 14)), 9, 18);
      const n = clamp(Math.round(num(v.cycles, 6)), 1, 12);
      const ovIdx = cyc - lut;
      const out = [];
      out.push(head('Six-cycle ovulation outlook'));
      out.push(kv('Starting cycle', dstr(L)));
      out.push(kv('Cycle length', cyc + ' days'));
      out.push(kv('Ovulation day', 'cycle day ' + (ovIdx + 1)));
      out.push('');
      out.push(row(['Cycle', 'Ovulation', 'Fertile start', 'Fertile end', 'Best days'], [5, -13, -13, -13, -24]));
      for (let i = 0; i < n; i++) {
        const start = addDays(L, i * cyc);
        const ov = addDays(start, ovIdx);
        out.push(row([
          String(i + 1),
          isoStr(ov),
          isoStr(addDays(ov, -5)),
          isoStr(addDays(ov, 1)),
          isoStr(addDays(ov, -2)) + ' to ' + isoStr(ov)
        ], [5, -13, -13, -13, -24]));
      }
      const next = addDays(L, cyc);
      out.push('');
      out.push(kv('Current cycle ends', dstr(addDays(next, -1))));
      out.push(kv('Cycle 2 starts', dstr(next)));
      out.push(kv('Longest lead time', String(daysBetween(nowDay(), addDays(L, ovIdx))) + ' days to the first predicted ovulation'));
      out.push('');
      out.push('The best days are the 48 hours before ovulation, when conception odds peak.');
      out.push('Predictions assume every cycle is exactly ' + cyc + ' days long.');
      out.push('Ovulation sticks or temperature tracking confirm timing better than a calendar.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ======================= FITNESS CALCULATORS ======================= */

  const linScore = (x, lo, hi, pLo = 60, pHi = 100) => clamp(pLo + ((x - lo) * (pHi - pLo)) / (hi - lo), 0, 100);
  const invScore = (x, good, bad, pLo = 60, pHi = 100) => clamp(pLo + ((bad - x) * (pHi - pLo)) / (bad - good), 0, 100);
  const activeFactor = {
    sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, athlete: 1.9
  };
  const ACTIVITY = [
    ['sedentary', 'Sedentary (desk job, little exercise)'],
    ['light', 'Lightly active (1-2 sessions a week)'],
    ['moderate', 'Moderately active (3-4 sessions a week)'],
    ['active', 'Very active (5-6 sessions a week)'],
    ['athlete', 'Athlete (two sessions a day)']
  ];
  const SEX = [['male', 'Male'], ['female', 'Female']];

  add({
    id: 'acft-score-calculator',
    name: 'ACFT Score Calculator',
    group: 'Fitness Calculators',
    desc: 'Score all six Army Combat Fitness Test events and see the 600-point total plus each event pass mark.',
    fields: [
      F('deadlift', 'Maximum deadlift (lb)', 200),
      F('throw', 'Standing power throw (m)', 8.5),
      F('pushup', 'Hand-release push-ups (reps)', 40),
      F('sdc', 'Sprint-drag-carry (seconds)', 120),
      F('plank', 'Plank hold (seconds)', 150),
      F('run', 'Two-mile run (minutes)', 16)
    ],
    run(v) {
      const dl = clamp(num(v.deadlift, 200), 0, 600);
      const th = clamp(num(v.throw, 8.5), 0, 25);
      const pu = clamp(num(v.pushup, 40), 0, 200);
      const sdc = clamp(num(v.sdc, 120), 40, 600);
      const pl = clamp(num(v.plank, 150), 0, 600);
      const run = clamp(num(v.run, 16), 5, 40);
      const ev = [
        ['Maximum deadlift', nf(dl, 0) + ' lb', linScore(dl, 130, 340)],
        ['Power throw', nf(th, 1) + ' m', linScore(th, 4.5, 12.5)],
        ['Hand-release push-up', nf(pu, 0) + ' reps', linScore(pu, 10, 60)],
        ['Sprint-drag-carry', nf(sdc, 0) + ' s', invScore(sdc, 80, 145)],
        ['Plank', dur(pl / 60), linScore(pl, 70, 220)],
        ['Two-mile run', dur(run), invScore(run, 8, 13.5)]
      ];
      const total = ev.reduce((a, e) => a + e[2], 0);
      const fails = ev.filter((e) => e[2] < 60);
      const out = [];
      out.push(head('ACFT score sheet'));
      out.push(row(['Event', 'Result', 'Points', 'Pass', 'Level'], [-22, -10, 7, -6, -24]));
      ev.forEach((e) => {
        out.push(row([e[0], e[1], nf(e[2], 0), e[2] >= 60 ? 'yes' : 'no', bar(e[2] / 100, 18)], [-22, -10, 7, -6, -24]));
      });
      out.push('');
      out.push(kv('Total score (max 600)', nf(total, 0) + ' / 600'));
      out.push(kv('Events at or above 60', ev.filter((e) => e[2] >= 60).length + ' of 6'));
      out.push(kv('Result', fails.length === 0 && total >= 360 ? 'PASS on this approximation' : 'BELOW standard on this approximation'));
      if (fails.length) out.push(kv('Events short of 60', fails.map((e) => e[0]).join(', ')));
      const weakest = ev.slice().sort((a, b) => a[2] - b[2])[0];
      out.push(kv('Biggest scoring gain', weakest[0] + ' (' + nf(weakest[2], 0) + ' pts)'));
      out.push('');
      out.push('Points are interpolated on an approximate ACFT 3.0 scale: 60 points is the');
      out.push('event minimum and 100 points is a top-tier result. The official published');
      out.push('tables step in small increments, so expect a few points of difference.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'army-body-fat-calculator',
    name: 'Army Body Fat Calculator',
    group: 'Fitness Calculators',
    desc: 'Tape-test body fat for men and women using the circumference method, with the current allowance check.',
    fields: [
      S('sex', 'Sex', 'male', SEX),
      F('age', 'Age (years)', 28),
      F('height', 'Height (inches)', 70),
      F('neck', 'Neck circumference (inches)', 15),
      F('abdomen', 'Abdomen / waist (inches)', 34),
      F('hip', 'Hip circumference, women (inches)', 38),
      F('weight', 'Body weight (lb)', 180)
    ],
    run(v) {
      const sex = String(v.sex || 'male') === 'female' ? 'female' : 'male';
      const h = clamp(num(v.height, 70), 50, 90);
      const neck = clamp(num(v.neck, 15), 8, 30);
      const abd = clamp(num(v.abdomen, 34), 15, 70);
      const hip = clamp(num(v.hip, 38), 20, 70);
      const wt = clamp(num(v.weight, 180), 60, 600);
      const age = clamp(Math.round(num(v.age, 28)), 17, 75);
      if (sex === 'male' && abd <= neck) return 'Abdomen must be larger than the neck measurement for the male formula. Check both tapes and try again.';
      if (sex === 'female' && abd + hip <= neck) return 'Waist plus hip must exceed the neck measurement for the female formula. Check the tape readings.';
      const bf = sex === 'male'
        ? 86.010 * Math.log10(abd - neck) - 70.041 * Math.log10(h) + 36.76
        : 163.205 * Math.log10(abd + hip - neck) - 97.684 * Math.log10(h) - 78.387;
      const fat = clamp(bf, 0, 70);
      const lbm = wt * (1 - fat / 100);
      const fatMass = wt - lbm;
      const band = age <= 20 ? 0 : age <= 27 ? 1 : age <= 39 ? 2 : 3;
      const maxStd = sex === 'male' ? [20, 22, 24, 26][band] : [30, 32, 34, 36][band];
      const out = [];
      out.push(head('Tape-method body fat'));
      out.push(kv('Sex / age', sex + ' / ' + age + ' y'));
      out.push(kv('Height', nf(h, 1) + ' in (' + nf(h * 2.54, 1) + ' cm)'));
      out.push(kv('Neck', nf(neck, 1) + ' in'));
      out.push(kv('Abdomen', nf(abd, 1) + ' in'));
      if (sex === 'female') out.push(kv('Hip', nf(hip, 1) + ' in'));
      out.push('');
      out.push(kv('Body fat', nf(fat, 1) + '%  ' + bar(fat / 45, 18)));
      out.push(kv('Fat mass', nf(fatMass, 1) + ' lb (' + nf(fatMass * 0.4536, 1) + ' kg)'));
      out.push(kv('Lean mass', nf(lbm, 1) + ' lb (' + nf(lbm * 0.4536, 1) + ' kg)'));
      out.push('');
      out.push(sub('Allowance check'));
      out.push(kv('Current allowance (' + (sex === 'male' ? 'male' : 'female') + ' ' + ['17-20', '21-27', '28-39', '40+'][band] + ')', nf(maxStd, 0) + '%'));
      out.push(kv('Status', fat <= maxStd ? 'Within the allowance by ' + nf(maxStd - fat, 1) + ' points' : 'Over the allowance by ' + nf(fat - maxStd, 1) + ' points'));
      out.push(kv('Target weight at allowance', nf(lbm / (1 - maxStd / 100), 1) + ' lb'));
      out.push('');
      out.push('Circumference estimates can be 2-4 points away from a DEXA scan, and the');
      out.push('tape placement matters: measure the neck below the larynx and the abdomen at');
      out.push('the navel for men, or at the widest point for the hip on women.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'backpack-size-calculator',
    name: 'Backpack Size Calculator',
    group: 'Fitness Calculators',
    desc: 'Pick a pack volume in litres from torso length, trip length, season and how much comfort you want.',
    fields: [
      F('torso', 'Torso length (cm)', 48),
      F('days', 'Trip length (days)', 3),
      S('season', 'Season', 'three', [['summer', 'Summer / warm'], ['three', 'Three-season'], ['winter', 'Winter / cold']]),
      S('style', 'Carry style', 'balanced', [['ultra', 'Ultralight'], ['balanced', 'Balanced'], ['comfort', 'Comfort']])
    ],
    run(v) {
      const torso = clamp(num(v.torso, 48), 30, 65);
      const days = clamp(Math.round(num(v.days, 3)), 1, 30);
      const season = String(v.season || 'three');
      const style = String(v.style || 'balanced');
      const sMul = season === 'summer' ? 0.9 : season === 'winter' ? 1.3 : 1;
      const cMul = style === 'ultra' ? 0.75 : style === 'comfort' ? 1.2 : 1;
      const base = 12 + days * 11;
      const litres = Math.round((base * sMul * cMul) / 5) * 5;
      const low = Math.round((litres * 0.85) / 5) * 5;
      const high = Math.round((litres * 1.2) / 5) * 5;
      const frame = torso < 43 ? 'Small frame / short torso' : torso <= 48 ? 'Medium frame' : 'Large frame / long torso';
      const carry = Math.round(litres * 0.35);
      const out = [];
      out.push(head('Backpack volume'));
      out.push(kv('Torso length', nf(torso, 0) + ' cm (' + nf(torso / 2.54, 1) + ' in)'));
      out.push(kv('Trip length', days + (days === 1 ? ' day' : ' days')));
      out.push(kv('Season / carry style', season + ' / ' + style));
      out.push('');
      out.push(kv('Recommended volume', litres + ' L'));
      out.push(kv('Sensible range', low + ' - ' + high + ' L'));
      out.push(kv('Pack size class', frame));
      out.push(kv('Target packed weight', 'up to ' + carry + ' kg'));
      out.push(kv('Day-pack alternative', (days <= 1 ? '20-30 L' : litres >= 60 ? 'also check a 45 L for short trips' : '35 L day pack')));
      out.push('');
      out.push(sub('Season and style effects'));
      out.push(kv('Season multiplier', 'x' + xfix(sMul)));
      out.push(kv('Style multiplier', 'x' + xfix(cMul)));
      out.push(kv('Base for ' + days + ' day(s)', nf(base, 0) + ' L before adjustment'));
      out.push('');
      out.push('Volume is only half the fit: the harness must sit on your hips, and a torso');
      out.push('measurement within 2 cm of a size boundary means try both sizes loaded.');
      out.push('Keep total load under roughly 20-25% of body weight for comfortable hiking.');
      return out.join('\n');
    }
  });

  add({
    id: 'beep-test-calculator',
    name: 'Beep Test Calculator',
    group: 'Fitness Calculators',
    desc: 'Turn a multi-stage fitness test level and shuttle into running speed, distance covered and estimated VO2 max.',
    fields: [
      F('level', 'Level reached', 9),
      F('shuttle', 'Shuttle within that level', 5),
      F('age', 'Age (years)', 30),
      S('sex', 'Sex', 'male', SEX)
    ],
    run(v) {
      const lvl = clamp(Math.round(num(v.level, 9)), 1, 23);
      const sh = clamp(Math.round(num(v.shuttle, 5)), 1, 20);
      const age = clamp(Math.round(num(v.age, 30)), 10, 80);
      const sex = String(v.sex || 'male');
      const speed = 8 + 0.5 * lvl;
      let shuttles = 0;
      for (let i = 1; i < lvl; i++) shuttles += i + 6;
      shuttles += sh;
      const dist = shuttles * 20;
      const vo2 = clamp(6.0 * speed - 24.4, 10, 90);
      const factor = 1 - Math.max(0, age - 20) * 0.006 - (sex === 'female' ? 0.12 : 0);
      const adjVo2 = vo2 * clamp(factor, 0.55, 1.1);
      const bands = [[0.75, 'Needs work'], [0.9, 'Below average'], [1.05, 'Average'], [1.2, 'Good'], [1.35, 'Very good'], [99, 'Excellent']];
      let rating = 'Excellent';
      for (let i = 0; i < bands.length; i++) {
        if (adjVo2 / 45 < bands[i][0]) { rating = bands[i][1]; break; }
      }
      const out = [];
      out.push(head('Multi-stage fitness test result'));
      out.push(kv('Level / shuttle', lvl + '.' + sh));
      out.push(kv('Running speed at that stage', nf(speed, 1) + ' km/h (' + nf(speed / 3.6, 2) + ' m/s)'));
      out.push(kv('Shuttles completed', nf(shuttles, 0) + ' x 20 m'));
      out.push(kv('Total distance', nf(dist, 0) + ' m (' + nf(dist / 1000, 2) + ' km)'));
      out.push(kv('Shuttle time at that speed', nf(safeDiv(20, speed / 3.6, 0), 2) + ' s'));
      out.push('');
      out.push(kv('Estimated VO2 max', nf(vo2, 1) + ' ml/kg/min'));
      out.push(kv('Age/sex adjusted', nf(adjVo2, 1) + ' ml/kg/min'));
      out.push(kv('Rating (relative to 45 ml/kg/min)', rating));
      out.push(kv('Score line', bar(clamp(adjVo2 / 60, 0, 1), 22) + '  ' + nf(clamp((adjVo2 / 60) * 100, 0, 100), 0) + '/100'));
      out.push('');
      out.push(sub('Reference stages'));
      out.push(row(['Level', 'Speed km/h', 'Shuttles', 'Distance', 'VO2 est.'], [-7, 10, 9, 9, 9]));
      [5, 7, 9, 11, 13, 15].forEach((l) => {
        let s2 = 0;
        for (let i = 1; i < l; i++) s2 += i + 6;
        s2 += 1;
        out.push(row([l + '.1', nf(8 + 0.5 * l, 1), nf(s2, 0), nf(s2 * 20, 0), nf(6 * (8 + 0.5 * l) - 24.4, 1)], [-7, 10, 9, 9, 9]));
      });
      out.push('');
      out.push('VO2 max is from the Leger 20 m shuttle regression (6.0 x speed - 24.4), which');
      out.push('carries roughly +/- 4 ml/kg/min of error. Ratings are a simple banding, not');
      out.push('a published normative table.');
      return out.join('\n');
    }
  });

  add({
    id: 'bench-press-calculator',
    name: 'Bench Press Calculator',
    group: 'Fitness Calculators',
    desc: 'Estimate a one-rep-max bench press from a set, then read the percentage table for training loads.',
    fields: [
      F('weight', 'Weight lifted (kg)', 80),
      F('reps', 'Repetitions completed', 5),
      F('bw', 'Body weight (kg)', 78),
      S('sex', 'Sex', 'male', SEX)
    ],
    run(v) {
      const w = clamp(num(v.weight, 80), 1, 600);
      const r = clamp(Math.round(num(v.reps, 5)), 1, 20);
      const bw = clamp(num(v.bw, 78), 25, 300);
      const epley = w * (1 + r / 30);
      const brzycki = r < 37 ? (w * 36) / (37 - r) : w * 1.35;
      const lombardi = w * Math.pow(r, 0.1);
      const oconner = w * (1 + 0.025 * r);
      const est = (epley + brzycki + lombardi + oconner) / 4;
      const ratio = safeDiv(est, bw, 0);
      const level = ratio < 0.5 ? 'beginner' : ratio < 0.75 ? 'novice' : ratio < 1.0 ? 'intermediate' : ratio < 1.25 ? 'advanced' : ratio < 1.5 ? 'strong' : 'elite';
      const out = [];
      out.push(head('Bench press 1RM estimate'));
      out.push(kv('Set entered', nf(w, 1) + ' kg x ' + r + ' reps'));
      out.push(kv('Epley', nf(epley, 1) + ' kg'));
      out.push(kv('Brzycki', nf(brzycki, 1) + ' kg'));
      out.push(kv('Lombardi', nf(lombardi, 1) + ' kg'));
      out.push(kv("O'Conner", nf(oconner, 1) + ' kg'));
      out.push(kv('Averaged 1RM', nf(est, 1) + ' kg (' + nf(est * 2.2046, 1) + ' lb)'));
      out.push(kv('Relative to body weight', nf(ratio, 2) + ' x  (' + level + ')'));
      out.push('');
      out.push(sub('Training percentages'));
      out.push(row(['% 1RM', 'Load kg', 'Load lb', 'Typical reps', 'Use'], [6, 9, 9, -12, -26]));
      [[100, '1', 'max test'], [95, '1-2', 'strength peaking'], [90, '3-4', 'heavy strength'], [85, '5-6', 'strength volume'], [80, '7-8', 'hypertrophy'], [75, '9-10', 'hypertrophy'], [70, '11-12', 'volume'], [65, '13-15', 'volume / endurance'], [60, '16-20', 'endurance']]
        .forEach((p) => {
          out.push(row([p[0] + '%', nf(est * p[0] / 100, 1), nf(est * p[0] / 100 * 2.2046, 1), p[1], p[2]], [6, 9, 9, -12, -26]));
        });
      out.push('');
      out.push('Formulas are least accurate above 10 reps; test a single or triple within four');
      out.push('weeks to replace the estimate. Always use a spotter for heavy bench work.');
      return out.join('\n');
    }
  });

  add({
    id: 'bike-size-calculator',
    name: 'Bike Size Calculator',
    group: 'Fitness Calculators',
    desc: 'Convert height and inseam into road, gravel, mountain, hybrid and city frame sizes with saddle height.',
    fields: [
      F('height', 'Height (cm)', 175),
      F('inseam', 'Inseam / crotch to floor (cm)', 81),
      S('type', 'Bike type', 'road', [['road', 'Road'], ['gravel', 'Gravel'], ['mtb', 'Mountain'], ['hybrid', 'Hybrid'], ['city', 'City / commuter']])
    ],
    run(v) {
      const h = clamp(num(v.height, 175), 120, 220);
      const ins = clamp(num(v.inseam, 81), 55, 115);
      const type = String(v.type || 'road');
      if (ins > h) return 'Inseam cannot be longer than your height. Re-measure barefoot against a wall.';
      const saddle = ins * 0.883;
      let frameCm;
      if (type === 'road') frameCm = ins * 0.665;
      else if (type === 'gravel') frameCm = ins * 0.655;
      else if (type === 'mtb') frameCm = ins * 0.57;
      else if (type === 'hybrid') frameCm = ins * 0.63;
      else frameCm = ins * 0.60;
      const frameIn = frameCm / 2.54;
      const mtbSize = type === 'mtb' ? frameIn : frameCm;
      const label = frameCm < 48 ? 'XS' : frameCm < 51 ? 'S' : frameCm < 54 ? 'M' : frameCm < 57 ? 'L' : frameCm < 60 ? 'XL' : 'XXL';
      const out = [];
      out.push(head('Frame size estimate'));
      out.push(kv('Height / inseam', nf(h, 0) + ' cm / ' + nf(ins, 0) + ' cm'));
      out.push(kv('Bike type', type));
      out.push('');
      out.push(kv('Suggested frame (cm)', nf(frameCm, 1) + ' cm'));
      out.push(kv('Suggested frame (inches)', nf(frameIn, 1) + ' in'));
      if (type === 'mtb') out.push(kv('Mountain bike size', nf(mtbSize, 1) + ' in / ' + label));
      else out.push(kv('Size label', label));
      out.push(kv('Saddle height (centre of BB to saddle)', nf(saddle, 1) + ' cm'));
      out.push(kv('Saddle setback start point', nf(ins * 0.19, 1) + ' cm behind bottom bracket'));
      out.push(kv('Handlebar drop target', type === 'road' ? '4-8 cm below saddle' : type === 'gravel' ? '2-6 cm below saddle' : 'level to 2 cm above saddle'));
      out.push('');
      out.push(sub('Standover clearance'));
      out.push(kv('Target clearance', (type === 'mtb' ? '7-10 cm' : type === 'road' ? '2-3 cm' : '3-5 cm')));
      out.push(kv('Frame reach guide', nf(h * 0.5 - 260, 0) > 0 ? nf(h * 0.5 - 260, 0) + ' mm (rough)' : 'use the bike brand chart'));
      out.push('');
      out.push('Sizing labels differ between brands: compare stack and reach, then ride before');
      out.push('buying. A frame one size either side can usually be dialled in with stem and');
      out.push('saddle changes.');
      return out.join('\n');
    }
  });

  add({
    id: 'body-recomposition-calculator',
    name: 'Body Recomposition Calculator',
    group: 'Fitness Calculators',
    desc: 'Plan fat loss while holding muscle: target weight from lean mass, calorie gap, protein and time needed.',
    fields: [
      S('sex', 'Sex', 'male', SEX),
      F('age', 'Age (years)', 32),
      F('height', 'Height (cm)', 178),
      F('weight', 'Weight (kg)', 84),
      F('bf', 'Current body fat (%)', 22),
      F('target', 'Target body fat (%)', 15),
      S('activity', 'Activity level', 'moderate', ACTIVITY),
      F('rate', 'Planned fat loss (kg per week)', 0.5)
    ],
    run(v) {
      const sex = String(v.sex || 'male');
      const age = clamp(Math.round(num(v.age, 32)), 15, 85);
      const h = clamp(num(v.height, 178), 120, 220);
      const wt = clamp(num(v.weight, 84), 35, 250);
      const bf = clamp(num(v.bf, 22), 3, 60);
      const tf = clamp(num(v.target, 15), 4, 45);
      const rate = clamp(num(v.rate, 0.5), 0.1, 1.5);
      if (tf >= bf) return 'Target body fat should be lower than current body fat for a fat-loss plan. Raise or lower the target and try again.';
      const lbm = wt * (1 - bf / 100);
      const target = lbm / (1 - tf / 100);
      const fatLoss = wt - target;
      const weeks = safeDiv(fatLoss, rate, 0);
      const bmr = 10 * wt + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161);
      const tdee = bmr * (activeFactor[String(v.activity || 'moderate')] || 1.55);
      const deficit = rate * 7700 / 7;
      const intake = Math.max(1200, tdee - deficit);
      const protein = Math.round(lbm * 2.2);
      const fat = Math.round((intake * 0.27) / 9);
      const carbs = Math.round((intake - protein * 4 - fat * 9) / 4);
      const out = [];
      out.push(head('Recomposition plan'));
      out.push(kv('Current body fat', nf(bf, 1) + '% (' + nf(wt - lbm, 1) + ' kg fat)'));
      out.push(kv('Lean body mass', nf(lbm, 1) + ' kg'));
      out.push(kv('Target body fat', nf(tf, 1) + '%'));
      out.push(kv('Target weight', nf(target, 1) + ' kg (' + nf(target * 2.2046, 1) + ' lb)'));
      out.push(kv('Fat to lose', nf(fatLoss, 1) + ' kg'));
      out.push(kv('Time at ' + nf(rate, 2) + ' kg/week', nf(weeks, 1) + ' weeks (' + nf(weeks / 4.345, 1) + ' months)'));
      out.push('');
      out.push(sub('Energy and macros'));
      out.push(kv('BMR (Mifflin-St Jeor)', nf(bmr, 0) + ' kcal'));
      out.push(kv('Maintenance (TDEE)', nf(tdee, 0) + ' kcal'));
      out.push(kv('Daily deficit', nf(deficit, 0) + ' kcal'));
      out.push(kv('Intake target', nf(intake, 0) + ' kcal'));
      out.push(kv('Protein', protein + ' g (' + nf(protein / wt, 2) + ' g/kg)'));
      out.push(kv('Fat', fat + ' g'));
      out.push(kv('Carbs', Math.max(0, carbs) + ' g'));
      out.push('');
      out.push(sub('Checkpoints'));
      out.push(kv('Halfway weight', nf((wt + target) / 2, 1) + ' kg around week ' + nf(weeks / 2, 0)));
      out.push(kv('Weekly loss as % body weight', nf(safeDiv(rate, wt, 0) * 100, 2) + '% (0.5-1% is sustainable)'));
      out.push(kv('Waist check', 'track weekly, same time of day'));
      out.push('');
      out.push('Recomposition works best with high protein, progressive resistance training and a');
      out.push('modest deficit. Loss faster than 1% of body weight per week tends to cost muscle.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'breath-hold-test',
    name: 'Breath Hold Test',
    group: 'Fitness Calculators',
    desc: 'Grade a static breath hold against reference bands and build a CO2 tolerance table from it.',
    fields: [
      F('hold', 'Hold time (seconds)', 75),
      S('type', 'Test type', 'dry', [['dry', 'Dry static (no water)'], ['pool', 'Pool static (with buddy)']]),
      S('level', 'Experience', 'intermediate', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']])
    ],
    run(v) {
      const hold = clamp(num(v.hold, 75), 5, 600);
      const type = String(v.type || 'dry');
      const level = String(v.level || 'intermediate');
      const table = level === 'beginner' ? [20, 40, 60, 90] : level === 'advanced' ? [60, 120, 180, 240] : [40, 75, 110, 150];
      const grade = hold < table[0] ? 'below typical range'
        : hold < table[1] ? 'entry level'
          : hold < table[2] ? 'solid'
            : hold < table[3] ? 'strong' : 'advanced';
      const co2Base = Math.max(10, Math.round(hold * 0.5));
      const out = [];
      out.push(head('Breath hold result'));
      out.push(kv('Hold time', nf(hold, 0) + ' s (' + nf(hold / 60, 2) + ' min)'));
      out.push(kv('Test type', type === 'pool' ? 'Pool static' : 'Dry static'));
      out.push(kv('Experience band', level));
      out.push(kv('Grade', grade));
      out.push(kv('Reference bands for this level', table.map((t) => t + 's').join(' / ')));
      out.push(kv('Progress marker', bar(clamp(hold / (table[3] * 1.2), 0, 1), 22)));
      out.push('');
      out.push(sub('CO2 tolerance table (' + co2Base + ' s contractions)'));
      out.push(row(['Round', 'Hold', 'Rest', 'Total'], [6, -8, -8, -8]));
      let total = 0;
      for (let i = 1; i <= 8; i++) {
        const hd = co2Base;
        const rest = Math.max(15, co2Base * 2 - i * 5);
        total += hd + rest;
        out.push(row([String(i), hd + ' s', rest + ' s', dur((total) / 60)], [6, -8, -8, -8]));
      }
      out.push(kv('Table duration', dur(total / 60)));
      out.push('');
      out.push('Never practise breath holds in water alone. Hypoxic blackout can happen without');
      out.push('warning, even to strong swimmers. A dry hold at rest is the safe test; do pool');
      out.push('work only with a trained buddy watching and a written safety plan.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'cooper-12-minute-run-calculator',
    name: 'Cooper 12-Minute Run Calculator',
    group: 'Fitness Calculators',
    desc: 'Convert 12-minute run distance into VO2 max, pace and a fitness band for your age and sex.',
    fields: [
      F('distance', 'Distance covered (metres)', 2400),
      F('age', 'Age (years)', 30),
      S('sex', 'Sex', 'male', SEX)
    ],
    run(v) {
      const d = clamp(num(v.distance, 2400), 400, 5000);
      const age = clamp(Math.round(num(v.age, 30)), 10, 85);
      const sex = String(v.sex || 'male');
      const vo2 = clamp((d - 504.9) / 44.73, 10, 90);
      const pace = safeDiv(720, d / 1000, 0) / 60;
      const adj = vo2 - Math.max(0, age - 25) * 0.28 - (sex === 'female' ? 5 : 0);
      const bands = [[30, 'Below average'], [36, 'Fair'], [42, 'Average'], [48, 'Good'], [54, 'Very good'], [999, 'Excellent']];
      let rating = 'Excellent';
      for (let i = 0; i < bands.length; i++) {
        if (adj < bands[i][0]) { rating = bands[i][1]; break; }
      }
      const out = [];
      out.push(head('Cooper 12-minute run'));
      out.push(kv('Distance', nf(d, 0) + ' m (' + nf(d / 1000, 2) + ' km, ' + nf(d / 1609.34, 2) + ' mi)'));
      out.push(kv('Average pace', nf(pace, 2) + ' min/km (' + nf(pace * 1.60934, 2) + ' min/mi)'));
      out.push(kv('Average speed', nf(safeDiv(d / 1000, 0.2, 0), 1) + ' km/h'));
      out.push('');
      out.push(kv('VO2 max estimate', nf(vo2, 1) + ' ml/kg/min'));
      out.push(kv('Age/sex adjusted score', nf(adj, 1)));
      out.push(kv('Rating', rating));
      out.push(kv('Scale', bar(clamp(adj / 60, 0, 1), 22)));
      out.push('');
      out.push(sub('Reference distances and VO2'));
      out.push(row(['Distance', 'VO2 max', 'Pace min/km'], [-10, -9, -11]));
      [1800, 2100, 2400, 2700, 3000, 3300].forEach((x) => {
        out.push(row([nf(x, 0) + ' m', nf((x - 504.9) / 44.73, 1), nf(720 / (x / 1000) / 60, 2)], [-10, -9, -11]));
      });
      out.push('');
      out.push('Formula: VO2 max = (distance in metres - 504.9) / 44.73, the original Cooper');
      out.push('regression for a flat 12-minute effort. Rating bands are approximate.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'heart-rate-recovery-calculator',
    name: 'Heart Rate Recovery Calculator',
    group: 'Fitness Calculators',
    desc: 'Compare peak and one-minute post-exercise heart rate to gauge autonomic recovery and fitness.',
    fields: [
      F('peak', 'Peak heart rate (bpm)', 182),
      F('min1', 'Heart rate after 1 minute (bpm)', 148),
      F('min2', 'Heart rate after 2 minutes (bpm, optional)', 130),
      F('age', 'Age (years)', 35)
    ],
    run(v) {
      const peak = clamp(num(v.peak, 182), 90, 230);
      const m1 = clamp(num(v.min1, 148), 40, 220);
      const m2 = clamp(num(v.min2, 130), 30, 220);
      const age = clamp(Math.round(num(v.age, 35)), 10, 90);
      if (m1 >= peak) return 'The one-minute heart rate should be lower than the peak rate. Check both readings and try again.';
      const hrr1 = peak - m1;
      const hrr2 = peak - m2;
      const grade = hrr1 < 12 ? 'blunted - worth a medical check'
        : hrr1 < 20 ? 'below average'
          : hrr1 < 30 ? 'good'
            : hrr1 < 40 ? 'very good' : 'athletic';
      const out = [];
      out.push(head('Heart rate recovery'));
      out.push(kv('Peak heart rate', nf(peak, 0) + ' bpm'));
      out.push(kv('1-minute recovery', nf(m1, 0) + ' bpm'));
      out.push(kv('2-minute recovery', nf(m2, 0) + ' bpm'));
      out.push(kv('Drop at 1 minute', nf(hrr1, 0) + ' bpm'));
      out.push(kv('Drop at 2 minutes', nf(hrr2, 0) + ' bpm'));
      out.push('');
      out.push(kv('Grade (1-minute drop)', grade));
      out.push(kv('Scale', bar(clamp((hrr1 - 5) / 40, 0, 1), 22)));
      out.push(kv('Percent of peak recovered', nf(safeDiv(hrr1, peak, 0) * 100, 1) + '%'));
      out.push(kv('Estimated max HR for age', nf(208 - 0.7 * age, 0) + ' bpm (Tanaka)'));
      out.push(kv('Peak effort check', peak >= 208 - 0.7 * age - 12 ? 'looks near maximal' : 'effort may not have been maximal'));
      out.push('');
      out.push(sub('Reference bands for a 1-minute drop'));
      out.push(kv('< 12 bpm', 'blunted response, associated with higher cardiovascular risk'));
      out.push(kv('12-20 bpm', 'below average'));
      out.push(kv('21-30 bpm', 'good'));
      out.push(kv('> 30 bpm', 'very good to athletic'));
      out.push('');
      out.push('Recovery rate depends on effort, hydration, heat and fatigue, so compare the');
      out.push('same kind of session week to week. A persistent drop under 12 bpm is a reason');
      out.push('to see a clinician rather than a diagnosis on its own.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'helmet-size-calculator',
    name: 'Helmet Size Calculator',
    group: 'Fitness Calculators',
    desc: 'Match a measured head circumference to a helmet size letter, hat size and fit checks.',
    fields: [
      F('circumference', 'Head circumference (cm)', 57),
      S('shape', 'Head shape', 'oval', [['oval', 'Oval'], ['round', 'Round'], ['long', 'Long / narrow']]),
      S('sport', 'Use', 'road', [['road', 'Road cycling'], ['mtb', 'Mountain bike'], ['skate', 'Skate / e-bike'], ['ski', 'Ski / snowboard']])
    ],
    run(v) {
      const c = clamp(num(v.circumference, 57), 45, 68);
      const shape = String(v.shape || 'oval');
      const sport = String(v.sport || 'road');
      const sizes = [['XS', 52, 54], ['S', 55, 56], ['M', 57, 58], ['L', 59, 60], ['XL', 61, 63]];
      let label = 'XL (or adult XL/XXL)';
      let bandLo = 61;
      let bandHi = 63;
      for (let i = 0; i < sizes.length; i++) {
        if (c <= sizes[i][2]) { label = sizes[i][0]; bandLo = sizes[i][1]; bandHi = sizes[i][2]; break; }
      }
      const inches = c / 2.54;
      const hat = inches / Math.PI;
      const eighths = Math.round((hat - Math.floor(hat)) * 8);
      const hatFrac = eighths >= 8 ? 0 : eighths;
      const hatWhole = Math.floor(hat) + (eighths >= 8 ? 1 : 0);
      const out = [];
      out.push(head('Helmet size'));
      out.push(kv('Head circumference', nf(c, 1) + ' cm (' + nf(inches, 1) + ' in)'));
      out.push(kv('Helmet size', label + '  (band ' + bandLo + '-' + bandHi + ' cm)'));
      out.push(kv('Head shape', shape));
      out.push(kv('Hat size', hatWhole + (hatFrac ? ' ' + hatFrac + '/8' : '') + ' US  (' + nf(hat, 2) + ')'));
      out.push(kv('Inside circumference target', nf(bandHi, 0) + ' cm shell with padding'));
      out.push('');
      out.push(sub('Fit checks'));
      out.push(kv('1. Level', 'front edge one to two fingers above the eyebrows'));
      out.push(kv('2. Rock test', 'brow should move with the shell, not the skin alone'));
      out.push(kv('3. Straps', 'V just under the ear, buckle snug under the chin'));
      out.push(kv('4. Roll test', 'grip and roll forward - the shell should pull your skin'));
      out.push('');
      out.push(sub('Notes for your use'));
      if (sport === 'road') out.push(kv('Road cycling', 'ventilation matters more than weight; check the retention dial'));
      else if (sport === 'mtb') out.push(kv('Mountain bike', 'more rear coverage; bring goggles to check the visor gap'));
      else if (sport === 'skate') out.push(kv('Skate / e-bike', 'look for a harder shell and MIPS-type liner'));
      else out.push(kv('Ski / snowboard', 'check goggle fit and ear pads; fit with a beanie on'));
      out.push('Between two sizes, take the smaller shell if the retention dial still reaches');
      out.push('snug, because padding compresses a little with use.');
      out.push('Replace any helmet after a crash, even if no damage is visible.');
      return out.join('\n');
    }
  });

  add({
    id: 'hiking-pace-calculator-naismith-s-rule',
    name: "Hiking Pace Calculator (Naismith's Rule)",
    group: 'Fitness Calculators',
    desc: "Apply Naismith's rule plus a descent allowance to turn distance and climb into a walking time.",
    fields: [
      F('distance', 'Distance (km)', 12),
      F('ascent', 'Total ascent (m)', 750),
      F('descent', 'Total descent (m)', 750),
      F('pace', 'Flat pace (min per km)', 12),
      S('fitness', 'Fitness / load', 'average', [['strong', 'Strong hiker'], ['average', 'Average hiker'], ['slow', 'Slow or group with children']])
    ],
    run(v) {
      const d = clamp(num(v.distance, 12), 0.2, 100);
      const up = clamp(num(v.ascent, 750), 0, 6000);
      const down = clamp(num(v.descent, 750), 0, 6000);
      const pace = clamp(num(v.pace, 12), 4, 40);
      const fit = String(v.fitness || 'average');
      const flatMin = d * pace;
      const climbMin = (up / 600) * 60;
      const descMin = (down / 600) * 30;
      const mul = fit === 'strong' ? 0.9 : fit === 'slow' ? 1.2 : 1;
      const nais = (flatMin + climbMin) * mul;
      const total = (flatMin + climbMin + descMin) * mul;
      const out = [];
      out.push(head("Naismith's rule estimate"));
      out.push(kv('Distance', nf(d, 1) + ' km'));
      out.push(kv('Ascent / descent', nf(up, 0) + ' m / ' + nf(down, 0) + ' m'));
      out.push(kv('Flat pace', nf(pace, 1) + ' min/km'));
      out.push('');
      out.push(kv('Flat walking time', dur(flatMin)));
      out.push(kv('Climb allowance (1 h per 600 m)', dur(climbMin)));
      out.push(kv('Descent allowance (30 min per 600 m)', dur(descMin)));
      out.push(kv('Naismith total (up only)', dur(nais)));
      out.push(kv('With descent allowance', dur(total)));
      out.push(kv('With ' + fit + ' adjustment (x' + xfix(mul) + ')', dur(total)));
      out.push('');
      out.push(sub('Add breaks and daylight'));
      const breaks = Math.round(total / 60) * 10;
      out.push(kv('Short breaks (10 min per hour)', dur(breaks)));
      out.push(kv('Lunch stop', '30-45 min'));
      out.push(kv('Finish-to-finish estimate', dur(total + breaks + 40)));
      out.push(kv('Effective average speed', nf(safeDiv(d, (total + breaks + 40) / 60, 0), 2) + ' km/h'));
      out.push('');
      out.push("Naismith's rule: 1 hour per 5 km plus 1 hour per 600 m of ascent. The descent");
      out.push('allowance is a common add-on, and steep or loose ground can need far more.');
      out.push('Plan to finish well before dark and carry a head torch as backup.');
      return out.join('\n');
    }
  });

  add({
    id: 'hiking-time-calculator',
    name: 'Hiking Time Calculator',
    group: 'Fitness Calculators',
    desc: "Estimate trail time from distance, climb, pack weight and fitness, including break and daylight checks.",
    fields: [
      F('distance', 'Distance (km)', 14),
      F('gain', 'Elevation gain (m)', 900),
      F('pack', 'Pack weight (kg)', 9),
      S('fitness', 'Fitness level', 'average', [['strong', 'Strong'], ['average', 'Average'], ['slow', 'Easy pace']]),
      X('start', 'Start time (HH:MM)', '07:00')
    ],
    run(v) {
      const d = clamp(num(v.distance, 14), 0.2, 120);
      const gain = clamp(num(v.gain, 900), 0, 7000);
      const pack = clamp(num(v.pack, 9), 0, 35);
      const fit = String(v.fitness || 'average');
      const start = parseClock(v.start, 420);
      const baseSpeed = fit === 'strong' ? 4.8 : fit === 'slow' ? 3.0 : 3.9;
      const packPenalty = 1 - clamp(pack * 0.012, 0, 0.35);
      const speed = baseSpeed * packPenalty;
      const flatH = d / speed;
      const climbH = gain / 550;
      const movingH = flatH + climbH;
      const breaks = Math.max(1, Math.round(movingH)) * 10 + 40;
      const totalMin = movingH * 60 + breaks;
      const finish = start + totalMin;
      const daylightEnd = 18 * 60;
      const buffer = daylightEnd - finish;
      const out = [];
      out.push(head('Hiking time estimate'));
      out.push(kv('Route', nf(d, 1) + ' km with ' + nf(gain, 0) + ' m gain'));
      out.push(kv('Pack weight', nf(pack, 1) + ' kg'));
      out.push(kv('Base speed for fitness', nf(baseSpeed, 1) + ' km/h'));
      out.push(kv('Pack-adjusted speed', nf(speed, 2) + ' km/h'));
      out.push('');
      out.push(kv('Flat-equivalent time', dur(flatH * 60)));
      out.push(kv('Climb time (550 m per hour)', dur(climbH * 60)));
      out.push(kv('Moving time', dur(movingH * 60)));
      out.push(kv('Breaks and lunch', dur(breaks)));
      out.push(kv('Total trip', dur(totalMin)));
      out.push(kv('Start to finish', clock(start) + ' - ' + clock(finish)));
      out.push(kv('Daylight buffer (to 18:00)', buffer >= 0 ? dur(buffer) + ' spare' : dur(-buffer) + ' after dark'));
      out.push('');
      out.push(sub('Pacing plan'));
      out.push(kv('First hour', 'deliberately slower, ~' + nf(speed * 0.9, 1) + ' km/h'));
      out.push(kv('Average moving speed needed', nf(safeDiv(d, movingH, 0), 2) + ' km/h'));
      out.push(kv('Water to carry', nf(clamp(d * 0.15 + 0.5, 1, 4), 1) + ' L, plus refill points'));
      out.push(kv('Turn-around time', clock(start + Math.round(totalMin * 0.55))));
      out.push('');
      out.push('Uphill speed is the biggest unknown: 550 m of gain per hour suits a steady');
      out.push('hiker on a good trail, and rough ground, heat, altitude or snow can halve it.');
      out.push('Always leave a plan with someone and carry a head torch and shell layer.');
      return out.join('\n');
    }
  });

  add({
    id: 'hydration-calculator',
    name: 'Hydration Calculator',
    group: 'Fitness Calculators',
    desc: 'Size daily and session fluid needs from body weight, sweat rate drivers and exercise duration.',
    fields: [
      F('weight', 'Body weight (kg)', 70),
      F('minutes', 'Exercise duration (minutes)', 75),
      S('intensity', 'Intensity', 'moderate', [['easy', 'Easy'], ['moderate', 'Moderate'], ['hard', 'Hard'], ['veryhard', 'Very hard / race']]),
      S('climate', 'Climate', 'warm', [['cool', 'Cool (under 15 C)'], ['mild', 'Mild (15-22 C)'], ['warm', 'Warm (23-30 C)'], ['hot', 'Hot (over 30 C)']])
    ],
    run(v) {
      const wt = clamp(num(v.weight, 70), 30, 200);
      const mins = clamp(num(v.minutes, 75), 0, 600);
      const inten = String(v.intensity || 'moderate');
      const clim = String(v.climate || 'warm');
      const iMul = inten === 'easy' ? 0.7 : inten === 'hard' ? 1.4 : inten === 'veryhard' ? 1.7 : 1;
      const cMul = clim === 'cool' ? 0.75 : clim === 'mild' ? 0.9 : clim === 'hot' ? 1.35 : 1.1;
      const sweat = 0.9 * iMul * cMul;
      const session = sweat * (mins / 60);
      const daily = wt * 0.033 + session;
      const hourly = sweat;
      const sodium = Math.round(session * 800);
      const out = [];
      out.push(head('Hydration target'));
      out.push(kv('Body weight', nf(wt, 1) + ' kg'));
      out.push(kv('Session', dur(mins) + ', ' + inten + ', ' + clim));
      out.push('');
      out.push(kv('Estimated sweat rate', nf(hourly, 2) + ' L per hour'));
      out.push(kv('Fluid for the session', nf(session, 2) + ' L (' + nf(session * 33.8, 0) + ' fl oz)'));
      out.push(kv('Daily baseline (0.033 L/kg)', nf(wt * 0.033, 2) + ' L'));
      out.push(kv('Total for the day', nf(daily, 2) + ' L'));
      out.push(kv('Per 15 minutes of exercise', nf(session / Math.max(1, mins / 15), 2) + ' L'));
      out.push(kv('Sodium replacement guide', nf(sodium, 0) + ' mg (rough, sweat ~800 mg/L)'));
      out.push('');
      out.push(sub('Practical plan'));
      out.push(kv('2 hours before', nf(clamp(session * 0.3, 0.2, 0.8), 2) + ' L, then stop 30 min before'));
      out.push(kv('During', 'aim for ' + nf(hourly * 0.8, 2) + ' L/h in small sips'));
      out.push(kv('After', 'replace ' + nf(session * 1.2, 2) + ' L over 2-4 hours'));
      out.push(kv('Weigh-in check', 'each kg lost is about 1 L of fluid'));
      out.push('');
      out.push('Drink to thirst plus a little, and avoid forcing large volumes: over-drinking');
      out.push('plain water can dilute sodium dangerously during long events. Pale-yellow urine');
      out.push('and steady body weight are better signs than a fixed number.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'lean-body-mass-to-strength-calculator',
    name: 'Lean Body Mass to Strength Calculator',
    group: 'Fitness Calculators',
    desc: 'Rate a lift against your lean body mass, which compares fairer across body sizes than total weight.',
    fields: [
      F('weight', 'Body weight (kg)', 82),
      F('bf', 'Body fat (%)', 18),
      S('lift', 'Lift', 'bench', [['bench', 'Bench press'], ['squat', 'Back squat'], ['deadlift', 'Deadlift'], ['ohp', 'Overhead press']]),
      F('oneRM', '1RM for that lift (kg)', 95)
    ],
    run(v) {
      const wt = clamp(num(v.weight, 82), 35, 250);
      const bf = clamp(num(v.bf, 18), 3, 60);
      const lift = String(v.lift || 'bench');
      const one = clamp(num(v.oneRM, 95), 5, 500);
      const lbm = wt * (1 - bf / 100);
      const ratio = safeDiv(one, lbm, 0);
      const bands = {
        bench: [0.95, 1.15, 1.35, 1.6, 'Bench press'],
        squat: [1.2, 1.45, 1.7, 1.95, 'Back squat'],
        deadlift: [1.5, 1.75, 2.0, 2.3, 'Deadlift'],
        ohp: [0.55, 0.68, 0.82, 0.98, 'Overhead press']
      };
      const b = bands[lift] || bands.bench;
      const level = ratio < b[0] ? 'untrained / beginner'
        : ratio < b[1] ? 'novice'
          : ratio < b[2] ? 'intermediate'
            : ratio < b[3] ? 'advanced' : 'elite';
      const out = [];
      out.push(head(b[4] + ' relative to lean mass'));
      out.push(kv('Body weight / body fat', nf(wt, 1) + ' kg / ' + nf(bf, 1) + '%'));
      out.push(kv('Lean body mass', nf(lbm, 1) + ' kg'));
      out.push(kv('1RM', nf(one, 1) + ' kg'));
      out.push(kv('Ratio to body weight', nf(safeDiv(one, wt, 0), 2) + ' x'));
      out.push(kv('Ratio to lean mass', nf(ratio, 2) + ' x'));
      out.push(kv('Level', level));
      out.push(kv('Scale', bar(clamp(ratio / b[3], 0, 1), 22)));
      out.push('');
      out.push(sub('Level thresholds (x lean mass)'));
      out.push(kv('Beginner to novice', nf(b[0], 2) + ' x'));
      out.push(kv('Novice to intermediate', nf(b[1], 2) + ' x'));
      out.push(kv('Intermediate to advanced', nf(b[2], 2) + ' x'));
      out.push(kv('Advanced to elite', nf(b[3], 2) + ' x'));
      out.push('');
      out.push(sub('Next milestones in kg'));
      const nextTarget = [b[1], b[2], b[3], b[3] * 1.15].find((x) => lbm * x > one) || b[3] * 1.3;
      out.push(kv('Novice marker', nf(lbm * b[0], 1) + ' kg'));
      out.push(kv('Intermediate marker', nf(lbm * b[2], 1) + ' kg'));
      out.push(kv('Next step up', nf(lbm * nextTarget, 1) + ' kg'));
      out.push(kv('Gap to that step', nf(Math.max(0, lbm * nextTarget - one), 1) + ' kg'));
      out.push('');
      out.push('Lean-mass ratios favour lighter, leaner lifters, which is the point: strength');
      out.push('scales with muscle, not with fat mass. Bands are approximate and assume a');
      out.push('full-range, paused lift.');
      return out.join('\n');
    }
  });

  add({
    id: 'marathon-pace-calculator',
    name: 'Marathon Pace Calculator',
    group: 'Fitness Calculators',
    desc: 'Split a goal race time into per-kilometre, per-mile and per-5K paces with checkpoint times.',
    fields: [
      F('hours', 'Goal time - hours', 3),
      F('minutes', 'Goal time - minutes', 45),
      S('distance', 'Race distance', 'marathon', [['5k', '5 km'], ['10k', '10 km'], ['half', 'Half marathon (21.1 km)'], ['marathon', 'Marathon (42.2 km)'], ['50k', '50 km']])
    ],
    run(v) {
      const hrs = clamp(Math.round(num(v.hours, 3)), 0, 30);
      const mins = clamp(Math.round(num(v.minutes, 45)), 0, 59);
      const dist = String(v.distance || 'marathon');
      const km = dist === '5k' ? 5 : dist === '10k' ? 10 : dist === 'half' ? 21.0975 : dist === '50k' ? 50 : 42.195;
      const total = hrs * 60 + mins;
      if (total <= 0) return 'Enter a goal time above zero (for example 3 hours 45 minutes).';
      const perKm = total / km;
      const perMile = perKm * 1.609344;
      const paceStr = (m) => Math.floor(m) + ':' + pad2(Math.round((m - Math.floor(m)) * 60) % 60);
      const out = [];
      out.push(head('Race pace plan'));
      out.push(kv('Goal time', dur(total)));
      out.push(kv('Distance', nf(km, 2) + ' km (' + nf(km / 1.609344, 2) + ' mi)'));
      out.push(kv('Pace per km', paceStr(perKm) + ' /km'));
      out.push(kv('Pace per mile', paceStr(perMile) + ' /mi'));
      out.push(kv('Speed', nf(km / (total / 60), 2) + ' km/h'));
      out.push(kv('Per 400 m lap', paceStr(perKm * 0.4) + ' (track)'));
      out.push('');
      out.push(sub('Checkpoints'));
      const step = km > 21 ? 5 : km > 9 ? 2 : 1;
      const w = [-10, -10, -10, -8];
      out.push(row(['Distance', 'Elapsed', 'Remaining', 'Split'], w));
      for (let d = step; d <= km + 0.001; d += step) {
        const el = perKm * d * 60;
        out.push(row([nf(d, 0) + ' km', hms(el), hms(total * 60 - el), paceStr(perKm)], w));
      }
      out.push('');
      out.push(sub('Even vs negative split'));
      out.push(kv('First half target', paceStr(perKm + 0.03) + ' /km'));
      out.push(kv('Second half target', paceStr(perKm - 0.03) + ' /km'));
      out.push(kv('Halfway elapsed', hms((total * 60) / 2)));
      out.push(kv('Last 5 km target', paceStr(perKm * 0.97) + ' /km'));
      out.push('');
      out.push('Even pacing beats a fast start: most runners lose 2-5 minutes in the last 10 km');
      out.push('when they go out too hard. Add 5-10 seconds per km for heat above 20 C.');
      return out.join('\n');
    }
  });

  add({
    id: 'max-heart-rate-calculator',
    name: 'Max Heart Rate Calculator',
    group: 'Fitness Calculators',
    desc: 'Estimate maximum heart rate with four common formulas and build Karvonen zones from resting rate.',
    fields: [
      F('age', 'Age (years)', 35),
      F('resting', 'Resting heart rate (bpm)', 62),
      S('method', 'Primary formula', 'tanaka', [['tanaka', 'Tanaka (208 - 0.7 x age)'], ['fox', 'Fox (220 - age)'], ['gulati', 'Gulati (women: 206 - 0.88 x age)'], ['nes', 'Nes (211 - 0.64 x age)']])
    ],
    run(v) {
      const age = clamp(Math.round(num(v.age, 35)), 10, 95);
      const rest = clamp(num(v.resting, 62), 30, 120);
      const method = String(v.method || 'tanaka');
      const val = {
        tanaka: 208 - 0.7 * age,
        fox: 220 - age,
        gulati: 206 - 0.88 * age,
        nes: 211 - 0.64 * age
      };
      const mhr = clamp(val[method] || val.tanaka, 100, 220);
      const hrr = mhr - rest;
      const zone = (lo, hi) => Math.round(rest + hrr * lo) + '-' + Math.round(rest + hrr * hi);
      const out = [];
      out.push(head('Maximum heart rate'));
      out.push(kv('Age', age + ' years'));
      out.push(kv('Resting heart rate', nf(rest, 0) + ' bpm'));
      const mlabel = { tanaka: 'Tanaka', fox: 'Fox (220 - age)', gulati: 'Gulati', nes: 'Nes' };
      out.push(kv('Selected formula', mlabel[method] || method));
      out.push(kv('Estimated max HR', nf(mhr, 0) + ' bpm'));
      out.push(kv('Heart rate reserve', nf(hrr, 0) + ' bpm'));
      out.push('');
      out.push(sub('Formula comparison'));
      out.push(kv('Tanaka', nf(val.tanaka, 1) + ' bpm'));
      out.push(kv('Fox', nf(val.fox, 1) + ' bpm'));
      out.push(kv('Gulati', nf(val.gulati, 1) + ' bpm'));
      out.push(kv('Nes', nf(val.nes, 1) + ' bpm'));
      out.push('');
      out.push(sub('Karvonen training zones'));
      const zW = [-6, -8, -11, -30];
      out.push(row(['Zone', '% HRR', 'BPM', 'Feels like'], zW));
      out.push(row(['Z1', '50-60', zone(0.5, 0.6), 'easy, conversational'], zW));
      out.push(row(['Z2', '60-70', zone(0.6, 0.7), 'aerobic base, full sentences'], zW));
      out.push(row(['Z3', '70-80', zone(0.7, 0.8), 'tempo, short sentences'], zW));
      out.push(row(['Z4', '80-90', zone(0.8, 0.9), 'threshold, hard'], zW));
      out.push(row(['Z5', '90-100', zone(0.9, 1.0), 'max effort, seconds to minutes'], zW));
      out.push('');
      out.push(sub('Percent-of-max zones (no resting HR)'));
      out.push(kv('60% / 70% / 80% / 90%', [0.6, 0.7, 0.8, 0.9].map((p) => nf(mhr * p, 0)).join(' / ') + ' bpm'));
      out.push('');
      out.push('Every formula is a population average with a spread of about +/- 10-12 bpm.');
      out.push('A field test or lab test is more accurate, and beta blockers or illness shift');
      out.push('the numbers. Do not chase a formula value as a target.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'meditation-timer',
    name: 'Meditation Timer',
    group: 'Fitness Calculators',
    desc: 'Turn a session length into a bell schedule, breath count and a short structure for the sit.',
    fields: [
      F('minutes', 'Session length (minutes)', 15),
      X('pattern', 'Breathing pattern (seconds in-out)', '4-6'),
      F('bells', 'Interval bells (minutes)', 5),
      S('style', 'Style', 'mindfulness', [['mindfulness', 'Mindfulness of breath'], ['body', 'Body scan'], ['metta', 'Loving kindness'], ['open', 'Open awareness']])
    ],
    run(v) {
      const mins = clamp(num(v.minutes, 15), 1, 180);
      const raw = String(v.pattern || '4-6').split(/[^0-9.]+/).filter(Boolean).map(Number);
      const inh = clamp(raw[0] || 4, 1, 20);
      const exh = clamp(raw[1] || 6, 1, 30);
      const bell = clamp(num(v.bells, 5), 0, 60);
      const style = String(v.style || 'mindfulness');
      const cycle = inh + exh;
      const cycles = Math.floor((mins * 60) / cycle);
      const perMin = 60 / cycle;
      const out = [];
      out.push(head('Meditation session plan'));
      out.push(kv('Session length', dur(mins)));
      out.push(kv('Breathing pattern', nf(inh, 1) + ' s in / ' + nf(exh, 1) + ' s out'));
      out.push(kv('Breath cycle', nf(cycle, 1) + ' s'));
      out.push(kv('Breaths per minute', nf(perMin, 1)));
      out.push(kv('Total breaths', nf(cycles, 0)));
      out.push('');
      out.push(sub('Bell schedule'));
      out.push(row(['Time', 'Event'], [-8, -40]));
      out.push(row(['00:00', 'Opening bell - settle and set posture'], [-8, -40]));
      if (bell > 0) {
        for (let t = bell; t < mins; t += bell) {
          out.push(row([clock(t), 'Interval bell (soft) - return to the breath'], [-8, -40]));
        }
      }
      out.push(row([clock(mins), 'Closing bell - pause, then slowly open the eyes'], [-8, -40]));
      out.push('');
      out.push(sub('Structure for ' + style));
      const guides = {
        mindfulness: ['0-25%: notice the breath at the nostrils', '25-50%: count breaths 1 to 10, restarting at 10', '50-75%: widen to sounds and body sensation', '75-100%: rest in open awareness, no effort'],
        body: ['0-10%: settle, feel points of contact', '10-45%: sweep attention feet to head', '45-80%: sweep head to feet, slower', '80-100%: whole body at once, then the breath'],
        metta: ['0-20%: settle and soften the face and chest', '20-45%: phrases for yourself', '45-70%: phrases for someone you love', '70-100%: phrases for someone difficult, then all beings'],
        open: ['0-20%: let sounds arrive without naming them', '20-60%: rest in knowing, no choosing', '60-85%: notice the one who is aware', '85-100%: release effort entirely']
      };
      (guides[style] || guides.mindfulness).forEach((g) => out.push('  - ' + g));
      out.push('');
      out.push('Sit with the spine upright but not rigid; hands on the thighs or in the lap.');
      out.push('When attention wanders, returning it is the practice, not a failure.');
      out.push('Breathing slower than about 6 breaths a minute can make some people dizzy -');
      out.push('return to natural breathing if that happens.');
      return out.join('\n');
    }
  });

  add({
    id: 'one-mile-walk-test-rockport-calculator',
    name: 'One-Mile Walk Test (Rockport) Calculator',
    group: 'Fitness Calculators',
    desc: 'Estimate aerobic fitness from a brisk one-mile walk, finishing heart rate, age, sex and weight.',
    fields: [
      F('weight', 'Body weight (kg)', 72),
      F('age', 'Age (years)', 40),
      S('sex', 'Sex', 'female', SEX),
      F('time', 'Walk time (minutes)', 15.5),
      F('hr', 'Heart rate at finish (bpm)', 128)
    ],
    run(v) {
      const wt = clamp(num(v.weight, 72), 30, 200);
      const age = clamp(Math.round(num(v.age, 40)), 18, 90);
      const sex = String(v.sex || 'female');
      const t = clamp(num(v.time, 15.5), 6, 40);
      const hr = clamp(num(v.hr, 128), 60, 200);
      const lb = wt * 2.20462;
      const vo2 = 132.853 - 0.0769 * lb - 0.3877 * age + 6.315 * (sex === 'male' ? 1 : 0) - 3.2649 * t - 0.1565 * hr;
      const est = clamp(vo2, 10, 80);
      const bands = [[26, 'Well below average'], [32, 'Below average'], [38, 'Average'], [45, 'Above average'], [52, 'Good'], [999, 'Excellent']];
      let rating = 'Excellent';
      for (let i = 0; i < bands.length; i++) {
        if (est < bands[i][0]) { rating = bands[i][1]; break; }
      }
      const pace = t;
      const out = [];
      out.push(head('Rockport one-mile walk test'));
      out.push(kv('Walk time', nf(t, 2) + ' min (' + nf(pace, 2) + ' min/mile, ' + nf(60 / t, 2) + ' mph)'));
      out.push(kv('Finish heart rate', nf(hr, 0) + ' bpm'));
      out.push(kv('Age / sex / weight', age + ' y / ' + sex + ' / ' + nf(wt, 1) + ' kg'));
      out.push('');
      out.push(kv('Estimated VO2 max', nf(est, 1) + ' ml/kg/min'));
      out.push(kv('Fitness rating', rating));
      out.push(kv('MET capacity', nf(est / 3.5, 1) + ' METs'));
      out.push(kv('Scale', bar(clamp(est / 55, 0, 1), 22)));
      out.push('');
      out.push(sub('Test protocol'));
      out.push(kv('1. Warm up', '5-10 minutes easy walking'));
      out.push(kv('2. Walk', 'one mile as fast as you can sustain'));
      out.push(kv('3. Heart rate', 'measure immediately at the finish'));
      out.push(kv('4. Record', 'time to the nearest 0.01 min'));
      out.push('');
      out.push('Formula: VO2 max = 132.853 - 0.0769 x weight(lb) - 0.3877 x age + 6.315 x sex');
      out.push('- 3.2649 x time(min) - 0.1565 x heart rate, the original Kline regression.');
      out.push('It is most reliable for adults aged 30-69 walking at a brisk, steady pace.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'one-rep-max-1rm-calculator',
    name: 'One Rep Max (1RM) Calculator',
    group: 'Fitness Calculators',
    desc: 'Estimate a one-rep max with five formulas, an average, and a full percentage load chart.',
    fields: [
      F('weight', 'Weight lifted (kg)', 100),
      F('reps', 'Repetitions', 5),
      S('formula', 'Formula', 'average', [['average', 'Average of all'], ['epley', 'Epley'], ['brzycki', 'Brzycki'], ['lombardi', 'Lombardi'], ['oconner', "O'Conner"], ['wathen', 'Wathen']]),
      F('bw', 'Body weight (kg, optional)', 80)
    ],
    run(v) {
      const w = clamp(num(v.weight, 100), 1, 600);
      const r = clamp(Math.round(num(v.reps, 5)), 1, 30);
      const bw = clamp(num(v.bw, 80), 0, 300);
      const formula = String(v.formula || 'average');
      const vals = {
        epley: w * (1 + r / 30),
        brzycki: r < 37 ? (w * 36) / (37 - r) : w * 1.4,
        lombardi: w * Math.pow(r, 0.1),
        oconner: w * (1 + 0.025 * r),
        wathen: (w * 100) / (48.8 + 53.8 * Math.exp(-0.075 * r))
      };
      const list = ['epley', 'brzycki', 'lombardi', 'oconner', 'wathen'].map((k) => vals[k]);
      const est = formula === 'average' ? avg(list) : (vals[formula] || vals.epley);
      const one = clamp(est, w, w * 2.2);
      const out = [];
      out.push(head('One-rep max estimate'));
      out.push(kv('Set entered', nf(w, 1) + ' kg x ' + r + (r === 1 ? ' rep' : ' reps')));
      if (formula === 'average') {
        out.push(kv('Epley', nf(vals.epley, 1) + ' kg'));
        out.push(kv('Brzycki', nf(vals.brzycki, 1) + ' kg'));
        out.push(kv('Lombardi', nf(vals.lombardi, 1) + ' kg'));
        out.push(kv("O'Conner", nf(vals.oconner, 1) + ' kg'));
        out.push(kv('Wathen', nf(vals.wathen, 1) + ' kg'));
      }
      out.push(kv('Estimated 1RM', nf(one, 1) + ' kg (' + nf(one * 2.20462, 1) + ' lb)'));
      out.push(kv('Formula used', formula));
      if (bw > 0) out.push(kv('Relative to body weight', nf(safeDiv(one, bw, 0), 2) + ' x'));
      out.push(kv('Reps at 1RM', '1 (estimate, not a tested max)'));
      out.push('');
      out.push(sub('Load chart'));
      out.push(row(['% 1RM', 'kg', 'lb', 'Reps'], [7, 8, 8, -6]));
      [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50].forEach((p) => {
        const reps = p >= 100 ? '1' : p >= 95 ? '2' : p >= 90 ? '3-4' : p >= 85 ? '5-6' : p >= 80 ? '7-8' : p >= 75 ? '9-10' : p >= 70 ? '11-12' : p >= 65 ? '13-15' : p >= 60 ? '16-18' : p >= 55 ? '19-21' : '22-25';
        out.push(row([p + '%', nf(one * p / 100, 1), nf(one * p / 100 * 2.20462, 1), reps], [7, 8, 8, -6]));
      });
      out.push('');
      out.push('Higher rep sets drift further from the true 1RM, and the formulas disagree most');
      out.push('above 10 reps. Treat the estimate as a training guide and test a true max only');
      out.push('with spotters, safeties and a proper warm-up.');
      return out.join('\n');
    }
  });

  add({
    id: 'pace-zone-calculator',
    name: 'Pace Zone Calculator',
    group: 'Fitness Calculators',
    desc: 'Turn a recent 5K time into easy, tempo, threshold and interval paces plus race predictions.',
    fields: [
      X('time', 'Recent 5K time (MM:SS)', '22:30'),
      S('unit', 'Show paces per', 'km', [['km', 'Kilometre'], ['mi', 'Mile']])
    ],
    run(v) {
      const secs = parseDur(v.time, 0);
      if (!secs || secs < 600 || secs > 7200) return 'Enter a 5K time as MM:SS between 10:00 and 120:00, for example 22:30.';
      const t = secs / 60;
      const pace5k = secs / 5;
      const unit = String(v.unit || 'km');
      const mul = unit === 'mi' ? 1.609344 : 1;
      const fmtPace = (s) => {
        const x = Math.max(0, s * mul);
        const mm = Math.floor(x / 60);
        const ss = Math.round(x % 60);
        return mm + ':' + pad2(ss === 60 ? 59 : ss);
      };
      const zones = [
        ['Recovery', 1.35, 1.45, 'very easy, can sing'],
        ['Easy / aerobic', 1.22, 1.32, 'conversational'],
        ['Long run', 1.18, 1.26, 'steady, relaxed'],
        ['Marathon', 1.11, 1.16, 'comfortably hard'],
        ['Tempo', 1.05, 1.09, 'controlled discomfort'],
        ['Threshold', 1.0, 1.03, 'hard, 20-40 min'],
        ['Interval (5K)', 0.95, 0.98, 'hard, 3-5 min reps'],
        ['Repetition', 0.88, 0.92, 'fast, 200-600 m']
      ];
      const out = [];
      out.push(head('Training pace zones'));
      out.push(kv('5K time', hms(secs)));
      out.push(kv('5K pace', fmtPace(pace5k) + ' /' + unit));
      out.push(kv('Speed', nf(safeDiv(5, t / 60, 0) * (unit === 'mi' ? 0.621371 : 1), 2) + ' ' + (unit === 'mi' ? 'mph' : 'km/h')));
      out.push('');
      out.push(row(['Zone', 'Pace /' + unit, 'Effort'], [-17, -17, -22]));
      zones.forEach((z) => {
        out.push(row([z[0], fmtPace(pace5k * z[1]) + '-' + fmtPace(pace5k * z[2]), z[3]], [-17, -17, -22]));
      });
      out.push('');
      out.push(sub('Race predictions (Riegel, exponent 1.06)'));
      out.push(row(['Distance', 'Predicted', 'Pace'], [-14, -10, -10]));
      [['10K', 10], ['Half marathon', 21.0975], ['Marathon', 42.195]].forEach((d) => {
        const p = secs * Math.pow(d[1] / 5, 1.06);
        out.push(row([d[0], hms(p), fmtPace(p / d[1])], [-14, -10, -10]));
      });
      out.push('');
      out.push('About 80% of weekly running should sit in the easy and long-run zones; the');
      out.push('remaining 20% covers tempo, threshold and intervals. Predictions assume');
      out.push('adequate mileage for the distance, which matters most for the marathon.');
      return out.join('\n');
    }
  });

  add({
    id: 'paced-breathing-meditation',
    name: 'Paced Breathing Meditation',
    group: 'Fitness Calculators',
    desc: 'Set a breathing rhythm for a session and see cycles, breath counts and a timed phase guide.',
    fields: [
      S('pattern', 'Pattern', 'box', [['box', 'Box 4-4-4-4'], ['478', '4-7-8 relaxing'], ['coherent', 'Coherent ~5.5 s in, 5.5 s out'], ['custom', 'Custom']]),
      F('minutes', 'Duration (minutes)', 10),
      F('inSec', 'Custom inhale (seconds)', 4),
      F('outSec', 'Custom exhale (seconds)', 6),
      F('holdSec', 'Custom hold after exhale (seconds)', 0)
    ],
    run(v) {
      const pattern = String(v.pattern || 'box');
      const mins = clamp(num(v.minutes, 10), 1, 90);
      let inh = clamp(num(v.inSec, 4), 1, 20);
      let outS = clamp(num(v.outSec, 6), 1, 30);
      let holdOut = clamp(num(v.holdSec, 0), 0, 20);
      let holdIn = 0;
      if (pattern === 'box') { inh = 4; outS = 4; holdIn = 4; holdOut = 4; }
      else if (pattern === '478') { inh = 4; holdIn = 7; outS = 8; holdOut = 0; }
      else if (pattern === 'coherent') { inh = 5.5; outS = 5.5; holdIn = 0; holdOut = 0; }
      const cycle = inh + holdIn + outS + holdOut;
      const cycles = Math.floor((mins * 60) / cycle);
      const totalIn = cycles * inh;
      const out = [];
      out.push(head('Paced breathing session'));
      out.push(kv('Pattern', pattern === 'custom' ? 'custom' : pattern));
      out.push(kv('Inhale', nf(inh, 1) + ' s'));
      if (holdIn) out.push(kv('Hold after inhale', nf(holdIn, 1) + ' s'));
      out.push(kv('Exhale', nf(outS, 1) + ' s'));
      if (holdOut) out.push(kv('Hold after exhale', nf(holdOut, 1) + ' s'));
      out.push(kv('Cycle length', nf(cycle, 1) + ' s'));
      out.push('');
      out.push(kv('Session', dur(mins)));
      out.push(kv('Full cycles', nf(cycles, 0)));
      out.push(kv('Breaths per minute', nf(safeDiv(60, cycle, 0), 2)));
      out.push(kv('Time inhaling', dur(totalIn / 60)));
      out.push(kv('Time exhaling', dur((cycles * outS) / 60)));
      out.push(kv('Ratio in:out', '1 : ' + nf(safeDiv(outS, inh, 1), 2)));
      out.push('');
      out.push(sub('Timed phase guide (first 3 cycles)'));
      out.push(row(['Clock', 'Phase', 'Seconds'], [-7, 16, -8]));
      let tc = 0;
      for (let c = 0; c < 3; c++) {
        out.push(row([clock(tc / 60), 'Inhale', nf(inh, 1)], [-7, 16, -8]));
        tc += inh;
        if (holdIn) { out.push(row([clock(tc / 60), 'Hold', nf(holdIn, 1)], [-7, 16, -8])); tc += holdIn; }
        out.push(row([clock(tc / 60), 'Exhale', nf(outS, 1)], [-7, 16, -8]));
        tc += outS;
        if (holdOut) { out.push(row([clock(tc / 60), 'Hold empty', nf(holdOut, 1)], [-7, 16, -8])); tc += holdOut; }
      }
      out.push('');
      out.push('Breathe through the nose and keep the exhale smooth rather than forced. If you');
      out.push('feel light-headed, stop the holds and return to natural breathing. Long exhales');
      out.push('tend to feel calming; strong holds are not for everyone, especially in pregnancy');
      out.push('or with heart or lung conditions.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'protein-intake-calculator',
    name: 'Protein Intake Calculator',
    group: 'Fitness Calculators',
    desc: 'Set a daily protein target in grams from body weight, training load and goal, split per meal.',
    fields: [
      F('weight', 'Body weight (kg)', 74),
      S('activity', 'Training load', 'moderate', [['sedentary', 'Sedentary'], ['light', 'Light (1-2 sessions)'], ['moderate', 'Moderate (3-4 sessions)'], ['high', 'High (5-6 sessions)'], ['athlete', 'Athlete / two sessions a day']]),
      S('goal', 'Goal', 'maintain', [['lose', 'Lose fat'], ['maintain', 'Maintain'], ['gain', 'Build muscle']]),
      F('meals', 'Meals per day', 4)
    ],
    run(v) {
      const wt = clamp(num(v.weight, 74), 30, 220);
      const act = String(v.activity || 'moderate');
      const goal = String(v.goal || 'maintain');
      const meals = clamp(Math.round(num(v.meals, 4)), 1, 8);
      const base = act === 'sedentary' ? 1.0 : act === 'light' ? 1.2 : act === 'moderate' ? 1.45 : act === 'high' ? 1.7 : 1.9;
      const gAdj = goal === 'lose' ? 0.15 : goal === 'gain' ? 0.1 : 0;
      const lo = wt * (base + gAdj);
      const hi = wt * (base + gAdj + 0.25);
      const mid = (lo + hi) / 2;
      const out = [];
      out.push(head('Daily protein target'));
      out.push(kv('Body weight', nf(wt, 1) + ' kg'));
      out.push(kv('Training load', act));
      out.push(kv('Goal', goal));
      out.push('');
      out.push(kv('Protein target', nf(lo, 0) + ' - ' + nf(hi, 0) + ' g per day'));
      out.push(kv('Mid-point', nf(mid, 0) + ' g per day'));
      out.push(kv('Per kilo body weight', nf(lo / wt, 2) + ' - ' + nf(hi / wt, 2) + ' g/kg'));
      out.push(kv('Per meal (' + meals + ' meals)', nf(lo / meals, 0) + ' - ' + nf(hi / meals, 0) + ' g'));
      out.push(kv('Calories from protein', nf(mid * 4, 0) + ' kcal'));
      out.push('');
      out.push(sub('Food equivalents for the mid-point (' + nf(mid, 0) + ' g)'));
      out.push(row(['Food', 'Portion', 'Protein', 'Portions needed'], [-22, -12, -8, -10]));
      [['Chicken breast', '150 g cooked', 46], ['Greek yoghurt', '200 g', 20], ['Eggs', '2 large', 12], ['Lentils', '200 g cooked', 18], ['Whey shake', '1 scoop', 25], ['Paneer', '100 g', 18]]
        .forEach((food) => out.push(row([food[0], food[1], food[2] + ' g', nf(mid / food[2], 1)], [-22, -12, -8, -10])));
      out.push('');
      out.push('Aim for 20-40 g of protein per meal and spread it across the day, which suits');
      out.push('muscle protein synthesis better than one large serving. Higher targets help');
      out.push('during a calorie deficit. Anyone with kidney disease should follow medical advice');
      out.push('rather than this estimate.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'race-time-predictor',
    name: 'Race Time Predictor',
    group: 'Fitness Calculators',
    desc: 'Predict a race time at a new distance from a recent performance using the Riegel formula.',
    fields: [
      X('time', 'Recent race time (HH:MM:SS or MM:SS)', '22:30'),
      F('fromKm', 'Recent race distance (km)', 5),
      F('toKm', 'Target distance (km)', 21.0975),
      S('exponent', 'Fatigue exponent', '1.06', [['1.06', '1.06 standard'], ['1.07', '1.07 conservative'], ['1.08', '1.08 very conservative'], ['1.05', '1.05 optimistic']])
    ],
    run(v) {
      const parts = String(v.time == null ? '' : v.time).trim().split(':').map(Number);
      let secs = 0;
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 60 + parts[1];
      else if (parts.length === 1 && Number.isFinite(parts[0])) secs = parts[0] * 60;
      if (!secs || secs < 60) return 'Enter the recent race time as HH:MM:SS or MM:SS, for example 22:30 or 1:45:00.';
      const d1 = clamp(num(v.fromKm, 5), 0.4, 200);
      const d2 = clamp(num(v.toKm, 21.0975), 0.4, 200);
      const exp = clamp(num(v.exponent, 1.06), 1.0, 1.15);
      if (Math.abs(d2 - d1) < 0.01) return 'Enter a target distance that differs from the recent race distance.';
      const t2 = secs * Math.pow(d2 / d1, exp);
      const fmtT = (s) => {
        const x = Math.max(0, Math.round(s));
        const h = Math.floor(x / 3600);
        const m = Math.floor((x % 3600) / 60);
        const ss = x % 60;
        return (h ? h + ':' + pad2(m) : String(m)) + ':' + pad2(ss);
      };
      const p1 = secs / d1;
      const p2 = t2 / d2;
      const out = [];
      out.push(head('Race time prediction'));
      out.push(kv('Recent performance', fmtT(secs) + ' over ' + nf(d1, 2) + ' km'));
      out.push(kv('Recent pace', fmtT(p1) + ' /km (' + fmtT(p1 * 1.609344) + ' /mi)'));
      out.push(kv('Target distance', nf(d2, 2) + ' km'));
      out.push(kv('Fatigue exponent', nf(exp, 2)));
      out.push('');
      out.push(kv('Predicted time', fmtT(t2)));
      out.push(kv('Required pace', fmtT(p2) + ' /km (' + fmtT(p2 * 1.609344) + ' /mi)'));
      out.push(kv('Average speed', nf(d2 / (t2 / 3600), 2) + ' km/h'));
      out.push(kv('Slowdown vs recent pace', nf((p2 / p1 - 1) * 100, 1) + '% per km'));
      out.push('');
      out.push(sub('Sensitivity to the exponent'));
      out.push(row(['Exponent', 'Predicted', 'Pace /km'], [-9, -12, -10]));
      [1.04, 1.06, 1.08, 1.1].forEach((e) => {
        const tt = secs * Math.pow(d2 / d1, e);
        out.push(row([nf(e, 2), fmtT(tt), fmtT(tt / d2)], [-9, -12, -10]));
      });
      out.push('');
      out.push('Riegel: t2 = t1 x (d2 / d1)^1.06. It works best when the distances are within');
      out.push('about a factor of four and you have trained for the target distance. Marathon');
      out.push('predictions from a 5K usually flatter you unless the long runs are in place.');
      return out.join('\n');
    }
  });

  add({
    id: 'rowing-pace-calculator',
    name: 'Rowing Pace Calculator',
    group: 'Fitness Calculators',
    desc: 'Convert an erg or on-water time into 500 m splits, watts, stroke rate and predicted times.',
    fields: [
      F('distance', 'Distance (metres)', 2000),
      X('time', 'Time (MM:SS or H:MM:SS)', '7:30'),
      F('rate', 'Stroke rate (spm)', 26),
      F('weight', 'Body weight (kg)', 78)
    ],
    run(v) {
      const parts = String(v.time == null ? '' : v.time).trim().split(':').map(Number);
      let secs = 0;
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 60 + parts[1];
      else if (parts.length === 1 && Number.isFinite(parts[0])) secs = parts[0] * 60;
      if (!secs || secs < 30) return 'Enter the rowing time as MM:SS, for example 7:30 for a 2K.';
      const dist = clamp(num(v.distance, 2000), 250, 100000);
      const rate = clamp(num(v.rate, 26), 10, 60);
      const wt = clamp(num(v.weight, 78), 30, 200);
      const pace = secs / (dist / 500);
      const watts = 2.8 * Math.pow(500 / pace, 3);
      const cals = watts * (secs / 60) * 0.06;
      const fmtP = (s) => {
        const x = Math.max(0, Math.round(s));
        return Math.floor(x / 60) + ':' + pad2(x % 60);
      };
      const out = [];
      out.push(head('Rowing pace'));
      out.push(kv('Distance', nf(dist, 0) + ' m'));
      out.push(kv('Time', fmtP(secs)));
      out.push(kv('Split per 500 m', fmtP(pace)));
      out.push(kv('Split per 1000 m', fmtP(pace * 2)));
      out.push(kv('Average speed', nf(dist / secs, 2) + ' m/s (' + nf((dist / secs) * 3.6, 2) + ' km/h)'));
      out.push('');
      out.push(kv('Power output', nf(watts, 0) + ' W'));
      out.push(kv('Power per kg', nf(safeDiv(watts, wt, 0), 2) + ' W/kg'));
      out.push(kv('Meters per stroke', nf(safeDiv(dist, rate * (secs / 60), 0), 2) + ' m'));
      out.push(kv('Approx energy', nf(cals, 0) + ' kcal (rough, 0.06 kcal per watt-minute)'));
      out.push('');
      out.push(sub('Split plan for the same average'));
      out.push(row(['Segment', 'Target split', 'Notes'], [-12, -12, 26]));
      out.push(row(['First 500 m', fmtP(pace - 1), 'settle, do not sprint'], [-12, -12, 26]));
      out.push(row(['Middle', fmtP(pace + 1), 'hold rhythm and length'], [-12, -12, 26]));
      out.push(row(['Last 500 m', fmtP(pace - 3), 'lift the rate, keep the drive'], [-12, -12, 26]));
      out.push('');
      out.push(sub('Equivalent 2K and 5K times'));
      out.push(kv('If this were 2K pace', fmtP(pace) + ' /500 m = ' + fmtP(pace * 4)));
      out.push(kv('If this were 5K pace', fmtP(pace) + ' /500 m = ' + fmtP(pace * 10)));
      out.push('');
      out.push('Watts use the Concept2 relationship: watts = 2.8 x (500 / split in seconds)^3.');
      out.push('A faster split costs power roughly with the cube of the speed, which is why');
      out.push('small pace gains feel so hard.');
      return out.join('\n');
    }
  });

  add({
    id: 'running-age-grading-calculator',
    name: 'Running Age-Grading Calculator',
    group: 'Fitness Calculators',
    desc: 'Compare a race time with the world-class standard for your age and sex as a percentage score.',
    fields: [
      S('distance', 'Distance', '5k', [['5k', '5 km'], ['10k', '10 km'], ['half', 'Half marathon'], ['marathon', 'Marathon']]),
      X('time', 'Your time (HH:MM:SS or MM:SS)', '22:30'),
      F('age', 'Age (years)', 42),
      S('sex', 'Sex', 'male', SEX)
    ],
    run(v) {
      const dist = String(v.distance || '5k');
      const km = dist === '10k' ? 10 : dist === 'half' ? 21.0975 : dist === 'marathon' ? 42.195 : 5;
      const standard = dist === '10k' ? 26.4 * 60 : dist === 'half' ? 58 * 60 : dist === 'marathon' ? 121.5 * 60 : 12.85 * 60;
      const parts = String(v.time == null ? '' : v.time).trim().split(':').map(Number);
      let secs = 0;
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 60 + parts[1];
      else if (parts.length === 1 && Number.isFinite(parts[0])) secs = parts[0] * 60;
      if (!secs || secs < 60) return 'Enter your race time as HH:MM:SS or MM:SS, for example 22:30.';
      const age = clamp(Math.round(num(v.age, 42)), 5, 95);
      const sex = String(v.sex || 'male');
      const distK = clamp(km, 5, 42.195);
      const shape = 1 - (distK - 5) * 0.006;
      const yearly = 0.0072 * shape * (sex === 'female' ? 0.92 : 1);
      const over = Math.max(0, age - 25);
      let factor = 1 - yearly * over;
      if (age < 25) factor = 1 - Math.max(0, 25 - age) * 0.002;
      factor = clamp(factor, 0.3, 1.02);
      const graded = (standard / (secs * factor)) * 100;
      const agePerf = secs * factor;
      const gradeLevel = (g) => (g >= 90 ? 'world class' : g >= 80 ? 'national class' : g >= 70 ? 'regional class' : g >= 60 ? 'local class' : g >= 50 ? 'recreational' : 'developing');
      const level = gradeLevel(graded);
      const fmtT = (s) => {
        const x = Math.max(0, Math.round(s));
        const h = Math.floor(x / 3600);
        const m = Math.floor((x % 3600) / 60);
        return (h ? h + ':' + pad2(m) : String(m)) + ':' + pad2(x % 60);
      };
      const out = [];
      out.push(head('Age-graded performance'));
      out.push(kv('Distance', nf(km, 2) + ' km'));
      out.push(kv('Your time', fmtT(secs) + '  (' + fmtT(secs / km) + ' /km)'));
      out.push(kv('Age / sex', age + ' / ' + sex));
      out.push('');
      out.push(kv('Age factor', nf(factor, 3)));
      out.push(kv('Age-graded time', fmtT(agePerf)));
      out.push(kv('Age-graded score', nf(graded, 1) + '%'));
      out.push(kv('Level', level));
      out.push(kv('Scale', bar(clamp(graded / 100, 0, 1), 22)));
      out.push('');
      out.push(sub('Scores at other times'));
      out.push(row(['Time', 'Score', 'Level'], [-10, 7, -18]));
      [0.85, 0.92, 1, 1.1, 1.25].forEach((m) => {
        const tt = secs * m;
        const g = (standard / (tt * factor)) * 100;
        out.push(row([fmtT(tt), nf(g, 1) + '%', gradeLevel(g)], [-10, 7, -18]));
      });
      out.push('');
      out.push('The score is world-standard time for your age and sex divided by your time.');
      out.push('Bands: 90%+ world class, 80%+ national, 70%+ regional, 60%+ local, 50%+');
      out.push('recreational. The age factors here are a smooth approximation of published');
      out.push('age-grading tables, so treat small differences as noise.');
      return out.join('\n');
    }
  });

  add({
    id: 'ski-size-calculator',
    name: 'Ski Size Calculator',
    group: 'Fitness Calculators',
    desc: 'Pick a ski length range from height, weight, ability and terrain, with width and binding notes.',
    fields: [
      F('height', 'Height (cm)', 175),
      F('weight', 'Weight (kg)', 75),
      S('ability', 'Ability', 'intermediate', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['expert', 'Expert']]),
      S('style', 'Terrain', 'allmtn', [['piste', 'Piste / carving'], ['allmtn', 'All-mountain'], ['powder', 'Powder / freeride'], ['touring', 'Touring']])
    ],
    run(v) {
      const h = clamp(num(v.height, 175), 120, 215);
      const wt = clamp(num(v.weight, 75), 30, 160);
      const ab = String(v.ability || 'intermediate');
      const st = String(v.style || 'allmtn');
      const abAdj = ab === 'beginner' ? -12 : ab === 'advanced' ? 4 : ab === 'expert' ? 8 : 0;
      const wAdj = clamp((wt - 75) * 0.35, -10, 12);
      const stAdj = st === 'piste' ? -4 : st === 'powder' ? 8 : st === 'touring' ? -2 : 0;
      const base = h - 10 + abAdj + wAdj + stAdj;
      const lo = Math.round((base - 5) / 5) * 5;
      const hi = Math.round((base + 5) / 5) * 5;
      const waist = st === 'piste' ? 70 : st === 'powder' ? 105 : st === 'touring' ? 88 : 90;
      const radius = st === 'piste' ? 13 : st === 'powder' ? 20 : 17;
      const out = [];
      out.push(head('Ski length guide'));
      out.push(kv('Height / weight', nf(h, 0) + ' cm / ' + nf(wt, 0) + ' kg'));
      const stName = { piste: 'Piste / carving', allmtn: 'All-mountain', powder: 'Powder / freeride', touring: 'Touring' };
      const abName = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', expert: 'Expert' };
      out.push(kv('Ability / terrain', (abName[ab] || ab) + ' / ' + (stName[st] || st)));
      out.push(kv('Suggested length', lo + ' - ' + hi + ' cm'));
      out.push(kv('Sweet spot', Math.round(base / 5) * 5 + ' cm'));
      out.push(kv('Length vs height', nf((base / h) * 100, 0) + '% of height'));
      out.push('');
      out.push(sub('Shape guide'));
      out.push(kv('Waist width', waist + ' mm (typical for ' + st + ')'));
      out.push(kv('Turn radius', nf(radius, 0) + ' m'));
      out.push(kv('Rocker', st === 'piste' ? 'minimal, camber underfoot' : st === 'powder' ? 'rocker tip and tail' : 'tip rocker with camber'));
      out.push(kv('Binding DIN start', nf(clamp(wt * 0.06, 3, 9), 1) + ' (get a shop to set and test)'));
      out.push('');
      out.push('Shorter skis turn easily and suit beginners, tight trees and park; longer skis');
      out.push('float better and hold at speed. Weight shifts length more than height above');
      out.push('about 90 kg. Get bindings mounted and release-tested by a qualified technician.');
      return out.join('\n');
    }
  });

  add({
    id: 'snowboard-size-calculator',
    name: 'Snowboard Size Calculator',
    group: 'Fitness Calculators',
    desc: 'Get a snowboard length and width from weight, height, boot size and the riding you do.',
    fields: [
      F('weight', 'Weight (kg)', 75),
      F('height', 'Height (cm)', 175),
      F('boot', 'Boot size (US men)', 10),
      S('ability', 'Ability', 'intermediate', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']]),
      S('terrain', 'Terrain', 'allmtn', [['piste', 'Groomers / carving'], ['allmtn', 'All-mountain'], ['park', 'Park / freestyle'], ['powder', 'Powder']])
    ],
    run(v) {
      const wt = clamp(num(v.weight, 75), 30, 160);
      const h = clamp(num(v.height, 175), 120, 215);
      const boot = clamp(num(v.boot, 10), 4, 16);
      const ab = String(v.ability || 'intermediate');
      const ter = String(v.terrain || 'allmtn');
      const abAdj = ab === 'beginner' ? -4 : ab === 'advanced' ? 3 : 0;
      const terAdj = ter === 'park' ? -4 : ter === 'powder' ? 5 : ter === 'piste' ? -1 : 0;
      const base = 140 + (wt - 60) * 0.8 + (h - 170) * 0.15 + abAdj + terAdj;
      const lo = Math.round((base - 3) / 2) * 2;
      const hi = Math.round((base + 3) / 2) * 2;
      const wide = boot >= 10.5 || ter === 'powder';
      const minWaist = boot >= 11.5 ? 265 : boot >= 10.5 ? 258 : 250;
      const out = [];
      out.push(head('Snowboard size guide'));
      out.push(kv('Weight / height', nf(wt, 0) + ' kg / ' + nf(h, 0) + ' cm'));
      out.push(kv('Boot size (US men)', nf(boot, 1)));
      const terName = { piste: 'Groomers / carving', allmtn: 'All-mountain', park: 'Park / freestyle', powder: 'Powder' };
      const abName2 = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
      out.push(kv('Ability / terrain', (abName2[ab] || ab) + ' / ' + (terName[ter] || ter)));
      out.push('');
      out.push(kv('Suggested length', lo + ' - ' + hi + ' cm'));
      out.push(kv('Sweet spot', Math.round(base) + ' cm'));
      out.push(kv('Width', wide ? 'Wide (waist 258-270 mm)' : 'Regular (waist 246-256 mm)'));
      out.push(kv('Minimum waist width', minWaist + ' mm for your boots'));
      out.push(kv('Stance width start', nf(clamp(h * 0.29, 46, 62), 0) + ' cm, roughly shoulder width'));
      out.push(kv('Stance angles', ter === 'park' ? 'duck, +12 / -9' : 'forward, +15 / 0 to -3'));
      out.push('');
      out.push(sub('Rider profile'));
      out.push(kv('Camber profile', ter === 'park' ? 'true twin, rocker between feet' : ter === 'powder' ? 'tapered, rocker nose' : 'hybrid camber'));
      out.push(kv('Flex (1 soft - 10 stiff)', ter === 'park' ? '3-5' : ab === 'beginner' ? '3-4' : ter === 'powder' ? '5-7' : '5-6'));
      out.push(kv('Boot overhang limit', 'about 2 cm each side'));
      out.push('');
      out.push('Weight matters more than height for float and stability. Boot size drives width:');
      out.push('large boots on a narrow board cause toe and heel drag on carves. Demo a size');
      out.push('either side before buying if you can.');
      return out.join('\n');
    }
  });

  add({
    id: 'steps-to-distance-calculator',
    name: 'Steps to Distance Calculator',
    group: 'Fitness Calculators',
    desc: 'Convert a step count into distance, time and energy using your height and walking pace.',
    fields: [
      F('steps', 'Steps', 10000),
      F('height', 'Height (cm)', 172),
      S('sex', 'Sex', 'male', SEX),
      S('pace', 'Pace', 'brisk', [['slow', 'Slow stroll (2.5 km/h)'], ['normal', 'Normal walk (4.5 km/h)'], ['brisk', 'Brisk walk (5.5 km/h)'], ['run', 'Run (9 km/h)']]),
      F('weight', 'Body weight (kg)', 74)
    ],
    run(v) {
      const steps = clamp(Math.round(num(v.steps, 10000)), 1, 200000);
      const h = clamp(num(v.height, 172), 120, 220);
      const sex = String(v.sex || 'male');
      const pace = String(v.pace || 'brisk');
      const wt = clamp(num(v.weight, 74), 30, 220);
      const speed = pace === 'slow' ? 2.5 : pace === 'normal' ? 4.5 : pace === 'run' ? 9 : 5.5;
      const stride = h * (sex === 'male' ? 0.415 : 0.413) * (pace === 'run' ? 1.25 : pace === 'slow' ? 0.92 : 1);
      const km = (steps * stride) / 100000;
      const mins = (km / speed) * 60;
      const met = pace === 'slow' ? 2.5 : pace === 'normal' ? 3.5 : pace === 'run' ? 9 : 4.3;
      const kcal = met * 3.5 * wt / 200 * mins;
      const out = [];
      out.push(head('Steps to distance'));
      out.push(kv('Steps', fmt(steps, 0)));
      out.push(kv('Stride length', nf(stride, 1) + ' cm'));
      out.push(kv('Pace', nf(speed, 1) + ' km/h (' + nf(speed * 0.621371, 1) + ' mph)'));
      out.push('');
      out.push(kv('Distance', nf(km, 2) + ' km'));
      out.push(kv('Distance in miles', nf(km * 0.621371, 2) + ' mi'));
      out.push(kv('Steps per km', fmt(Math.round(100000 / stride), 0)));
      out.push(kv('Time walking', dur(mins)));
      out.push(kv('Energy used', nf(kcal, 0) + ' kcal'));
      out.push('');
      out.push(sub('Common step targets'));
      out.push(row(['Steps', 'Distance', 'Time'], [8, -12, -10]));
      [5000, 8000, 10000, 12500, 15000].forEach((s) => {
        const k = (s * stride) / 100000;
        out.push(row([fmt(s, 0), nf(k, 2) + ' km', dur((k / speed) * 60)], [8, -12, -10]));
      });
      out.push('');
      out.push('Stride length is estimated as height x 0.415 (men) or x 0.413 (women);');
      out.push('measuring ten natural steps and dividing gives a better figure. Phone and watch');
      out.push('step counts also differ by a few per cent between devices.');
      return out.join('\n');
    }
  });

  add({
    id: 'strength-standards-calculator',
    name: 'Strength Standards Calculator',
    group: 'Fitness Calculators',
    desc: 'Rank a lift against bodyweight-relative standards from untrained through elite.',
    fields: [
      S('sex', 'Sex', 'male', SEX),
      F('bw', 'Body weight (kg)', 80),
      S('lift', 'Lift', 'bench', [['bench', 'Bench press'], ['squat', 'Back squat'], ['deadlift', 'Deadlift'], ['ohp', 'Overhead press'], ['row', 'Barbell row']]),
      F('oneRM', '1RM lifted (kg)', 90)
    ],
    run(v) {
      const sex = String(v.sex || 'male');
      const bw = clamp(num(v.bw, 80), 30, 250);
      const lift = String(v.lift || 'bench');
      const one = clamp(num(v.oneRM, 90), 5, 500);
      const liftName = { bench: 'Bench press', squat: 'Back squat', deadlift: 'Deadlift', ohp: 'Overhead press', row: 'Barbell row' };
      const maleBase = { bench: 0.55, squat: 0.75, deadlift: 1.0, ohp: 0.35, row: 0.5 };
      const femaleBase = { bench: 0.35, squat: 0.55, deadlift: 0.75, ohp: 0.22, row: 0.32 };
      const base = (sex === 'female' ? femaleBase : maleBase)[lift] || maleBase.bench;
      const steps = [1, 1.35, 1.75, 2.2, 2.7];
      const names = ['Untrained', 'Novice', 'Intermediate', 'Advanced', 'Elite'];
      const ratio = safeDiv(one, bw, 0);
      let idx = 0;
      for (let i = 0; i < steps.length; i++) if (ratio >= base * steps[i]) idx = i;
      const thresholds = steps.map((s) => base * s * bw);
      const out = [];
      out.push(head('Strength standard'));
      out.push(kv('Lift', liftName[lift] || lift));
      out.push(kv('Body weight', nf(bw, 1) + ' kg (' + nf(bw * 2.20462, 1) + ' lb)'));
      out.push(kv('1RM', nf(one, 1) + ' kg (' + nf(one * 2.20462, 1) + ' lb)'));
      out.push(kv('Ratio', nf(ratio, 2) + ' x body weight'));
      out.push('');
      out.push(kv('Level', names[idx]));
      out.push(kv('Scale', bar(clamp(ratio / (base * steps[4]), 0, 1), 22)));
      out.push('');
      out.push(sub('Level targets in kg for your body weight'));
      out.push(row(['Level', 'Ratio', 'Weight', 'Reached'], [-13, -8, -9, -8]));
      names.forEach((nm, i) => {
        out.push(row([nm, nf(base * steps[i], 2) + ' x', nf(thresholds[i], 1), one >= thresholds[i] ? 'yes' : 'no'], [-13, -8, -9, -8]));
      });
      const next = idx + 1 < names.length ? idx + 1 : idx;
      out.push(kv('Next level', names[next] + ' at ' + nf(thresholds[next], 1) + ' kg'));
      out.push(kv('Gap to next level', nf(Math.max(0, thresholds[next] - one), 1) + ' kg'));
      out.push('');
      out.push('Ratios are a rough blend of common strength-standard charts and assume a');
      out.push('full-range rep with reasonable technique, not a bounce or a partial. Age,');
      out.push('limb length and training age all move the practical target.');
      return out.join('\n');
    }
  });

  add({
    id: 'surfboard-volume-calculator',
    name: 'Surfboard Volume Calculator',
    group: 'Fitness Calculators',
    desc: 'Estimate board volume in litres from rider weight, ability and wave type, with length guidance.',
    fields: [
      F('weight', 'Rider weight (kg)', 75),
      S('ability', 'Ability', 'intermediate', [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['expert', 'Expert']]),
      S('wave', 'Wave type', 'mushy', [['mushy', 'Small / mushy'], ['average', 'Average beach break'], ['good', 'Good, punchy'], ['big', 'Big / steep']]),
      S('board', 'Board type', 'shortboard', [['softtop', 'Soft-top / foamie'], ['longboard', 'Longboard'], ['funboard', 'Funboard / mid-length'], ['shortboard', 'Shortboard'], ['fish', 'Fish / groveler']])
    ],
    run(v) {
      const wt = clamp(num(v.weight, 75), 25, 150);
      const ab = String(v.ability || 'intermediate');
      const wave = String(v.wave || 'mushy');
      const board = String(v.board || 'shortboard');
      const abF = ab === 'beginner' ? 0.62 : ab === 'advanced' ? 0.40 : ab === 'expert' ? 0.34 : 0.48;
      const waveF = wave === 'mushy' ? 1.12 : wave === 'good' ? 0.95 : wave === 'big' ? 0.9 : 1;
      const boardF = board === 'softtop' ? 1.2 : board === 'longboard' ? 1.35 : board === 'funboard' ? 1.12 : board === 'fish' ? 1.02 : 1;
      const litres = wt * abF * waveF * boardF;
      const lo = Math.round(litres * 0.9);
      const hi = Math.round(litres * 1.12);
      const length = board === 'longboard' ? 8.6 * 12 : board === 'funboard' ? 7.2 * 12 : board === 'softtop' ? 7.6 * 12 : board === 'fish' ? 5.8 * 12 : 5.9 * 12;
      const lengthAdj = ab === 'beginner' ? 6 : ab === 'advanced' ? -2 : ab === 'expert' ? -4 : 0;
      const out = [];
      out.push(head('Surfboard volume'));
      out.push(kv('Rider weight', nf(wt, 1) + ' kg (' + nf(wt * 2.20462, 0) + ' lb)'));
      out.push(kv('Ability / wave', ab + ' / ' + wave));
      out.push(kv('Board type', board));
      out.push('');
      out.push(kv('Recommended volume', Math.round(litres) + ' L'));
      out.push(kv('Sensible range', lo + ' - ' + hi + ' L'));
      out.push(kv('Volume per kg', nf(safeDiv(litres, wt, 0), 2) + ' L/kg'));
      out.push('');
      out.push(sub('Dimensions to look at'));
      const totalIn = Math.max(48, Math.round(length + lengthAdj));
      out.push(kv('Length', Math.floor(totalIn / 12) + "'" + (totalIn % 12) + '"  (' + totalIn + ' in, ' + nf(totalIn / 12, 1) + ' ft)'));
      out.push(kv('Width', nf(board === 'longboard' ? 22.5 : board === 'softtop' ? 22 : 20.5, 1) + '"'));
      out.push(kv('Thickness', nf(board === 'longboard' ? 3 : 2.5, 1) + '"'));
      out.push(kv('Fins', board === 'fish' ? 'twin or quad' : board === 'longboard' ? 'single + side bites' : 'thruster'));
      out.push('');
      out.push(sub('Volume by ability for your weight'));
      [['Beginner', 0.62], ['Intermediate', 0.48], ['Advanced', 0.40], ['Expert', 0.34]].forEach((r) => {
        out.push(kv(r[0], nf(wt * r[1] * waveF * boardF, 0) + ' L'));
      });
      out.push('');
      out.push('Volume is the single most useful number for float, but shape matters: the same');
      out.push('litres in a longer, wider board paddles and catches waves more easily. Demo');
      out.push('before buying and adjust for cold water, wetsuit weight and fitness.');
      return out.join('\n');
    }
  });

  add({
    id: 'swimming-pace-calculator',
    name: 'Swimming Pace Calculator',
    group: 'Fitness Calculators',
    desc: 'Turn a swim time into pace per 100, per length splits and an equivalent open-water effort.',
    fields: [
      F('distance', 'Distance (metres)', 1500),
      X('time', 'Time (MM:SS or H:MM:SS)', '28:00'),
      S('pool', 'Pool length', '25', [['25', '25 m'], ['50', '50 m']]),
      S('stroke', 'Stroke', 'free', [['free', 'Freestyle'], ['back', 'Backstroke'], ['breast', 'Breaststroke'], ['fly', 'Butterfly'], ['im', 'Individual medley']])
    ],
    run(v) {
      const parts = String(v.time == null ? '' : v.time).trim().split(':').map(Number);
      let secs = 0;
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) secs = parts[0] * 60 + parts[1];
      else if (parts.length === 1 && Number.isFinite(parts[0])) secs = parts[0] * 60;
      if (!secs || secs < 20) return 'Enter the swim time as MM:SS, for example 28:00 for 1500 m.';
      const dist = clamp(num(v.distance, 1500), 25, 25000);
      const pool = clamp(num(v.pool, 25), 25, 50);
      const stroke = String(v.stroke || 'free');
      const pace100 = (secs / dist) * 100;
      const lengths = dist / pool;
      const perLength = secs / Math.max(1, lengths);
      const fmtT = (s) => {
        const x = Math.max(0, Math.round(s));
        return Math.floor(x / 60) + ':' + pad2(x % 60);
      };
      const out = [];
      out.push(head('Swim pace'));
      out.push(kv('Distance', nf(dist, 0) + ' m'));
      out.push(kv('Time', fmtT(secs)));
      const strokeName = { free: 'Freestyle', back: 'Backstroke', breast: 'Breaststroke', fly: 'Butterfly', im: 'Individual medley' };
      out.push(kv('Stroke', strokeName[stroke] || stroke));
      out.push(kv('Pool', pool + ' m, ' + nf(lengths, 0) + ' lengths'));
      out.push('');
      out.push(kv('Pace per 100 m', fmtT(pace100)));
      out.push(kv('Pace per 100 yd', fmtT(pace100 * 0.9144)));
      out.push(kv('Time per length', fmtT(perLength)));
      out.push(kv('Speed', nf(safeDiv(dist, secs, 0), 2) + ' m/s (' + nf(safeDiv(dist, secs, 0) * 3.6, 2) + ' km/h)'));
      out.push(kv('Pace per km', fmtT(pace100 * 10)));
      out.push('');
      out.push(sub('Split plan for an even swim'));
      out.push(row(['Segment', 'Target', 'Cumulative'], [-14, -10, -12]));
      [[0.25, 'first quarter'], [0.5, 'halfway'], [0.75, 'three quarters'], [1, 'finish']].forEach((s) => {
        out.push(row([s[1], fmtT(secs * s[0]), fmtT(secs * s[0])], [-14, -10, -12]));
      });
      out.push('');
      out.push(sub('Training paces (from this effort)'));
      out.push(kv('Easy / technique', fmtT(pace100 * 1.18) + ' /100 m'));
      out.push(kv('Endurance', fmtT(pace100 * 1.08) + ' /100 m'));
      out.push(kv('Threshold', fmtT(pace100 * 1.02) + ' /100 m'));
      out.push(kv('Race pace', fmtT(pace100) + ' /100 m'));
      out.push('');
      out.push('Swim pace does not convert straight to running or cycling: water density and');
      out.push('stroke efficiency dominate. Use the same pool length when comparing sessions,');
      out.push('because turns make a 25 m pool faster than a 50 m pool over the same distance.');
      return out.join('\n');
    }
  });

  add({
    id: 'swimming-swolf-calculator',
    name: 'Swimming SWOLF Calculator',
    group: 'Fitness Calculators',
    desc: 'Score SWOLF from length time plus stroke count and read what the number says about efficiency.',
    fields: [
      S('pool', 'Pool length', '25', [['25', '25 m'], ['50', '50 m']]),
      F('seconds', 'Time per length (seconds)', 23),
      F('strokes', 'Strokes per length', 17),
      F('lengths', 'Lengths in the set', 40)
    ],
    run(v) {
      const pool = clamp(num(v.pool, 25), 20, 50);
      const t = clamp(num(v.seconds, 23), 5, 180);
      const st = clamp(Math.round(num(v.strokes, 17)), 4, 60);
      const ll = clamp(Math.round(num(v.lengths, 40)), 1, 400);
      const swolf = t + st;
      const pace100 = (t * (100 / pool));
      const strokeRate = safeDiv(st, t, 0) * 60;
      const dps = safeDiv(pool, st, 0);
      const par = pool === 25 ? [45, 38, 32] : [90, 75, 62];
      const grade = swolf <= par[2] ? 'excellent' : swolf <= par[1] ? 'good' : swolf <= par[0] ? 'average' : 'needs work';
      const out = [];
      out.push(head('SWOLF score'));
      out.push(kv('Pool length', pool + ' m'));
      out.push(kv('Time per length', nf(t, 1) + ' s'));
      out.push(kv('Strokes per length', st));
      out.push(kv('SWOLF', nf(swolf, 0)));
      out.push(kv('Grade', grade));
      out.push(kv('Reference bands (avg/good/excellent)', par[0] + ' / ' + par[1] + ' / ' + par[2]));
      out.push('');
      out.push(sub('Efficiency detail'));
      out.push(kv('Pace per 100 m', Math.floor(pace100 / 60) + ':' + pad2(Math.round(pace100 % 60))));
      out.push(kv('Distance per stroke', nf(dps, 2) + ' m'));
      out.push(kv('Stroke rate', nf(strokeRate, 1) + ' strokes/min'));
      out.push(kv('Set volume', nf((ll * pool) / 1000, 2) + ' km in ' + dur((ll * t) / 60)));
      out.push(kv('Total strokes in set', nf(ll * st, 0)));
      out.push('');
      out.push(sub('What to change first'));
      if (swolf > par[0]) out.push(kv('Priority', 'distance per stroke: count strokes and aim for one fewer per length'));
      else if (st > 20) out.push(kv('Priority', 'stroke length: glide a little longer, keep the rate steady'));
      else out.push(kv('Priority', 'hold this score over longer sets before adding speed'));
      out.push(kv('Target next step', 'SWOLF ' + Math.max(10, Math.round(swolf - 2)) + ' at the same effort'));
      out.push('');
      out.push('SWOLF = time for one length (seconds) + strokes for that length, so lower is');
      out.push('better. Scores only compare within the same pool length: a 50 m SWOLF is');
      out.push('roughly double a 25 m SWOLF, not a better or worse swim.');
      return out.join('\n');
    }
  });

  add({
    id: 'target-heart-rate-calculator',
    name: 'Target Heart Rate Calculator',
    group: 'Fitness Calculators',
    desc: 'Set target heart rate ranges for fat burning, aerobic, threshold and interval work.',
    fields: [
      F('age', 'Age (years)', 38),
      F('resting', 'Resting heart rate (bpm)', 64),
      S('method', 'Method', 'karvonen', [['karvonen', 'Karvonen (heart rate reserve)'], ['percent', 'Percent of max HR']]),
      S('goal', 'Main goal', 'endurance', [['fat', 'Fat burning'], ['endurance', 'Aerobic endurance'], ['performance', 'Performance / intervals']])
    ],
    run(v) {
      const age = clamp(Math.round(num(v.age, 38)), 10, 95);
      const rest = clamp(num(v.resting, 64), 30, 120);
      const method = String(v.method || 'karvonen');
      const goal = String(v.goal || 'endurance');
      const mhr = 208 - 0.7 * age;
      const hrr = mhr - rest;
      const target = (lo, hi) => {
        if (method === 'percent') return Math.round(mhr * lo) + '-' + Math.round(mhr * hi) + ' bpm';
        return Math.round(rest + hrr * lo) + '-' + Math.round(rest + hrr * hi) + ' bpm';
      };
      const zones = [
        ['Warm-up / recovery', 0.5, 0.6, 'very light, nasal breathing'],
        ['Fat burn', 0.6, 0.7, 'comfortable, can chat'],
        ['Aerobic base', 0.7, 0.8, 'steady, full sentences'],
        ['Threshold', 0.8, 0.9, 'hard, short sentences'],
        ['VO2 max intervals', 0.9, 1.0, 'very hard, 2-5 min reps']
      ];
      const primary = goal === 'fat' ? [0.6, 0.7] : goal === 'performance' ? [0.8, 0.95] : [0.7, 0.8];
      const out = [];
      out.push(head('Target heart rate'));
      out.push(kv('Age', age + ' years'));
      out.push(kv('Estimated max HR', nf(mhr, 0) + ' bpm (Tanaka)'));
      out.push(kv('Resting HR', nf(rest, 0) + ' bpm'));
      out.push(kv('Heart rate reserve', nf(hrr, 0) + ' bpm'));
      out.push(kv('Method', method === 'percent' ? 'percent of max' : 'Karvonen'));
      out.push('');
      out.push(sub('Zones'));
      out.push(row(['Zone', '% HRR', 'Target', 'Feels like'], [-18, -7, -13, -30]));
      zones.forEach((z) => {
        out.push(row([z[0], Math.round(z[1] * 100) + '-' + Math.round(z[2] * 100), target(z[1], z[2]), z[3]], [-18, -7, -13, -30]));
      });
      out.push('');
      out.push(sub('For your goal'));
      out.push(kv('Primary target', target(primary[0], primary[1])));
      out.push(kv('Weekly split', goal === 'performance' ? '80% easy, 20% hard' : goal === 'fat' ? 'mostly zone 2, 150-300 min a week' : '70-80% zone 2, some tempo'));
      out.push(kv('Talk test', goal === 'fat' ? 'can hold a conversation easily' : goal === 'performance' ? 'only a few words at a time' : 'full sentences but breathing noticeably'));
      out.push('');
      out.push('Karvonen uses heart rate reserve, which tracks fitness changes better than a raw');
      out.push('percentage of max. Wrist sensors lag during intervals, so use a chest strap for');
      out.push('short hard reps. Beta blockers and some other medicines lower heart rate.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'tdee-calculator',
    name: 'TDEE Calculator',
    group: 'Fitness Calculators',
    desc: 'Total daily energy expenditure from Mifflin-St Jeor plus activity, with cut, maintain and bulk targets.',
    fields: [
      S('sex', 'Sex', 'male', SEX),
      F('age', 'Age (years)', 32),
      F('weight', 'Weight (kg)', 78),
      F('height', 'Height (cm)', 177),
      S('activity', 'Activity level', 'moderate', ACTIVITY),
      S('goal', 'Goal', 'maintain', [['cut', 'Lose fat'], ['maintain', 'Maintain'], ['bulk', 'Gain muscle']])
    ],
    run(v) {
      const sex = String(v.sex || 'male');
      const age = clamp(Math.round(num(v.age, 32)), 14, 95);
      const wt = clamp(num(v.weight, 78), 30, 250);
      const h = clamp(num(v.height, 177), 120, 220);
      const act = String(v.activity || 'moderate');
      const goal = String(v.goal || 'maintain');
      const bmr = 10 * wt + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161);
      const factor = activeFactor[act] || 1.55;
      const tdee = bmr * factor;
      const cut = tdee - Math.min(750, tdee * 0.2);
      const bulk = tdee + Math.min(500, tdee * 0.12);
      const target = goal === 'cut' ? cut : goal === 'bulk' ? bulk : tdee;
      const protein = Math.round(wt * (goal === 'cut' ? 2.2 : goal === 'bulk' ? 2.0 : 1.6));
      const fat = Math.round((target * 0.28) / 9);
      const carbs = Math.round((target - protein * 4 - fat * 9) / 4);
      const bmi = safeDiv(wt, Math.pow(h / 100, 2), 0);
      const out = [];
      out.push(head('Energy expenditure'));
      out.push(kv('BMR (Mifflin-St Jeor)', nf(bmr, 0) + ' kcal/day'));
      out.push(kv('Activity factor', 'x' + xfix(factor) + ' (' + act + ')'));
      out.push(kv('TDEE / maintenance', nf(tdee, 0) + ' kcal/day'));
      out.push(kv('Per week at maintenance', nf(tdee * 7, 0) + ' kcal'));
      out.push('');
      out.push(sub('Goals'));
      out.push(kv('Fat loss (-20%)', nf(cut, 0) + ' kcal  (' + nf((tdee - cut) * 7 / 7700, 2) + ' kg/week)'));
      out.push(kv('Maintain', nf(tdee, 0) + ' kcal'));
      out.push(kv('Muscle gain (+8-12%)', nf(bulk, 0) + ' kcal  (' + nf((bulk - tdee) * 7 / 7700, 2) + ' kg/week)'));
      out.push(kv('Your target', nf(target, 0) + ' kcal/day'));
      out.push('');
      out.push(sub('Macros for the target'));
      out.push(kv('Protein', protein + ' g (' + nf(protein / wt, 2) + ' g/kg, ' + nf(protein * 4, 0) + ' kcal)'));
      out.push(kv('Fat', fat + ' g (' + nf((fat * 9 / target) * 100, 0) + '%, ' + nf(fat * 9, 0) + ' kcal)'));
      out.push(kv('Carbs', Math.max(0, carbs) + ' g (' + nf((carbs * 4 / target) * 100, 0) + '%, ' + nf(carbs * 4, 0) + ' kcal)'));
      out.push('');
      out.push(kv('BMI for reference', nf(bmi, 1)));
      out.push(kv('Scale check', 'weigh mornings, compare weekly averages'));
      out.push('');
      out.push('Mifflin-St Jeor is usually within 10% of measured resting energy, and the');
      out.push('activity multiplier is the biggest source of error. Adjust intake after two');
      out.push('weeks of stable weight data rather than trusting the number on its own.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'triathlon-pace-calculator',
    name: 'Triathlon Pace Calculator',
    group: 'Fitness Calculators',
    desc: 'Combine swim, bike and run legs plus transitions into a total time with per-leg pace and share.',
    fields: [
      F('swimM', 'Swim distance (m)', 1500),
      X('swimT', 'Swim time (MM:SS)', '30:00'),
      F('bikeKm', 'Bike distance (km)', 40),
      X('bikeT', 'Bike time (H:MM:SS)', '1:12:00'),
      F('runKm', 'Run distance (km)', 10),
      X('runT', 'Run time (MM:SS)', '48:00'),
      F('t1', 'T1 transition (seconds)', 150),
      F('t2', 'T2 transition (seconds)', 90)
    ],
    run(v) {
      const toSec = (s) => {
        const p = String(s == null ? '' : s).trim().split(':').map(Number);
        if (p.length === 3 && p.every((n) => Number.isFinite(n))) return p[0] * 3600 + p[1] * 60 + p[2];
        if (p.length === 2 && p.every((n) => Number.isFinite(n))) return p[0] * 60 + p[1];
        if (p.length === 1 && Number.isFinite(p[0])) return p[0] * 60;
        return 0;
      };
      const swimM = clamp(num(v.swimM, 1500), 100, 10000);
      const bikeKm = clamp(num(v.bikeKm, 40), 1, 300);
      const runKm = clamp(num(v.runKm, 10), 0.5, 100);
      const swimT = toSec(v.swimT);
      const bikeT = toSec(v.bikeT);
      const runT = toSec(v.runT);
      if (!swimT || !bikeT || !runT) return 'Enter each leg time as MM:SS or H:MM:SS, for example 30:00, 1:12:00 and 48:00.';
      const t1 = clamp(num(v.t1, 150), 0, 1800);
      const t2 = clamp(num(v.t2, 90), 0, 1800);
      const total = swimT + bikeT + runT + t1 + t2;
      const fmtT = (s) => {
        const x = Math.max(0, Math.round(s));
        const h = Math.floor(x / 3600);
        const m = Math.floor((x % 3600) / 60);
        return (h ? h + ':' + pad2(m) : String(m)) + ':' + pad2(x % 60);
      };
      const legs = [
        ['Swim', nf(swimM, 0) + ' m', swimT, fmtT((swimT / swimM) * 100) + ' /100 m'],
        ['T1', '-', t1, '-'],
        ['Bike', nf(bikeKm, 0) + ' km', bikeT, nf(bikeKm / (bikeT / 3600), 1) + ' km/h (' + fmtT(bikeT / bikeKm) + ' /km)'],
        ['T2', '-', t2, '-'],
        ['Run', nf(runKm, 1) + ' km', runT, fmtT((runT / runKm) / 60 * 60) + ' /km']
      ];
      const out = [];
      out.push(head('Triathlon splits'));
      out.push(row(['Leg', 'Distance', 'Time', 'Pace'], [-7, -12, -9, -27]));
      legs.forEach((l) => {
        out.push(row([l[0], l[1], l[2] === '-' ? '-' : fmtT(l[2]), l[3]], [-7, -12, -9, -27]));
      });
      out.push('');
      out.push(kv('Total time', fmtT(total)));
      out.push(kv('Swim + bike + run', fmtT(swimT + bikeT + runT)));
      out.push(kv('Transitions', fmtT(t1 + t2) + ' (' + nf(((t1 + t2) / total) * 100, 1) + '% of total)'));
      out.push('');
      out.push(sub('Share of race time'));
      out.push(kv('Swim', nf((swimT / total) * 100, 1) + '%  ' + bar(swimT / total, 18)));
      out.push(kv('Bike', nf((bikeT / total) * 100, 1) + '%  ' + bar(bikeT / total, 18)));
      out.push(kv('Run', nf((runT / total) * 100, 1) + '%  ' + bar(runT / total, 18)));
      out.push(kv('Transitions', nf(((t1 + t2) / total) * 100, 1) + '%  ' + bar((t1 + t2) / total, 18)));
      out.push('');
      out.push(sub('Benchmarks for this distance'));
      out.push(kv('Swim pace guide', 'under ' + fmtT(((swimM / 100) * 110)) + ' total is a solid age-group swim'));
      out.push(kv('Bike average', nf(bikeKm / (bikeT / 3600), 1) + ' km/h now; 30+ km/h is strong'));
      out.push(kv('Run off the bike', fmtT((runT / runKm)) + ' /km now; a good brick keeps this within 10% of open pace'));
      out.push('');
      out.push('Save seconds in transition: shoes on the pedals, a race belt instead of a shirt');
      out.push('change, and no towel sitting down. Pacing the bike too hard costs more on the');
      out.push('run than it gains on the bike.');
      return out.join('\n');
    }
  });

  add({
    id: 'vo2-max-calculator',
    name: 'VO2 Max Calculator',
    group: 'Fitness Calculators',
    desc: 'Estimate VO2 max from a field test or resting heart rate, with fitness bands and training paces.',
    fields: [
      S('method', 'Method', 'cooper', [['cooper', '12-minute run distance'], ['mile', '1.5-mile run time'], ['resting', 'Resting heart rate (Uth)'], ['step', '3-minute step test']]),
      F('distance', '12-minute distance (metres)', 2400),
      X('time15', '1.5-mile time (MM:SS)', '11:30'),
      F('rest', 'Resting heart rate (bpm)', 60),
      F('maxhr', 'Max heart rate (bpm)', 190),
      F('age', 'Age (years)', 32),
      S('sex', 'Sex', 'male', SEX)
    ],
    run(v) {
      const method = String(v.method || 'cooper');
      const age = clamp(Math.round(num(v.age, 32)), 10, 90);
      const sex = String(v.sex || 'male');
      let vo2 = 0;
      let basis = '';
      if (method === 'cooper') {
        const d = clamp(num(v.distance, 2400), 800, 5000);
        vo2 = (d - 504.9) / 44.73;
        basis = 'Cooper 12-minute run, ' + nf(d, 0) + ' m';
      } else if (method === 'mile') {
        const p = String(v.time15 || '11:30').split(':').map(Number);
        let s = p.length === 2 ? p[0] * 60 + p[1] : p.length === 1 ? p[0] * 60 : 0;
        if (!s || s < 240) s = 690;
        vo2 = 3.5 + safeDiv(483, s / 60, 0);
        basis = '1.5-mile run in ' + Math.floor(s / 60) + ':' + pad2(Math.round(s % 60));
      } else if (method === 'resting') {
        const rest = clamp(num(v.rest, 60), 30, 120);
        const mx = clamp(num(v.maxhr, 190), 120, 230);
        vo2 = 15.3 * (mx / rest);
        basis = 'Resting ' + nf(rest, 0) + ' bpm at max ' + nf(mx, 0) + ' bpm';
      } else {
        const rest = clamp(num(v.rest, 60), 30, 120);
        vo2 = sex === 'female' ? 42.0 : 48.0;
        vo2 = vo2 * clamp(75 / rest, 0.7, 1.4);
        basis = 'Step test recovery pulse ' + nf(rest, 0) + ' bpm (approximate)';
      }
      const est = clamp(vo2, 10, 85);
      const ageFactor = 1 - Math.max(0, age - 25) * 0.005 - (sex === 'female' ? 0.1 : 0);
      const rel = est / Math.max(0.5, ageFactor);
      const bands = [[28, 'Poor'], [34, 'Fair'], [42, 'Average'], [50, 'Good'], [58, 'Very good'], [999, 'Excellent']];
      let rating = 'Excellent';
      for (let i = 0; i < bands.length; i++) if (rel < bands[i][0]) { rating = bands[i][1]; break; }
      const out = [];
      out.push(head('VO2 max estimate'));
      out.push(kv('Method', method));
      out.push(kv('Based on', basis));
      out.push(kv('Age / sex', age + ' / ' + sex));
      out.push('');
      out.push(kv('VO2 max', nf(est, 1) + ' ml/kg/min'));
      out.push(kv('Rating for your age and sex', rating));
      out.push(kv('MET capacity', nf(est / 3.5, 1) + ' METs'));
      out.push(kv('Scale', bar(clamp(est / 65, 0, 1), 22)));
      out.push('');
      out.push(sub('Training paces from this VO2 max'));
      const velAt = (vo2x) => {
        const q = Math.max(0, 0.182258 * 0.182258 + 4 * 0.000104 * (4.60 + Math.max(5, vo2x)));
        return Math.max(50, (-0.182258 + Math.sqrt(q)) / (2 * 0.000104));
      };
      const paceAt = (frac) => clamp(1000 / velAt(est * frac), 2.5, 15);
      const p5 = paceAt(0.95);
      const pm = paceAt(0.79);
      const toPace = (m) => Math.floor(m) + ':' + pad2(Math.round((m - Math.floor(m)) * 60) % 60);
      out.push(kv('Easy / recovery', toPace(paceAt(0.65)) + ' /km (' + toPace(paceAt(0.65) * 1.60934) + ' /mi)'));
      out.push(kv('Long run', toPace(paceAt(0.72)) + ' /km'));
      out.push(kv('Marathon effort', toPace(pm) + ' /km'));
      out.push(kv('Threshold / tempo', toPace(paceAt(0.86)) + ' /km'));
      out.push(kv('5K race pace', toPace(p5) + ' /km'));
      out.push(kv('Interval (3-5 min reps)', toPace(paceAt(1.03)) + ' /km'));
      out.push('');
      out.push(sub('Equivalent race times'));
      out.push(kv('5K', hms(p5 * 300)));
      out.push(kv('10K', hms(paceAt(0.9) * 600)));
      out.push(kv('Half marathon', hms(paceAt(0.83) * 21.0975 * 60)));
      out.push(kv('Marathon', hms(pm * 42.195 * 60)));
      out.push('');
      out.push(sub('Reference bands (adjusted)'));
      out.push(kv('Elite endurance', '65+ ml/kg/min'));
      out.push(kv('Good to very good', '45-60 ml/kg/min'));
      out.push(kv('Average adult', '35-45 ml/kg/min'));
      out.push(kv('Below average', 'under 30 ml/kg/min'));
      out.push('');
      out.push('Field estimates carry roughly +/- 10% error and assume a genuinely maximal');
      out.push('effort. The resting-heart-rate method is the least reliable of the four and');
      out.push('drifts with stress, caffeine and sleep.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'wilks-dots-calculator',
    name: 'Wilks & DOTS Calculator',
    group: 'Fitness Calculators',
    desc: 'Compare powerlifting totals across body weights with the DOTS and Wilks 2020 coefficients.',
    fields: [
      S('sex', 'Sex', 'male', SEX),
      F('bodyweight', 'Body weight (kg)', 82.5),
      F('total', 'Squat + bench + deadlift total (kg)', 500),
      S('formula', 'Primary score', 'dots', [['dots', 'DOTS'], ['wilks', 'Wilks 2020'], ['both', 'Show both']])
    ],
    run(v) {
      const sex = String(v.sex || 'male');
      const bw = clamp(num(v.bodyweight, 82.5), 30, 250);
      const total = clamp(num(v.total, 500), 20, 1500);
      const formula = String(v.formula || 'dots');
      const dotsCoef = sex === 'female'
        ? [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706, 0]
        : [-307.75076, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093, 0];
      const wilksCoef = sex === 'female'
        ? [-125.4255398, 13.71219419, -0.03307250631, -0.001050400051, 0.00000938773881462799, -0.000000023334613884954]
        : [47.46178854, 8.472061379, 0.07369410346, -0.001395833811, 0.00000707665973070743, -0.0000000120804336482315];
      const poly = (c, w) => c[0] + c[1] * w + c[2] * w * w + c[3] * Math.pow(w, 3) + c[4] * Math.pow(w, 4) + c[5] * Math.pow(w, 5);
      const dots = total * 500 / Math.max(1, poly(dotsCoef, bw));
      const wilks = total * 600 / Math.max(1, poly(wilksCoef, bw));
      const primary = formula === 'wilks' ? wilks : dots;
      const level = primary >= 500 ? 'elite' : primary >= 400 ? 'national class' : primary >= 320 ? 'strong club lifter' : primary >= 250 ? 'intermediate' : primary >= 180 ? 'novice' : 'beginner';
      const out = [];
      out.push(head('Powerlifting score'));
      out.push(kv('Sex / body weight', sex + ' / ' + nf(bw, 1) + ' kg'));
      out.push(kv('Total', nf(total, 1) + ' kg (' + nf(total * 2.20462, 0) + ' lb)'));
      out.push(kv('Total as multiple of body weight', nf(safeDiv(total, bw, 0), 2) + ' x'));
      out.push('');
      out.push(kv('DOTS score', nf(dots, 1)));
      out.push(kv('Wilks 2020 score', nf(wilks, 1)));
      out.push(kv('Primary score', formula === 'wilks' ? 'Wilks ' + nf(wilks, 1) : 'DOTS ' + nf(dots, 1)));
      out.push(kv('Level', level));
      out.push(kv('Scale', bar(clamp(primary / 550, 0, 1), 22)));
      out.push('');
      out.push(sub('Score at other body weights for the same total'));
      out.push(row(['Body weight', 'DOTS', 'Wilks'], [-12, -8, -8]));
      [67.5, 75, 82.5, 90, 100, 110].forEach((w) => {
        const dd = total * 500 / Math.max(1, poly(dotsCoef, w));
        const ww = total * 600 / Math.max(1, poly(wilksCoef, w));
        out.push(row([nf(w, 1) + ' kg', nf(dd, 1), nf(ww, 1)], [-12, -8, -8]));
      });
      out.push('');
      out.push('DOTS: total x 500 / (4th-degree polynomial in body weight). Wilks 2020 uses');
      out.push('a 5th-degree fit with a 600 numerator, so it reads 15-20% higher than the');
      out.push('original Wilks - never compare the two directly. Scores exist to compare');
      out.push('lifters, and weight-class placement decides a meet, not a score.');
      return out.join('\n');
    }
  });

  add({
    id: 'yoga-pose-hold-timer',
    name: 'Yoga Pose Hold Timer',
    group: 'Fitness Calculators',
    desc: 'Build a timed sequence of holds with breath counts, side split and total class length.',
    fields: [
      S('sequence', 'Sequence', 'sun', [['sun', 'Sun salutation flow'], ['hips', 'Hip openers'], ['core', 'Core and balance'], ['restore', 'Restorative / wind down']]),
      F('hold', 'Hold per pose (seconds)', 45),
      F('rounds', 'Rounds', 2),
      S('sides', 'Bilateral poses', 'yes', [['yes', 'Hold on both sides'], ['no', 'Single side only']])
    ],
    run(v) {
      const seq = String(v.sequence || 'sun');
      const hold = clamp(num(v.hold, 45), 5, 600);
      const rounds = clamp(Math.round(num(v.rounds, 2)), 1, 10);
      const both = String(v.sides || 'yes') === 'yes';
      const lists = {
        sun: [['Mountain (Tadasana)', 0], ['Forward fold (Uttanasana)', 0], ['Halfway lift', 0], ['Plank', 0], ['Chaturanga', 0], ['Upward dog', 0], ['Downward dog', 0]],
        hips: [['Low lunge', 1], ['Lizard', 1], ['Pigeon', 1], ['Bound angle (Baddha Konasana)', 0], ['Cow face legs', 1], ['Seated forward fold', 0]],
        core: [['Plank', 0], ['Side plank', 1], ['Boat (Navasana)', 0], ['Bird dog', 1], ['Warrior III', 1], ['Tree (Vrksasana)', 1]],
        restore: [['Child pose', 0], ['Supported bridge', 0], ['Legs up the wall', 0], ['Reclined twist', 1], ['Savasana', 0]]
      };
      const poses = lists[seq] || lists.sun;
      const perRound = poses.reduce((a, p) => a + hold * (p[1] && both ? 2 : 1), 0);
      const total = perRound * rounds;
      const breaths = Math.max(1, Math.round(hold / 5));
      const out = [];
      out.push(head('Yoga hold sequence'));
      const seqName = { sun: 'Sun salutation flow', hips: 'Hip openers', core: 'Core and balance', restore: 'Restorative wind-down' };
      out.push(kv('Sequence', seqName[seq] || seq));
      out.push(kv('Hold per pose', nf(hold, 0) + ' s (~' + breaths + ' breaths)'));
      out.push(kv('Rounds', String(rounds)));
      out.push(kv('Time per round', dur(perRound / 60)));
      out.push(kv('Total practice', dur(total / 60)));
      out.push('');
      out.push(sub('Timed sequence'));
      out.push(row(['Pose', 'Hold', 'Elapsed', 'Side'], [-27, -7, -7, -7]));
      let t = 0;
      for (let r = 1; r <= rounds; r++) {
        poses.forEach((p) => {
          const reps = p[1] && both ? 2 : 1;
          const length = hold * reps;
          out.push(row([(r > 1 ? r + '. ' : '') + p[0], length + ' s', hms(t), reps === 2 ? 'both' : 'single'], [-27, -7, -7, -7]));
          t += length;
        });
        if (r < rounds) {
          out.push(row(['-- rest between rounds --', '30 s', hms(t), '-'], [-27, -7, -7, -7]));
          t += 30;
        }
      }
      out.push('');
      out.push(sub('Breathing cues'));
      out.push(kv('Steady poses', 'inhale to lengthen, exhale to settle deeper'));
      out.push(kv('Transitions', 'move with the breath, one breath per movement'));
      out.push(kv('Breath count', breaths + ' breaths per hold at about 12 breaths a minute'));
      out.push('');
      out.push('Breathe normally - a hold you cannot breathe through is too long. Skip deep');
      out.push('twists and inversions if pregnant, and come out of any pose that causes sharp');
      out.push('pain, numbness or dizziness.');
      return out.join('\n');
    }
  });

  /* ======================= HEALTH CALCULATORS ======================= */

  add({
    id: 'baby-eye-color-predictor',
    name: 'Baby Eye Color Predictor',
    group: 'Health Calculators',
    desc: 'Rough two-gene odds for a baby eye colour from the parents eye colours, with the caveats spelled out.',
    fields: [
      S('mother', 'Mother eye colour', 'brown', [['brown', 'Brown'], ['hazel', 'Hazel'], ['green', 'Green'], ['blue', 'Blue']]),
      S('father', 'Father eye colour', 'blue', [['brown', 'Brown'], ['hazel', 'Hazel'], ['green', 'Green'], ['blue', 'Blue']])
    ],
    run(v) {
      const mom = String(v.mother || 'brown');
      const dad = String(v.father || 'blue');
      const G = {
        brown: { a: [['BB', 0.55], ['Bb', 0.4], ['bb', 0.05]], b: [['GG', 0.1], ['Gg', 0.5], ['gg', 0.4]] },
        hazel: { a: [['BB', 0.1], ['Bb', 0.55], ['bb', 0.35]], b: [['GG', 0.2], ['Gg', 0.55], ['gg', 0.25]] },
        green: { a: [['bb', 1]], b: [['GG', 0.3], ['Gg', 0.5], ['gg', 0.2]] },
        blue: { a: [['bb', 1]], b: [['gg', 1]] }
      };
      const gam = { BB: [['B', 1]], Bb: [['B', 0.5], ['b', 0.5]], bb: [['b', 1]], GG: [['G', 1]], Gg: [['G', 0.5], ['g', 0.5]], gg: [['g', 1]] };
      const momG = G[mom] || G.brown;
      const dadG = G[dad] || G.brown;
      const probs = { brown: 0, green: 0, blue: 0 };
      momG.a.forEach((ma) => {
        dadG.a.forEach((da) => {
          if (ma[1] === 0 || da[1] === 0) return;
          momG.b.forEach((mb) => {
            dadG.b.forEach((db) => {
              if (mb[1] === 0 || db[1] === 0) return;
              const w1 = ma[1] * da[1] * mb[1] * db[1];
              (gam[ma[0]] || []).forEach((ga) => {
                (gam[da[0]] || []).forEach((gb) => {
                  const p1 = ga[1] * gb[1];
                  (gam[mb[0]] || []).forEach((gc) => {
                    (gam[db[0]] || []).forEach((gd) => {
                      const w = w1 * p1 * gc[1] * gd[1];
                      const a1 = ga[0] + gb[0];
                      const a2 = gc[0] + gd[0];
                      const hasBrown = a1.indexOf('B') >= 0;
                      const hasGreen = a2.indexOf('G') >= 0;
                      if (hasBrown) probs.brown += w;
                      else if (hasGreen) probs.green += w;
                      else probs.blue += w;
                    });
                  });
                });
              });
            });
          });
        });
      });
      const sum = probs.brown + probs.green + probs.blue;
      const scale = sum > 0 ? 100 / sum : 0;
      const pb = probs.brown * scale;
      const pg = probs.green * scale;
      const pbl = probs.blue * scale;
      const winner = pb >= pg && pb >= pbl ? 'Brown' : pg >= pbl ? 'Green' : 'Blue';
      const out = [];
      out.push(head('Baby eye colour odds'));
      out.push(kv('Mother / father', mom + ' / ' + dad));
      out.push('');
      out.push(row(['Colour', 'Chance'], [-10, -8]));
      out.push(row(['Brown', nf(pb, 0) + '%'], [-10, -8]));
      out.push(row(['Green', nf(pg, 0) + '%'], [-10, -8]));
      out.push(row(['Blue', nf(pbl, 0) + '%'], [-10, -8]));
      out.push('');
      out.push(kv('Most likely', winner + ' eyes'));
      out.push(kv('Brown', bar(pb / 100, 20) + ' ' + nf(pb, 0) + '%'));
      out.push(kv('Green', bar(pg / 100, 20) + ' ' + nf(pg, 0) + '%'));
      out.push(kv('Blue', bar(pbl / 100, 20) + ' ' + nf(pbl, 0) + '%'));
      out.push('');
      out.push('Eye colour is polygenic: at least eight genes matter, and the two-gene model');
      out.push('here only captures the main brown-versus-green/blue split. Real families');
      out.push('produce surprises, so treat these numbers as a rough shape, not a forecast.');
      out.push('Most babies are born with blue-grey eyes and the final colour settles by');
      out.push('about 9-12 months as melanin develops.');
      return out.join('\n');
    }
  });

  add({
    id: 'baby-milk-intake-calculator',
    name: 'Baby Milk Intake Calculator',
    group: 'Health Calculators',
    desc: 'Estimate daily and per-feed milk volume from an infant weight and age, with feed-count guidance.',
    fields: [
      F('weight', 'Baby weight (kg)', 4.2),
      F('ageDays', 'Age (days)', 45),
      F('feeds', 'Feeds per day', 8),
      S('type', 'Feeding', 'formula', [['formula', 'Formula'], ['breast', 'Breast milk']])
    ],
    run(v) {
      const wt = clamp(num(v.weight, 4.2), 0.8, 20);
      const days = clamp(Math.round(num(v.ageDays, 45)), 0, 730);
      const feeds = clamp(Math.round(num(v.feeds, 8)), 3, 14);
      const type = String(v.type || 'formula');
      const perKg = days <= 7 ? 120 : days <= 180 ? 150 : 120;
      const daily = wt * perKg;
      const perFeed = daily / feeds;
      const months = days / 30.44;
      const out = [];
      out.push(head('Milk intake estimate'));
      out.push(kv('Weight', nf(wt, 2) + ' kg (' + nf(wt * 2.20462, 1) + ' lb)'));
      out.push(kv('Age', days + ' days (~' + nf(months, 1) + ' months)'));
      out.push(kv('Feeding', type));
      out.push(kv('Feeds per day', String(feeds)));
      out.push('');
      out.push(kv('Daily volume', nf(daily, 0) + ' ml (' + nf(daily / 29.5735, 0) + ' fl oz)'));
      out.push(kv('Per feed', nf(perFeed, 0) + ' ml (' + nf(perFeed / 29.5735, 1) + ' fl oz)'));
      out.push(kv('Basis', nf(perKg, 0) + ' ml per kg per day'));
      out.push(kv('Per kg check', nf(safeDiv(daily, wt, 0), 0) + ' ml/kg/day'));
      out.push('');
      out.push(sub('Feeding pattern by age'));
      out.push(kv('0-2 weeks', '8-12 feeds a day, 30-60 ml each, on demand'));
      out.push(kv('2-6 weeks', '7-9 feeds a day, 60-90 ml each'));
      out.push(kv('6 weeks-3 months', '6-8 feeds a day, 90-120 ml each'));
      out.push(kv('3-6 months', '5-6 feeds a day, 120-180 ml each'));
      out.push(kv('6 months+', '4-5 milk feeds plus solid food'));
      out.push('');
      out.push(sub('What to watch'));
      out.push(kv('Wet nappies', 'at least 6 heavy wet nappies a day after the first week'));
      out.push(kv('Weight gain', 'about 150-200 g a week in the first months'));
      out.push(kv('Fullness', 'turns away, relaxes hands, slows sucking'));
      out.push(kv('Never', 'prop a bottle or add cereal to a bottle'));
      out.push('');
      out.push('These are averages; appetite varies widely day to day and breastfed babies');
      out.push('take different volumes at each feed. Follow your health visitor or')
      out.push('paediatrician, and seek urgent advice for poor feeding, dehydration or');
      out.push('no weight gain.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'baby-sleep-schedule',
    name: 'Baby Sleep Schedule',
    group: 'Health Calculators',
    desc: 'Plan naps and bedtime from age-appropriate wake windows, anchored to a chosen morning time.',
    fields: [
      F('months', 'Baby age (months)', 6),
      X('wake', 'Morning wake time (HH:MM)', '07:00'),
      S('style', 'Routine style', 'balanced', [['flexible', 'Flexible'], ['balanced', 'Balanced'], ['strict', 'Clock-led']])
    ],
    run(v) {
      const months = clamp(num(v.months, 6), 0, 36);
      const wake = parseClock(v.wake, 420);
      const style = String(v.style || 'balanced');
      let naps;
      let windowMin;
      let nightHours;
      let label;
      if (months < 3) { naps = 5; windowMin = 75; nightHours = 9; label = 'newborn'; }
      else if (months < 6) { naps = 4; windowMin = 105; nightHours = 10; label = '3-5 months'; }
      else if (months < 9) { naps = 3; windowMin = 135; nightHours = 11; label = '6-8 months'; }
      else if (months < 15) { naps = 2; windowMin = 195; nightHours = 11.5; label = '9-14 months'; }
      else if (months < 24) { naps = 1; windowMin = 300; nightHours = 11.5; label = '15-23 months'; }
      else { naps = 1; windowMin = 330; nightHours = 11; label = '2-3 years'; }
      const adj = style === 'strict' ? 0.9 : style === 'flexible' ? 1.15 : 1;
      const win = Math.round(windowMin * adj);
      const napLen = months < 6 ? 45 : months < 15 ? 75 : 90;
      const out = [];
      out.push(head('Baby sleep schedule'));
      out.push(kv('Age', nf(months, 0) + ' months (' + label + ')'));
      out.push(kv('Morning wake', clock(wake)));
      out.push(kv('Typical wake window', win + ' min'));
      out.push(kv('Naps planned', String(naps)));
      out.push(kv('Night sleep target', nf(nightHours, 1) + ' h'));
      out.push('');
      out.push(sub('Routine'));
      out.push(row(['Time', 'Event', 'Awake for'], [-7, -30, -9]));
      let t = wake;
      for (let i = 1; i <= naps; i++) {
        out.push(row([clock(t), 'Wake, feed, play', String(win) + ' min'], [-7, -30, -9]));
        t += win;
        out.push(row([clock(t), 'Nap ' + i + ' (' + napLen + ' min)', '-'], [-7, -30, -9]));
        t += napLen;
      }
      if (months < 3) {
        out.push(row([clock(t), 'Feed, then bedtime routine', '-'], [-7, -30, -9]));
        out.push(row([clock(t + 30), 'Bedtime', '-'], [-7, -30, -9]));
        t += 30;
      } else {
        out.push(row([clock(t), 'Bath, feed, story, dim lights', '-'], [-7, -30, -9]));
        out.push(row([clock(t + 45), 'Bedtime', '-'], [-7, -30, -9]));
        t += 45;
      }
      const totalAwake = (t - wake) / 60;
      out.push('');
      out.push(kv('Lights out', clock(t)));
      out.push(kv('Awake time in the day', nf(totalAwake, 1) + ' h'));
      out.push(kv('Total sleep in 24 h', nf(nightHours + (naps * napLen) / 60, 1) + ' h'));
      out.push(kv('Overnight stretch expectation', months < 6 ? '2-4 feeds still normal' : 'one feed or none for many babies'));
      out.push('');
      out.push('Follow sleep cues (yawning, ear pulling, glazed look) rather than the clock.');
      out.push('A baby who fights a nap is usually overtired, so try 15 minutes earlier, not');
      out.push('later. Safe sleep: on the back, on a firm flat surface, no loose bedding,');
      out.push('and the same room as a parent for the first six months.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'bac-calculator',
    name: 'BAC Calculator',
    group: 'Health Calculators',
    desc: 'Widmark blood alcohol estimate from drinks, body weight, sex and elapsed time, with sober-up timing.',
    fields: [
      S('sex', 'Sex', 'male', SEX),
      F('weight', 'Body weight (kg)', 75),
      F('drinks', 'Standard drinks consumed', 3),
      F('hours', 'Hours since first drink', 2),
      S('size', 'Drink size', 'standard', [['standard', 'Standard (14 g / 1.75 units)'], ['large', 'Large pour (21 g / 2.6 units)'], ['small', 'Small (10 g / 1.2 units)']])
    ],
    run(v) {
      const sex = String(v.sex || 'male');
      const wt = clamp(num(v.weight, 75), 35, 250);
      const drinks = clamp(num(v.drinks, 3), 0, 30);
      const hours = clamp(num(v.hours, 2), 0, 24);
      const size = String(v.size || 'standard');
      const grams = drinks * (size === 'large' ? 21 : size === 'small' ? 10 : 14);
      const r = sex === 'female' ? 0.55 : 0.68;
      const peak = safeDiv(grams, wt * 1000 * r, 0) * 100;
      const bac = Math.max(0, peak - 0.015 * hours);
      const hoursToSober = bac / 0.015;
      const band = bac <= 0 ? 'sober by this estimate'
        : bac < 0.02 ? 'minimal effect'
          : bac < 0.05 ? 'relaxed, mild impairment'
            : bac < 0.08 ? 'impaired coordination and judgement'
              : bac < 0.15 ? 'clearly impaired, legally over most limits'
                : bac < 0.25 ? 'severely impaired, high risk' : 'dangerous - seek help';
      const out = [];
      out.push(head('Blood alcohol estimate'));
      out.push(kv('Sex / weight', sex + ' / ' + nf(wt, 0) + ' kg'));
      out.push(kv('Drinks', nf(drinks, 1) + ' x ' + (size === 'large' ? 'large pour' : size === 'small' ? 'small measure' : 'standard drink')));
      out.push(kv('Alcohol consumed', nf(grams, 0) + ' g'));
      out.push(kv('Hours elapsed', nf(hours, 1)));
      out.push('');
      out.push(kv('Estimated BAC', nf(bac, 3) + ' g/100 ml (' + nf(bac * 217.4, 0) + ' mmol/L)'));
      out.push(kv('Peak BAC if none eliminated', nf(peak, 3) + ' g/100 ml'));
      out.push(kv('Condition', band));
      out.push(kv('Time to zero at 0.015%/h', bac <= 0 ? 'already below the threshold' : dur(hoursToSober * 60)));
      out.push('');
      out.push(sub('Reference limits and effects'));
      out.push(kv('0.05%', 'common legal limit in India, Australia and much of Europe'));
      out.push(kv('0.08%', 'limit in the UK, US and Canada'));
      out.push(kv('0.02%-0.05%', 'measurable slowing of reaction time'));
      out.push(kv('0.08%+', '5-10x crash risk, driving illegal almost everywhere'));
      out.push('');
      out.push(sub('Drink equivalents'));
      out.push(kv('1 standard drink', '330 ml beer at 5%, 150 ml wine at 12%, 45 ml spirits at 40%'));
      out.push(kv('To reach 0.08%', 'roughly ' + nf((0.08 + 0.015 * hours) * wt * r * 10 / 14, 1) + ' standard drinks for you'));
      out.push('');
      out.push('Widmark is an average model: food, liver health, medicines, genetics and');
      out.push('hydration swing real BAC by a large margin. Never use this to decide whether');
      out.push('to drive. The only reliable sobriety test is time, and no coffee, shower or');
      out.push('food speeds elimination.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'blood-donation-time-calculator',
    name: 'Blood Donation Time Calculator',
    group: 'Health Calculators',
    desc: 'Find the next eligible donation date by component, with haemoglobin and interval checks.',
    fields: [
      X('last', 'Last donation date (YYYY-MM-DD)', '2026-11-20'),
      S('component', 'Component donated', 'whole', [['whole', 'Whole blood'], ['platelets', 'Platelets (apheresis)'], ['plasma', 'Plasma (apheresis)'], ['double', 'Double red cells']]),
      S('sex', 'Sex', 'male', SEX),
      F('hb', 'Haemoglobin (g/dL)', 13.5),
      F('weight', 'Body weight (kg)', 72)
    ],
    run(v) {
      const last = parseDay(v.last);
      if (!last) return 'Enter the last donation date as YYYY-MM-DD, for example 2026-11-20.';
      const comp = String(v.component || 'whole');
      const sex = String(v.sex || 'male');
      const hb = clamp(num(v.hb, 13.5), 6, 20);
      const wt = clamp(num(v.weight, 72), 35, 220);
      const compName = { whole: 'whole blood', platelets: 'platelets', plasma: 'plasma', double: 'double red cells' };
      const gap = comp === 'platelets' ? 14 : comp === 'plasma' ? 28 : comp === 'double' ? 112 : sex === 'female' ? 84 : 56;
      const next = addDays(last, gap);
      const today = nowDay();
      const wait = daysBetween(today, next);
      const hbMin = sex === 'female' ? 12.5 : 13.0;
      const wtMin = 50;
      const out = [];
      out.push(head('Next donation window'));
      out.push(kv('Last donation', dstr(last)));
      out.push(kv('Component', compName[comp] || comp));
      out.push(kv('Required interval', gap + ' days'));
      out.push(kv('Earliest next donation', dstr(next) + '  (' + isoStr(next) + ')'));
      out.push(kv('Status today', wait <= 0 ? 'eligible by interval' : wait + ' days to go'));
      out.push(kv('Days since last donation', String(Math.max(0, daysBetween(last, today)))));
      out.push('');
      out.push(sub('Suitability check'));
      out.push(kv('Haemoglobin', nf(hb, 1) + ' g/dL (minimum ' + nf(hbMin, 1) + ') - ' + (hb >= hbMin ? 'meets the usual cut-off' : 'below the usual cut-off')));
      out.push(kv('Weight', nf(wt, 0) + ' kg (minimum ' + wtMin + ') - ' + (wt >= wtMin ? 'ok' : 'usually too low')));
      out.push(kv('Interval', gap + ' days for ' + (compName[comp] || comp)));
      out.push(kv('Annual guide', comp === 'platelets' ? 'up to 24 apheresis donations a year' : comp === 'plasma' ? 'every 28 days, up to 13 a year' : 'about 4-6 whole blood donations a year'));
      out.push('');
      out.push(sub('Upcoming dates'));
      out.push(row(['Donation', 'Earliest date'], [-10, -14]));
      for (let i = 1; i <= 4; i++) {
        out.push(row(['Number ' + i, isoStr(addDays(next, gap * (i - 1)))], [-10, -14]));
      }
      out.push('');
      out.push('Drink 500 ml of water and eat before donating, avoid heavy training for the');
      out.push('rest of the day, and keep the bandage on for a few hours. Intervals vary by');
      out.push('country and centre, so confirm with your blood bank - and never donate if a');
      out.push('screening form question applies to you.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'blood-sugar-converter',
    name: 'Blood Sugar Converter',
    group: 'Health Calculators',
    desc: 'Convert glucose between mg/dL and mmol/L with the reading category and estimated HbA1c.',
    fields: [
      F('value', 'Blood glucose value', 110),
      S('unit', 'Unit entered', 'mgdl', [['mgdl', 'mg/dL'], ['mmoll', 'mmol/L']]),
      S('context', 'Reading context', 'fasting', [['fasting', 'Fasting'], ['post', '2 hours after eating'], ['random', 'Random']])
    ],
    run(v) {
      const val = clamp(num(v.value, 110), 10, 900);
      const unit = String(v.unit || 'mgdl');
      const ctx = String(v.context || 'fasting');
      const mgdl = unit === 'mmoll' ? val * 18.0182 : val;
      const mmol = mgdl / 18.0182;
      const cat = ctx === 'fasting'
        ? (mgdl < 100 ? 'normal fasting' : mgdl < 126 ? 'impaired fasting / prediabetes range' : 'diabetes range')
        : ctx === 'post'
          ? (mgdl < 140 ? 'normal after eating' : mgdl < 200 ? 'impaired tolerance range' : 'diabetes range')
          : (mgdl < 140 ? 'normal random' : mgdl < 200 ? 'borderline' : 'diabetes range');
      const a1c = (mgdl + 46.7) / 28.7;
      const out = [];
      out.push(head('Glucose conversion'));
      out.push(kv('Entered', nf(val, unit === 'mmoll' ? 2 : 0) + ' ' + (unit === 'mmoll' ? 'mmol/L' : 'mg/dL')));
      out.push(kv('mg/dL', nf(mgdl, 0)));
      out.push(kv('mmol/L', nf(mmol, 2)));
      out.push(kv('Context', ctx));
      out.push(kv('Category', cat));
      out.push('');
      out.push(sub('Reference ranges (mg/dL)'));
      out.push(row(['Context', 'Normal', 'Prediabetes', 'Diabetes'], [-18, -12, -12, -22]));
      out.push(row(['Fasting', '< 100', '100-125', '>= 126'], [-18, -12, -12, -22]));
      out.push(row(['2 h after eating', '< 140', '140-199', '>= 200'], [-18, -12, -12, -22]));
      out.push(row(['Random', '< 140', '140-199', '>= 200 with symptoms'], [-18, -12, -12, -22]));
      out.push('');
      out.push(sub('Derived'));
      out.push(kv('Estimated HbA1c from this one value', nf(a1c, 1) + '%'));
      out.push(kv('Estimated average glucose at 7% A1c', nf(7 * 28.7 - 46.7, 0) + ' mg/dL'));
      out.push(kv('Scale position', bar(clamp((mgdl - 60) / 200, 0, 1), 22)));
      out.push(kv('Low warning', mgdl < 70 ? 'this reading is low - treat with fast sugar if symptomatic' : 'not in the low range'));
      out.push('');
      out.push('One reading is not a diagnosis, and the HbA1c figure from a single glucose');
      out.push('value is only a rough link. Meters vary by 10-15% and testing technique');
      out.push('matters. Confirm anything abnormal with a lab test and your clinician.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'caffeine-half-life-tracker',
    name: 'Caffeine Half-Life Tracker',
    group: 'Health Calculators',
    desc: 'Track how much caffeine is still in your body hour by hour and at bedtime.',
    fields: [
      F('dose', 'Caffeine dose (mg)', 200),
      X('time', 'Time consumed (HH:MM)', '15:30'),
      F('halflife', 'Half-life (hours)', 5),
      X('bed', 'Bedtime (HH:MM)', '23:00'),
      F('moreCups', 'Extra cups after this one', 0)
    ],
    run(v) {
      const dose = clamp(num(v.dose, 200), 5, 1200);
      const t0 = parseClock(v.time, 930);
      const hl = clamp(num(v.halflife, 5), 1, 12);
      const bed = parseClock(v.bed, 1380);
      const extra = clamp(Math.round(num(v.moreCups, 0)), 0, 10);
      const totalDose = dose * (1 + extra);
      let bedMin = bed;
      while (bedMin < t0) bedMin += 1440;
      const hrs = (bedMin - t0) / 60;
      const atBed = totalDose * Math.pow(0.5, hrs / hl);
      const at6 = totalDose * Math.pow(0.5, 6 / hl);
      const clearHrs = Math.log(25 / totalDose) / Math.log(0.5) * hl;
      const out = [];
      out.push(head('Caffeine curve'));
      out.push(kv('Dose', nf(totalDose, 0) + ' mg' + (extra ? ' (' + nf(dose, 0) + ' mg + ' + extra + ' more)' : '')));
      out.push(kv('Consumed at', clock(t0)));
      out.push(kv('Assumed half-life', nf(hl, 1) + ' h (typical 4-6 h)'));
      out.push(kv('Bedtime', clock(bed)));
      out.push(kv('Hours to bedtime', nf(hrs, 1)));
      out.push('');
      out.push(kv('Caffeine at bedtime', nf(atBed, 0) + ' mg'));
      out.push(kv('Share of dose remaining', nf(safeDiv(atBed, totalDose, 0) * 100, 0) + '%'));
      out.push(kv('Sleep signal', atBed < 25 ? 'low - unlikely to matter much' : atBed < 50 ? 'moderate - may delay sleep onset' : atBed < 100 ? 'high - expect lighter, shorter sleep' : 'very high - strongly disruptive'));
      out.push(kv('Time until under 25 mg', clearHrs > 0 && Number.isFinite(clearHrs) ? dur(clearHrs * 60) + ' after the dose' : 'already low'));
      out.push('');
      out.push(sub('Hourly level'));
      out.push(row(['Clock', 'Level', 'Bar'], [-7, -9, -24]));
      for (let h = 0; h <= Math.ceil(hrs) + 2; h += 2) {
        const lvl = totalDose * Math.pow(0.5, h / hl);
        out.push(row([clock(t0 + h * 60), nf(lvl, 0) + ' mg', bar(clamp(lvl / totalDose, 0, 1), 20)], [-7, -9, -24]));
      }
      out.push('');
      out.push(sub('Cut-off guidance'));
      out.push(kv('At 100 mg at bedtime', 'latest cup around ' + clock(bedMin - Math.log(100 / totalDose) / Math.log(0.5) * hl * 60)));
      out.push(kv('At 50 mg at bedtime', 'latest cup around ' + clock(bedMin - Math.log(50 / totalDose) / Math.log(0.5) * hl * 60)));
      out.push(kv('Sensitivity', 'pregnancy, oral contraceptives and some medicines slow clearance a lot'));
      out.push('');
      out.push('Half-life varies four-fold between people, so use this as a shape rather than');
      out.push('a measurement. Caffeine after about 2 pm disrupts deep sleep for many adults');
      out.push('even when they fall asleep fine. Watch total daily intake: 400 mg is the usual');
      out.push('adult upper guide, 200 mg in pregnancy.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'carbohydrate-calculator',
    name: 'Carbohydrate Calculator',
    group: 'Health Calculators',
    desc: 'Set a daily carbohydrate target in grams from training volume, goal and body weight.',
    fields: [
      F('weight', 'Body weight (kg)', 74),
      S('activity', 'Training volume', 'moderate', [['low', 'Low (under 1 h/day)'], ['moderate', 'Moderate (1-2 h/day)'], ['high', 'High (2-3 h/day)'], ['veryhigh', 'Very high (4 h+/day)']]),
      S('goal', 'Goal', 'performance', [['fatloss', 'Fat loss'], ['maintain', 'Maintain'], ['performance', 'Performance / training hard']]),
      F('meals', 'Meals per day', 4)
    ],
    run(v) {
      const wt = clamp(num(v.weight, 74), 30, 220);
      const act = String(v.activity || 'moderate');
      const goal = String(v.goal || 'performance');
      const meals = clamp(Math.round(num(v.meals, 4)), 1, 8);
      const ranges = { low: [3, 5], moderate: [5, 7], high: [6, 10], veryhigh: [8, 12] };
      const r = ranges[act] || ranges.moderate;
      const gAdj = goal === 'fatloss' ? -0.85 : goal === 'performance' ? 0.5 : 0;
      const lo = Math.max(50, wt * (r[0] + gAdj));
      const hi = Math.max(80, wt * (r[1] + gAdj));
      const mid = (lo + hi) / 2;
      const out = [];
      out.push(head('Daily carbohydrate target'));
      out.push(kv('Body weight', nf(wt, 1) + ' kg'));
      out.push(kv('Training volume', act));
      out.push(kv('Goal', goal));
      out.push('');
      out.push(kv('Carbohydrate target', nf(lo, 0) + ' - ' + nf(hi, 0) + ' g per day'));
      out.push(kv('Mid-point', nf(mid, 0) + ' g'));
      out.push(kv('Per kilo body weight', nf(lo / wt, 1) + ' - ' + nf(hi / wt, 1) + ' g/kg'));
      out.push(kv('Calories from carbs', nf(mid * 4, 0) + ' kcal'));
      out.push(kv('Per meal (' + meals + ')', nf(lo / meals, 0) + ' - ' + nf(hi / meals, 0) + ' g'));
      out.push('');
      out.push(sub('Timing around training'));
      out.push(kv('3-4 h before', nf(wt * 1.2, 0) + ' g of easy carbs (rice, oats, bread)'));
      out.push(kv('30-60 min before', nf(wt * 0.5, 0) + ' g if hungry (banana, dates)'));
      out.push(kv('During (over 90 min)', nf(60, 0) + '-' + nf(90, 0) + ' g per hour, split into small doses'));
      out.push(kv('Within 2 h after', nf(wt * 0.8, 0) + ' g with ' + nf(wt * 0.3, 0) + ' g protein'));
      out.push('');
      out.push(sub('Food equivalents for ~' + nf(hi / meals, 0) + ' g per meal'));
      out.push(row(['Food', 'Portion', 'Carbs'], [-20, -14, -8]));
      [['Cooked rice', '200 g', 56], ['Chapati', '2 medium', 36], ['Oats', '60 g dry', 40], ['Potato', '200 g', 34], ['Banana', '1 large', 27], ['Dal', '150 g cooked', 30]]
        .forEach((f) => out.push(row([f[0], f[1], f[2] + ' g'], [-20, -14, -8])));
      out.push('');
      out.push('Carbohydrate needs scale with training load, and low-carb days on rest days');
      out.push('are fine. Very low intakes can blunt hard sessions. Anyone with diabetes should');
      out.push('set targets with their care team, since insulin doses interact with these numbers.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'child-height-predictor',
    name: 'Child Height Predictor',
    group: 'Health Calculators',
    desc: 'Predict adult height from parents heights and a child current height, with a realistic range.',
    fields: [
      S('sex', 'Child sex', 'male', SEX),
      F('father', 'Father height (cm)', 178),
      F('mother', 'Mother height (cm)', 165),
      F('age', 'Child age (years)', 8),
      F('height', 'Child current height (cm)', 128)
    ],
    run(v) {
      const sex = String(v.sex || 'male');
      const f = clamp(num(v.father, 178), 130, 220);
      const m = clamp(num(v.mother, 165), 130, 210);
      const age = clamp(num(v.age, 8), 0, 18);
      const h = clamp(num(v.height, 128), 40, 210);
      const mid = sex === 'male' ? (f + m + 13) / 2 : (f + m - 13) / 2;
      const spread = sex === 'male' ? 8.5 : 8;
      const boyTable = [[2, 0.492], [4, 0.57], [6, 0.645], [8, 0.72], [10, 0.785], [12, 0.85], [14, 0.92], [16, 0.97], [18, 0.995]];
      const girlTable = [[2, 0.52], [4, 0.605], [6, 0.69], [8, 0.775], [10, 0.855], [12, 0.94], [14, 0.985], [16, 1.0], [18, 1.0]];
      const table = sex === 'male' ? boyTable : girlTable;
      let frac = table[0][1];
      for (let i = 0; i < table.length; i++) {
        if (age >= table[i][0]) frac = table[i][1];
        else break;
      }
      const fromCurrent = safeDiv(h, frac, 0);
      const blended = (mid * 0.6 + fromCurrent * 0.4);
      const out = [];
      out.push(head('Adult height prediction'));
      out.push(kv('Child', sex + ', ' + nf(age, 1) + ' years, ' + nf(h, 1) + ' cm now'));
      out.push(kv('Parents', nf(f, 1) + ' cm father, ' + nf(m, 1) + ' cm mother'));
      out.push('');
      out.push(kv('Mid-parental height', nf(mid, 1) + ' cm'));
      out.push(kv('Likely range', nf(mid - spread, 1) + ' - ' + nf(mid + spread, 1) + ' cm'));
      out.push(kv('Expected adult height today', nf(h / frac, 1) + ' cm'));
      out.push(kv('Blended estimate', nf(blended, 1) + ' cm (' + nf(blended / 2.54, 1) + ' in)'));
      out.push(kv('Height at this age', 'about ' + nf(frac * 100, 0) + '% of adult height'));
      out.push('');
      out.push(sub('Growth left'));
      out.push(kv('Remaining growth (estimate)', nf(Math.max(0, blended - h), 1) + ' cm'));
      out.push(kv('Typical growth per year', nf(age < 2 ? 25 : age < 10 ? 6 : age < 14 ? 7 : 3, 0) + ' cm'));
      out.push(kv('Growth spurt window', sex === 'female' ? 'ages 10-13, mostly done by 14' : 'ages 12-15, mostly done by 17'));
      out.push('');
      out.push(sub('Height at milestones'));
      out.push(row(['Age', 'Typical % of adult', 'Projected height'], [-6, -18, -16]));
      table.forEach((row2) => {
        if (row2[0] >= Math.floor(age)) out.push(row([row2[0] + ' y', nf(row2[1] * 100, 0) + '%', nf(blended * row2[1], 1) + ' cm'], [-6, -18, -16]));
      });
      out.push('');
      out.push('Mid-parental height gives a 2 in 3 chance of landing inside the range; the');
      out.push('percent-of-adult table is approximate and assumes average timing of puberty.');
      out.push('Early or late puberty shifts the curve in time, not the final height much.');
      out.push('A paediatrician should review growth that crosses two percentile lines.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'coffee-vs-sleep-calculator',
    name: 'Coffee vs. Sleep Calculator',
    group: 'Health Calculators',
    desc: 'See how many cups you can drink before a chosen bedtime and still clear most caffeine.',
    fields: [
      F('cups', 'Cups so far today', 3),
      F('mgPerCup', 'Caffeine per cup (mg)', 95),
      X('lastCup', 'Time of last cup (HH:MM)', '16:00'),
      X('bed', 'Bedtime (HH:MM)', '22:30'),
      F('halflife', 'Your caffeine half-life (hours)', 5)
    ],
    run(v) {
      const cups = clamp(num(v.cups, 3), 0, 12);
      const per = clamp(num(v.mgPerCup, 95), 10, 400);
      const last = parseClock(v.lastCup, 960);
      const bedRaw = parseClock(v.bed, 1350);
      const hl = clamp(num(v.halflife, 5), 2, 10);
      let bed = bedRaw;
      while (bed < last) bed += 1440;
      const hrs = (bed - last) / 60;
      const total = cups * per;
      const atBed = total * Math.pow(0.5, hrs / hl);
      const safeCut = (mg) => bed - (Math.log(mg / Math.max(1, total)) / Math.log(0.5)) * hl * 60;
      const cut25 = safeCut(25);
      const cut50 = safeCut(50);
      const out = [];
      out.push(head('Coffee and sleep'));
      out.push(kv('Cups', nf(cups, 1) + ' x ' + nf(per, 0) + ' mg = ' + nf(total, 0) + ' mg'));
      out.push(kv('Last cup', clock(last)));
      out.push(kv('Bedtime', clock(bed)));
      out.push(kv('Half-life used', nf(hl, 1) + ' h'));
      out.push('');
      out.push(kv('Caffeine at bedtime', nf(atBed, 0) + ' mg'));
      out.push(kv('Share of your dose', nf(safeDiv(atBed, total, 0) * 100, 0) + '%'));
      out.push(kv('Sleep outlook', atBed < 25 ? 'clear enough for most people' : atBed < 50 ? 'may add 10-20 min to falling asleep' : atBed < 100 ? 'likely lighter sleep and more waking' : 'strongly disruptive, especially deep sleep'));
      out.push('');
      out.push(sub('Latest cup for a bedtime target'));
      out.push(kv('To stay under 50 mg', clock(cut50) + '  (' + nf((bed - cut50) / 60, 1) + ' h before bed)'));
      out.push(kv('To stay under 25 mg', clock(cut25) + '  (' + nf((bed - cut25) / 60, 1) + ' h before bed)'));
      out.push(kv('Rough rule of thumb', 'nothing after 2 pm if you sleep at 10-11 pm'));
      out.push('');
      out.push(sub('Cup count scenarios'));
      out.push(row(['Cups', 'Total mg', 'At bedtime'], [6, -9, -11]));
      [1, 2, 3, 4, 5].forEach((c) => {
        out.push(row([String(c), nf(c * per, 0), nf(c * per * Math.pow(0.5, hrs / hl), 0) + ' mg'], [6, -9, -11]));
      });
      out.push('');
      out.push(sub('Other sources'));
      out.push(kv('Espresso', 'about 60-65 mg per shot'));
      out.push(kv('Instant coffee', 'about 60-80 mg per mug'));
      out.push(kv('Black tea', 'about 45 mg per mug'));
      out.push(kv('Energy drink', 'about 80 mg per 250 ml'));
      out.push(kv('Dark chocolate', 'about 25 mg per 30 g'));
      out.push('');
      out.push('Caffeine blocks adenosine for hours; the sleep you lose is mostly deep sleep,');
      out.push('which you cannot feel the loss of at the time. Cut the last cup first and');
      out.push('watch how quickly you fall asleep rather than trusting the arithmetic.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'diaper-size-calculator',
    name: 'Diaper Size Calculator',
    group: 'Health Calculators',
    desc: 'Match a baby weight and age to a nappy size, with expected changes per day and fit checks.',
    fields: [
      F('weight', 'Baby weight (kg)', 6.5),
      S('unit', 'Weight unit shown', 'kg', [['kg', 'Kilograms'], ['lb', 'Pounds']]),
      F('age', 'Age (months)', 5)
    ],
    run(v) {
      const unit = String(v.unit || 'kg');
      const raw = clamp(num(v.weight, 6.5), 1, 30);
      const kg = unit === 'lb' ? raw / 2.20462 : raw;
      const months = clamp(num(v.age, 5), 0, 48);
      const sizes = [
        ['Newborn (NB)', 0, 4.5],
        ['Size 1', 4, 6],
        ['Size 2', 5, 8],
        ['Size 3', 7, 13],
        ['Size 4', 9, 14],
        ['Size 5', 12, 17],
        ['Size 6', 16, 22],
        ['Size 7 / pull-up', 21, 30]
      ];
      let pick = sizes[0];
      for (let i = 0; i < sizes.length; i++) {
        if (kg >= sizes[i][1] && kg <= sizes[i][2]) { pick = sizes[i]; break; }
        if (kg > sizes[i][2]) pick = sizes[i];
      }
      const idx = sizes.findIndex((s) => s[0] === pick[0]);
      const changes = months < 1 ? 10 : months < 6 ? 8 : months < 12 ? 7 : months < 24 ? 6 : 5;
      const out = [];
      out.push(head('Nappy size'));
      out.push(kv('Weight', nf(kg, 2) + ' kg (' + nf(kg * 2.20462, 1) + ' lb)'));
      out.push(kv('Age', nf(months, 1) + ' months'));
      out.push(kv('Suggested size', pick[0]));
      out.push(kv('Size weight band', nf(pick[1], 1) + ' - ' + nf(pick[2], 1) + ' kg'));
      out.push(kv('Next size up at', idx + 1 < sizes.length ? nf(sizes[idx + 1][1], 1) + ' kg (' + sizes[idx + 1][0] + ')' : 'top of the range'));
      out.push('');
      out.push(sub('Daily use'));
      out.push(kv('Changes per day', String(changes)));
      out.push(kv('Nappies per week', fmt(changes * 7, 0)));
      out.push(kv('To keep at home', fmt(changes * 7, 0) + ' plus one spare pack'));
      out.push(kv('Wet nappies expected', months < 1 ? 'at least 6 a day after day 5' : '5-6 heavy wet nappies a day'));
      out.push('');
      out.push(sub('Fit checks'));
      out.push(kv('Leg cuffs', 'snug, no red marks, no gaps'));
      out.push(kv('Waist', 'two fingers fit under the band'));
      out.push(kv('Leaks', 'usually means too small, or the cuffs are tucked in'));
      out.push(kv('Red marks', 'usually means too tight - go up a size'));
      out.push('');
      out.push(sub('Full size table (kg)'));
      out.push(row(['Size', 'From', 'To'], [-16, -6, -6]));
      sizes.forEach((s) => out.push(row([s[0], nf(s[1], 1), nf(s[2], 1)], [-16, -6, -6])));
      out.push('');
      out.push('Bands differ between brands, so use the pack in front of you as the final');
      out.push('word. A size up overnight often fixes leaks better than extra changes.');
      out.push('See a doctor for very few wet nappies, blood in the nappy or persistent rash.');
      return out.join('\n');
    }
  });

  add({
    id: 'how-much-weight-should-i-lose',
    name: 'How Much Weight Should I Lose?',
    group: 'Health Calculators',
    desc: 'Compare current weight with the healthy BMI range for your height and set a realistic timeline.',
    fields: [
      F('height', 'Height (cm)', 168),
      F('weight', 'Current weight (kg)', 82),
      F('age', 'Age (years)', 38),
      S('sex', 'Sex', 'female', SEX),
      S('rate', 'Planned loss rate', 'steady', [['gentle', 'Gentle (0.25 kg/week)'], ['steady', 'Steady (0.5 kg/week)'], ['fast', 'Faster (0.75 kg/week)']])
    ],
    run(v) {
      const h = clamp(num(v.height, 168), 120, 220);
      const wt = clamp(num(v.weight, 82), 30, 250);
      const age = clamp(Math.round(num(v.age, 38)), 15, 90);
      const sex = String(v.sex || 'female');
      const rateSel = String(v.rate || 'steady');
      const rate = rateSel === 'gentle' ? 0.25 : rateSel === 'fast' ? 0.75 : 0.5;
      const bmi = safeDiv(wt, Math.pow(h / 100, 2), 0);
      const lo = 18.5 * Math.pow(h / 100, 2);
      const hi = 24.9 * Math.pow(h / 100, 2);
      const mid = 22 * Math.pow(h / 100, 2);
      const excess = Math.max(0, wt - hi);
      const toMid = Math.max(0, wt - mid);
      const weeks = excess / rate;
      const bmr = 10 * wt + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161);
      const deficit = rate * 7700 / 7;
      const cat = bmi < 18.5 ? 'underweight' : bmi < 25 ? 'healthy range' : bmi < 30 ? 'overweight range' : bmi < 35 ? 'obesity class I' : bmi < 40 ? 'obesity class II' : 'obesity class III';
      const out = [];
      out.push(head('Weight and healthy range'));
      out.push(kv('Height', nf(h, 1) + ' cm'));
      out.push(kv('Current weight', nf(wt, 1) + ' kg (' + nf(wt * 2.20462, 1) + ' lb)'));
      out.push(kv('BMI', nf(bmi, 1) + ' (' + cat + ')'));
      out.push('');
      out.push(kv('Healthy BMI 18.5-24.9 range', nf(lo, 1) + ' - ' + nf(hi, 1) + ' kg'));
      out.push(kv('Mid-range target', nf(mid, 1) + ' kg'));
      out.push(kv('Above the healthy range by', nf(excess, 1) + ' kg'));
      out.push(kv('Loss to reach mid-range', toMid <= 0 ? 'none - already below' : nf(toMid, 1) + ' kg'));
      out.push('');
      out.push(sub('Timeline at ' + nf(rate, 2) + ' kg per week'));
      out.push(kv('Weeks to healthy range', excess > 0 ? nf(weeks, 1) + ' weeks (~' + nf(weeks / 4.345, 1) + ' months)' : 'already inside'));
      out.push(kv('First milestone (-5%)', nf(wt * 0.95, 1) + ' kg in ' + nf((wt * 0.05) / rate, 1) + ' weeks'));
      out.push(kv('Daily deficit needed', nf(Math.max(0, wt - hi) > 0 ? deficit : 0, 0) + ' kcal'));
      out.push(kv('Estimated BMR now', nf(bmr, 0) + ' kcal'));
      out.push(kv('Estimated BMR at target', nf(10 * hi + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161), 0) + ' kcal'));
      out.push('');
      out.push(sub('BMI bands'));
      out.push(kv('18.5 - 24.9', 'healthy weight'));
      out.push(kv('25 - 29.9', 'overweight'));
      out.push(kv('30 - 34.9', 'obesity class I'));
      out.push(kv('35 and above', 'obesity class II-III'));
      out.push(kv('Weight for BMI 25', nf(25 * Math.pow(h / 100, 2), 1) + ' kg'));
      out.push(kv('Weight for BMI 30', nf(30 * Math.pow(h / 100, 2), 1) + ' kg'));
      out.push('');
      out.push('Losing 5-10% of body weight already improves blood pressure, blood sugar and');
      out.push('joint load, so the healthy-BMI number is not the only worthwhile target. BMI');
      out.push('also ignores muscle mass and frame. Losing faster than 1% of body weight a');
      out.push('week tends to cost lean mass.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'insulin-sensitivity-factor-calculator',
    name: 'Insulin Sensitivity Factor Calculator',
    group: 'Health Calculators',
    desc: 'Estimate an insulin sensitivity factor and carb ratio from total daily insulin using the 1800 and 500 rules.',
    fields: [
      F('tdd', 'Total daily insulin dose (units)', 48),
      S('rule', 'High/low rule', '1800', [['1800', '1800 rule (rapid insulin)'], ['1700', '1700 rule'], ['1500', '1500 rule (regular insulin)'], ['2000', '2000 rule']]),
      F('current', 'Current glucose (mg/dL)', 210),
      F('target', 'Target glucose (mg/dL)', 110),
      F('carbs', 'Planned carbohydrate (g)', 45)
    ],
    run(v) {
      const tdd = clamp(num(v.tdd, 48), 4, 300);
      const rule = clamp(num(v.rule, 1800), 1000, 2500);
      const cur = clamp(num(v.current, 210), 40, 600);
      const tgt = clamp(num(v.target, 110), 70, 200);
      const carbs = clamp(num(v.carbs, 45), 0, 300);
      const isf = rule / tdd;
      const correct = (cur - tgt) / isf;
      const icr = 500 / tdd;
      const carbDose = carbs / icr;
      const safeCorrect = Math.max(0, cur < 70 ? 0 : correct);
      const out = [];
      out.push(head('Insulin dosing estimate'));
      out.push(kv('Total daily dose', nf(tdd, 0) + ' units'));
      out.push(kv('Rule used', String(rule)));
      out.push('');
      out.push(kv('ISF (correction factor)', '1 unit lowers glucose by ' + nf(isf, 0) + ' mg/dL'));
      out.push(kv('ISF in mmol/L', nf(isf / 18.0182, 1) + ' mmol/L per unit'));
      out.push(kv('Correction for current glucose', cur > tgt ? nf(safeCorrect, 1) + ' units' : 'none needed'));
      out.push(kv('Glucose gap', nf(cur - tgt, 0) + ' mg/dL'));
      out.push('');
      out.push(sub('Meal coverage'));
      out.push(kv('Insulin-to-carb ratio (500 rule)', '1 unit per ' + nf(icr, 1) + ' g carbs'));
      out.push(kv('Carb dose for ' + nf(carbs, 0) + ' g', nf(carbDose, 1) + ' units'));
      out.push(kv('Total suggested dose', nf(Math.max(0, safeCorrect) + carbDose, 1) + ' units'));
      out.push(kv('Share of TDD as basal guide', nf(tdd * 0.5, 0) + ' units (often 40-50%)'));
      out.push('');
      out.push(sub('Safety checks'));
      out.push(kv('Do not correct below', '70 mg/dL - treat the low first'));
      out.push(kv('Active insulin', 'subtract insulin on board before stacking doses'));
      out.push(kv('Rounding', 'pens usually step 0.5-1 unit, pumps 0.05-0.1'));
      out.push(kv('Exercise', 'reduce the dose before activity and check again after'));
      out.push(kv('Verify', 'confirm every factor with your diabetes team'));
      out.push('');
      out.push('The 1800 and 500 rules are starting points, not prescriptions: they assume a');
      out.push('typical insulin sensitivity and a stable TDD. Illness, steroids, hormones,');
      out.push('alcohol and exercise all shift these numbers. Never change an insulin dose');
      out.push('from a calculator alone - check with your diabetes team, and treat low blood');
      out.push('sugar immediately if it happens.');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  add({
    id: 'intermittent-fasting-calculator',
    name: 'Intermittent Fasting Calculator',
    group: 'Health Calculators',
    desc: 'Map a fasting protocol onto your day: windows, meal times and weekly structure.',
    fields: [
      S('protocol', 'Protocol', '16:8', [['16:8', '16:8 (16 h fast)'], ['18:6', '18:6'], ['20:4', '20:4'], ['14:10', '14:10 gentle'], ['5:2', '5:2 (two low days)'], ['omad', 'OMAD (one meal)']]),
      X('eatStart', 'First meal time (HH:MM)', '12:00'),
      X('wake', 'Wake time (HH:MM)', '07:00'),
      F('weight', 'Body weight (kg)', 74),
      S('goal', 'Goal', 'fat', [['fat', 'Fat loss'], ['maintain', 'Maintain'], ['health', 'General health']])
    ],
    run(v) {
      const protocol = String(v.protocol || '16:8');
      const start = parseClock(v.eatStart, 720);
      const wake = parseClock(v.wake, 420);
      const wt = clamp(num(v.weight, 74), 30, 220);
      const goal = String(v.goal || 'fat');
      const fastH = protocol === '18:6' ? 18 : protocol === '20:4' ? 20 : protocol === '14:10' ? 14 : protocol === '5:2' ? 24 : protocol === 'omad' ? 23 : 16;
      const eatH = 24 - fastH;
      const eatEnd = start + eatH * 60;
      const meals = protocol === 'omad' ? 1 : eatH <= 4 ? 2 : eatH <= 6 ? 2 : 3;
      const lowDay = Math.round(wt * 22);
      const out = [];
      out.push(head('Fasting schedule'));
      out.push(kv('Protocol', protocol));
      out.push(kv('Fast length', nf(fastH, 0) + ' h, eating window ' + nf(eatH, 0) + ' h'));
      out.push(kv('Wake time', clock(wake)));
      out.push('');
      if (protocol === '5:2') {
        out.push(sub('5:2 weekly pattern'));
        out.push(kv('Low days', '2 non-consecutive days, about ' + fmt(lowDay, 0) + ' kcal each'));
        out.push(kv('Example', 'Monday and Thursday'));
        out.push(kv('Normal days', '5 days at maintenance calories'));
        out.push(kv('Meal idea', 'two small meals of ' + fmt(lowDay / 2, 0) + ' kcal, plenty of vegetables and protein'));
      } else {
        out.push(sub('Today'));
        out.push(kv('Window opens (first meal)', clock(start)));
        out.push(kv('Window closes (last bite)', clock(eatEnd)));
        out.push(kv('Meals', String(meals) + (meals === 1 ? ' meal' : ' meals') + ' inside the window'));
        const awakeFast = Math.max(0, (start - wake) / 60) + Math.max(0, (wake + 16 * 60 - eatEnd) / 60);
        out.push(kv('Awake hours fasting', nf(awakeFast, 1) + ' h (of a 16 h waking day)'));
        out.push(kv('Window', clock(start) + ' - ' + clock(eatEnd)));
        out.push(kv('Hydration while fasting', nf(clamp(wt * 0.035, 1.5, 4.5), 1) + ' L of water, plus black coffee or plain tea'));
      }
      out.push('');
      out.push(sub('Meal plan inside the window'));
      out.push(row(['Time', 'Meal', 'Protein target'], [-7, -24, -14]));
      const protein = Math.round(wt * (goal === 'fat' ? 2.0 : 1.6));
      for (let i = 0; i < meals; i++) {
        const t = start + Math.round((eatH * 60 * (i + 0.5)) / meals);
        out.push(row([clock(t), 'Meal ' + (i + 1) + ' of ' + meals, Math.round(protein / meals) + ' g'], [-7, -24, -14]));
      }
      out.push('');
      out.push(sub('Weekly structure'));
      out.push(kv('Days per week', protocol === '5:2' ? '2 low, 5 normal' : '5-6, with 1 flexible day'));
      out.push(kv('Break the fast gently', 'protein and fibre first, not a large refined-carb meal'));
      out.push(kv('Hard training', 'place it near the end of the fast or inside the window'));
      out.push(kv('Sleep', 'keep a consistent bedtime; short sleep raises hunger'));
      out.push('');
      out.push('Fasting does not change the calories that decide weight loss, and total protein');
      out.push('and food quality still matter most. Skip fasting if pregnant or breastfeeding,');
      out.push('under 18, or if you have a history of disordered eating or take insulin or');
      out.push('sulfonylureas - talk to your clinician first.');
      out.push(NOTE);
      return out.join('\n');
    }
  });
})();
