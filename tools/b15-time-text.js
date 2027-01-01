(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, itemsList, numList } = window.B15_HELPERS;
  const add = window.B15_ADD;

  // --- Date/Time Helpers ---
  const parseDate = (s, fb = new Date()) => {
    if (!s) return new Date(fb.getTime());
    const d = new Date(s + (String(s).length === 10 ? 'T00:00:00Z' : ''));
    return isNaN(d.getTime()) ? new Date(fb.getTime()) : d;
  };
  const isoDay = (d) => d.toISOString().slice(0, 10);
  const diffBreakdown = (d1, d2) => {
    const ms = d2.getTime() - d1.getTime();
    const abs = Math.abs(ms);
    const days = Math.floor(abs / 86400000);
    const hrs = Math.floor((abs % 86400000) / 3600000);
    const mins = Math.floor((abs % 3600000) / 60000);
    const secs = Math.floor((abs % 60000) / 1000);
    const years = Math.floor(days / 365.2425);
    const remDays = days - Math.floor(years * 365.2425);
    const months = Math.floor(remDays / 30.4375);
    const dRem = Math.floor(remDays - months * 30.4375);
    return { ms, sign: ms < 0 ? -1 : 1, days, hrs, mins, secs, years, months, dRem, totalHours: abs / 3600000 };
  };
  const toJulian = (d) => d.getTime() / 86400000 + 2440587.5;
  const fromJulian = (jd) => new Date((jd - 2440587.5) * 86400000);
  const seasonDate = (year, type) => {
    // Meeus approximate equinox/solstice UTC date
    const y = (year - 2000) / 1000;
    let jd;
    if (type === 'spring') jd = 2451623.80984 + 365242.37404 * y + 0.05169 * y * y - 0.00411 * y * y * y - 0.00057 * y * y * y * y;
    else if (type === 'summer') jd = 2451716.56767 + 365241.62603 * y + 0.00325 * y * y + 0.00888 * y * y * y - 0.00030 * y * y * y * y;
    else if (type === 'autumn') jd = 2451810.21715 + 365242.01767 * y - 0.11575 * y * y + 0.00337 * y * y * y + 0.00078 * y * y * y * y;
    else jd = 2451900.05952 + 365242.74049 * y - 0.06223 * y * y - 0.00823 * y * y * y + 0.00032 * y * y * y * y;
    return fromJulian(jd);
  };
  const gregorianToHijri = (d) => {
    const jd = Math.floor(toJulian(d) + 0.5);
    let l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const m = Math.floor((24 * l) / 709);
    const day = l - Math.floor((709 * m) / 24);
    const yr = 30 * n + j - 30;
    const names = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Thani', 'Rajab', 'Sha ban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'];
    return `${day} ${names[clamp(m - 1, 0, 11)]} ${yr} AH`;
  };
  const gregorianToHebrewApprox = (d) => {
    try {
      return new Intl.DateTimeFormat('en-US-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
    } catch {
      const y = d.getUTCFullYear() + 3760 + (d.getUTCMonth() >= 8 ? 1 : 0);
      return `Approx Hebrew Year ${y} (Intl calendar unavailable)`;
    }
  };
  const lunarAge = (d) => {
    const synodic = 29.530588853;
    const knownNew = Date.UTC(2000, 0, 6, 18, 14, 0);
    const daysSince = (d.getTime() - knownNew) / 86400000;
    const age = ((daysSince % synodic) + synodic) % synodic;
    const illum = 0.5 * (1 - Math.cos((2 * Math.PI * age) / synodic)) * 100;
    const phase = age < 1.84 ? 'New Moon' : age < 5.53 ? 'Waxing Crescent' : age < 9.22 ? 'First Quarter' : age < 12.91 ? 'Waxing Gibbous' : age < 16.61 ? 'Full Moon' : age < 20.30 ? 'Waning Gibbous' : age < 23.99 ? 'Last Quarter' : age < 27.68 ? 'Waning Crescent' : 'New Moon';
    return { age, illum, phase, lunarDay: Math.floor(age) + 1 };
  };
  const parseHM = (s) => {
    const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return null;
    return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + (m[3] ? parseInt(m[3], 10) : 0);
  };
  const fmtHMS = (sec) => {
    const s = Math.max(0, Math.round(sec));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  // --- TIME & DATE TOOLS (42) ---
  add({ id: 'b15-anniversary-calculator', group: 'Time & Date', cat: 'math', name: 'Anniversary Calculator', desc: 'Calculate years, days, next anniversary date, and traditional gift milestone.', fields: [{ k: 'start', l: 'Anniversary Start Date', t: 'text', v: '2020-05-15' }], run: (v) => {
    const s = parseDate(v.start); const now = new Date();
    const b = diffBreakdown(s, now);
    const next = new Date(Date.UTC(now.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()));
    if (next <= now) next.setUTCFullYear(next.getUTCFullYear() + 1);
    const toNext = Math.ceil((next - now) / 86400000);
    const yrs = Math.max(0, b.sign > 0 ? b.years : 0);
    const gifts = { 1: 'Paper', 2: 'Cotton', 3: 'Leather', 4: 'Fruit/Flowers', 5: 'Wood', 10: 'Tin/Aluminum', 15: 'Crystal', 20: 'China', 25: 'Silver', 30: 'Pearl', 40: 'Ruby', 50: 'Gold', 60: 'Diamond' };
    return `Elapsed: ${yrs} yrs, ${b.months} mo, ${b.dRem} days (${b.days} total days)\nNext Anniversary: ${isoDay(next)} (in ${toNext} days)\nMilestone Gift: ${gifts[yrs + 1] || 'Personal choice'}`;
  } });

  add({ id: 'b15-autumnal-equinox-day', group: 'Time & Date', cat: 'math', name: 'Autumnal Equinox Day', desc: 'Calculate approximate UTC date and time of the Autumnal Equinox.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => {
    const y = clamp(Math.round(num(v.year, 2027)), 1900, 2200);
    return `Autumnal Equinox (${y}): ${seasonDate(y, 'autumn').toUTCString()}`;
  } });

  add({ id: 'b15-calendar', group: 'Time & Date', cat: 'math', name: 'Monthly Calendar Generator', desc: 'Generate a clean plain-text calendar grid for any month and year.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }, { k: 'month', l: 'Month (1-12)', t: 'number', v: '1' }], run: (v) => {
    const y = clamp(Math.round(num(v.year, 2027)), 1900, 2200);
    const m = clamp(Math.round(num(v.month, 1)), 1, 12);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const pad = first.getUTCDay();
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    let out = `${months[m - 1]} ${y}\nSu Mo Tu We Th Fr Sa\n`;
    let row = '   '.repeat(pad);
    for (let d = 1; d <= days; d++) {
      row += String(d).padStart(2, ' ') + ' ';
      if ((pad + d) % 7 === 0 || d === days) { out += row.trimEnd() + '\n'; row = ''; }
    }
    return out.trimEnd();
  } });

  add({ id: 'b15-chronological-age-calculator', group: 'Time & Date', cat: 'math', name: 'Chronological Age Calculator', desc: 'Compute exact chronological age in years, months, days, weeks, and hours.', fields: [{ k: 'dob', l: 'Date of Birth (YYYY-MM-DD)', t: 'text', v: '2000-01-15' }, { k: 'asof', l: 'As of Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }], run: (v) => {
    const d1 = parseDate(v.dob), d2 = parseDate(v.asof);
    const b = diffBreakdown(d1, d2);
    return `Chronological Age: ${b.years} years, ${b.months} months, ${b.dRem} days\nTotal Days: ${b.days}\nTotal Weeks: ${fmt(b.days / 7, 1)}\nTotal Hours: ${fmt(b.totalHours, 0)}`;
  } });

  add({ id: 'b15-countdown-timer', group: 'Time & Date', cat: 'math', name: 'Countdown Timer Math', desc: 'Compute exact remaining days, hours, minutes, and seconds to a target date.', fields: [{ k: 'target', l: 'Target Date (YYYY-MM-DD)', t: 'text', v: '2027-12-31' }, { k: 'time', l: 'Target Time UTC (HH:MM)', t: 'text', v: '23:59' }], run: (v) => {
    const t = parseDate(`${v.target}T${v.time || '00:00'}:00Z`);
    const b = diffBreakdown(new Date(), t);
    const status = b.sign >= 0 ? 'Remaining' : 'Elapsed';
    return `${status}: ${b.days}d ${b.hrs}h ${b.mins}m ${b.secs}s\nTarget (UTC): ${t.toUTCString()}`;
  } });

  add({ id: 'b15-date-calculator', group: 'Time & Date', cat: 'math', name: 'Date Calculator', desc: 'Add or subtract days, weeks, months, or years from a date.', fields: [{ k: 'date', l: 'Start Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }, { k: 'op', l: 'Operation', t: 'select', v: 'add', opts: [['add','Add'],['sub','Subtract']] }, { k: 'amount', l: 'Amount', t: 'number', v: '45' }, { k: 'unit', l: 'Unit', t: 'select', v: 'days', opts: [['days','Days'],['weeks','Weeks'],['months','Months'],['years','Years']] }], run: (v) => {
    const d = parseDate(v.date);
    const amt = Math.round(num(v.amount, 0)) * (v.op === 'sub' ? -1 : 1);
    if (v.unit === 'days') d.setUTCDate(d.getUTCDate() + amt);
    else if (v.unit === 'weeks') d.setUTCDate(d.getUTCDate() + amt * 7);
    else if (v.unit === 'months') d.setUTCMonth(d.getUTCMonth() + amt);
    else d.setUTCFullYear(d.getUTCFullYear() + amt);
    const wd = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getUTCDay()];
    return `Result Date: ${isoDay(d)} (${wd})`;
  } });

  add({ id: 'b15-date-pattern-generator', group: 'Time & Date', cat: 'math', name: 'Date Pattern Generator', desc: 'Generate recurring dates by step interval.', fields: [{ k: 'start', l: 'Start Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }, { k: 'stepDays', l: 'Repeat Every N Days', t: 'number', v: '7' }, { k: 'count', l: 'Count', t: 'number', v: '10' }], run: (v) => {
    const d = parseDate(v.start);
    const step = clamp(Math.round(num(v.stepDays, 7)), 1, 3650);
    const n = clamp(Math.round(num(v.count, 10)), 1, 50);
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = new Date(d.getTime() + i * step * 86400000);
      out.push(`${i + 1}. ${isoDay(c)} (${c.toUTCString().slice(0, 3)})`);
    }
    return out.join('\n');
  } });

  add({ id: 'b15-days-in-month', group: 'Time & Date', cat: 'math', name: 'Days in Month Calculator', desc: 'Find number of days in a month and whether the year is a leap year.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }, { k: 'month', l: 'Month (1-12)', t: 'number', v: '2' }], run: (v) => {
    const y = Math.round(num(v.year, 2027)), m = clamp(Math.round(num(v.month, 2)), 1, 12);
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return `Month ${m}/${y}: ${days} days\nLeap Year: ${leap ? 'Yes' : 'No'}`;
  } });

  add({ id: 'b15-decimal-to-time-converter', group: 'Time & Date', cat: 'math', name: 'Decimal to Time Converter', desc: 'Convert decimal hours into HH:MM:SS format.', fields: [{ k: 'dec', l: 'Decimal Hours', t: 'number', v: '2.75' }], run: (v) => {
    const sec = num(v.dec, 0) * 3600;
    return `${v.dec} hrs = ${fmtHMS(sec)} (${fmt(num(v.dec) * 60, 2)} minutes)`;
  } });

  add({ id: 'b15-discord-timestamp-generator', group: 'Time & Date', cat: 'dev', name: 'Discord Timestamp Generator', desc: 'Generate all Discord dynamic timestamp tags for any date and time.', fields: [{ k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }, { k: 'time', l: 'Time UTC (HH:MM)', t: 'text', v: '18:30' }], run: (v) => {
    const ts = Math.floor(parseDate(`${v.date}T${v.time || '00:00'}:00Z`).getTime() / 1000);
    return [`Default: <t:${ts}>`, `Short Time: <t:${ts}:t>`, `Long Time: <t:${ts}:T>`, `Short Date: <t:${ts}:d>`, `Long Date: <t:${ts}:D>`, `Short Date/Time: <t:${ts}:f>`, `Long Date/Time: <t:${ts}:F>`, `Relative: <t:${ts}:R>`].join('\n');
  } });

  add({ id: 'b15-first-day-of-autumn', group: 'Time & Date', cat: 'math', name: 'First Day of Autumn', desc: 'Get the Northern Hemisphere astronomical first day of autumn.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `First Day of Autumn (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'autumn').toUTCString()}\nMeteorological: September 1` });
  add({ id: 'b15-first-day-of-spring', group: 'Time & Date', cat: 'math', name: 'First Day of Spring', desc: 'Get the Northern Hemisphere astronomical first day of spring.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `First Day of Spring (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'spring').toUTCString()}\nMeteorological: March 1` });
  add({ id: 'b15-first-day-of-summer', group: 'Time & Date', cat: 'math', name: 'First Day of Summer', desc: 'Get the Northern Hemisphere astronomical first day of summer.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `First Day of Summer (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'summer').toUTCString()}\nMeteorological: June 1` });
  add({ id: 'b15-first-day-of-winter', group: 'Time & Date', cat: 'math', name: 'First Day of Winter', desc: 'Get the Northern Hemisphere astronomical first day of winter.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `First Day of Winter (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'winter').toUTCString()}\nMeteorological: December 1` });

  add({ id: 'b15-half-birthday-calculator', group: 'Time & Date', cat: 'math', name: 'Half Birthday Calculator', desc: 'Find your next half birthday (+6 months from birth date).', fields: [{ k: 'dob', l: 'Birthday (YYYY-MM-DD)', t: 'text', v: '2000-03-15' }], run: (v) => {
    const d = parseDate(v.dob);
    const half = new Date(Date.UTC(new Date().getUTCFullYear(), d.getUTCMonth() + 6, d.getUTCDate()));
    if (half < new Date()) half.setUTCFullYear(half.getUTCFullYear() + 1);
    return `Next Half Birthday: ${isoDay(half)} (${half.toUTCString().slice(0, 16)})`;
  } });

  add({ id: 'b15-halfway-date-calculator', group: 'Time & Date', cat: 'math', name: 'Halfway Date Calculator', desc: 'Find the exact midpoint date between two dates.', fields: [{ k: 'd1', l: 'Start Date', t: 'text', v: '2027-01-01' }, { k: 'd2', l: 'End Date', t: 'text', v: '2027-12-31' }], run: (v) => {
    const a = parseDate(v.d1), b = parseDate(v.d2);
    const mid = new Date((a.getTime() + b.getTime()) / 2);
    return `Halfway Date: ${mid.toUTCString()}\nSpan: ${fmt(Math.abs(b - a) / 86400000, 1)} days`;
  } });

  add({ id: 'b15-hebrew-calendar-converter', group: 'Time & Date', cat: 'math', name: 'Hebrew Calendar Converter', desc: 'Convert a Gregorian date to the Hebrew calendar.', fields: [{ k: 'date', l: 'Gregorian Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }], run: (v) => {
    const d = parseDate(v.date);
    return `Gregorian: ${isoDay(d)}\nHebrew: ${gregorianToHebrewApprox(d)}`;
  } });

  add({ id: 'b15-hijri-calendar-converter', group: 'Time & Date', cat: 'math', name: 'Hijri Calendar Converter', desc: 'Convert a Gregorian date to the Islamic Hijri calendar (tabular estimate).', fields: [{ k: 'date', l: 'Gregorian Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }], run: (v) => {
    const d = parseDate(v.date);
    return `Gregorian: ${isoDay(d)}\nHijri (approx): ${gregorianToHijri(d)}\nNote: Local moon sighting can shift by ±1 day.`;
  } });

  add({ id: 'b15-hours-calculator', group: 'Time & Date', cat: 'math', name: 'Hours Calculator', desc: 'Calculate duration between start and end times minus break minutes.', fields: [{ k: 'start', l: 'Start Time (HH:MM)', t: 'text', v: '09:00' }, { k: 'end', l: 'End Time (HH:MM)', t: 'text', v: '17:30' }, { k: 'brk', l: 'Break (minutes)', t: 'number', v: '30' }], run: (v) => {
    const s = parseHM(v.start), e = parseHM(v.end);
    if (s === null || e === null) return 'Use HH:MM format (e.g. 09:00).';
    let diff = e - s; if (diff < 0) diff += 86400;
    diff = Math.max(0, diff - num(v.brk, 0) * 60);
    return `Worked Duration: ${fmtHMS(diff)}\nDecimal Hours: ${fmt(diff / 3600, 2)} hrs`;
  } });

  add({ id: 'b15-how-long-ago-calculator', group: 'Time & Date', cat: 'math', name: 'How Long Ago Calculator', desc: 'See how long ago a past date occurred.', fields: [{ k: 'date', l: 'Past Date (YYYY-MM-DD)', t: 'text', v: '2020-01-01' }], run: (v) => {
    const b = diffBreakdown(parseDate(v.date), new Date());
    return `${b.years} years, ${b.months} months, ${b.dRem} days ago\nTotal: ${b.days} days (${fmt(b.totalHours, 0)} hours)`;
  } });

  add({ id: 'b15-how-long-until-calculator', group: 'Time & Date', cat: 'math', name: 'How Long Until Calculator', desc: 'See how much time remains until a future date.', fields: [{ k: 'date', l: 'Future Date (YYYY-MM-DD)', t: 'text', v: '2028-01-01' }], run: (v) => {
    const b = diffBreakdown(new Date(), parseDate(v.date));
    return `${b.sign >= 0 ? 'In ' : ''}${b.years} years, ${b.months} months, ${b.dRem} days${b.sign < 0 ? ' ago' : ''}\nTotal: ${b.days} days (${fmt(b.days / 7, 1)} weeks)`;
  } });

  add({ id: 'b15-is-it-april-fools-day', group: 'Time & Date', cat: 'math', name: 'Is it April Fools Day?', desc: 'Check if today (or a date) is April 1 and days until the next one.', fields: [{ k: 'date', l: 'Check Date (YYYY-MM-DD, blank=today)', t: 'text', v: '' }], run: (v) => {
    const d = v.date ? parseDate(v.date) : new Date();
    const isAF = d.getUTCMonth() === 3 && d.getUTCDate() === 1;
    let next = new Date(Date.UTC(d.getUTCFullYear(), 3, 1));
    if (next <= d) next.setUTCFullYear(next.getUTCFullYear() + 1);
    return isAF ? 'YES! It is April Fools Day (April 1).' : `NO. Next April Fools Day is ${isoDay(next)} (${Math.ceil((next - d) / 86400000)} days away).`;
  } });

  add({ id: 'b15-is-it-christmas', group: 'Time & Date', cat: 'math', name: 'Is it Christmas?', desc: 'Check if today (or a date) is December 25 and countdown to Christmas.', fields: [{ k: 'date', l: 'Check Date (YYYY-MM-DD, blank=today)', t: 'text', v: '' }], run: (v) => {
    const d = v.date ? parseDate(v.date) : new Date();
    const isX = d.getUTCMonth() === 11 && d.getUTCDate() === 25;
    let next = new Date(Date.UTC(d.getUTCFullYear(), 11, 25));
    if (next <= d) next.setUTCFullYear(next.getUTCFullYear() + 1);
    return isX ? 'YES! Merry Christmas (Dec 25)!' : `NO. Next Christmas is ${isoDay(next)} (${Math.ceil((next - d) / 86400000)} days away).`;
  } });

  add({ id: 'b15-iso-8601-date-formatter', group: 'Time & Date', cat: 'dev', name: 'ISO 8601 Date Formatter', desc: 'Format any date into ISO 8601 UTC, date-only, week, and Unix formats.', fields: [{ k: 'input', l: 'Date String', t: 'text', v: '2027-01-01 12:30:00Z' }], run: (v) => {
    const d = new Date(v.input || Date.now());
    if (isNaN(d.getTime())) return 'Invalid date string.';
    const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const doy = Math.floor((d - start) / 86400000) + 1;
    const week = Math.ceil((doy + start.getUTCDay()) / 7);
    return `ISO Full: ${d.toISOString()}\nDate Only: ${isoDay(d)}\nOrdinal: ${d.getUTCFullYear()}-${String(doy).padStart(3, '0')}\nWeek: ${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}\nUnix (s): ${Math.floor(d.getTime() / 1000)}`;
  } });

  add({ id: 'b15-julian-date-converter', group: 'Time & Date', cat: 'math', name: 'Julian Date Converter', desc: 'Convert between Gregorian date and Julian Day Number (JDN / JD).', fields: [{ k: 'mode', l: 'Direction', t: 'select', v: 'g2j', opts: [['g2j','Gregorian to Julian'],['j2g','Julian to Gregorian']] }, { k: 'val', l: 'Date (YYYY-MM-DD) or JD Number', t: 'text', v: '2027-01-01' }], run: (v) => {
    if (v.mode === 'j2g') {
      const jd = num(v.val, 2461406.5);
      return `JD ${jd} = ${fromJulian(jd).toUTCString()}`;
    }
    const d = parseDate(v.val);
    const jd = toJulian(d);
    return `UTC: ${d.toUTCString()}\nJulian Date (JD): ${fmt(jd, 5)}\nModified JD (MJD): ${fmt(jd - 2400000.5, 5)}`;
  } });

  add({ id: 'b15-lunar-calendar-converter', group: 'Time & Date', cat: 'math', name: 'Lunar Calendar Converter', desc: 'Calculate lunar age, illumination percent, and moon phase for any date.', fields: [{ k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }], run: (v) => {
    const l = lunarAge(parseDate(v.date));
    return `Moon Phase: ${l.phase}\nLunar Day: ${l.lunarDay} / 30\nAge: ${fmt(l.age, 2)} days\nIllumination: ${fmt(l.illum, 1)}%`;
  } });

  add({ id: 'b15-military-time-converter', group: 'Time & Date', cat: 'math', name: 'Military Time Converter', desc: 'Convert between 12-hour AM/PM and 24-hour military time.', fields: [{ k: 'time', l: 'Time (e.g. 1430, 14:30, or 2:30 PM)', t: 'text', v: '2:30 PM' }], run: (v) => {
    const s = String(v.time || '').trim().toUpperCase();
    const ampm = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (ampm) {
      let h = parseInt(ampm[1], 10); const m = parseInt(ampm[2], 10);
      if (ampm[3] === 'PM' && h < 12) h += 12;
      if (ampm[3] === 'AM' && h === 12) h = 0;
      return `Military Time: ${String(h).padStart(2, '0')}${String(m).padStart(2, '0')} hrs (${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')})`;
    }
    const mil = s.match(/^(\d{2}):?(\d{2})$/);
    if (mil) {
      const h = clamp(parseInt(mil[1], 10), 0, 23), m = clamp(parseInt(mil[2], 10), 0, 59);
      const suf = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `12-Hour Time: ${h12}:${String(m).padStart(2, '0')} ${suf}`;
    }
    return 'Enter like "2:30 PM", "14:30", or "1430".';
  } });

  add({ id: 'b15-new-year-countdown', group: 'Time & Date', cat: 'math', name: 'New Year Countdown', desc: 'Countdown to the next January 1 New Year.', fields: [{ k: 'year', l: 'Target Year (0 = next)', t: 'number', v: '0' }], run: (v) => {
    const now = new Date();
    const yr = num(v.year, 0) > 0 ? Math.round(num(v.year)) : now.getUTCFullYear() + 1;
    const t = new Date(Date.UTC(yr, 0, 1));
    const b = diffBreakdown(now, t);
    return `Countdown to Jan 1, ${yr}: ${b.days}d ${b.hrs}h ${b.mins}m ${b.secs}s`;
  } });

  add({ id: 'b15-notice-period-calculator', group: 'Time & Date', cat: 'math', name: 'Notice Period Calculator', desc: 'Compute your exact last working day from resignation date and notice length.', fields: [{ k: 'resign', l: 'Resignation Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }, { k: 'days', l: 'Notice Period (days)', t: 'number', v: '30' }], run: (v) => {
    const d = parseDate(v.resign);
    const n = Math.max(0, Math.round(num(v.days, 30)));
    d.setUTCDate(d.getUTCDate() + n);
    return `Last Day (${n} calendar days): ${isoDay(d)} (${d.toUTCString().slice(0, 16)})`;
  } });

  add({ id: 'b15-online-alarm-clock', group: 'Time & Date', cat: 'math', name: 'Alarm Time & Sleep Offset Helper', desc: 'Calculate exact alarm wake-up time and minutes remaining from a start time.', fields: [{ k: 'now', l: 'Current Time (HH:MM)', t: 'text', v: '23:00' }, { k: 'alarm', l: 'Alarm Time (HH:MM)', t: 'text', v: '06:30' }], run: (v) => {
    const a = parseHM(v.now), b = parseHM(v.alarm);
    if (a === null || b === null) return 'Use HH:MM format.';
    let diff = b - a; if (diff <= 0) diff += 86400;
    return `Alarm set for ${v.alarm} -> rings in ${fmtHMS(diff)} (${fmt(diff / 5400, 1)} sleep cycles of 90m)`;
  } });

  add({ id: 'b15-online-stopwatch', group: 'Time & Date', cat: 'math', name: 'Stopwatch Split & Pace Calculator', desc: 'Analyze stopwatch lap splits: total time, average lap, fastest, and slowest.', fields: [{ k: 'laps', l: 'Lap times in seconds (comma/newline)', t: 'textarea', v: '62.4, 60.1, 59.8, 61.5, 58.9', rows: 2 }], run: (v) => {
    const arr = numList(v.laps);
    if (!arr.length) return 'Enter numeric lap times in seconds.';
    const sum = arr.reduce((a, b) => a + b, 0);
    return `Total: ${fmtHMS(sum)} (${fmt(sum, 2)} s)\nLaps: ${arr.length}\nAverage: ${fmt(sum / arr.length, 2)} s\nFastest: ${fmt(Math.min(...arr), 2)} s\nSlowest: ${fmt(Math.max(...arr), 2)} s`;
  } });

  add({ id: 'b15-prayer-times', group: 'Time & Date', cat: 'math', name: 'Prayer Times Solar Estimator', desc: 'Approximate solar Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha times by latitude/longitude.', fields: [{ k: 'lat', l: 'Latitude (°)', t: 'number', v: '26.91' }, { k: 'lon', l: 'Longitude (°)', t: 'number', v: '75.78' }, { k: 'tz', l: 'UTC Offset (hours)', t: 'number', v: '5.5' }, { k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' }], run: (v) => {
    const lat = num(v.lat, 26.91) * Math.PI / 180;
    const lon = num(v.lon, 75.78), tz = num(v.tz, 5.5);
    const d = parseDate(v.date);
    const doy = Math.floor((d - new Date(Date.UTC(d.getUTCFullYear(), 0, 1))) / 86400000) + 1;
    const g = (2 * Math.PI / 365) * (doy - 1);
    const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
    const noon = 12 + tz - lon / 15 - eqTime / 60;
    const ha = (deg) => {
      const c = (Math.cos((90 + deg) * Math.PI / 180) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
      return Math.abs(c) > 1 ? null : Math.acos(c) * 180 / Math.PI / 15;
    };
    const fH = (h) => h === null ? 'N/A' : fmtHMS(((h % 24) + 24) % 24 * 3600).slice(0, 5);
    const s = ha(0.833), fajr = ha(18), isha = ha(17);
    const asrAngle = Math.atan(1 + Math.tan(Math.abs(lat - decl)));
    const cAsr = (Math.sin(Math.PI / 2 - asrAngle) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
    const asr = Math.abs(cAsr) > 1 ? null : Math.acos(cAsr) * 180 / Math.PI / 15;
    return `Approx Solar Times (${isoDay(d)}):\nFajr: ${fH(fajr !== null ? noon - fajr : null)}\nSunrise: ${fH(s !== null ? noon - s : null)}\nDhuhr: ${fH(noon)}\nAsr (Shafi): ${fH(asr !== null ? noon + asr : null)}\nMaghrib: ${fH(s !== null ? noon + s : null)}\nIsha: ${fH(isha !== null ? noon + isha : null)}`;
  } });

  add({ id: 'b15-retirement-countdown', group: 'Time & Date', cat: 'math', name: 'Retirement Countdown', desc: 'Calculate years, months, and days left until your retirement age.', fields: [{ k: 'dob', l: 'Date of Birth', t: 'text', v: '1995-06-15' }, { k: 'retireAge', l: 'Retirement Age', t: 'number', v: '60' }], run: (v) => {
    const dob = parseDate(v.dob);
    const ret = new Date(Date.UTC(dob.getUTCFullYear() + Math.round(num(v.retireAge, 60)), dob.getUTCMonth(), dob.getUTCDate()));
    const b = diffBreakdown(new Date(), ret);
    return `Retirement Date: ${isoDay(ret)}\nTime Left: ${b.years}y ${b.months}m ${b.dRem}d (${b.days} days)`;
  } });

  add({ id: 'b15-sentence-reduction-calculator', group: 'Time & Date', cat: 'math', name: 'Sentence Reduction Calculator', desc: 'Estimate reduced duration from good-time percentage credit (informational only).', fields: [{ k: 'days', l: 'Original Term (days)', t: 'number', v: '365' }, { k: 'creditPct', l: 'Credit / Reduction (%)', t: 'number', v: '15' }, { k: 'served', l: 'Days Already Served', t: 'number', v: '90' }], run: (v) => {
    const orig = Math.max(0, num(v.days, 365)), pct = clamp(num(v.creditPct, 15), 0, 100);
    const served = Math.max(0, num(v.served, 0));
    const reduced = orig * (1 - pct / 100);
    const left = Math.max(0, reduced - served);
    return `Reduced Term: ${fmt(reduced, 1)} days (${fmt(orig - reduced, 1)} days saved)\nRemaining: ${fmt(left, 1)} days\nNote: Informational math only; laws vary by jurisdiction.`;
  } });

  add({ id: 'b15-sobriety-calculator', group: 'Time & Date', cat: 'math', name: 'Sobriety Calculator', desc: 'Track sober days, weeks, months, and estimated money saved.', fields: [{ k: 'start', l: 'Sobriety Start Date', t: 'text', v: '2026-01-01' }, { k: 'dailyCost', l: 'Daily Spend Saved', t: 'number', v: '150' }], run: (v) => {
    const b = diffBreakdown(parseDate(v.start), new Date());
    const saved = b.days * num(v.dailyCost, 0);
    return `Sober For: ${b.years}y ${b.months}m ${b.dRem}d (${b.days} days)\nTotal Hours: ${fmt(b.totalHours, 0)}\nEstimated Money Saved: ${fmt(saved, 2)}`;
  } });

  add({ id: 'b15-statute-of-limitations-calculator', group: 'Time & Date', cat: 'math', name: 'Statute of Limitations Calculator', desc: 'Compute a filing deadline date by adding statutory years (informational).', fields: [{ k: 'incident', l: 'Incident Date', t: 'text', v: '2025-05-01' }, { k: 'years', l: 'Limitation Period (years)', t: 'number', v: '3' }], run: (v) => {
    const d = parseDate(v.incident);
    d.setUTCFullYear(d.getUTCFullYear() + Math.round(num(v.years, 3)));
    const b = diffBreakdown(new Date(), d);
    return `Deadline Estimate: ${isoDay(d)}\nStatus: ${b.sign >= 0 ? `${b.days} days remaining` : `Expired ${b.days} days ago`}\nDisclaimer: Not legal advice; verify local statutes.`;
  } });

  add({ id: 'b15-summer-solstice-day', group: 'Time & Date', cat: 'math', name: 'Summer Solstice Day', desc: 'Calculate approximate UTC date and time of the Summer Solstice.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `Summer Solstice (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'summer').toUTCString()}` });

  add({ id: 'b15-time-calculator', group: 'Time & Date', cat: 'math', name: 'Time Calculator', desc: 'Add or subtract two HH:MM:SS durations.', fields: [{ k: 't1', l: 'Time 1 (HH:MM:SS)', t: 'text', v: '02:45:30' }, { k: 'op', l: 'Operation', t: 'select', v: 'add', opts: [['add','Add'],['sub','Subtract']] }, { k: 't2', l: 'Time 2 (HH:MM:SS)', t: 'text', v: '01:30:45' }], run: (v) => {
    const a = parseHM(v.t1), b = parseHM(v.t2);
    if (a === null || b === null) return 'Use HH:MM or HH:MM:SS format.';
    const res = v.op === 'sub' ? a - b : a + b;
    return `Result: ${res < 0 ? '-' : ''}${fmtHMS(Math.abs(res))} (${fmt(res / 3600, 4)} hrs)`;
  } });

  add({ id: 'b15-time-to-decimal-converter', group: 'Time & Date', cat: 'math', name: 'Time to Decimal Converter', desc: 'Convert HH:MM:SS into decimal hours, minutes, and seconds.', fields: [{ k: 't', l: 'Time (HH:MM:SS)', t: 'text', v: '02:45:00' }], run: (v) => {
    const s = parseHM(v.t);
    if (s === null) return 'Use HH:MM or HH:MM:SS format.';
    return `Decimal Hours: ${fmt(s / 3600, 4)}\nTotal Minutes: ${fmt(s / 60, 2)}\nTotal Seconds: ${s}`;
  } });

  add({ id: 'b15-unix-time-converter', group: 'Time & Date', cat: 'dev', name: 'Unix Time Converter', desc: 'Convert between Unix epoch seconds/ms and ISO UTC date.', fields: [{ k: 'val', l: 'Unix Timestamp or ISO Date', t: 'text', v: '1798761600' }], run: (v) => {
    const raw = String(v.val || '').trim();
    if (/^-?\d+$/.test(raw)) {
      const n = Number(raw);
      const ms = Math.abs(n) > 1e12 ? n : n * 1000;
      const d = new Date(ms);
      return `UTC: ${d.toUTCString()}\nISO: ${d.toISOString()}\nSeconds: ${Math.floor(ms / 1000)}\nMilliseconds: ${ms}`;
    }
    const d = new Date(raw || Date.now());
    if (isNaN(d.getTime())) return 'Invalid timestamp or date.';
    return `Unix Seconds: ${Math.floor(d.getTime() / 1000)}\nUnix Milliseconds: ${d.getTime()}\nISO: ${d.toISOString()}`;
  } });

  add({ id: 'b15-vernal-equinox-day', group: 'Time & Date', cat: 'math', name: 'Vernal Equinox Day', desc: 'Calculate approximate UTC date and time of the Vernal Equinox.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `Vernal Equinox (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'spring').toUTCString()}` });
  add({ id: 'b15-winter-solstice-day', group: 'Time & Date', cat: 'math', name: 'Winter Solstice Day', desc: 'Calculate approximate UTC date and time of the Winter Solstice.', fields: [{ k: 'year', l: 'Year', t: 'number', v: '2027' }], run: (v) => `Winter Solstice (${Math.round(num(v.year, 2027))}): ${seasonDate(Math.round(num(v.year, 2027)), 'winter').toUTCString()}` });

  // --- EXTRA MATH / FINANCE / TEXT TOOLS (12) ---
  add({ id: 'b15-ab-test-sample-size', group: 'Math & Finance', cat: 'math', name: 'A/B Test Sample Size Calculator', desc: 'Estimate sample size per variant for two-proportion z-test.', fields: [{ k: 'p1', l: 'Baseline Conversion (%)', t: 'number', v: '5' }, { k: 'mde', l: 'Min Detectable Lift (rel %)', t: 'number', v: '20' }, { k: 'alpha', l: 'Significance α', t: 'number', v: '0.05' }], run: (v) => {
    const p1 = clamp(num(v.p1, 5) / 100, 0.0001, 0.9999);
    const p2 = clamp(p1 * (1 + num(v.mde, 20) / 100), 0.0001, 0.9999);
    const za = num(v.alpha, 0.05) <= 0.01 ? 2.576 : 1.96;
    const zb = 0.8416; // 80% power
    const pbar = (p1 + p2) / 2;
    const n = Math.ceil(Math.pow(za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2) / Math.max(1e-12, Math.pow(p2 - p1, 2)));
    return `Sample per Variant: ${fmt(n, 0)}\nTotal Both Variants: ${fmt(n * 2, 0)}\nTarget Rate: ${fmt(p2 * 100, 2)}% (80% power)`;
  } });

  add({ id: 'b15-amicable-number-checker', group: 'Math & Finance', cat: 'math', name: 'Amicable Number Checker', desc: 'Check if two positive integers form an amicable pair (e.g. 220 & 284).', fields: [{ k: 'a', l: 'Number A', t: 'number', v: '220' }, { k: 'b', l: 'Number B', t: 'number', v: '284' }], run: (v) => {
    const divSum = (n) => { let s = n > 1 ? 1 : 0; for (let i = 2; i * i <= n; i++) if (n % i === 0) { s += i; if (i !== n / i) s += n / i; } return s; };
    const a = Math.max(1, Math.round(num(v.a, 220))), b = Math.max(1, Math.round(num(v.b, 284)));
    const sa = divSum(a), sb = divSum(b);
    return `s(${a}) = ${sa}, s(${b}) = ${sb}\nAmicable Pair: ${a !== b && sa === b && sb === a ? 'YES' : 'NO'}`;
  } });

  add({ id: 'b15-antilog-calculator', group: 'Math & Finance', cat: 'math', name: 'Antilog Calculator', desc: 'Compute inverse logarithm b^x for base 10, e, 2, or custom.', fields: [{ k: 'base', l: 'Base', t: 'number', v: '10' }, { k: 'x', l: 'Log Value (x)', t: 'number', v: '2.5' }], run: (v) => `antilog_${num(v.base, 10)}(${num(v.x, 0)}) = ${fmt(Math.pow(num(v.base, 10), num(v.x, 0)), 6)}` });

  add({ id: 'b15-arctan2-calculator', group: 'Math & Finance', cat: 'math', name: 'Arctan2 Calculator', desc: 'Compute atan2(y, x) angle in radians and degrees.', fields: [{ k: 'y', l: 'y', t: 'number', v: '1' }, { k: 'x', l: 'x', t: 'number', v: '-1' }], run: (v) => {
    const r = Math.atan2(num(v.y, 1), num(v.x, -1));
    return `atan2(${v.y}, ${v.x}) = ${fmt(r, 6)} rad\nDegrees: ${fmt(r * 180 / Math.PI, 4)}°`;
  } });

  add({ id: 'b15-apr-to-apy', group: 'Math & Finance', cat: 'math', name: 'APY Calculator', desc: 'Calculate Effective Annual Percentage Yield (APY) from APR and compounding frequency.', fields: [{ k: 'apr', l: 'Nominal APR (%)', t: 'number', v: '7.5' }, { k: 'n', l: 'Compounding / Year', t: 'number', v: '12' }], run: (v) => {
    const r = num(v.apr, 7.5) / 100, n = Math.max(1, num(v.n, 12));
    const apy = (Math.pow(1 + r / n, n) - 1) * 100;
    return `APY: ${fmt(apy, 4)}%\nContinuous limit: ${fmt((Math.exp(r) - 1) * 100, 4)}%`;
  } });

  add({ id: 'b15-balloon-loan-calculator', group: 'Math & Finance', cat: 'math', name: 'Balloon Loan Calculator', desc: 'Calculate monthly payment and final balloon lump sum.', fields: [{ k: 'p', l: 'Loan Amount', t: 'number', v: '100000' }, { k: 'rate', l: 'Annual Rate (%)', t: 'number', v: '8' }, { k: 'amortYr', l: 'Amortization (years)', t: 'number', v: '30' }, { k: 'termYr', l: 'Balloon Due (years)', t: 'number', v: '5' }], run: (v) => {
    const P = num(v.p, 100000), r = num(v.rate, 8) / 1200, N = num(v.amortYr, 30) * 12, k = num(v.termYr, 5) * 12;
    const pmt = r === 0 ? safeDiv(P, N) : P * (r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1);
    const bal = r === 0 ? Math.max(0, P - pmt * k) : P * Math.pow(1 + r, k) - pmt * (Math.pow(1 + r, k) - 1) / r;
    return `Monthly Payment: ${fmt(pmt, 2)}\nBalloon Payment at Yr ${v.termYr}: ${fmt(Math.max(0, bal), 2)}`;
  } });

  add({ id: 'b15-average-collection-period', group: 'Math & Finance', cat: 'math', name: 'Average Collection Period Calculator', desc: 'Compute DSO / Days Sales Outstanding from Accounts Receivable and Credit Sales.', fields: [{ k: 'ar', l: 'Avg Accounts Receivable', t: 'number', v: '45000' }, { k: 'sales', l: 'Annual Credit Sales', t: 'number', v: '365000' }], run: (v) => {
    const dso = safeDiv(num(v.ar) * 365, num(v.sales));
    return `Average Collection Period (DSO): ${fmt(dso, 2)} days\nAR Turnover: ${fmt(safeDiv(num(v.sales), num(v.ar)), 2)}x/yr`;
  } });

  add({ id: 'b15-annuity-payout-calculator', group: 'Math & Finance', cat: 'math', name: 'Annuity Payout Calculator', desc: 'Calculate fixed periodic payout from a starting nest egg.', fields: [{ k: 'p', l: 'Starting Balance', t: 'number', v: '500000' }, { k: 'rate', l: 'Annual Return (%)', t: 'number', v: '6' }, { k: 'years', l: 'Payout Years', t: 'number', v: '20' }], run: (v) => {
    const P = num(v.p, 500000), r = num(v.rate, 6) / 1200, n = num(v.years, 20) * 12;
    const pmt = r === 0 ? safeDiv(P, n) : P * r / (1 - Math.pow(1 + r, -n));
    return `Monthly Payout: ${fmt(pmt, 2)}\nTotal Paid Over ${v.years}y: ${fmt(pmt * n, 2)}`;
  } });

  add({ id: 'b15-acrostic-poem-builder', group: 'Text Tools', cat: 'text', name: 'Acrostic Template Builder', desc: 'Build a structured acrostic prompt skeleton from any word or phrase.', fields: [{ k: 'word', l: 'Seed Word', t: 'text', v: 'CRAFT' }], run: (v) => {
    const letters = String(v.word || '').toUpperCase().replace(/[^A-Z]/g, '').split('');
    if (!letters.length) return 'Enter at least one letter.';
    return letters.map((ch) => `${ch} — [Write a line starting with ${ch}]`).join('\n');
  } });

  add({ id: 'b15-csv-summary-stats', group: 'Text Tools', cat: 'text', name: 'CSV Numeric Column Summarizer', desc: 'Paste CSV numbers and compute count, sum, mean, min, max, and median.', fields: [{ k: 'data', l: 'Comma/newline values', t: 'textarea', v: '12, 18, 25, 30, 22, 19, 45', rows: 2 }], run: (v) => {
    const a = numList(v.data).sort((x, y) => x - y);
    if (!a.length) return 'No numeric values found.';
    const sum = a.reduce((x, y) => x + y, 0);
    const mid = Math.floor(a.length / 2);
    const med = a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
    return `Count: ${a.length}\nSum: ${fmt(sum, 4)}\nMean: ${fmt(sum / a.length, 4)}\nMedian: ${fmt(med, 4)}\nMin: ${fmt(a[0], 4)} | Max: ${fmt(a[a.length - 1], 4)}`;
  } });

  add({ id: 'b15-five-letter-filter', group: 'Text Tools', cat: 'text', name: '5 Letter Word Filter', desc: 'Filter any pasted text down to unique 5-letter words matching a pattern.', fields: [{ k: 'text', l: 'Word List / Text', t: 'textarea', v: 'apple berry crane delta ember frost grape honey', rows: 3 }, { k: 'inc', l: 'Must include letters', t: 'text', v: 'e' }], run: (v) => {
    const inc = String(v.inc || '').toLowerCase().replace(/[^a-z]/g, '').split('');
    const words = Array.from(new Set(String(v.text || '').toLowerCase().match(/\b[a-z]{5}\b/g) || []));
    const out = words.filter((w) => inc.every((c) => w.includes(c)));
    return `Matches (${out.length}): ${out.join(', ') || 'None'}`;
  } });

  add({ id: 'b15-text-readability-score', group: 'Text Tools', cat: 'text', name: 'Readability Grade Estimator', desc: 'Estimate Flesch-Kincaid Grade Level and reading time for pasted text.', fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'SplitCraft Studio runs directly inside your web browser. Fast local tools protect privacy and work offline.', rows: 3 }], run: (v) => {
    const t = String(v.text || '').trim();
    const words = t.split(/\s+/).filter(Boolean);
    const sents = Math.max(1, (t.match(/[.!?]+/g) || []).length);
    const syl = words.reduce((s, w) => s + Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g) || []).length), 0);
    const fk = 0.39 * safeDiv(words.length, sents) + 11.8 * safeDiv(syl, words.length) - 15.59;
    return `Words: ${words.length} | Sentences: ${sents} | Syllables: ${syl}\nFlesch-Kincaid Grade: ${fmt(Math.max(0, fk), 1)}\nReading Time: ~${fmt(words.length / 200, 1)} min`;
  } });
})();
