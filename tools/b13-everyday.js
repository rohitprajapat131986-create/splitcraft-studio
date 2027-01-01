// SplitCraft Studio — Batch 13 Everyday, Time, Random, Sports & Encoding Tools (65 original browser-side tools)
(function () {
  'use strict';
  if (!Array.isArray(window.B13_TOOLS)) return;

  const add = (id, group, cat, name, desc, fields, run) =>
    window.B13_TOOLS.push({ id, group, cat, name, desc, fields, run });

  const parseDate = (s) => {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? new Date('2027-01-01T00:00:00Z') : d;
  };
  const parseHMS = (s) => {
    const p = String(s || '0:0:0').split(':').map((x) => parseFloat(x) || 0);
    if (p.length === 2) return p[0] * 60 + p[1];
    return (p[0] || 0) * 3600 + (p[1] || 0) * 60 + (p[2] || 0);
  };
  const fmtHMS = (sec) => {
    const neg = sec < 0;
    const s = Math.abs(Math.round(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${neg ? '-' : ''}${pad(h)}:${pad(m)}:${pad(r)}`;
  };
  const crc32 = (str) => {
    let c = 0xffffffff;
    for (let i = 0; i < str.length; i++) {
      c ^= str.charCodeAt(i);
      for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0').toUpperCase();
  };
  const fnv1a = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0').toUpperCase();
  };
  const djb2 = (str) => {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h.toString(16).padStart(8, '0').toUpperCase();
  };
  const adler32 = (str) => {
    let a = 1, b = 0;
    for (let i = 0; i < str.length; i++) {
      a = (a + str.charCodeAt(i)) % 65521;
      b = (b + a) % 65521;
    }
    return (((b << 16) | a) >>> 0).toString(16).padStart(8, '0').toUpperCase();
  };
  const luhnCheckDigit = (digits) => {
    const clean = String(digits || '').replace(/\D/g, '');
    let sum = 0, dbl = true;
    for (let i = clean.length - 1; i >= 0; i--) {
      let d = Number(clean[i]);
      if (dbl) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
      dbl = !dbl;
    }
    return (10 - (sum % 10)) % 10;
  };
  const rot13 = (s) => String(s || '').replace(/[a-zA-Z]/g, (c) => {
    const b = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });

  // ── Time & Date (20) ───────────────────────────────────────────────────────
  add('b13e-td-diff', 'Time & Date', 'text', 'Date Difference (Days/Weeks)', 'Exact gap between two dates.',
    [{ k: 'd1', l: 'Start Date', type: 'date', def: '2027-01-01' }, { k: 'd2', l: 'End Date', type: 'date', def: '2027-12-31' }],
    (v, H) => {
      const days = Math.round((parseDate(v.d2) - parseDate(v.d1)) / 86400000);
      return `Days: ${Math.abs(days)}\nWeeks: ${H.fmt(Math.abs(days) / 7, 2)}\nMonths (approx): ${H.fmt(Math.abs(days) / 30.4375, 2)}`;
    });

  add('b13e-td-add', 'Time & Date', 'text', 'Add / Subtract Days from Date', 'Find target date by adding or subtracting days.',
    [{ k: 'd', l: 'Base Date', type: 'date', def: '2027-01-01' }, { k: 'n', l: 'Days (+/-)', def: 90 }],
    (v, H) => {
      const base = parseDate(v.d);
      base.setUTCDate(base.getUTCDate() + Math.round(H.num(v.n)));
      return `Result Date: ${base.toISOString().slice(0, 10)}\nWeekday: ${base.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })}`;
    });

  add('b13e-td-bizdays', 'Time & Date', 'text', 'Business Days Counter', 'Counts weekdays (Mon-Fri) between two dates.',
    [{ k: 'd1', l: 'Start Date', type: 'date', def: '2027-01-01' }, { k: 'd2', l: 'End Date', type: 'date', def: '2027-01-31' }],
    (v) => {
      let a = parseDate(v.d1), b = parseDate(v.d2);
      if (a > b) { const t = a; a = b; b = t; }
      let count = 0;
      const cur = new Date(a.getTime());
      while (cur <= b) {
        const day = cur.getUTCDay();
        if (day !== 0 && day !== 6) count++;
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
      return `Business Days: ${count}\n(Mon-Fri inclusive, holidays excluded)`;
    });

  add('b13e-td-addhms', 'Time & Date', 'text', 'Time Duration Adder', 'Add two HH:MM:SS durations.',
    [{ k: 't1', l: 'Duration 1 (HH:MM:SS)', type: 'text', def: '02:45:30' }, { k: 't2', l: 'Duration 2 (HH:MM:SS)', type: 'text', def: '01:30:45' }],
    (v) => {
      const tot = parseHMS(v.t1) + parseHMS(v.t2);
      return `Total: ${fmtHMS(tot)}\nSeconds: ${Math.round(tot)}\nMinutes: ${(tot / 60).toFixed(2)}`;
    });

  add('b13e-td-subhms', 'Time & Date', 'text', 'Time Duration Subtractor', 'Difference between two HH:MM:SS durations.',
    [{ k: 't1', l: 'Duration 1 (HH:MM:SS)', type: 'text', def: '05:10:00' }, { k: 't2', l: 'Duration 2 (HH:MM:SS)', type: 'text', def: '02:25:30' }],
    (v) => {
      const diff = parseHMS(v.t1) - parseHMS(v.t2);
      return `Difference: ${fmtHMS(diff)}\nSeconds: ${Math.round(diff)}`;
    });

  add('b13e-td-unix', 'Time & Date', 'text', 'Unix Timestamp Converter', 'Convert epoch seconds to UTC date string.',
    [{ k: 'ts', l: 'Unix Timestamp (s)', def: 1798761600 }],
    (v, H) => {
      const ms = H.num(v.ts) * 1000;
      const d = new Date(ms);
      return Number.isNaN(d.getTime()) ? 'Invalid timestamp' : `UTC: ${d.toISOString()}\nLocal: ${d.toLocaleString('en-IN')}`;
    });

  add('b13e-td-date2unix', 'Time & Date', 'text', 'Date to Unix Timestamp', 'Convert date to epoch seconds and milliseconds.',
    [{ k: 'd', l: 'Date (YYYY-MM-DD)', type: 'date', def: '2027-01-01' }],
    (v) => {
      const ms = parseDate(v.d).getTime();
      return `Seconds: ${Math.floor(ms / 1000)}\nMilliseconds: ${ms}`;
    });

  add('b13e-td-dayofyear', 'Time & Date', 'text', 'Day of Year & Remaining Days', 'Find which day number of the year a date is.',
    [{ k: 'd', l: 'Date', type: 'date', def: '2027-07-01' }],
    (v) => {
      const d = parseDate(v.d);
      const yr = d.getUTCFullYear();
      const start = new Date(Date.UTC(yr, 0, 1));
      const doy = Math.floor((d - start) / 86400000) + 1;
      const leap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      const total = leap ? 366 : 365;
      return `Day #${doy} of ${total}\nRemaining Days: ${total - doy}\nLeap Year: ${leap ? 'Yes' : 'No'}`;
    });

  add('b13e-td-weeknum', 'Time & Date', 'text', 'ISO Week Number Finder', 'Find ISO-8601 week number for any date.',
    [{ k: 'd', l: 'Date', type: 'date', def: '2027-03-15' }],
    (v) => {
      const d = parseDate(v.d);
      const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
      const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
      const week = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
      return `ISO Week: W${String(week).padStart(2, '0')} (${tmp.getUTCFullYear()})`;
    });

  add('b13e-td-leap', 'Time & Date', 'text', 'Leap Year Checker', 'Check if a year is a leap year + next 3 leap years.',
    [{ k: 'y', l: 'Year', def: 2027 }],
    (v, H) => {
      const y = Math.round(H.num(v.y, 2027));
      const isL = (yr) => (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      const next = [];
      let cur = y + 1;
      while (next.length < 3) { if (isL(cur)) next.push(cur); cur++; }
      return `${y}: ${isL(y) ? 'LEAP YEAR (366 days)' : 'Common year (365 days)'}\nNext 3: ${next.join(', ')}`;
    });

  add('b13e-td-countdown', 'Time & Date', 'text', 'Event Countdown (Days/Hours)', 'Days and hours remaining until a target date.',
    [{ k: 'd', l: 'Target Date', type: 'date', def: '2027-12-31' }],
    (v, H) => {
      const diffMs = parseDate(v.d).getTime() - Date.now();
      const days = diffMs / 86400000;
      return `${days >= 0 ? 'In' : 'Past by'} ${H.fmt(Math.abs(days), 2)} days\nHours: ${H.fmt(Math.abs(diffMs / 3600000), 1)}`;
    });

  add('b13e-td-12to24', 'Time & Date', 'text', '12-Hour ↔ 24-Hour Time', 'Convert AM/PM time to 24-hour format.',
    [{ k: 'h', l: 'Hour (1-12)', def: 7 }, { k: 'm', l: 'Minute (0-59)', def: 30 }, { k: 'ap', l: 'Period', type: 'select', opts: ['PM', 'AM'], def: 'PM' }],
    (v, H) => {
      let h = H.clamp(Math.round(H.num(v.h, 7)), 1, 12);
      const m = H.clamp(Math.round(H.num(v.m, 0)), 0, 59);
      if (v.ap === 'AM' && h === 12) h = 0;
      if (v.ap === 'PM' && h !== 12) h += 12;
      return `24-Hour: ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    });

  add('b13e-td-sec2hms', 'Time & Date', 'text', 'Seconds to D:H:M:S Breakdown', 'Convert raw seconds into readable duration.',
    [{ k: 's', l: 'Total Seconds', def: 100000 }],
    (v, H) => {
      let s = Math.max(0, Math.round(H.num(v.s)));
      const d = Math.floor(s / 86400); s %= 86400;
      const h = Math.floor(s / 3600); s %= 3600;
      const m = Math.floor(s / 60); s %= 60;
      return `${d}d ${h}h ${m}m ${s}s`;
    });

  add('b13e-td-tzdiff', 'Time & Date', 'text', 'Time Zone Offset Converter', 'Convert hour from one UTC offset to another.',
    [{ k: 'h', l: 'Hour (0-23)', def: 18 }, { k: 'm', l: 'Minute', def: 30 }, { k: 'from', l: 'From UTC Offset (hrs)', def: 5.5 }, { k: 'to', l: 'To UTC Offset (hrs)', def: -5 }],
    (v, H) => {
      const baseMin = H.num(v.h) * 60 + H.num(v.m) - H.num(v.from) * 60;
      const destMin = baseMin + H.num(v.to) * 60;
      const dayShift = Math.floor(destMin / 1440);
      const mod = ((destMin % 1440) + 1440) % 1440;
      const dh = Math.floor(mod / 60), dm = Math.round(mod % 60);
      const tag = dayShift === 0 ? 'Same day' : dayShift > 0 ? `+${dayShift} day` : `${dayShift} day`;
      return `${String(dh).padStart(2, '0')}:${String(dm).padStart(2, '0')} (${tag})`;
    });

  add('b13e-td-payhours', 'Time & Date', 'text', 'Work Shift Hours & Break', 'Calculate billable hours from shift start/end.',
    [{ k: 'start', l: 'Start (HH:MM)', type: 'text', def: '09:00' }, { k: 'end', l: 'End (HH:MM)', type: 'text', def: '17:30' }, { k: 'brk', l: 'Break (minutes)', def: 30 }],
    (v, H) => {
      const s = parseHMS(v.start + ':00') / 60;
      let e = parseHMS(v.end + ':00') / 60;
      if (e < s) e += 1440;
      const netMin = Math.max(0, e - s - H.num(v.brk));
      return `Net Work: ${Math.floor(netMin / 60)}h ${Math.round(netMin % 60)}m\nDecimal Hours: ${H.fmt(netMin / 60, 2)} hrs`;
    });

  add('b13e-td-readtime', 'Time & Date', 'text', 'Reading / Speaking Time', 'Estimate duration from word count.',
    [{ k: 'w', l: 'Word Count', def: 1200 }, { k: 'wpm', l: 'Speed (WPM)', def: 220 }],
    (v, H) => {
      const min = H.safeDiv(H.num(v.w), H.num(v.wpm, 220));
      return `Reading Time: ${Math.floor(min)}m ${Math.round((min % 1) * 60)}s\nSpeaking (~130 WPM): ${H.fmt(H.num(v.w) / 130, 1)} min`;
    });

  add('b13e-td-milestones', 'Time & Date', 'text', 'Age in Days, Hours & Minutes', 'Total life milestones since birth date.',
    [{ k: 'dob', l: 'Birth Date', type: 'date', def: '2005-05-15' }],
    (v, H) => {
      const days = Math.max(0, (Date.now() - parseDate(v.dob).getTime()) / 86400000);
      return `Days Lived: ${H.fmt(Math.floor(days), 0)}\nHours: ${H.fmt(Math.floor(days * 24), 0)}\nWeeks: ${H.fmt(days / 7, 1)}`;
    });

  add('b13e-td-quarter', 'Time & Date', 'text', 'Calendar & Fiscal Quarter', 'Find calendar quarter (Q1-Q4) of a date.',
    [{ k: 'd', l: 'Date', type: 'date', def: '2027-08-15' }],
    (v) => {
      const d = parseDate(v.d);
      const m = d.getUTCMonth() + 1;
      const calQ = Math.ceil(m / 3);
      const inFY = m >= 4 ? Math.ceil((m - 3) / 3) : 4;
      return `Calendar Quarter: Q${calQ} ${d.getUTCFullYear()}\nIndia FY (Apr-Mar): Q${inFY}`;
    });

  add('b13e-td-video-len', 'Time & Date', 'text', 'Playback Speed Time Calculator', 'Watch time at 1.25x, 1.5x, 2x speed.',
    [{ k: 'dur', l: 'Video Length (minutes)', def: 90 }, { k: 'spd', l: 'Playback Speed (x)', def: 1.5 }],
    (v, H) => {
      const actual = H.safeDiv(H.num(v.dur), H.num(v.spd, 1));
      const saved = H.num(v.dur) - actual;
      return `Watch Time: ${H.fmt(actual, 1)} min (${fmtHMS(actual * 60)})\nTime Saved: ${H.fmt(saved, 1)} min`;
    });

  add('b13e-td-planet-age', 'Time & Date', 'text', 'Age on Other Planets', 'Convert Earth age to Mars, Jupiter, Venus years.',
    [{ k: 'age', l: 'Earth Age (years)', def: 21 }],
    (v, H) => {
      const a = H.num(v.age);
      return `Mercury: ${H.fmt(a / 0.2408, 2)} yrs\nVenus: ${H.fmt(a / 0.6152, 2)} yrs\nMars: ${H.fmt(a / 1.8808, 2)} yrs\nJupiter: ${H.fmt(a / 11.862, 2)} yrs`;
    });

  // ── Randomness & Generators (20) ───────────────────────────────────────────
  add('b13e-rnd-num', 'Randomness', 'text', 'Random Number Generator', 'Pick random integers between min and max.',
    [{ k: 'lo', l: 'Min', def: 1 }, { k: 'hi', l: 'Max', def: 100 }, { k: 'cnt', l: 'Count', def: 5 }],
    (v, H) => {
      const lo = Math.round(H.num(v.lo, 1)), hi = Math.max(lo, Math.round(H.num(v.hi, 100)));
      const cnt = H.clamp(Math.round(H.num(v.cnt, 5)), 1, 100);
      const out = [];
      for (let i = 0; i < cnt; i++) out.push(H.randInt(lo, hi));
      return out.join(', ');
    });

  add('b13e-rnd-unique', 'Randomness', 'text', 'Unique Random Numbers (No Repeats)', 'Draw unique numbers like a lottery.',
    [{ k: 'lo', l: 'Min', def: 1 }, { k: 'hi', l: 'Max', def: 49 }, { k: 'cnt', l: 'Draw Count', def: 6 }],
    (v, H) => {
      const lo = Math.round(H.num(v.lo, 1)), hi = Math.max(lo, Math.round(H.num(v.hi, 49)));
      const pool = [];
      for (let i = lo; i <= hi && pool.length < 500; i++) pool.push(i);
      const cnt = H.clamp(Math.round(H.num(v.cnt, 6)), 1, pool.length);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, cnt).sort((a, b) => a - b).join(', ');
    });

  add('b13e-rnd-pick', 'Randomness', 'text', 'Random Name / Item Picker', 'Pick random winner(s) from a list.',
    [{ k: 'list', l: 'Items (one per line or comma)', type: 'textarea', def: 'Aarav\nDiya\nKabir\nMeera\nRohan' }, { k: 'cnt', l: 'Winners', def: 1 }],
    (v, H) => {
      const arr = H.itemsList(v.list);
      if (!arr.length) return 'Add at least one item.';
      const cnt = H.clamp(Math.round(H.num(v.cnt, 1)), 1, arr.length);
      const copy = arr.slice();
      const picks = [];
      for (let i = 0; i < cnt; i++) {
        const idx = Math.floor(Math.random() * copy.length);
        picks.push(copy.splice(idx, 1)[0]);
      }
      return `Picked: ${picks.join(', ')}`;
    });

  add('b13e-rnd-shuffle', 'Randomness', 'text', 'List Shuffler (Fisher-Yates)', 'Randomly reorder any list.',
    [{ k: 'list', l: 'Items (one per line)', type: 'textarea', def: 'Task A\nTask B\nTask C\nTask D\nTask E' }],
    (v, H) => {
      const arr = H.itemsList(v.list);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr.map((x, i) => `${i + 1}. ${x}`).join('\n');
    });

  add('b13e-rnd-teams', 'Randomness', 'text', 'Random Team Generator', 'Split names into balanced teams.',
    [{ k: 'list', l: 'Players (one per line)', type: 'textarea', def: 'P1\nP2\nP3\nP4\nP5\nP6\nP7\nP8' }, { k: 'teams', l: 'Number of Teams', def: 2 }],
    (v, H) => {
      const arr = H.itemsList(v.list);
      const t = H.clamp(Math.round(H.num(v.teams, 2)), 2, Math.max(2, arr.length));
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      const buckets = Array.from({ length: t }, () => []);
      arr.forEach((p, idx) => buckets[idx % t].push(p));
      return buckets.map((b, i) => `Team ${i + 1}: ${b.join(', ')}`).join('\n');
    });

  add('b13e-rnd-coin', 'Randomness', 'text', 'Coin Flipper (Multi-Flip)', 'Flip one or more coins with tally.',
    [{ k: 'cnt', l: 'Number of Flips', def: 5 }],
    (v, H) => {
      const cnt = H.clamp(Math.round(H.num(v.cnt, 5)), 1, 200);
      let heads = 0; const res = [];
      for (let i = 0; i < cnt; i++) { const h = Math.random() < 0.5; if (h) heads++; res.push(h ? 'H' : 'T'); }
      return `${res.join(' ')}\nHeads: ${heads} | Tails: ${cnt - heads}`;
    });

  add('b13e-rnd-dice', 'Randomness', 'text', 'Dice Roller (NdM)', 'Roll tabletop RPG dice like 3d6 or 2d20.',
    [{ k: 'n', l: 'Dice Count', def: 2 }, { k: 'sides', l: 'Sides per Die', def: 6 }],
    (v, H) => {
      const n = H.clamp(Math.round(H.num(v.n, 2)), 1, 50);
      const s = H.clamp(Math.round(H.num(v.sides, 6)), 2, 1000);
      const rolls = Array.from({ length: n }, () => H.randInt(1, s));
      const sum = rolls.reduce((a, b) => a + b, 0);
      return `Rolls: ${rolls.join(', ')}\nTotal: ${sum}`;
    });

  add('b13e-rnd-yesno', 'Randomness', 'text', 'Yes / No / Maybe Decider', 'Quick unbiased decision helper.',
    [{ k: 'q', l: 'Question (optional)', type: 'text', def: 'Should I ship this today?' }],
    () => {
      const opts = ['YES — go for it', 'NO — hold off', 'MAYBE — test small first'];
      return opts[Math.floor(Math.random() * opts.length)];
    });

  add('b13e-rnd-wheel', 'Randomness', 'text', 'Spin the Wheel Picker (Weighted)', 'Weighted random picker using item:weight format.',
    [{ k: 'items', l: 'Option:Weight (one per line)', type: 'textarea', def: 'Pizza:3\nBiryani:5\nBurger:2\nDosa:4' }],
    (v, H) => {
      const rows = H.itemsList(v.items).map((line) => {
        const [lbl, wt] = line.split(':');
        return { lbl: (lbl || '').trim(), w: Math.max(0.01, parseFloat(wt) || 1) };
      }).filter((r) => r.lbl);
      if (!rows.length) return 'Add options.';
      const total = rows.reduce((s, r) => s + r.w, 0);
      let r = Math.random() * total;
      for (const row of rows) { r -= row.w; if (r <= 0) return `Winner: ${row.lbl} (${H.fmt(row.w / total * 100, 1)}% odds)`; }
      return `Winner: ${rows[rows.length - 1].lbl}`;
    });

  add('b13e-rnd-pass', 'Randomness', 'text', 'Strong Password Generator', 'Create random password with symbols.',
    [{ k: 'len', l: 'Length', def: 16 }, { k: 'sym', l: 'Include Symbols', type: 'select', opts: ['yes', 'no'], def: 'yes' }],
    (v, H) => {
      const len = H.clamp(Math.round(H.num(v.len, 16)), 6, 128);
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789' + (v.sym === 'yes' ? '!@#$%^&*_-+=' : '');
      let out = '';
      for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
      return out;
    });

  add('b13e-rnd-pin', 'Randomness', 'text', 'Random PIN Code Generator', 'Generate numeric PINs.',
    [{ k: 'len', l: 'Digits', def: 6 }, { k: 'cnt', l: 'How many', def: 5 }],
    (v, H) => {
      const len = H.clamp(Math.round(H.num(v.len, 6)), 3, 12);
      const cnt = H.clamp(Math.round(H.num(v.cnt, 5)), 1, 50);
      const list = [];
      for (let i = 0; i < cnt; i++) {
        let p = '';
        for (let j = 0; j < len; j++) p += H.randInt(0, 9);
        list.push(p);
      }
      return list.join('\n');
    });

  add('b13e-rnd-hexcol', 'Randomness', 'text', 'Random Hex Color Palette', 'Generate matching random HEX + RGB colors.',
    [{ k: 'cnt', l: 'Colors', def: 5 }],
    (v, H) => {
      const cnt = H.clamp(Math.round(H.num(v.cnt, 5)), 1, 20);
      const out = [];
      for (let i = 0; i < cnt; i++) {
        const r = H.randInt(0, 255), g = H.randInt(0, 255), b = H.randInt(0, 255);
        const hx = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
        out.push(`${hx}  rgb(${r}, ${g}, ${b})`);
      }
      return out.join('\n');
    });

  add('b13e-rnd-card', 'Randomness', 'text', 'Playing Card Drawer', 'Draw random cards from a standard 52-card deck.',
    [{ k: 'cnt', l: 'Cards to Draw', def: 5 }],
    (v, H) => {
      const suits = ['♠', '♥', '♦', '♣'], ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
      const deck = [];
      suits.forEach((s) => ranks.forEach((r) => deck.push(r + s)));
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return deck.slice(0, H.clamp(Math.round(H.num(v.cnt, 5)), 1, 52)).join('  ');
    });

  add('b13e-rnd-letter', 'Randomness', 'text', 'Random Letter Generator', 'Generate random A-Z letters.',
    [{ k: 'cnt', l: 'Count', def: 8 }],
    (v, H) => {
      const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const cnt = H.clamp(Math.round(H.num(v.cnt, 8)), 1, 100);
      return Array.from({ length: cnt }, () => alpha[H.randInt(0, 25)]).join(' ');
    });

  add('b13e-rnd-mac', 'Randomness', 'text', 'Random MAC Address Generator', 'Generate random locally-administered MAC addresses.',
    [{ k: 'cnt', l: 'Count', def: 3 }],
    (v, H) => {
      const cnt = H.clamp(Math.round(H.num(v.cnt, 3)), 1, 20);
      const out = [];
      for (let i = 0; i < cnt; i++) {
        const bytes = Array.from({ length: 6 }, (_, idx) => {
          let b = H.randInt(0, 255);
          if (idx === 0) b = (b & 0xfe) | 0x02;
          return b.toString(16).padStart(2, '0').toUpperCase();
        });
        out.push(bytes.join(':'));
      }
      return out.join('\n');
    });

  add('b13e-rnd-ipv4', 'Randomness', 'text', 'Random Private IPv4 Generator', 'Generate test IPv4 addresses (10.x / 192.168.x).',
    [{ k: 'cnt', l: 'Count', def: 5 }],
    (v, H) => {
      const cnt = H.clamp(Math.round(H.num(v.cnt, 5)), 1, 20);
      return Array.from({ length: cnt }, () => `10.${H.randInt(0,255)}.${H.randInt(0,255)}.${H.randInt(1,254)}`).join('\n');
    });

  add('b13e-rnd-date', 'Randomness', 'text', 'Random Date Generator', 'Pick a random date between two dates.',
    [{ k: 'd1', l: 'Start Date', type: 'date', def: '2027-01-01' }, { k: 'd2', l: 'End Date', type: 'date', def: '2027-12-31' }],
    (v) => {
      const a = parseDate(v.d1).getTime(), b = parseDate(v.d2).getTime();
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const picked = new Date(lo + Math.random() * (hi - lo));
      return `Random Date: ${picked.toISOString().slice(0, 10)}`;
    });

  add('b13e-rnd-pair', 'Randomness', 'text', 'Random Pair Matcher (Secret Santa)', 'Create random derangement pairings.',
    [{ k: 'list', l: 'Names (one per line)', type: 'textarea', def: 'Aarav\nDiya\nKabir\nMeera' }],
    (v, H) => {
      const names = H.itemsList(v.list);
      if (names.length < 2) return 'Add at least 2 names.';
      const target = names.slice();
      for (let i = target.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [target[i], target[j]] = [target[j], target[i]];
      }
      // simple rotate if any self-match
      if (names.some((n, i) => n === target[i])) target.push(target.shift());
      return names.map((n, i) => `${n} → ${target[i]}`).join('\n');
    });

  add('b13e-rnd-percent', 'Randomness', 'text', 'Probability Roll Checker', 'Roll against a percentage drop chance.',
    [{ k: 'pct', l: 'Success Chance (%)', def: 25 }, { k: 'trials', l: 'Trials', def: 10 }],
    (v, H) => {
      const p = H.clamp(H.num(v.pct, 25), 0, 100) / 100;
      const t = H.clamp(Math.round(H.num(v.trials, 10)), 1, 200);
      let hits = 0;
      for (let i = 0; i < t; i++) if (Math.random() < p) hits++;
      return `Successes: ${hits} / ${t}\nAt least 1 hit odds: ${H.fmt((1 - Math.pow(1 - p, t)) * 100, 2)}%`;
    });

  add('b13e-rnd-string', 'Randomness', 'text', 'Random Alphanumeric Token', 'Generate API/test tokens.',
    [{ k: 'len', l: 'Length', def: 24 }],
    (v, H) => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      const len = H.clamp(Math.round(H.num(v.len, 24)), 4, 128);
      return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    });

  // ── Sports (15) ────────────────────────────────────────────────────────────
  add('b13e-sp-nrr', 'Sports', 'text', 'Cricket Net Run Rate (NRR)', 'Tournament NRR from runs scored/conceded.',
    [{ k: 'rf', l: 'Runs Scored', def: 900 }, { k: 'of', l: 'Overs Faced', def: 100 }, { k: 'ra', l: 'Runs Conceded', def: 820 }, { k: 'oa', l: 'Overs Bowled', def: 100 }],
    (v, H) => {
      const nrr = H.safeDiv(H.num(v.rf), H.num(v.of)) - H.safeDiv(H.num(v.ra), H.num(v.oa));
      return `NRR = ${nrr >= 0 ? '+' : ''}${H.fmt(nrr, 3)}`;
    });

  add('b13e-sp-rrr', 'Sports', 'text', 'Cricket Required Run Rate', 'Chase target runs per over.',
    [{ k: 'tgt', l: 'Target', def: 185 }, { k: 'cur', l: 'Current Score', def: 112 }, { k: 'ov', l: 'Overs Left', def: 7.4 }],
    (v, H) => {
      const need = H.num(v.tgt) - H.num(v.cur);
      const ov = Math.floor(H.num(v.ov)) + ((H.num(v.ov) % 1) * 10) / 6;
      const rrr = H.safeDiv(need, ov);
      return `Runs Needed: ${need}\nBalls Left: ${Math.round(ov * 6)}\nRRR: ${H.fmt(rrr, 2)} / over`;
    });

  add('b13e-sp-batavg', 'Sports', 'text', 'Cricket Batting Average', 'Runs / dismissals.',
    [{ k: 'r', l: 'Total Runs', def: 1450 }, { k: 'inn', l: 'Innings', def: 38 }, { k: 'no', l: 'Not Outs', def: 6 }],
    (v, H) => `Batting Average = ${H.fmt(H.safeDiv(H.num(v.r), H.num(v.inn) - H.num(v.no)), 2)}`);

  add('b13e-sp-bowlavg', 'Sports', 'text', 'Cricket Bowling Average & SR', 'Runs per wicket & balls per wicket.',
    [{ k: 'r', l: 'Runs Conceded', def: 420 }, { k: 'w', l: 'Wickets', def: 18 }, { k: 'b', l: 'Balls Bowled', def: 360 }],
    (v, H) => `Bowling Avg = ${H.fmt(H.safeDiv(H.num(v.r), H.num(v.w)), 2)}\nStrike Rate = ${H.fmt(H.safeDiv(H.num(v.b), H.num(v.w)), 2)} balls/wkt`);

  add('b13e-sp-dls', 'Sports', 'text', 'Par Score Estimator (Simple)', 'Quick rain-shortened target scaling.',
    [{ k: 's1', l: '1st Innings Score', def: 280 }, { k: 'o1', l: '1st Innings Overs', def: 50 }, { k: 'o2', l: 'Revised Overs', def: 35 }],
    (v, H) => {
      const scaled = H.safeDiv(H.num(v.s1) * H.num(v.o2), H.num(v.o1));
      return `Proportional Target: ${Math.ceil(scaled)} runs (in ${v.o2} overs)`;
    });

  add('b13e-sp-pace', 'Sports', 'text', 'Running Pace Calculator', 'Pace per km & per mile.',
    [{ k: 'd', l: 'Distance (km)', def: 10 }, { k: 'm', l: 'Time (minutes)', def: 52 }],
    (v, H) => {
      const pk = H.safeDiv(H.num(v.m), H.num(v.d));
      const pm = pk * 1.60934;
      const fmtP = (x) => `${Math.floor(x)}:${String(Math.round((x % 1) * 60)).padStart(2, '0')}`;
      return `Pace: ${fmtP(pk)} /km\nPace: ${fmtP(pm)} /mi\nSpeed: ${H.fmt(60 / (pk || 1), 2)} km/h`;
    });

  add('b13e-sp-riegel', 'Sports', 'text', 'Race Time Predictor (Riegel)', 'Predict finish time for a longer race.',
    [{ k: 'd1', l: 'Known Distance (km)', def: 5 }, { k: 't1', l: 'Known Time (min)', def: 25 }, { k: 'd2', l: 'Target Distance (km)', def: 21.1 }],
    (v, H) => {
      const t2 = H.num(v.t1) * Math.pow(H.safeDiv(H.num(v.d2), H.num(v.d1), 1), 1.06);
      return `Predicted Time: ${fmtHMS(t2 * 60)}\n(${H.fmt(t2, 1)} minutes)`;
    });

  add('b13e-sp-vo2', 'Sports', 'text', 'VO2 Max (Cooper 12-Min Test)', 'Estimate aerobic fitness from 12-min run distance.',
    [{ k: 'm', l: 'Distance in 12 min (meters)', def: 2400 }],
    (v, H) => `Estimated VO2 Max = ${H.fmt((H.num(v.m) - 504.9) / 44.73, 1)} mL/kg/min`);

  add('b13e-sp-1rm', 'Sports', 'text', 'Gym One-Rep Max (Epley)', 'Estimate 1RM and training percentages.',
    [{ k: 'w', l: 'Weight Lifted (kg)', def: 80 }, { k: 'r', l: 'Reps', def: 6 }],
    (v, H) => {
      const rm = H.num(v.w) * (1 + H.num(v.r) / 30);
      return `Est. 1RM = ${H.fmt(rm, 1)} kg\n85%: ${H.fmt(rm * 0.85, 1)} kg | 75%: ${H.fmt(rm * 0.75, 1)} kg | 65%: ${H.fmt(rm * 0.65, 1)} kg`;
    });

  add('b13e-sp-wilks', 'Sports', 'text', 'Strength-to-Weight Ratio', 'Lifted weight divided by bodyweight.',
    [{ k: 'lift', l: 'Lift Weight (kg)', def: 100 }, { k: 'bw', l: 'Bodyweight (kg)', def: 72 }],
    (v, H) => `Ratio: ${H.fmt(H.safeDiv(H.num(v.lift), H.num(v.bw)), 2)}× BW`);

  add('b13e-sp-ppg', 'Sports', 'text', 'Football Points Per Game (PPG)', 'League table points per match & projection.',
    [{ k: 'w', l: 'Wins', def: 18 }, { k: 'd', l: 'Draws', def: 6 }, { k: 'l', l: 'Losses', def: 4 }, { k: 'tot', l: 'Total Season Games', def: 38 }],
    (v, H) => {
      const pts = H.num(v.w) * 3 + H.num(v.d);
      const played = H.num(v.w) + H.num(v.d) + H.num(v.l);
      const ppg = H.safeDiv(pts, played);
      return `Points: ${pts} (${played} played)\nPPG: ${H.fmt(ppg, 2)}\nProjected Final: ${Math.round(ppg * H.num(v.tot))} pts`;
    });

  add('b13e-sp-xg-diff', 'Sports', 'text', 'Football Goal Difference & xG', 'Compare actual goals vs expected goals.',
    [{ k: 'g', l: 'Goals Scored', def: 42 }, { k: 'xg', l: 'Expected Goals (xG)', def: 37.5 }, { k: 'ga', l: 'Goals Conceded', def: 24 }],
    (v, H) => `GD: ${H.num(v.g) - H.num(v.ga)}\nOverperformance (G - xG): ${H.fmt(H.num(v.g) - H.num(v.xg), 2)}`);

  add('b13e-sp-efg', 'Sports', 'text', 'Basketball eFG% Calculator', 'Effective field goal percentage.',
    [{ k: 'fgm', l: 'FG Made', def: 34 }, { k: 'tpm', l: '3PT Made', def: 11 }, { k: 'fga', l: 'FG Attempted', def: 78 }],
    (v, H) => `eFG% = ${H.fmt(H.safeDiv(H.num(v.fgm) + 0.5 * H.num(v.tpm), H.num(v.fga)) * 100, 2)}%`);

  add('b13e-sp-ts', 'Sports', 'text', 'Basketball True Shooting (TS%)', 'Scoring efficiency including free throws.',
    [{ k: 'pts', l: 'Points', def: 28 }, { k: 'fga', l: 'FGA', def: 19 }, { k: 'fta', l: 'FTA', def: 6 }],
    (v, H) => `TS% = ${H.fmt(H.safeDiv(H.num(v.pts), 2 * (H.num(v.fga) + 0.44 * H.num(v.fta))) * 100, 2)}%`);

  add('b13e-sp-bike-ftp', 'Sports', 'text', 'Cycling Power-to-Weight (W/kg)', 'FTP watts per kilogram.',
    [{ k: 'w', l: 'FTP (Watts)', def: 240 }, { k: 'kg', l: 'Rider Weight (kg)', def: 70 }],
    (v, H) => `W/kg = ${H.fmt(H.safeDiv(H.num(v.w), H.num(v.kg)), 2)} W/kg`);

  // ── Hash, Checksum & Encoding (10) ─────────────────────────────────────────
  add('b13e-hc-crc32', 'Encoding & Hash', 'dev', 'CRC32 Checksum', 'Compute CRC32 hex checksum of text.',
    [{ k: 't', l: 'Input Text', type: 'textarea', def: 'SplitCraft Studio' }],
    (v) => `CRC32: ${crc32(String(v.t || ''))}`);

  add('b13e-hc-fnv1a', 'Encoding & Hash', 'dev', 'FNV-1a 32-bit Hash', 'Fast non-crypto hash for text.',
    [{ k: 't', l: 'Input Text', type: 'textarea', def: 'SplitCraft Studio' }],
    (v) => `FNV-1a: ${fnv1a(String(v.t || ''))}`);

  add('b13e-hc-djb2', 'Encoding & Hash', 'dev', 'DJB2 32-bit Hash', 'Classic fast string hash.',
    [{ k: 't', l: 'Input Text', type: 'textarea', def: 'hello world' }],
    (v) => `DJB2: ${djb2(String(v.t || ''))}`);

  add('b13e-hc-adler', 'Encoding & Hash', 'dev', 'Adler-32 Checksum', 'Zlib-style Adler-32 checksum.',
    [{ k: 't', l: 'Input Text', type: 'textarea', def: 'Wikipedia' }],
    (v) => `Adler-32: ${adler32(String(v.t || ''))}`);

  add('b13e-hc-luhn', 'Encoding & Hash', 'dev', 'Luhn Check Digit Generator', 'Compute Luhn check digit for ID/card prefix.',
    [{ k: 'd', l: 'Digits (without check digit)', type: 'text', def: '7992739871' }],
    (v) => {
      const cd = luhnCheckDigit(v.d);
      const clean = String(v.d || '').replace(/\D/g, '');
      return `Check Digit: ${cd}\nFull Number: ${clean}${cd}`;
    });

  add('b13e-hc-rot13', 'Encoding & Hash', 'dev', 'ROT13 Encoder / Decoder', 'Apply reversible ROT13 cipher.',
    [{ k: 't', l: 'Text', type: 'textarea', def: 'SplitCraft Studio 2027' }],
    (v) => rot13(v.t));

  add('b13e-hc-caesar', 'Encoding & Hash', 'dev', 'Caesar Cipher Shifter', 'Shift English letters by N positions.',
    [{ k: 't', l: 'Text', type: 'textarea', def: 'Hello World' }, { k: 's', l: 'Shift (-25 to 25)', def: 3 }],
    (v, H) => {
      const shift = ((Math.round(H.num(v.s, 3)) % 26) + 26) % 26;
      return String(v.t || '').replace(/[a-zA-Z]/g, (c) => {
        const b = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - b + shift) % 26) + b);
      });
    });

  add('b13e-hc-morse', 'Encoding & Hash', 'dev', 'Text → Morse Code', 'Convert text into international Morse code.',
    [{ k: 't', l: 'Text', type: 'text', def: 'SOS 2027' }],
    (v) => {
      const map = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',' ':'/' };
      return String(v.t || '').toUpperCase().split('').map((c) => map[c] || c).join(' ');
    });

  add('b13e-hc-bin', 'Encoding & Hash', 'dev', 'Text → Binary (8-bit)', 'Convert characters to 8-bit binary strings.',
    [{ k: 't', l: 'Text', type: 'text', def: 'Hi!' }],
    (v) => String(v.t || '').split('').map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' '));

  add('b13e-hc-ascii', 'Encoding & Hash', 'dev', 'Text → ASCII / Unicode Codes', 'Show decimal & hex code points.',
    [{ k: 't', l: 'Text', type: 'text', def: 'ABC' }],
    (v) => String(v.t || '').split('').map((c) => `${c}: ${c.charCodeAt(0)} (0x${c.charCodeAt(0).toString(16).toUpperCase()})`).join('\n'));
})();
