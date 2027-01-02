/* b20-misc-8.js — 74 client-side tools: student helpers, unit converters,
   video/FFmpeg planners, volume & weight converters, randomness utilities.
   All math runs locally; binary media work returns verified specs and exact
   command lines rather than pretending to transcode inside a text box. */
(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------------- local formatting helpers ---------------- */
  const nf = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const dd = clamp(Math.trunc(d), 0, 10);
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return r.toExponential(3);
    let s = r.toFixed(dd);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const head = (t) => {
    const s = String(t);
    return s + '\n' + '='.repeat(clamp(s.length, 12, 70));
  };
  const sub = (t) => {
    const s = String(t);
    return s + '\n' + '-'.repeat(clamp(s.length, 8, 70));
  };
  const kv = (k, v, w = 30) => {
    const s = String(k);
    return (s.length >= w ? s + ' ' : s.padEnd(w, ' ')) + String(v);
  };
  const tab = (rows, widths) => {
    const ws = Array.isArray(widths) ? widths : [];
    return rows.map((cells) => (Array.isArray(cells) ? cells : [cells]).map((c, i) => {
      const spec = ws[i] == null ? 10 : ws[i];
      const w = Math.abs(spec);
      const s = String(c == null ? '' : c);
      return spec < 0 ? s.padEnd(w, ' ').slice(0, Math.max(w, s.length)) : s.padStart(w, ' ');
    }).join('  ').replace(/\s+$/, '')).join('\n');
  };
  const pct = (x, d = 1) => nf((Number(x) || 0) * 100, d) + '%';
  const bar = (f, w = 20) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * w);
    return '[' + '#'.repeat(n) + '.'.repeat(w - n) + ']';
  };
  const guard = (msg) => 'Check the inputs\n' + '='.repeat(16) + '\n' + msg;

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
  const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const shuffle = (arr, r) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  const pad2 = (n) => String(Math.trunc(Math.abs(Number(n) || 0))).padStart(2, '0');
  const clock = (mins) => {
    const m = ((Math.round(mins) % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60);
    const mm = m % 60;
    const ap = h24 < 12 ? 'AM' : 'PM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return pad2(h12) + ':' + pad2(mm) + ' ' + ap;
  };
  const dur = (sec) => {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    return (h ? h + 'h ' : '') + m + 'm ' + pad2(ss) + 's';
  };
  const parseClock = (s, fb) => {
    const m = /^\s*(\d{1,2})[:.](\d{2})\s*(am|pm)?\s*$/i.exec(String(s || ''));
    if (!m) return fb;
    let h = clamp(parseInt(m[1], 10), 0, 23);
    const mi = clamp(parseInt(m[2], 10), 0, 59);
    const ap = m[3] ? m[3].toLowerCase() : '';
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    return h * 60 + mi;
  };
  const money = (x, sym = '$') => sym + nf(x, 2);
  const bytes = (n) => {
    const b = Number(n);
    if (!Number.isFinite(b) || b < 0) return 'n/a';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    let v = b;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return nf(v, v < 10 ? 2 : 1) + ' ' + u[i];
  };

  /* ---------------- 1. student helpers ---------------- */

  add({
    id: 'spelling-test',
    name: 'Spelling Test',
    group: 'Student Calculators',
    desc: 'Turns a word list into a printable spelling test sheet with blanks, an answer key, timing and a marking guide.',
    fields: [
      { k: 'words', l: 'Word list (one per line)', t: 'textarea', v: 'because\nbeautiful\nseparate\nnecessary\nreceipt\nrhythm\ncalendar\nembarrass' },
      { k: 'count', l: 'Words per test', t: 'number', v: '8' },
      { k: 'seconds', l: 'Seconds per word (dictation)', t: 'number', v: '12' },
      { k: 'seed', l: 'Shuffle seed', t: 'text', v: 'week-1' },
      { k: 'mode', l: 'Sheet type', t: 'select', v: 'test', o: ['test', 'practice', 'both'], opts: [{ v: 'test', l: 'Test sheet only' }, { v: 'practice', l: 'Practice (word shown)' }, { v: 'both', l: 'Test + answer key' }] }
    ],
    run(v) {
      const all = itemsList(v.words).filter((w) => /[a-z]/i.test(w));
      const n = clamp(Math.trunc(num(v.count, 8)), 1, 40);
      const secs = clamp(num(v.seconds, 12), 5, 60);
      if (!all.length) return guard('Add at least one word to the list.');
      const r = rngOf(v.seed || 'seed');
      const list = shuffle(all, r).slice(0, Math.min(n, all.length));
      const mode = String(v.mode || 'test');
      const out = [];
      out.push(head('SPELLING TEST  |  ' + list.length + ' words'));
      out.push(kv('Sheet type', mode === 'practice' ? 'Practice (word visible)' : 'Dictation test'));
      out.push(kv('Total dictation time', dur(list.length * (secs + 3)) + ' (' + secs + 's per word + 3s gap)'));
      out.push(kv('Marking', '1 mark per word, all-or-nothing'));
      out.push('');
      out.push(sub('Name / Date'));
      out.push('Name: ______________________________   Date: ____________   Score: ______ / ' + list.length);
      out.push('');
      out.push(sub(mode === 'practice' ? 'Word list' : 'Write each word'));
      list.forEach((w, i) => {
        const num_ = String(i + 1).padStart(2, ' ') + '. ';
        if (mode === 'practice') out.push(num_ + w);
        else out.push(num_ + '_'.repeat(Math.max(6, w.length)) + '   (' + w.length + ' letters)');
      });
      out.push('');
      out.push(sub('Answer key (cut off before handing out)'));
      list.forEach((w, i) => out.push(String(i + 1).padStart(2, ' ') + '. ' + w));
      out.push('');
      out.push(sub('Score bands'));
      const L = list.length;
      const rng = (a, b) => (a >= b ? String(b) : a + '-' + b);
      const t1 = Math.ceil(L * 0.8);
      const t2 = Math.ceil(L * 0.6);
      out.push('  ' + rng(L, L).padEnd(6) + '/' + L + '  Secure - ready for harder words');
      out.push('  ' + rng(t1, L - 1).padEnd(6) + '/' + L + '  Almost secure - re-test these');
      out.push('  ' + rng(t2, t1 - 1).padEnd(6) + '/' + L + '  Needs practice - split into syllables');
      out.push('  ' + rng(0, t2 - 1).padEnd(6) + '/' + L + '  Re-teach the pattern, then retest in 2 days');
      out.push('');
      out.push(sub('Tricky patterns in this set'));
      const flags = [];
      list.forEach((w) => {
        const t = w.toLowerCase();
        if (/(ough|augh|eigh)/.test(t)) flags.push(t + ' - irregular vowel team');
        if (/([bcdfglmnprst])\1/.test(t)) flags.push(t + ' - double consonant');
        if (/^(kn|wr|gn|ps|mb$)/.test(t) || /mb$/.test(t)) flags.push(t + ' - silent letter');
        if (/(tion|sion|cian)$/.test(t)) flags.push(t + ' - /shun/ ending');
        if (t.length >= 9) flags.push(t + ' - long word, chunk it');
      });
      if (flags.length) flags.slice(0, 8).forEach((f) => out.push('  * ' + f));
      else out.push('  No classic trap patterns detected - short phonetic words.');
      out.push('');
      out.push('Tip: read the word, use it in a sentence, then repeat it. Give ' + secs + 's of writing time.');
      return out.join('\n');
    }
  });

  add({
    id: 'study-timer-pomodoro',
    name: 'Study Timer (Pomodoro)',
    group: 'Student Calculators',
    desc: 'Builds a Pomodoro study timetable with start/end clock times, break lengths and a cumulative focus total.',
    fields: [
      { k: 'focus', l: 'Focus length (minutes)', t: 'number', v: '25' },
      { k: 'short', l: 'Short break (minutes)', t: 'number', v: '5' },
      { k: 'long', l: 'Long break (minutes)', t: 'number', v: '15' },
      { k: 'cycles', l: 'Pomodoros before long break', t: 'number', v: '4' },
      { k: 'rounds', l: 'Total study rounds', t: 'number', v: '8' },
      { k: 'start', l: 'Start time (HH:MM, 24h)', t: 'text', v: '09:00' },
      { k: 'task', l: 'Session goal', t: 'text', v: 'Revision: chapter 4 + 20 practice questions' }
    ],
    run(v) {
      const focus = clamp(num(v.focus, 25), 5, 120);
      const short = clamp(num(v.short, 5), 1, 60);
      const longB = clamp(num(v.long, 15), 5, 90);
      const cyc = clamp(Math.trunc(num(v.cycles, 4)), 2, 8);
      const rounds = clamp(Math.trunc(num(v.rounds, 8)), 1, 24);
      const startMin = parseClock(v.start, 9 * 60);
      if (!Number.isFinite(startMin)) return guard('Start time must look like 09:00 or 14:30.');
      const out = [];
      const focusTotal = focus * rounds;
      const breakCount = Math.max(0, rounds - 1);
      const longCount = Math.floor(breakCount / cyc);
      const shortCount = breakCount - longCount;
      const breakTotal = shortCount * short + longCount * longB;
      out.push(head('POMODORO STUDY PLAN'));
      out.push(kv('Goal', String(v.task || 'Study session').slice(0, 52)));
      out.push(kv('Focus / short / long', focus + ' min / ' + short + ' min / ' + longB + ' min'));
      out.push(kv('Rounds', rounds + ' (' + cyc + ' focus blocks per long break)'));
      out.push(kv('Pure focus time', focusTotal + ' min  (' + dur(focusTotal * 60) + ')'));
      out.push(kv('Total break time', breakTotal + ' min'));
      out.push(kv('Wall-clock session', dur((focusTotal + breakTotal) * 60)));
      out.push(kv('Starts / ends', clock(startMin) + '  ->  ' + clock(startMin + focusTotal + breakTotal)));
      out.push('');
      out.push(sub('Timeline'));
      out.push(tab([['#', 'Block', 'From', 'To', 'Length']], [3, 36, 10, 10, 7]));
      let cur = startMin;
      let done = 0;
      for (let i = 1; i <= rounds; i++) {
        out.push(tab([[String(i), 'Focus ' + i + (i === 1 ? ' (start)' : ''), clock(cur), clock(cur + focus), focus + 'm']], [3, 36, 10, 10, 7]));
        cur += focus;
        done += focus;
        if (i < rounds) {
          const isLong = i % cyc === 0;
          const len = isLong ? longB : short;
          out.push(tab([['', isLong ? 'LONG BREAK - walk, water, no screens' : 'Short break - stand, breathe, look far', clock(cur), clock(cur + len), len + 'm']], [3, 36, 10, 10, 7]));
          cur += len;
        }
      }
      out.push('');
      out.push(kv('Session ends', clock(cur)));
      out.push(kv('Total minutes at desk', cur - startMin));
      out.push('');
      out.push(sub('Rules that make it work'));
      out.push('  1. Write one concrete outcome per focus block before you start.');
      out.push('  2. Phone face-down, notifications off, tabs closed.');
      out.push('  3. Breaks are for movement - not feeds. Stand up every break.');
      out.push('  4. If a distraction arrives, note it on paper and deal with it in the break.');
      out.push('  5. Mark each finished block; ' + Math.ceil(rounds / 2) + ' blocks is a solid day.');
      out.push('');
      out.push(kv('Per-block rule', 'One task per ' + focus + '-minute block - stop when the block ends'));
      out.push(kv('Hydration', Math.max(1, Math.round((cur - startMin) / 90)) + ' glasses across the session'));
      return out.join('\n');
    }
  });

  add({
    id: 'test-score-calculator',
    name: 'Test Score Calculator',
    group: 'Student Calculators',
    desc: 'Converts marks into percentage, letter grade, 4.0 GPA and the marks still needed for a target grade.',
    fields: [
      { k: 'correct', l: 'Marks scored', t: 'number', v: '42' },
      { k: 'total', l: 'Total marks', t: 'number', v: '50' },
      { k: 'penalty', l: 'Penalty per wrong answer (marks)', t: 'number', v: '0' },
      { k: 'target', l: 'Target percentage', t: 'number', v: '90' },
      { k: 'scale', l: 'Grading scale', t: 'select', v: 'us', o: ['us', 'uk', 'in-cbse', 'gpa'], opts: [{ v: 'us', l: 'US letter (A-F)' }, { v: 'uk', l: 'UK / international (A*-U)' }, { v: 'in-cbse', l: 'India CBSE (A1-E)' }, { v: 'gpa', l: 'GPA focus (4.0)' }] }
    ],
    run(v) {
      const got = num(v.correct, 0);
      const total = num(v.total, 0);
      const pen = Math.max(0, num(v.penalty, 0));
      if (!(total > 0)) return guard('Total marks must be greater than zero.');
      if (got < 0) return guard('Marks scored cannot be negative.');
      const net = Math.max(0, got - pen);
      const p = clamp(net / total, 0, 1.5);
      const p100 = p * 100;
      const scale = String(v.scale || 'us');
      const out = [];
      out.push(head('TEST SCORE'));
      out.push(kv('Raw score', nf(got, 2) + ' / ' + nf(total, 2)));
      if (pen > 0) out.push(kv('After penalty', nf(net, 2) + ' (deducted ' + nf(pen, 2) + ')'));
      out.push(kv('Percentage', nf(p100, 2) + '%'));
      out.push(kv('Fraction', nf(net, 2) + '/' + nf(total, 2) + ' = ' + nf(p, 4)));
      out.push(kv('Decimal grade', nf(p, 3)));
      out.push('');
      const bands = {
        us: [[93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'], [77, 'C+'], [73, 'C'], [70, 'C-'], [67, 'D+'], [63, 'D'], [60, 'D-'], [0, 'F']],
        uk: [[90, 'A*'], [80, 'A'], [70, 'B'], [60, 'C'], [50, 'D'], [40, 'E'], [30, 'F'], [0, 'U']],
        'in-cbse': [[91, 'A1'], [81, 'A2'], [71, 'B1'], [61, 'B2'], [51, 'C1'], [41, 'C2'], [33, 'D'], [0, 'E']],
        gpa: [[93, 'A 4.0'], [90, 'A- 3.7'], [87, 'B+ 3.3'], [83, 'B 3.0'], [80, 'B- 2.7'], [77, 'C+ 2.3'], [73, 'C 2.0'], [70, 'C- 1.7'], [67, 'D+ 1.3'], [60, 'D 1.0'], [0, 'F 0.0']]
      };
      const table = bands[scale] || bands.us;
      const grade = table.find((b) => p100 >= b[0]) || table[table.length - 1];
      out.push(kv('Letter grade (' + scale + ')', grade[1]));
      // 4.0 GPA
      let gpa;
      if (p100 >= 93) gpa = 4.0;
      else if (p100 >= 90) gpa = 3.7;
      else if (p100 >= 87) gpa = 3.3;
      else if (p100 >= 83) gpa = 3.0;
      else if (p100 >= 80) gpa = 2.7;
      else if (p100 >= 77) gpa = 2.3;
      else if (p100 >= 73) gpa = 2.0;
      else if (p100 >= 70) gpa = 1.7;
      else if (p100 >= 65) gpa = 1.3;
      else if (p100 >= 60) gpa = 1.0;
      else gpa = 0;
      out.push(kv('GPA equivalent (4.0)', nf(gpa, 1)));
      out.push(kv('Grade points (10.0)', nf(clamp(p100 / 9.5, 0, 10), 2)));
      out.push('');
      out.push(sub('Position on the scale'));
      const nextBand = table.filter((b) => b[0] > p100).sort((a, b) => a[0] - b[0])[0];
      out.push('  ' + bar(p, 30) + '  ' + nf(p100, 1) + '%');
      if (nextBand) {
        const need = (nextBand[0] - p100) / 100 * total;
        out.push('  Next band: ' + nextBand[1] + ' at ' + nextBand[0] + '% - you need ' + nf(need, 2) + ' more marks.');
      } else {
        out.push('  Top band reached.');
      }
      out.push('');
      out.push(sub('Target check'));
      const target = clamp(num(v.target, 90), 0, 100);
      const needMarks = target / 100 * total;
      out.push(kv('Target', nf(target, 1) + '% = ' + nf(needMarks, 2) + ' marks'));
      out.push(kv('Status', net >= needMarks ? 'MET by ' + nf(net - needMarks, 2) + ' marks' : 'SHORT by ' + nf(needMarks - net, 2) + ' marks'));
      if (pen > 0) out.push(kv('Penalty impact', nf(pen, 2) + ' marks = ' + nf(pen / total * 100, 2) + ' percentage points'));
      out.push('');
      out.push(sub('Grade bands on this paper (' + nf(total, 0) + ' marks)'));
      table.forEach((b) => {
        out.push('  ' + String(b[1]).padEnd(10) + ' >= ' + String(b[0]).padStart(3) + '%   >= ' + nf(b[0] * total / 100, 1).padStart(6) + ' marks');
      });
      out.push('');
      out.push('Each mark is worth ' + nf(100 / total, 2) + '% of this paper (total ' + nf(total, 2) + ' marks).');
      return out.join('\n');
    }
  });

  add({
    id: 'vocabulary-quiz-generator',
    name: 'Vocabulary Quiz Generator',
    group: 'Student Calculators',
    desc: 'Builds a multiple-choice, flashcard or worksheet quiz from your own word and definition pairs, with answer key.',
    fields: [
      { k: 'pairs', l: 'Word : definition (one per line)', t: 'textarea', v: 'abundant : existing in large quantities\ncandid : honest and direct\nmeticulous : showing great attention to detail\nresilient : able to recover quickly\nverbose : using more words than needed' },
      { k: 'count', l: 'Questions', t: 'number', v: '5' },
      { k: 'format', l: 'Format', t: 'select', v: 'mcq', o: ['mcq', 'flashcards', 'worksheet'], opts: [{ v: 'mcq', l: 'Multiple choice' }, { v: 'flashcards', l: 'Flashcards' }, { v: 'worksheet', l: 'Worksheet + key' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'vocab-1' }
    ],
    run(v) {
      const rows = linesList(v.pairs).map((l) => l.trim()).filter(Boolean);
      const pairs = [];
      rows.forEach((l) => {
        const m = /^(.+?)\s*[:=\-\u2013]\s*(.+)$/.exec(l);
        if (m && m[1].trim() && m[2].trim()) pairs.push({ w: m[1].trim(), d: m[2].trim() });
      });
      if (pairs.length < 3) return guard('Enter at least 3 lines as "word : definition".');
      const n = clamp(Math.trunc(num(v.count, 5)), 1, pairs.length);
      const r = rngOf(v.seed || 'seed');
      const chosen = shuffle(pairs, r).slice(0, n);
      const fmtv = String(v.format || 'mcq');
      const out = [];
      out.push(head('VOCABULARY QUIZ  (' + fmtv.toUpperCase() + ')'));
      out.push(kv('Items in bank', pairs.length));
      out.push(kv('Questions', n));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      if (fmtv === 'flashcards') {
        out.push(sub('Cards - front / back'));
        chosen.forEach((p, i) => {
          out.push('Card ' + (i + 1));
          out.push('  FRONT: ' + p.w);
          out.push('  BACK : ' + p.d);
          out.push('  Review after: ' + (i % 3 === 0 ? '1 day' : i % 3 === 1 ? '3 days' : '7 days'));
          out.push('');
        });
        out.push('Leitner plan: know it -> move the card one box forward; miss it -> back to box 1.');
        return out.join('\n');
      }
      if (fmtv === 'worksheet') {
        out.push(sub('Worksheet - match the word to its meaning'));
        out.push('Words: ' + chosen.map((p) => p.w).join(', '));
        out.push('');
        const defs = shuffle(chosen, r);
        defs.forEach((p, i) => out.push('  ' + String.fromCharCode(65 + i) + '. ' + p.d));
        out.push('');
        chosen.forEach((p, i) => out.push('  ' + (i + 1) + '. ' + p.w.padEnd(16, '.') + '  ____'));
        out.push('');
        out.push(sub('Answer key'));
        chosen.forEach((p) => {
          const idx = defs.findIndex((d) => d.d === p.d);
          out.push('  ' + p.w + ' -> ' + String.fromCharCode(65 + idx));
        });
        return out.join('\n');
      }
      out.push(sub('Multiple choice - circle one'));
      const key = [];
      chosen.forEach((p, i) => {
        const wrong = shuffle(pairs.filter((x) => x.w !== p.w), r).slice(0, 3);
        const opts = shuffle([p].concat(wrong), r);
        const ansIdx = opts.findIndex((o) => o.w === p.w);
        key.push(String(i + 1) + ' -> ' + String.fromCharCode(65 + ansIdx) + ' (' + p.w + ')');
        out.push('');
        out.push((i + 1) + '. ' + p.w + ' most nearly means:');
        opts.forEach((o, j) => out.push('    ' + String.fromCharCode(65 + j) + '. ' + o.d));
      });
      out.push('');
      out.push(sub('Answer key'));
      key.forEach((k) => out.push('  ' + k));
      out.push('');
      out.push('Scoring: ' + Math.ceil(n * 0.8) + '/' + n + ' or better = ready to move on. Review every miss out loud in a sentence.');
      return out.join('\n');
    }
  });

  /* toolkit marker: student block end */

  /* ---------------- 2. unit converters ---------------- */

  const CLOTHES = {
    'women-tops': {
      label: "Women's tops, dresses & knitwear",
      rows: [
        { us: '00', uk: '2', eu: '28', fr: '28', it: '32', jp: '1', intl: 'XXS', bust: 30.5, waist: 23, hip: 33 },
        { us: '0', uk: '4', eu: '30', fr: '30', it: '34', jp: '3', intl: 'XS', bust: 31.5, waist: 24, hip: 34 },
        { us: '2', uk: '6', eu: '32', fr: '32', it: '36', jp: '5', intl: 'XS', bust: 32.5, waist: 25, hip: 35 },
        { us: '4', uk: '8', eu: '34', fr: '34', it: '38', jp: '7', intl: 'S', bust: 33.5, waist: 26, hip: 36 },
        { us: '6', uk: '10', eu: '36', fr: '36', it: '40', jp: '9', intl: 'S', bust: 34.5, waist: 27, hip: 37 },
        { us: '8', uk: '12', eu: '38', fr: '38', it: '42', jp: '11', intl: 'M', bust: 35.5, waist: 28, hip: 38 },
        { us: '10', uk: '14', eu: '40', fr: '40', it: '44', jp: '13', intl: 'M', bust: 36.5, waist: 29, hip: 39 },
        { us: '12', uk: '16', eu: '42', fr: '42', it: '46', jp: '15', intl: 'L', bust: 38, waist: 30.5, hip: 40.5 },
        { us: '14', uk: '18', eu: '44', fr: '44', it: '48', jp: '17', intl: 'L', bust: 39.5, waist: 32, hip: 42 },
        { us: '16', uk: '20', eu: '46', fr: '46', it: '50', jp: '19', intl: 'XL', bust: 41, waist: 33.5, hip: 43.5 },
        { us: '18', uk: '22', eu: '48', fr: '48', it: '52', jp: '21', intl: 'XL', bust: 43, waist: 35.5, hip: 45.5 },
        { us: '20', uk: '24', eu: '50', fr: '50', it: '54', jp: '23', intl: 'XXL', bust: 45, waist: 37.5, hip: 47.5 }
      ]
    },
    'men-tops': {
      label: "Men's tops, shirts & jackets",
      rows: [
        { us: 'XS', uk: '34', eu: '44', fr: '44', it: '44', jp: 'S', intl: 'XS', chest: 34 },
        { us: 'S', uk: '36', eu: '46', fr: '46', it: '46', jp: 'M', intl: 'S', chest: 36 },
        { us: 'M', uk: '38', eu: '48', fr: '48', it: '48', jp: 'L', intl: 'M', chest: 38 },
        { us: 'M', uk: '40', eu: '50', fr: '50', it: '50', jp: 'L', intl: 'M', chest: 40 },
        { us: 'L', uk: '42', eu: '52', fr: '52', it: '52', jp: 'XL', intl: 'L', chest: 42 },
        { us: 'L', uk: '44', eu: '54', fr: '54', it: '54', jp: 'XL', intl: 'L', chest: 44 },
        { us: 'XL', uk: '46', eu: '56', fr: '56', it: '56', jp: 'XXL', intl: 'XL', chest: 46 },
        { us: 'XXL', uk: '48', eu: '58', fr: '58', it: '58', jp: '3XL', intl: 'XXL', chest: 48 },
        { us: '3XL', uk: '50', eu: '60', fr: '60', it: '60', jp: '4XL', intl: '3XL', chest: 50 },
        { us: '4XL', uk: '52', eu: '62', fr: '62', it: '62', jp: '5XL', intl: '4XL', chest: 52 }
      ]
    },
    'jeans': {
      label: 'Jeans & trousers (waist sizing)',
      rows: null
    }
  };

  add({
    id: 'clothing-size-converter',
    name: 'Clothing Size Converter',
    group: 'Unit Converters',
    desc: 'Converts clothing sizes across US, UK, EU, France, Italy, Japan, Korea and alpha sizes with body measurements.',
    fields: [
      { k: 'cat', l: 'Garment type', t: 'select', v: 'women-tops', o: ['women-tops', 'men-tops', 'jeans'], opts: [{ v: 'women-tops', l: "Women's tops / dresses" }, { v: 'men-tops', l: "Men's tops / jackets" }, { v: 'jeans', l: 'Jeans / trousers' }] },
      { k: 'region', l: 'Size system you have', t: 'select', v: 'US', o: ['US', 'UK', 'EU', 'FR', 'IT', 'JP', 'INTL'], opts: [{ v: 'US', l: 'US' }, { v: 'UK', l: 'UK' }, { v: 'EU', l: 'EU' }, { v: 'FR', l: 'France' }, { v: 'IT', l: 'Italy' }, { v: 'JP', l: 'Japan' }, { v: 'INTL', l: 'International (XS-XXL)' }] },
      { k: 'size', l: 'Size', t: 'text', v: '6' },
      { k: 'fit', l: 'Fit preference', t: 'select', v: 'regular', o: ['regular', 'relaxed', 'slim'], opts: [{ v: 'regular', l: 'True to size' }, { v: 'relaxed', l: 'Relaxed / size up' }, { v: 'slim', l: 'Slim / size down' }] }
    ],
    run(v) {
      const cat = CLOTHES[v.cat] ? v.cat : 'women-tops';
      const regionKey = String(v.region || 'US').toLowerCase();
      const raw = String(v.size || '').trim().toUpperCase().replace(/\s+/g, '');
      const fit = String(v.fit || 'regular');
      if (!raw) return guard('Enter a size such as 6, M or 38.');
      const out = [];
      out.push(head('CLOTHING SIZE CONVERSION'));
      out.push(kv('Garment', CLOTHES[cat].label));
      out.push(kv('You entered', raw + ' (' + String(v.region || 'US') + ')'));
      out.push(kv('Fit request', fit));
      out.push('');

      if (cat === 'jeans') {
        const w = parseFloat(raw.replace(/[^0-9.]/g, ''));
        if (!(w > 0)) return guard('Jeans sizing needs a waist number, e.g. 32 or W32.');
        const waistIn = w;
        const waistCm = waistIn * 2.54;
        const euSize = Math.round(waistIn + 16);
        const ukSize = Math.round(waistIn);
        const itSize = Math.round(waistIn + 12);
        const frSize = Math.round(waistIn + 12);
        const jpSize = Math.round(waistIn + 2);
        const hip = waistIn + 7;
        out.push(sub('Waist sizing'));
        out.push(tab([
          ['Waist (in)', 'US / UK', 'EU', 'FR', 'IT', 'JP', 'Waist (cm)', 'Hip (in)'],
          [nf(waistIn, 0), nf(waistIn, 0), String(euSize), String(frSize), String(itSize), String(jpSize), nf(waistCm, 1), nf(hip, 0)]
        ], [12, 10, 6, 6, 6, 6, 11, 9]));
        out.push('');
        out.push(sub('Nearby sizes'));
        for (let d = -2; d <= 2; d++) {
          const ww = waistIn + d;
          if (ww < 22) continue;
          const mark = d === 0 ? '  <- you' : '';
          out.push('  W' + nf(ww, 0) + '  waist ' + nf(ww * 2.54, 1) + ' cm   EU ' + Math.round(ww + 16) + '   hip ' + nf(ww + 7, 0) + ' in' + mark);
        }
        out.push('');
        out.push(sub('Fit notes'));
        out.push('  * Jeans should feel snug at the waist because denim relaxes 0.5-1 inch.');
        out.push('  * Measure your natural waist (narrowest point), not your hip line.');
        out.push('  * Inseam: 30 in = 76 cm, 32 in = 81 cm, 34 in = 86 cm.');
        out.push('  * High-rise styles run small: size up one if you are between sizes.');
        return out.join('\n');
      }

      const rows = CLOTHES[cat].rows;
      const fieldForRegion = { us: 'us', uk: 'uk', eu: 'eu', fr: 'fr', it: 'it', jp: 'jp', intl: 'intl' }[regionKey] || 'us';
      let idx = rows.findIndex((r) => String(r[fieldForRegion]).toUpperCase() === raw);
      if (idx < 0) {
        // allow numeric proximity for EU / UK / US sizes
        const rn = parseFloat(raw);
        if (Number.isFinite(rn)) {
          let best = -1;
          let bestD = Infinity;
          rows.forEach((r, i) => {
            const d = Math.abs(parseFloat(r[fieldForRegion]) - rn);
            if (Number.isFinite(d) && d < bestD) { bestD = d; best = i; }
          });
          idx = best;
        }
      }
      if (idx < 0) return guard('Size "' + raw + '" not found in the ' + CLOTHES[cat].label + ' chart. Try a number or letter shown in the range.');
      const row = rows[idx];
      out.push(sub('Equivalent sizes'));
      out.push(tab([['US', 'UK', 'EU', 'FR', 'IT', 'JP', 'INTL'], [row.us, row.uk, row.eu, row.fr, row.it, row.jp, row.intl]], [6, 6, 6, 6, 6, 6, 8]));
      out.push('');
      out.push(sub('Body measurements the size is drafted for'));
      if (cat === 'women-tops') {
        out.push(tab([['Measure', 'Bust', 'Waist', 'Hip'], ['Inches', row.bust + '', row.waist + '', row.hip + ''], ['Centimetres', nf(row.bust * 2.54, 1), nf(row.waist * 2.54, 1), nf(row.hip * 2.54, 1)]], [-12, -8, -8, -8]));
      } else {
        out.push(kv('Chest', row.chest + ' in  /  ' + nf(row.chest * 2.54, 1) + ' cm'));
        out.push(kv('EU suit size', row.eu + ' (drop-6 cut, chest half-measure in cm + 6)'));
      }
      out.push('');
      out.push(sub('Sizing ladder around your size'));
      for (let i = Math.max(0, idx - 2); i <= Math.min(rows.length - 1, idx + 2); i++) {
        const r2 = rows[i];
        out.push('  ' + (i === idx ? '>' : ' ') + ' US ' + String(r2.us).padEnd(4) + ' UK ' + String(r2.uk).padEnd(4) + ' EU ' + String(r2.eu).padEnd(4) + ' IT ' + String(r2.it).padEnd(4) + ' ' + (cat === 'women-tops' ? 'bust ' + r2.bust + ' in' : 'chest ' + r2.chest + ' in'));
      }
      out.push('');
      out.push(sub('Fit adjustment for "' + fit + '"'));
      if (fit === 'relaxed') out.push('  Size up one step: ' + rows[Math.min(rows.length - 1, idx + 1)][fieldForRegion] + ' in the ' + String(v.region || 'US') + ' system.');
      else if (fit === 'slim') out.push('  Size down one step: ' + rows[Math.max(0, idx - 1)][fieldForRegion] + ' in the ' + String(v.region || 'US') + ' system.');
      else out.push('  Stay at ' + raw + ' - this is the drafted true-to-size fit.');
      out.push('');
      out.push(sub('How to measure'));
      out.push('  Bust/chest: around the fullest part, tape level under the arms.');
      out.push('  Waist: narrowest point, usually just above the navel.');
      out.push('  Hip: fullest point, about 20 cm below the waist.');
      out.push('');
      out.push('Charts are brand averages - EU/FR/IT labels vary by up to one size between labels.');
      return out.join('\n');
    }
  });

  add({
    id: 'data-transfer-rate-converter',
    name: 'Data Transfer Rate Converter',
    group: 'Unit Converters',
    desc: 'Converts between bits and bytes per second, shows SI vs binary units and the time to move a file.',
    fields: [
      { k: 'value', l: 'Speed', t: 'number', v: '100' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'Mbps', o: ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps', 'B/s', 'KB/s', 'MB/s', 'GB/s', 'KiB/s', 'MiB/s'], opts: [{ v: 'bps', l: 'bits/s' }, { v: 'Kbps', l: 'kilobits/s' }, { v: 'Mbps', l: 'megabits/s' }, { v: 'Gbps', l: 'gigabits/s' }, { v: 'Tbps', l: 'terabits/s' }, { v: 'B/s', l: 'bytes/s' }, { v: 'KB/s', l: 'kilobytes/s (1000)' }, { v: 'MB/s', l: 'megabytes/s (1000)' }, { v: 'GB/s', l: 'gigabytes/s (1000)' }, { v: 'KiB/s', l: 'kibibytes/s (1024)' }, { v: 'MiB/s', l: 'mebibytes/s (1024)' }] },
      { k: 'file', l: 'File size to transfer (GB)', t: 'number', v: '5' }
    ],
    run(v) {
      const val = num(v.value, 0);
      if (!(val > 0)) return guard('Speed must be greater than zero.');
      const toBps = {
        bps: 1, Kbps: 1e3, Mbps: 1e6, Gbps: 1e9, Tbps: 1e12,
        'B/s': 8, 'KB/s': 8e3, 'MB/s': 8e6, 'GB/s': 8e9, 'KiB/s': 8 * 1024, 'MiB/s': 8 * 1024 * 1024
      };
      const unit = toBps[v.unit] ? v.unit : 'Mbps';
      const bps = val * toBps[unit];
      const out = [];
      out.push(head('DATA TRANSFER RATE'));
      out.push(kv('Input', nf(val, 4) + ' ' + unit));
      out.push(kv('Bits per second', nf(bps, 2) + ' bit/s'));
      out.push(kv('Bytes per second', nf(bps / 8, 2) + ' B/s'));
      out.push('');
      out.push(sub('Decimal units (SI, powers of 1000)'));
      out.push(tab([['Unit', 'Value'], ['kbit/s', nf(bps / 1e3, 4)], ['Mbit/s', nf(bps / 1e6, 4)], ['Gbit/s', nf(bps / 1e9, 4)], ['kbyte/s', nf(bps / 8e3, 4)], ['Mbyte/s', nf(bps / 8e6, 4)], ['Gbyte/s', nf(bps / 8e9, 4)]], [12, -16]));
      out.push('');
      out.push(sub('Binary units (IEC, powers of 1024)'));
      out.push(tab([['Unit', 'Value'], ['Kibit/s', nf(bps / 1024, 4)], ['Mibit/s', nf(bps / 1048576, 4)], ['Gibit/s', nf(bps / 1073741824, 4)], ['KiB/s', nf(bps / 8192, 4)], ['MiB/s', nf(bps / 8388608, 4)], ['GiB/s', nf(bps / 8589934592, 4)]], [12, -16]));
      out.push('');
      const gb = Math.max(0, num(v.file, 1));
      if (gb > 0) {
        const bytesTotal = gb * 1e9;
        const secs = bytesTotal * 8 / bps;
        out.push(sub('Transfer time for ' + nf(gb, 2) + ' GB'));
        out.push(kv('At line rate', dur(secs)));
        out.push(kv('At 80% efficiency', dur(secs / 0.8)));
        out.push(kv('At 50% efficiency', dur(secs / 0.5)));
        out.push(kv('Data in bits', nf(bytesTotal * 8, 3) + ' bit  (' + nf(bytesTotal * 8 / 8e9, 2) + ' GB)'));
        out.push('');
      }
      out.push(sub('Reading the numbers'));
      out.push('  * ISPs sell megabits (Mb/s); browsers show megabytes (MB/s). Divide by 8.');
      out.push('  * A 100 Mbps plan peaks at 12.5 MB/s - about ' + nf(12.5 * 3600 / 1000, 1) + ' GB per hour.');
      out.push('  * 1 Gbps = 125 MB/s = 450 GB per hour at full line rate.');
      out.push('  * Overheads (TCP, Wi-Fi, headers) cost roughly 5-15% of the headline speed.');
      return out.join('\n');
    }
  });

  add({
    id: 'glove-size-calculator',
    name: 'Glove Size Calculator',
    group: 'Unit Converters',
    desc: 'Finds your glove size from hand circumference and length, with men/women charts and fit notes.',
    fields: [
      { k: 'circ', l: 'Hand circumference (cm)', t: 'number', v: '20.5' },
      { k: 'length', l: 'Hand length, wrist to fingertip (cm)', t: 'number', v: '18.5' },
      { k: 'sex', l: 'Chart', t: 'select', v: 'men', o: ['men', 'women', 'unisex'], opts: [{ v: 'men', l: "Men's / unisex" }, { v: 'women', l: "Women's" }, { v: 'unisex', l: 'Unisex (use larger)' }] }
    ],
    run(v) {
      const c = num(v.circ, 0);
      const l = num(v.length, 0);
      if (!(c > 10 && c < 35)) return guard('Hand circumference should be 10-35 cm.');
      const lin = c / 2.54;
      const sex = String(v.sex || 'men');
      const men = [[7.0, 'XS'], [7.5, 'S'], [8.5, 'M'], [9.5, 'L'], [10.5, 'XL'], [11.5, 'XXL'], [12.5, '3XL']];
      const women = [[6.0, 'XS'], [6.5, 'S'], [7.5, 'M'], [8.5, 'L'], [9.5, 'XL']];
      const table = sex === 'women' ? women : men;
      let size = table[table.length - 1][1];
      let lo = 0;
      for (let i = 0; i < table.length; i++) {
        if (lin < table[i][0]) { size = table[i][1]; lo = i; break; }
        lo = i;
      }
      // glove sizes are quoted as the circumference in inches rounded to nearest 0.5
      const gloveNum = Math.round(lin * 2) / 2;
      const out = [];
      out.push(head('GLOVE SIZE'));
      out.push(kv('Hand circumference', nf(c, 1) + ' cm  (' + nf(lin, 2) + ' in)'));
      out.push(kv('Hand length', nf(l, 1) + ' cm  (' + nf(l / 2.54, 2) + ' in)'));
      out.push(kv('Chart', sex));
      out.push(kv('Glove size (inch)', nf(gloveNum, 1)));
      out.push(kv('Alpha size', size));
      out.push(kv('EU glove size', nf(gloveNum, 1) + '  (EU charts use the same 6-12 scale)'));
      out.push(kv('Palm width in cm', nf(c, 1) + ' cm'));
      out.push('');
      out.push(sub('Chart'));
      out.push(tab([['Size', 'Circ (in)', 'Circ (cm)', 'Length (cm)']].concat(table.map((t) => [t[1], nf(t[0], 1), nf(t[0] * 2.54, 1), nf(t[0] * 2.54 + (sex === 'women' ? -1.5 : -1), 1)])), [6, 9, 9, 10]));
      out.push('');
      const lengthFit = l / 2.54 - lin;
      out.push(sub('Fit check'));
      out.push(kv('Length vs width balance', nf(lengthFit, 2) + ' in'));
      out.push(kv('Note', lengthFit > 0.6 ? 'Longer fingers - try a slim/long fit or size up' : lengthFit < -0.6 ? 'Broad hand - size up for comfort' : 'Balanced hand proportions'));
      out.push(kv('Between sizes?', 'Round up for winter/leather gloves, down for grip-critical sports'));
      out.push('');
      out.push(sub('How to measure'));
      out.push('  1. Wrap a tape around the palm just below the knuckles (dominant hand).');
      out.push('  2. Measure wrist crease to middle fingertip for length.');
      out.push('  3. Measure in the evening; hands swell during the day.');
      out.push('');
      out.push('Glove sizing is usually quoted as the palm circumference in inches; EU charts use cm.');
      return out.join('\n');
    }
  });

  add({
    id: 'hat-size-converter',
    name: 'Hat Size Converter',
    group: 'Unit Converters',
    desc: 'Converts head circumference to US, UK and EU hat sizes with alpha sizing and fit advice.',
    fields: [
      { k: 'circ', l: 'Head circumference', t: 'number', v: '57' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'cm', o: ['cm', 'in'], opts: [{ v: 'cm', l: 'centimetres' }, { v: 'in', l: 'inches' }] },
      { k: 'style', l: 'Hat style', t: 'select', v: 'cap', o: ['cap', 'fedora', 'beanie'], opts: [{ v: 'cap', l: 'Baseball cap' }, { v: 'fedora', l: 'Fedora / structured' }, { v: 'beanie', l: 'Beanie / knit' }] }
    ],
    run(v) {
      const raw = num(v.circ, 0);
      if (!(raw > 0)) return guard('Enter a head circumference.');
      const cm = v.unit === 'in' ? raw * 2.54 : raw;
      if (cm < 40 || cm > 70) return guard('Head circumference should be 40-70 cm (16-27.5 in).');
      const inches = cm / 2.54;
      const usExact = inches / Math.PI;
      const us = Math.round(usExact * 8) / 8;
      const uk = Math.round((usExact - 0.125) * 8) / 8;
      const eu = Math.round(cm);
      const frac = (x) => {
        const whole = Math.floor(x);
        const f = x - whole;
        const eighths = Math.round(f * 8);
        const map = { 0: '', 1: '1/8', 2: '1/4', 3: '3/8', 4: '1/2', 5: '5/8', 6: '3/4', 7: '7/8', 8: '' };
        if (eighths === 8) return String(whole + 1);
        return String(whole) + (map[eighths] ? ' ' + map[eighths] : '');
      };
      const alpha = cm < 55 ? 'XS' : cm < 57 ? 'S' : cm < 59 ? 'M' : cm < 61 ? 'L' : cm < 63 ? 'XL' : 'XXL';
      const out = [];
      out.push(head('HAT SIZE'));
      out.push(kv('Head circumference', nf(cm, 1) + ' cm  /  ' + nf(inches, 2) + ' in'));
      out.push(kv('US size', frac(us) + '  (' + nf(us, 3) + ')'));
      out.push(kv('UK size', frac(uk)));
      out.push(kv('EU / metric', String(eu)));
      out.push(kv('Alpha', alpha));
      out.push(kv('Hat size in cm', nf(us * 2.54, 1) + ' cm diameter-equivalent'));
      out.push('');
      out.push(sub('Nearby sizes'));
      out.push(tab([['US', 'UK', 'EU', 'Alpha', 'Fits head (cm)']], [8, 8, 6, 7, 14]));
      for (let d = -2; d <= 2; d++) {
        const u = us + d / 8;
        const e = Math.round(u * Math.PI * 2.54);
        out.push(tab([[frac(u), frac(u - 0.125), String(e), e < 55 ? 'XS' : e < 57 ? 'S' : e < 59 ? 'M' : e < 61 ? 'L' : e < 63 ? 'XL' : 'XXL', nf(e - 1, 0) + '-' + nf(e, 0)]], [8, 8, 6, 7, 14]));
      }
      out.push('');
      out.push(sub('Fit for ' + String(v.style || 'cap')));
      if (v.style === 'beanie') out.push('  Knit hats stretch: pick the smaller size, circumference ' + nf(cm - 3, 1) + '-' + nf(cm, 1) + ' cm.');
      else if (v.style === 'fedora') out.push('  Structured felt: go up 0.5 cm; you can pad the sweatband with felt strips.');
      else out.push('  Snapback caps have an adjustable band - target ' + nf(cm - 1, 1) + ' cm crown for a snug fit.');
      out.push('');
      out.push(sub('Measuring'));
      out.push('  Wrap the tape around the widest part: about 1 cm above the ears and across the mid-forehead.');
      out.push('  Keep the tape level and snug, not tight. Measure twice.');
      out.push('  If between sizes, choose the larger for structured hats, the smaller for knit.');
      return out.join('\n');
    }
  });

  add({
    id: 'knots-to-mph-converter',
    name: 'Knots to MPH Converter',
    group: 'Unit Converters',
    desc: 'Converts knots to mph and back, with km/h, m/s, ft/s, Beaufort scale and Mach comparisons.',
    fields: [
      { k: 'value', l: 'Speed', t: 'number', v: '20' },
      { k: 'unit', l: 'Input unit', t: 'select', v: 'knots', o: ['knots', 'mph', 'kmh', 'ms'], opts: [{ v: 'knots', l: 'knots' }, { v: 'mph', l: 'mph' }, { v: 'kmh', l: 'km/h' }, { v: 'ms', l: 'm/s' }] }
    ],
    run(v) {
      const val = num(v.value, 0);
      if (val < 0) return guard('Speed cannot be negative.');
      const factor = { knots: 0.514444444, mph: 0.44704, kmh: 0.277777778, ms: 1 };
      const ms = val * (factor[v.unit] || 1);
      const knots = ms / 0.514444444;
      const mph = ms / 0.44704;
      const kmh = ms * 3.6;
      const fps = ms * 3.280839895;
      const beaufort = [[0.3, 0, 'Calm'], [1.6, 1, 'Light air'], [3.4, 2, 'Light breeze'], [5.5, 3, 'Gentle breeze'], [8.0, 4, 'Moderate breeze'], [10.8, 5, 'Fresh breeze'], [13.9, 6, 'Strong breeze'], [17.2, 7, 'Near gale'], [20.8, 8, 'Gale'], [24.5, 9, 'Strong gale'], [28.5, 10, 'Storm'], [32.7, 11, 'Violent storm'], [Infinity, 12, 'Hurricane force']];
      const b = beaufort.find((x) => ms < x[0]) || beaufort[beaufort.length - 1];
      const out = [];
      out.push(head('KNOTS / MPH CONVERSION'));
      out.push(kv('Input', nf(val, 3) + ' ' + String(v.unit || 'knots')));
      out.push('');
      out.push(sub('Results'));
      out.push(tab([['Unit', 'Value'], ['knots (kn)', nf(knots, 3)], ['miles per hour (mph)', nf(mph, 3)], ['kilometres per hour (km/h)', nf(kmh, 3)], ['metres per second (m/s)', nf(ms, 3)], ['feet per second (ft/s)', nf(fps, 3)]], [-26, -12]));
      out.push('');
      out.push(sub('Scale context'));
      out.push(kv('Beaufort', 'Force ' + b[1] + ' - ' + b[2]));
      out.push(kv('Mach (sea level)', nf(ms / 340.29, 3) + ' Mach'));
      out.push(kv('Pace', nf(safeDiv(1000, ms), 2) + ' s per km'));
      out.push('');
      out.push(sub('Exact relationships'));
      out.push('  1 knot = 1 nautical mile/hour = 1.150779 mph = 1.852 km/h');
      out.push('  1 mph = 0.868976 knots = 1.609344 km/h');
      out.push('  1 m/s = 1.943844 knots = 2.236936 mph');
      out.push('');
      out.push(sub('Quick reference'));
      out.push(tab([['knots', 'mph', 'km/h']], [8, 8, 8]));
      [5, 10, 20, 30, 50, 100, 200].forEach((k) => out.push(tab([[String(k), nf(k * 1.150779, 1), nf(k * 1.852, 1)]], [8, 8, 8])));
      out.push('');
      out.push('Aviation and marine forecasts quote knots; road speeds quote mph or km/h.');
      return out.join('\n');
    }
  });

  add({
    id: 'mph-to-kmh-kmh-to-mph',
    name: 'MPH to KMH / KMH to MPH',
    group: 'Unit Converters',
    desc: 'Two-way mph and km/h conversion with pace, knots, m/s and a reference table.',
    fields: [
      { k: 'value', l: 'Speed', t: 'number', v: '60' },
      { k: 'unit', l: 'From', t: 'select', v: 'mph', o: ['mph', 'kmh'], opts: [{ v: 'mph', l: 'mph -> km/h' }, { v: 'kmh', l: 'km/h -> mph' }] },
      { k: 'round', l: 'Round result to', t: 'select', v: '2', o: ['0', '1', '2', '3'], opts: [{ v: '0', l: 'whole number' }, { v: '1', l: '1 decimal' }, { v: '2', l: '2 decimals' }, { v: '3', l: '3 decimals' }] }
    ],
    run(v) {
      const val = num(v.value, 0);
      if (!(val >= 0)) return guard('Enter a speed of zero or more.');
      const d = clamp(Math.trunc(num(v.round, 2)), 0, 3);
      const isMph = String(v.unit || 'mph') === 'mph';
      const mph = isMph ? val : val / 1.609344;
      const kmh = isMph ? val * 1.609344 : val;
      const ms = kmh / 3.6;
      const out = [];
      out.push(head(isMph ? 'MPH -> KM/H' : 'KM/H -> MPH'));
      out.push(kv('Input', nf(val, d) + ' ' + (isMph ? 'mph' : 'km/h')));
      out.push(kv(isMph ? 'km/h' : 'mph', nf(isMph ? kmh : mph, d)));
      out.push('');
      out.push(sub('All units'));
      out.push(tab([['Unit', 'Value'], ['mph', nf(mph, d + 1)], ['km/h', nf(kmh, d + 1)], ['m/s', nf(ms, d + 1)], ['knots', nf(ms / 0.514444444, d + 1)], ['ft/s', nf(ms * 3.280839895, d + 1)]], [-12, -14]));
      out.push('');
      out.push(sub('Pace'));
      out.push(kv('Minutes per km', dur(1000 / Math.max(ms, 0.001))));
      out.push(kv('Minutes per mile', dur(1609.344 / Math.max(ms, 0.001))));
      out.push(kv('Time for a marathon (42.195 km)', dur(42195 / Math.max(ms, 0.001))));
      out.push('');
      out.push(sub('Conversion steps'));
      if (isMph) {
        out.push('  ' + nf(val, 4) + ' mph x 1.609344 = ' + nf(kmh, 4) + ' km/h');
        out.push('  (1 mile = 1.609344 km exactly)');
      } else {
        out.push('  ' + nf(val, 4) + ' km/h / 1.609344 = ' + nf(mph, 4) + ' mph');
        out.push('  (1 km = 0.621371 miles)');
      }
      out.push('');
      out.push(sub('Reference table'));
      out.push(tab([['mph', 'km/h'], ['30', '48.3'], ['40', '64.4'], ['50', '80.5'], ['55', '88.5'], ['60', '96.6'], ['65', '104.6'], ['70', '112.7'], ['75', '120.7'], ['80', '128.7'], ['100', '160.9'], ['120', '193.1']], [8, 10]));
      out.push('');
      out.push('Speedometers in imported cars often show both scales - the inner ring is usually km/h.');
      return out.join('\n');
    }
  });

  add({
    id: 'percent-to-ppm-converter',
    name: 'Percent to PPM Converter',
    group: 'Unit Converters',
    desc: 'Converts percent concentration into ppm, ppb, ppq, mass fraction and mg/L equivalents.',
    fields: [
      { k: 'pct', l: 'Percent (%)', t: 'number', v: '0.05' },
      { k: 'matrix', l: 'Concentration basis', t: 'select', v: 'water', o: ['water', 'air', 'solid'], opts: [{ v: 'water', l: 'Dilute aqueous (mg/L)' }, { v: 'air', l: 'Air / gas (ppm by volume)' }, { v: 'solid', l: 'Solid mixture (mg/kg)' }] }
    ],
    run(v) {
      const p = num(v.pct, 0);
      if (p < 0) return guard('Percent cannot be negative.');
      const ppm = p * 10000;
      const ppb = ppm * 1000;
      const ppt = ppb * 1000;
      const fraction = p / 100;
      const mgL = p * 10000;
      const out = [];
      out.push(head('PERCENT -> PPM'));
      out.push(kv('Input', nf(p, 6) + ' %'));
      out.push(kv('Parts per million', nf(ppm, 4) + ' ppm'));
      out.push(kv('Parts per billion', nf(ppb, 2) + ' ppb'));
      out.push(kv('Parts per trillion', nf(ppt, 0) + ' ppt'));
      out.push(kv('Mass fraction', nf(fraction, 8)));
      out.push(kv('Per-mille', nf(p * 10, 4) + ' per mille'));
      out.push('');
      out.push(sub('Practical equivalents'));
      out.push(kv('mg per litre (water)', nf(mgL, 3) + ' mg/L'));
      out.push(kv('mg per kg (solid)', nf(ppm, 3) + ' mg/kg'));
      out.push(kv('g per tonne', nf(ppm, 3) + ' g/t'));
      out.push(kv('Micrograms per litre', nf(mgL * 1000, 1) + ' ug/L'));
      out.push(kv('Percent of 1 litre', nf(mgL, 3) + ' mg dissolved'));
      out.push('');
      out.push(sub('Conversion ladder'));
      const ladder = [[1, 10000], [0.1, 1000], [0.01, 100], [0.001, 10], [0.0001, 1], [0.00001, 0.1]];
      out.push(tab([['%', 'ppm', 'ppb']], [-10, -12, -14]));
      ladder.forEach((r) => out.push(tab([[nf(r[0], 5), nf(r[1], 3), nf(r[1] * 1000, 1)]], [-10, -12, -14])));
      out.push('');
      out.push(sub('Rule of thumb'));
      out.push('  1 % = 10,000 ppm. Move the decimal point four places right.');
      out.push('  For dilute water solutions 1 ppm is about 1 mg/L (density taken as 1 kg/L).');
      out.push('');
      if (v.matrix === 'air') out.push('Air note: ppm then means volume fraction (uL/L); mg/m3 = ppm x molar mass / 24.45 at 25 C.');
      else if (v.matrix === 'solid') out.push('Solid note: ppm is a mass ratio, identical to mg/kg and g/tonne.');
      else out.push('Water note: above about 1% the mg/L shortcut drifts because density rises.');
      return out.join('\n');
    }
  });

  add({
    id: 'ppm-to-percent-converter',
    name: 'PPM to Percent Converter',
    group: 'Unit Converters',
    desc: 'Converts ppm into percent, ppb, per-mille and mg/L with concentration context notes.',
    fields: [
      { k: 'ppm', l: 'Parts per million', t: 'number', v: '500' },
      { k: 'kind', l: 'Substance type', t: 'select', v: 'generic', o: ['generic', 'water', 'soil', 'gas'], opts: [{ v: 'generic', l: 'Generic' }, { v: 'water', l: 'Drinking water' }, { v: 'soil', l: 'Soil / compost' }, { v: 'gas', l: 'Gas mixture' }] }
    ],
    run(v) {
      const ppm = num(v.ppm, 0);
      if (ppm < 0) return guard('ppm cannot be negative.');
      const pctv = ppm / 10000;
      const ppb = ppm * 1000;
      const out = [];
      out.push(head('PPM -> PERCENT'));
      out.push(kv('Input', nf(ppm, 3) + ' ppm'));
      out.push(kv('Percent', nf(pctv, 6) + ' %'));
      out.push(kv('Per-mille', nf(ppm / 1000, 5) + ' per mille'));
      out.push(kv('Parts per billion', nf(ppb, 1) + ' ppb'));
      out.push(kv('Mass fraction', nf(pctv / 100, 10)));
      out.push(kv('mg/L (dilute water)', nf(ppm, 3) + ' mg/L'));
      out.push('');
      out.push(sub('Reading the number'));
      out.push('  ' + bar(clamp(pctv / 100, 0, 1), 26) + '  ' + nf(pctv, 4) + '% of the total');
      out.push('  1 ppm = 0.0001 %   |   1 % = 10,000 ppm');
      out.push('');
      out.push(sub('Context'));
      if (v.kind === 'water') {
        out.push('  WHO drinking-water guideline for arsenic: 10 ug/L = 0.01 ppm.');
        out.push('  Free chlorine residual target: 0.2-1.0 ppm.');
        out.push('  TDS above 500 ppm starts to taste salty; 1000 ppm is a common upper limit.');
        out.push('  Your value: ' + nf(ppm, 3) + ' ppm = ' + nf(ppm * 1000, 1) + ' ug/L.');
      } else if (v.kind === 'soil') {
        out.push('  Soil results are reported as mg/kg (numerically identical to ppm).');
        out.push('  Available phosphorus 10-30 ppm is typical for cropland.');
        out.push('  Your value converts to ' + nf(ppm / 1000, 5) + ' g/kg of soil.');
      } else if (v.kind === 'gas') {
        out.push('  Gas ppm is a volume ratio: ' + nf(ppm, 3) + ' uL per litre of air.');
        out.push('  CO2 in fresh air is about 420 ppm; 1000 ppm is a ventilation warning line.');
      } else {
        out.push('  100 ppm is 0.01%, roughly one drop in 10 litres.');
        out.push('  At ' + nf(ppm, 1) + ' ppm you have ' + nf(ppm / 1000, 4) + ' g of substance per kg of mixture.');
      }
      out.push('');
      out.push(sub('Handy table'));
      out.push(tab([['ppm', '%', 'mg/L']], [10, 10, 10]));
      [1, 10, 50, 100, 500, 1000, 5000, 10000].forEach((p) => out.push(tab([[nf(p, 0), nf(p / 10000, 5), nf(p, 0)]], [10, 10, 10])));
      out.push('');
      out.push('To go back: percent x 10,000 = ppm.');
      return out.join('\n');
    }
  });

  /* toolkit marker: unit block A end */

  const RINGS = [
    { us: '3', uk: 'F', dia: 14.1 }, { us: '3.5', uk: 'G', dia: 14.5 },
    { us: '4', uk: 'H', dia: 14.9 }, { us: '4.5', uk: 'H 1/2', dia: 15.3 },
    { us: '5', uk: 'I', dia: 15.7 }, { us: '5.5', uk: 'I 1/2', dia: 16.1 },
    { us: '6', uk: 'J', dia: 16.5 }, { us: '6.5', uk: 'J 1/2', dia: 16.9 },
    { us: '7', uk: 'K', dia: 17.3 }, { us: '7.5', uk: 'K 1/2', dia: 17.7 },
    { us: '8', uk: 'L', dia: 18.1 }, { us: '8.5', uk: 'L 1/2', dia: 18.5 },
    { us: '9', uk: 'M', dia: 18.9 }, { us: '9.5', uk: 'M 1/2', dia: 19.4 },
    { us: '10', uk: 'N', dia: 19.8 }, { us: '10.5', uk: 'N 1/2', dia: 20.2 },
    { us: '11', uk: 'O', dia: 20.6 }, { us: '11.5', uk: 'O 1/2', dia: 21.0 },
    { us: '12', uk: 'P', dia: 21.4 }, { us: '12.5', uk: 'P 1/2', dia: 21.8 },
    { us: '13', uk: 'Q', dia: 22.2 }
  ].map((r) => Object.assign(r, { circ: Math.round(r.dia * Math.PI * 10) / 10 }));

  add({
    id: 'ring-size-converter',
    name: 'Ring Size Converter',
    group: 'Unit Converters',
    desc: 'Converts ring sizes between US, UK letter, EU/ISO and India numbering using inner diameter and circumference.',
    fields: [
      { k: 'value', l: 'Size value', t: 'text', v: '7' },
      { k: 'from', l: 'Size system', t: 'select', v: 'us', o: ['us', 'uk', 'eu', 'dia', 'circ', 'india'], opts: [{ v: 'us', l: 'US / Canada' }, { v: 'uk', l: 'UK / Australia (letter)' }, { v: 'eu', l: 'EU / ISO (circumference mm)' }, { v: 'dia', l: 'Inner diameter (mm)' }, { v: 'circ', l: 'Inner circumference (mm)' }, { v: 'india', l: 'India (number)' }] }
    ],
    run(v) {
      const from = String(v.from || 'us');
      const raw = String(v.value || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (!raw) return guard('Enter a ring size, diameter or circumference.');
      let row = null;
      if (from === 'uk') {
        row = RINGS.find((r) => r.uk.toUpperCase() === raw || r.uk.toUpperCase().replace(' 1/2', '½') === raw);
        if (!row) {
          const letter = raw.charAt(0);
          row = RINGS.find((r) => r.uk.charAt(0) === letter);
        }
      } else if (from === 'eu' || from === 'circ' || from === 'dia') {
        const n = parseFloat(raw);
        if (!(n > 0)) return guard('Enter a positive number for diameter or circumference.');
        if (from === 'dia') row = RINGS.reduce((a, b) => Math.abs(b.dia - n) < Math.abs(a.dia - n) ? b : a);
        else {
          const circ = from === 'eu' ? n : n;
          row = RINGS.reduce((a, b) => Math.abs(b.circ - circ) < Math.abs(a.circ - circ) ? b : a);
        }
      } else {
        const n = parseFloat(raw.replace(/[^0-9.]/g, ''));
        if (!Number.isFinite(n)) return guard('US and India sizes are numbers between 3 and 13.');
        row = RINGS.reduce((a, b) => Math.abs(parseFloat(b.us) - n) < Math.abs(parseFloat(a.us) - n) ? b : a);
      }
      if (!row) return guard('No matching ring size found. Supported range: US 3-13, UK F-Q.');
      const i = RINGS.indexOf(row);
      const out = [];
      out.push(head('RING SIZE CONVERSION'));
      out.push(kv('You entered', raw + ' (' + from + ')'));
      out.push('');
      out.push(sub('Equivalent sizes'));
      out.push(tab([['US', 'UK', 'EU / ISO', 'India', 'Diameter', 'Circumference'], [row.us, row.uk, String(Math.round(row.circ)), row.us, nf(row.dia, 1) + ' mm', nf(row.circ, 1) + ' mm']], [6, 8, 10, 8, 11, 15]));
      out.push('');
      out.push(sub('Chart around your size'));
      out.push(tab([['US', 'UK', 'EU', 'Dia mm', 'Circ mm']], [6, 8, 7, 8, 9]));
      for (let k = Math.max(0, i - 3); k <= Math.min(RINGS.length - 1, i + 3); k++) {
        const r2 = RINGS[k];
        out.push(tab([[(k === i ? '>' : ' ') + r2.us, r2.uk, String(Math.round(r2.circ)), nf(r2.dia, 1), nf(r2.circ, 1)]], [6, 8, 7, 8, 9]));
      }
      out.push('');
      out.push(sub('Half sizes'));
      out.push('  US half sizes sit 0.4 mm apart in diameter; UK charts step by 1/2 letter.');
      out.push('  If between sizes: wider band (>4 mm) needs 0.5 size up; thin band (<2 mm) can go down.');
      out.push('');
      out.push(sub('Measure at home'));
      out.push('  1. Wrap a strip of paper around the base of the finger, snug but slideable.');
      out.push('  2. Mark the overlap and measure the length in mm = circumference.');
      out.push('  3. Diameter = circumference / 3.1416.');
      out.push('  4. Measure at the end of the day and take the larger of two readings.');
      out.push('  5. Knuckles wider than the base: size for the knuckle, then the ring may spin.');
      out.push('');
      out.push('Your finger circumference of ' + nf(row.circ, 1) + ' mm equals ' + nf(row.circ / 25.4, 3) + ' inches.');
      return out.join('\n');
    }
  });

  add({
    id: 'scale-model-conversion-calculator',
    name: 'Scale Model Conversion Calculator',
    group: 'Unit Converters',
    desc: 'Converts real measurements to model scale and back, with area/volume ratios and a table of common scales.',
    fields: [
      { k: 'scale', l: 'Scale (1:N)', t: 'text', v: '1:24' },
      { k: 'len', l: 'Length', t: 'number', v: '4.8' },
      { k: 'unit', l: 'Length unit', t: 'select', v: 'm', o: ['mm', 'cm', 'm', 'in', 'ft'], opts: [{ v: 'mm', l: 'millimetres' }, { v: 'cm', l: 'centimetres' }, { v: 'm', l: 'metres' }, { v: 'in', l: 'inches' }, { v: 'ft', l: 'feet' }] },
      { k: 'dir', l: 'Direction', t: 'select', v: 'real2model', o: ['real2model', 'model2real'], opts: [{ v: 'real2model', l: 'Real -> model' }, { v: 'model2real', l: 'Model -> real' }] }
    ],
    run(v) {
      const m = /(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)/.exec(String(v.scale || ''));
      let ratio;
      if (m) ratio = parseFloat(m[2]) / Math.max(parseFloat(m[1]), 0.0001);
      else ratio = parseFloat(String(v.scale).replace(/[^0-9.]/g, ''));
      if (!(ratio > 0)) return guard('Enter a scale as 1:24, 1/72 or just the number 24.');
      const len = num(v.len, 0);
      if (!(len > 0)) return guard('Length must be greater than zero.');
      const toM = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 }[v.unit] || 1;
      const realM = v.dir === 'model2real' ? len * toM * ratio : len * toM;
      const modelM = realM / ratio;
      const out = [];
      out.push(head('SCALE MODEL CONVERSION  1:' + nf(ratio, 0)));
      out.push(kv('Direction', v.dir === 'model2real' ? 'Model -> real' : 'Real -> model'));
      out.push(kv('Input length', nf(len, 4) + ' ' + String(v.unit || 'm')));
      out.push(kv('Real size', nf(realM, 4) + ' m  (' + nf(realM * 100, 2) + ' cm)'));
      out.push(kv('Model size', nf(modelM * 1000, 2) + ' mm  (' + nf(modelM * 100, 2) + ' cm)'));
      out.push(kv('Model in inches', nf(modelM / 0.0254, 3) + ' in'));
      out.push(kv('Real in feet', nf(realM / 0.3048, 3) + ' ft'));
      out.push('');
      out.push(sub('Scale ratios'));
      out.push(kv('Length ratio', '1 : ' + nf(ratio, 0)));
      out.push(kv('Area ratio', '1 : ' + nf(ratio * ratio, 0)));
      out.push(kv('Volume / weight ratio', '1 : ' + nf(ratio * ratio * ratio, 0)));
      out.push(kv('1 mm on model', nf(ratio, 0) + ' mm real = ' + nf(ratio / 1000, 2) + ' m'));
      out.push(kv('1 m real', nf(1000 / ratio, 1) + ' mm on model'));
      out.push('');
      out.push(sub('Same object at other common scales'));
      out.push(tab([['Scale', 'Model length', 'Model (in)']], [10, 16, 12]));
      [12, 16, 18, 24, 32, 35, 43, 48, 64, 72, 76, 87, 100, 144, 200, 350, 700].forEach((s) => {
        const mm = realM / s * 1000;
        out.push(tab([['1:' + s, nf(mm, 1) + ' mm', nf(mm / 25.4, 2)]], [10, 16, 12]));
      });
      out.push('');
      out.push(sub('Notes'));
      out.push('  * Model rail OO (1:76) and HO (1:87) differ - track gauge matters more than body length.');
      out.push('  * Paint coverage scales with area: 1:' + nf(ratio, 0) + ' needs 1/' + nf(ratio * ratio, 0) + ' of the real paint.');
      out.push('  * Weight scales with volume, so a 1:' + nf(ratio, 0) + ' model weighs roughly 1/' + nf(ratio * ratio * ratio, 0) + ' of the original at equal density.');
      return out.join('\n');
    }
  });

  const SHOES = {
    men: [
      { us: '6', uk: '5', eu: '38.5', cm: 24 }, { us: '6.5', uk: '5.5', eu: '39', cm: 24.5 },
      { us: '7', uk: '6', eu: '40', cm: 25 }, { us: '7.5', uk: '6.5', eu: '40.5', cm: 25.5 },
      { us: '8', uk: '7', eu: '41', cm: 26 }, { us: '8.5', uk: '7.5', eu: '42', cm: 26.5 },
      { us: '9', uk: '8', eu: '42.5', cm: 27 }, { us: '9.5', uk: '8.5', eu: '43', cm: 27.5 },
      { us: '10', uk: '9', eu: '44', cm: 28 }, { us: '10.5', uk: '9.5', eu: '44.5', cm: 28.5 },
      { us: '11', uk: '10', eu: '45', cm: 29 }, { us: '11.5', uk: '10.5', eu: '45.5', cm: 29.5 },
      { us: '12', uk: '11', eu: '46', cm: 30 }, { us: '13', uk: '12', eu: '47', cm: 31 },
      { us: '14', uk: '13', eu: '48', cm: 32 }
    ],
    women: [
      { us: '5', uk: '2.5', eu: '35', cm: 22 }, { us: '5.5', uk: '3', eu: '35.5', cm: 22.5 },
      { us: '6', uk: '3.5', eu: '36', cm: 23 }, { us: '6.5', uk: '4', eu: '37', cm: 23.5 },
      { us: '7', uk: '4.5', eu: '37.5', cm: 24 }, { us: '7.5', uk: '5', eu: '38', cm: 24.5 },
      { us: '8', uk: '5.5', eu: '38.5', cm: 25 }, { us: '8.5', uk: '6', eu: '39', cm: 25.5 },
      { us: '9', uk: '6.5', eu: '40', cm: 26 }, { us: '9.5', uk: '7', eu: '40.5', cm: 26.5 },
      { us: '10', uk: '7.5', eu: '41', cm: 27 }, { us: '11', uk: '8.5', eu: '42', cm: 28 },
      { us: '12', uk: '9.5', eu: '43', cm: 29 }
    ],
    kids: [
      { us: '10C', uk: '9.5', eu: '27', cm: 16.5 }, { us: '11C', uk: '10.5', eu: '28', cm: 17.5 },
      { us: '12C', uk: '11.5', eu: '29.5', cm: 18.5 }, { us: '13C', uk: '12.5', eu: '31', cm: 19.5 },
      { us: '1Y', uk: '13', eu: '32', cm: 20 }, { us: '2Y', uk: '1', eu: '33.5', cm: 21 },
      { us: '3Y', uk: '2', eu: '35', cm: 22 }, { us: '4Y', uk: '3', eu: '36', cm: 23 },
      { us: '5Y', uk: '4', eu: '37.5', cm: 24 }
    ]
  };

  add({
    id: 'shoe-size-converter',
    name: 'Shoe Size Converter',
    group: 'Unit Converters',
    desc: 'Converts shoe sizes between US, UK, EU and Mondopoint centimetres for men, women and kids.',
    fields: [
      { k: 'group', l: 'Shoe type', t: 'select', v: 'men', o: ['men', 'women', 'kids'], opts: [{ v: 'men', l: "Men's" }, { v: 'women', l: "Women's" }, { v: 'kids', l: "Kids / youth" }] },
      { k: 'system', l: 'Size system', t: 'select', v: 'us', o: ['us', 'uk', 'eu', 'cm'], opts: [{ v: 'us', l: 'US' }, { v: 'uk', l: 'UK' }, { v: 'eu', l: 'EU' }, { v: 'cm', l: 'Foot length (cm)' }] },
      { k: 'size', l: 'Size', t: 'text', v: '9' },
      { k: 'width', l: 'Width', t: 'select', v: 'standard', o: ['narrow', 'standard', 'wide'], opts: [{ v: 'narrow', l: 'Narrow (B/C)' }, { v: 'standard', l: 'Standard (D)' }, { v: 'wide', l: 'Wide (E/2E)' }] }
    ],
    run(v) {
      const grp = SHOES[v.group] ? v.group : 'men';
      const rows = SHOES[grp];
      const sys = String(v.system || 'us');
      const raw = String(v.size || '').trim().toUpperCase().replace(/\s+/g, '');
      if (!raw) return guard('Enter a shoe size such as 9, 42 or 26.');
      let row = null;
      if (sys === 'cm') {
        const n = parseFloat(raw);
        if (!(n > 10)) return guard('Foot length should be in centimetres, e.g. 26.');
        row = rows.reduce((a, b) => Math.abs(b.cm - n) < Math.abs(a.cm - n) ? b : a);
      } else {
        const key = sys === 'us' ? 'us' : sys === 'uk' ? 'uk' : 'eu';
        row = rows.find((r) => r[key].toUpperCase() === raw);
        if (!row) {
          const n = parseFloat(raw);
          if (!Number.isFinite(n)) return guard('That size is not in the chart. Use a number, or C/Y for kids.');
          row = rows.reduce((a, b) => Math.abs(parseFloat(b[key]) - n) < Math.abs(parseFloat(a[key]) - n) ? b : a);
        }
      }
      if (!row) return guard('Size outside the charted range.');
      const i = rows.indexOf(row);
      const out = [];
      out.push(head('SHOE SIZE CONVERSION'));
      out.push(kv('Category', grp));
      out.push(kv('You entered', raw + ' (' + sys + ')'));
      out.push('');
      out.push(sub('Equivalent sizes'));
      out.push(tab([['US', 'UK', 'EU', 'Foot cm', 'Foot in'], [row.us, row.uk, row.eu, nf(row.cm, 1), nf(row.cm / 2.54, 2)]], [7, 7, 7, 9, 9]));
      out.push('');
      out.push(sub('Chart around your size'));
      out.push(tab([['US', 'UK', 'EU', 'CM']], [7, 7, 7, 6]));
      for (let k = Math.max(0, i - 3); k <= Math.min(rows.length - 1, i + 3); k++) {
        const r2 = rows[k];
        out.push(tab([[(k === i ? '>' : ' ') + r2.us, r2.uk, r2.eu, nf(r2.cm, 1)]], [7, 7, 7, 6]));
      }
      out.push('');
      out.push(sub('Width guidance (' + String(v.width || 'standard') + ')'));
      if (v.width === 'wide') out.push('  Add half a size or choose the wide last; EU wide = "H", UK wide = "G/H".');
      else if (v.width === 'narrow') out.push('  Choose narrow last or go down half a size in unisex shoes.');
      else out.push('  Standard D width for men, B for women. Measure both feet and fit the larger.');
      out.push('');
      out.push(sub('Measuring your foot'));
      out.push('  1. Stand on paper, heel to wall, weight on the foot.');
      out.push('  2. Mark the longest toe; measure heel to mark in cm.');
      out.push('  3. Add 0.5-1 cm of toe room for adults, 1-1.5 cm for kids.');
      out.push('  4. Measure in the afternoon - feet swell up to 5% during the day.');
      out.push('  5. Run shoes usually need half a size up from dress shoes.');
      out.push('');
      out.push(kv('EU formula check', 'EU = 1.5 x last length (cm); your foot ' + nf(row.cm, 1) + ' cm -> EU ' + row.eu));
      return out.join('\n');
    }
  });

  add({
    id: 'torque-converter-nm-ft-lb-kgf-cm',
    name: 'Torque Converter (Nm, ft-lb, kgf-cm)',
    group: 'Unit Converters',
    desc: 'Converts torque between Nm, ft-lb, in-lb, kgf-m and kgf-cm with bolt-torque context.',
    fields: [
      { k: 'value', l: 'Torque', t: 'number', v: '100' },
      { k: 'from', l: 'Unit', t: 'select', v: 'nm', o: ['nm', 'ftlb', 'inlb', 'kgfm', 'kgfcm'], opts: [{ v: 'nm', l: 'newton-metre (Nm)' }, { v: 'ftlb', l: 'foot-pound (ft-lb)' }, { v: 'inlb', l: 'inch-pound (in-lb)' }, { v: 'kgfm', l: 'kilogram-force metre (kgf-m)' }, { v: 'kgfcm', l: 'kilogram-force centimetre (kgf-cm)' }] }
    ],
    run(v) {
      const val = num(v.value, 0);
      if (!Number.isFinite(val)) return guard('Enter a numeric torque value.');
      const toNm = { nm: 1, ftlb: 1.3558179483, inlb: 0.1129848290, kgfm: 9.80665, kgfcm: 0.0980665 };
      const f = toNm[v.from] || 1;
      const nm = val * f;
      const ftlb = nm / 1.3558179483;
      const inlb = nm / 0.1129848290;
      const kgfm = nm / 9.80665;
      const kgfcm = nm / 0.0980665;
      const out = [];
      out.push(head('TORQUE CONVERSION'));
      out.push(kv('Input', nf(val, 4) + '  (' + String(v.from || 'nm') + ')'));
      out.push('');
      out.push(sub('Converted'));
      out.push(tab([['Unit', 'Value'], ['newton-metre (Nm)', nf(nm, 4)], ['foot-pound (ft-lb)', nf(ftlb, 4)], ['inch-pound (in-lb)', nf(inlb, 3)], ['kilogram-force metre (kgf-m)', nf(kgfm, 4)], ['kilogram-force cm (kgf-cm)', nf(kgfcm, 3)]], [-30, -14]));
      out.push('');
      out.push(sub('Also expressed as'));
      out.push(kv('Pound-foot (same as ft-lb)', nf(ftlb, 3) + ' lb-ft'));
      out.push(kv('Newton-centimetre', nf(nm * 100, 2) + ' Ncm'));
      out.push(kv('Dyne-centimetre', nf(nm * 1e7, 0) + ' dyn cm'));
      out.push(kv('Brake horsepower relation', 'Power (W) = torque (Nm) x rpm x 0.10472'));
      out.push('');
      out.push(sub('Bolt torque context'));
      out.push('  Typical dry torque for metric bolts (8.8 grade): M6 ' + nf(9.8, 1) + ' Nm, M8 ' + nf(24, 0) + ' Nm, M10 ' + nf(48, 0) + ' Nm, M12 ' + nf(83, 0) + ' Nm.');
      out.push('  Your value ' + nf(nm, 1) + ' Nm is closest to an M' + (nm < 12 ? '6' : nm < 30 ? '8' : nm < 60 ? '10' : nm < 100 ? '12' : '14') + ' class fastener.');
      out.push('  Lubricated threads need 20-30% less torque than dry threads.');
      out.push('  Always use a calibrated wrench and tighten in a star pattern for flanges.');
      out.push('');
      out.push(sub('Watch the naming'));
      out.push('  ft-lb (foot-pound) and lb-ft (pound-foot) are numerically identical for torque.');
      out.push('  kgf-m is sometimes printed as mkg on older Japanese manuals.');
      return out.join('\n');
    }
  });

  add({
    id: 'ultimate-frequency-wavelength-converter',
    name: 'Ultimate Frequency & Wavelength Converter',
    group: 'Unit Converters',
    desc: 'Converts frequency and wavelength with photon energy, period, wavenumber and EM band identification.',
    fields: [
      { k: 'value', l: 'Value', t: 'number', v: '2.4' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'GHz', o: ['Hz', 'kHz', 'MHz', 'GHz', 'THz', 'm', 'cm', 'mm', 'um', 'nm'], opts: [{ v: 'Hz', l: 'hertz' }, { v: 'kHz', l: 'kilohertz' }, { v: 'MHz', l: 'megahertz' }, { v: 'GHz', l: 'gigahertz' }, { v: 'THz', l: 'terahertz' }, { v: 'm', l: 'wavelength: metres' }, { v: 'cm', l: 'wavelength: centimetres' }, { v: 'mm', l: 'wavelength: millimetres' }, { v: 'um', l: 'wavelength: micrometres' }, { v: 'nm', l: 'wavelength: nanometres' }] },
      { k: 'n', l: 'Refractive index (medium)', t: 'number', v: '1' }
    ],
    run(v) {
      const val = num(v.value, 0);
      if (!(val > 0)) return guard('Enter a positive frequency or wavelength.');
      const unit = String(v.unit || 'GHz');
      const nIdx = clamp(num(v.n, 1), 1, 3);
      const C = 299792458;
      const freqUnits = { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9, THz: 1e12 };
      const lenUnits = { m: 1, cm: 0.01, mm: 0.001, um: 1e-6, nm: 1e-9 };
      let f;
      let lambda;
      if (freqUnits[unit]) {
        f = val * freqUnits[unit];
        lambda = C / f;
      } else {
        const l0 = val * (lenUnits[unit] || 1);
        lambda = l0;
        f = C / l0;
      }
      const lamMed = lambda / nIdx;
      const period = 1 / f;
      const h = 6.62607015e-34;
      const energyJ = h * f;
      const energyEv = energyJ / 1.602176634e-19;
      const wavenumber = 1 / lambda;
      const band = lambda >= 100e3 ? 'Radio (long/medium wave)' : lambda >= 1 ? 'Radio / microwave boundary' : lambda >= 1e-3 ? 'Microwave' : lambda >= 7.5e-7 ? 'Infrared' : lambda >= 3.8e-7 ? 'Visible light' : lambda >= 1e-8 ? 'Ultraviolet' : lambda >= 1e-11 ? 'X-ray' : 'Gamma ray';
      const colorAt = (nm) => {
        if (nm < 380 || nm > 750) return '';
        if (nm < 450) return 'violet';
        if (nm < 485) return 'blue';
        if (nm < 500) return 'cyan';
        if (nm < 565) return 'green';
        if (nm < 590) return 'yellow';
        if (nm < 625) return 'orange';
        return 'red';
      };
      const out = [];
      out.push(head('FREQUENCY <-> WAVELENGTH'));
      out.push(kv('Input', nf(val, 6) + ' ' + unit));
      out.push(kv('Frequency', nf(f, 6) + ' Hz'));
      out.push('');
      out.push(sub('Frequency in every unit'));
      out.push(tab([['Hz', nf(f, 4)], ['kHz', nf(f / 1e3, 4)], ['MHz', nf(f / 1e6, 4)], ['GHz', nf(f / 1e9, 4)], ['THz', nf(f / 1e12, 4)]], [8, -18]));
      out.push('');
      out.push(sub('Wavelength in vacuum'));
      out.push(tab([['m', nf(lambda, 6)], ['cm', nf(lambda * 100, 5)], ['mm', nf(lambda * 1000, 5)], ['um', nf(lambda * 1e6, 4)], ['nm', nf(lambda * 1e9, 3)], ['angstrom', nf(lambda * 1e10, 2)]], [10, -18]));
      out.push('');
      out.push(sub('Derived quantities'));
      const timeStr = period >= 1 ? nf(period, 4) + ' s'
        : period >= 1e-3 ? nf(period * 1e3, 4) + ' ms'
        : period >= 1e-6 ? nf(period * 1e6, 4) + ' us'
        : period >= 1e-9 ? nf(period * 1e9, 4) + ' ns'
        : nf(period * 1e12, 4) + ' ps';
      const sci = (x) => (x !== 0 && Math.abs(x) < 1e-3 ? x.toExponential(3) : nf(x, 4));
      out.push(kv('Period', timeStr + '  (' + nf(period, 6) + ' s)'));
      out.push(kv('Photon energy', sci(energyJ) + ' J'));
      out.push(kv('Photon energy', sci(energyEv) + ' eV'));
      out.push(kv('Wavenumber', nf(wavenumber, 3) + ' m^-1  (' + nf(wavenumber / 100, 4) + ' cm^-1)'));
      out.push(kv('In medium n=' + nf(nIdx, 3), 'wavelength ' + nf(lamMed * 1e9, 3) + ' nm, speed ' + nf(C / nIdx / 1e6, 2) + ' Mm/s'));
      out.push('');
      out.push(sub('Band'));
      out.push(kv('Region', band));
      out.push(kv('Visible colour', colorAt(lambda * 1e9) || 'not in the visible range'));
      out.push('');
      out.push(sub('Reference'));
      out.push('  FM broadcast 100 MHz  -> 3 m wavelength');
      out.push('  Wi-Fi 2.4 GHz         -> 12.5 cm');
      out.push('  Microwave oven 2.45 GHz -> 12.2 cm');
      out.push('  Green light 532 nm    -> 563 THz');
      out.push('  c = 299,792,458 m/s exactly; lambda = c / f');
      out.push('  E(eV) = 1239.84 / wavelength(nm)');
      out.push('');
      out.push('In a medium the frequency never changes - only the wavelength and speed scale by 1/n.');
      return out.join('\n');
    }
  });

  /* toolkit marker: unit block B end */

  /* ---------------- 3. video tools (plans + exact commands) ---------------- */

  const safeName = (s, fb) => {
    const t = String(s == null ? '' : s).trim().replace(/[^\w.\-]+/g, '_');
    return t || fb;
  };
  const even = (n) => Math.max(2, Math.round(Number(n) / 2) * 2);
  const videoSpecs = (w, h, fps, secs, pixBytes) => {
    const frames = Math.max(0, Math.round(fps * secs));
    const bytes = w * h * (pixBytes || 1.5) * frames;
    return { frames, bytes };
  };
  const kbpsFor = (mb, secs) => (secs > 0 ? (mb * 8 * 1000) / secs : 0);

  add({
    id: 'add-replace-audio-in-video',
    name: 'Add or Replace Audio in Video',
    group: 'Video Tools',
    desc: 'Plans an audio swap or mix for a video and prints the exact FFmpeg filter graph and command.',
    fields: [
      { k: 'video', l: 'Video file', t: 'text', v: 'clip.mp4' },
      { k: 'audio', l: 'Audio file', t: 'text', v: 'music.m4a' },
      { k: 'mode', l: 'Mode', t: 'select', v: 'replace', o: ['replace', 'mix', 'duck'], opts: [{ v: 'replace', l: 'Replace original audio' }, { v: 'mix', l: 'Mix with original' }, { v: 'duck', l: 'Duck original under music' }] },
      { k: 'vdur', l: 'Video duration (s)', t: 'number', v: '60' },
      { k: 'adur', l: 'Audio duration (s)', t: 'number', v: '45' },
      { k: 'offset', l: 'Audio offset (s)', t: 'number', v: '0' },
      { k: 'vol', l: 'Audio volume (dB)', t: 'number', v: '-3' },
      { k: 'out', l: 'Output file', t: 'text', v: 'out.mp4' }
    ],
    run(v) {
      const vd = Math.max(0.1, num(v.vdur, 60));
      const ad = Math.max(0.1, num(v.adur, 45));
      const off = Math.max(0, num(v.offset, 0));
      const vol = clamp(num(v.vol, 0), -40, 12);
      const vf = safeName(v.video, 'input.mp4');
      const af = safeName(v.audio, 'music.m4a');
      const of = safeName(v.out, 'out.mp4');
      const mode = String(v.mode || 'replace');
      const out = [];
      out.push(head('ADD / REPLACE AUDIO'));
      out.push(kv('Video', vf + '  (' + nf(vd, 2) + ' s)'));
      out.push(kv('Audio', af + '  (' + nf(ad, 2) + ' s)'));
      out.push(kv('Mode', mode));
      out.push(kv('Offset', nf(off, 2) + ' s'));
      out.push(kv('Audio gain', (vol >= 0 ? '+' : '') + nf(vol, 1) + ' dB'));
      out.push('');
      out.push(sub('Timeline check'));
      const usable = Math.min(ad, Math.max(0, vd - off));
      out.push(kv('Audio usable span', nf(usable, 2) + ' s of ' + nf(vd, 2) + ' s video'));
      if (off > 0) out.push(kv('Silence at head', nf(off, 2) + ' s'));
      if (off + ad < vd) out.push(kv('Silence at tail', nf(vd - off - ad, 2) + ' s - loop the track or add a second cue'));
      if (off + ad > vd) out.push(kv('Audio trimmed', nf(off + ad - vd, 2) + ' s will be cut by -shortest'));
      const gainFactor = Math.pow(10, vol / 20);
      out.push(kv('Linear gain factor', nf(gainFactor, 3) + 'x'));
      out.push('');
      out.push(sub('FFmpeg command'));
      if (mode === 'replace') {
        if (off > 0) out.push('ffmpeg -i ' + vf + ' -itsoffset ' + nf(off, 2) + ' -i ' + af + ' -map 0:v:0 -map 1:a:0 \\');
        else out.push('ffmpeg -i ' + vf + ' -i ' + af + ' -map 0:v:0 -map 1:a:0 \\');
        out.push('  -c:v copy -c:a aac -b:a 192k -af "volume=' + nf(vol, 1) + 'dB" -shortest ' + of);
      } else if (mode === 'mix') {
        out.push('ffmpeg -i ' + vf + ' -i ' + af + ' -filter_complex \\');
        out.push('  "[0:a]volume=1.0[a0];[1:a]volume=' + nf(gainFactor, 3) + ',adelay=' + Math.round(off * 1000) + '|' + Math.round(off * 1000) + '[a1];[a0][a1]amix=inputs=2:duration=first:dropout_transition=2[a]" \\');
        out.push('  -map 0:v:0 -map "[a]" -c:v copy -c:a aac -b:a 192k ' + of);
      } else {
        out.push('ffmpeg -i ' + vf + ' -i ' + af + ' -filter_complex \\');
        out.push('  "[1:a]volume=' + nf(gainFactor, 3) + ',adelay=' + Math.round(off * 1000) + '|' + Math.round(off * 1000) + '[m];[0:a][m]sidechaincompress=threshold=0.05:ratio=8:attack=20:release=350[a]" \\');
        out.push('  -map 0:v:0 -map "[a]" -c:v copy -c:a aac -b:a 192k ' + of);
      }
      out.push('');
      out.push(sub('If the track is too short'));
      out.push('ffmpeg -stream_loop -1 -i ' + af + ' -i ' + vf + ' -map 1:v:0 -map 0:a:0 -c:v copy -c:a aac -shortest ' + of);
      out.push('');
      out.push(sub('Checks before encoding'));
      out.push('  * Container/codec: run ffprobe -v error -show_streams ' + vf + ' and confirm the audio stream index.');
      out.push('  * Keep -c:v copy so the picture is never re-encoded; only audio is rebuilt.');
      out.push('  * Audio-only gain above +6 dB risks clipping - add a limiter: -af "volume=' + nf(vol, 1) + 'dB,alimiter=limit=0.95".');
      out.push('  * With -shortest the shortest stream wins; add -t ' + nf(vd, 2) + ' to force the video length.');
      return out.join('\n');
    }
  });

  add({
    id: 'add-subtitles-to-video-srt-burn-in',
    name: 'Add Subtitles to Video (SRT Burn-in)',
    group: 'Video Tools',
    desc: 'Burns SRT subtitles into video or muxes them as a soft track, with sizing and timing guidance.',
    fields: [
      { k: 'video', l: 'Video file', t: 'text', v: 'talk.mp4' },
      { k: 'srt', l: 'Subtitle file', t: 'text', v: 'captions.srt' },
      { k: 'res', l: 'Video resolution', t: 'select', v: '1080p', o: ['720p', '1080p', '1440p', '2160p'], opts: [{ v: '720p', l: '1280 x 720' }, { v: '1080p', l: '1920 x 1080' }, { v: '1440p', l: '2560 x 1440' }, { v: '2160p', l: '3840 x 2160' }] },
      { k: 'size', l: 'Font size (px)', t: 'number', v: '48' },
      { k: 'offset', l: 'Timing offset (s)', t: 'number', v: '0' },
      { k: 'mode', l: 'Delivery', t: 'select', v: 'burn', o: ['burn', 'soft', 'both'], opts: [{ v: 'burn', l: 'Burn in (hard subs)' }, { v: 'soft', l: 'Soft subtitle track' }, { v: 'both', l: 'Both files' }] },
      { k: 'out', l: 'Output file', t: 'text', v: 'subtitled.mp4' }
    ],
    run(v) {
      const vf = safeName(v.video, 'input.mp4');
      const sf = safeName(v.srt, 'captions.srt');
      const of = safeName(v.out, 'out.mp4');
      const resMap = { '720p': 720, '1080p': 1080, '1440p': 1440, '2160p': 2160 };
      const H = resMap[v.res] || 1080;
      const W = Math.round(H * 16 / 9);
      const size = clamp(num(v.size, Math.round(H * 0.045)), 10, 200);
      const off = num(v.offset, 0);
      const mode = String(v.mode || 'burn');
      const out = [];
      out.push(head('SUBTITLE BURN-IN PLAN'));
      out.push(kv('Frame', W + ' x ' + H + ' (' + (W / H).toFixed(2) + ':1)'));
      out.push(kv('Font size', size + ' px  (' + nf(size / H * 100, 1) + '% of frame height)'));
      out.push(kv('Recommended band', nf(H * 0.04, 0) + '-' + nf(H * 0.05, 0) + ' px for 16:9 delivery'));
      out.push(kv('Timing offset', (off >= 0 ? '+' : '') + nf(off, 2) + ' s'));
      out.push('');
      out.push(sub('Readability checks'));
      out.push(kv('Max chars per line', '42 (Netflix style) - about ' + Math.round(42 * size * 0.5) + ' px wide at ' + size + ' px, within ' + W + ' px'));
      out.push(kv('Reading speed', '17 chars/s ideal, 25 chars/s hard limit'));
      out.push(kv('Safe area', nf(H * 0.05, 0) + ' px margin top and bottom'));
      out.push(kv('Line height', nf(size * 1.25, 0) + ' px - outline ' + nf(size * 0.06, 1) + ' px'));
      out.push('');
      out.push(sub('FFmpeg commands'));
      if (mode === 'burn' || mode === 'both') {
        out.push('# hard subs (re-encodes video):');
        out.push('ffmpeg -i ' + vf + ' -vf "subtitles=' + sf + ':force_style=\'Fontsize=' + Math.round(size * 0.75) + ',PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,Outline=2,Shadow=0,MarginV=' + Math.round(H * 0.045) + '\'" \\');
        out.push('  -c:v libx264 -crf 20 -preset medium -c:a copy ' + (mode === 'both' ? of.replace(/\.mp4$/, '_burned.mp4') : of));
      }
      if (mode === 'soft' || mode === 'both') {
        out.push('# soft subs (no video re-encode):');
        out.push('ffmpeg -i ' + vf + ' -i ' + sf + ' -map 0 -map 1 -c copy -c:s mov_text -metadata:s:s:0 language=eng ' + (mode === 'both' ? of.replace(/\.mp4$/, '_soft.mp4') : of));
      }
      if (off !== 0) {
        out.push('');
        out.push('# shift every cue by ' + nf(off, 2) + ' s:');
        out.push('ffmpeg -itsoffset ' + nf(off, 2) + ' -i ' + sf + ' -c:s srt shifted_' + sf);
      }
      out.push('');
      out.push(sub('SRT sanity checks'));
      out.push('  * Cue numbering must be sequential; blank line between cues.');
      out.push('  * Timestamps use commas: 00:00:01,240 --> 00:00:03,880.');
      out.push('  * Overlong cues: split anything above 2 lines or 7 seconds.');
      out.push('  * Path with colons (C:) breaks the filter - escape as C\\\\:/path/file.srt.');
      out.push('  * Prefer .srt over .ass for the subtitles filter unless you need styling overrides.');
      out.push('');
      out.push('ffprobe -v error -select_streams s -show_entries stream=index,codec_name ' + of + '  # verify the track landed');
      return out.join('\n');
    }
  });

  add({
    id: 'adjust-video-speed',
    name: 'Adjust Video Speed',
    group: 'Video Tools',
    desc: 'Calculates the new duration and audio tempo chain for a speed change and prints the FFmpeg command.',
    fields: [
      { k: 'factor', l: 'Speed factor (2 = double)', t: 'number', v: '1.5' },
      { k: 'dur', l: 'Original duration (s)', t: 'number', v: '120' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' },
      { k: 'audio', l: 'Audio handling', t: 'select', v: 'tempo', o: ['tempo', 'pitch', 'mute'], opts: [{ v: 'tempo', l: 'Keep pitch (atempo)' }, { v: 'pitch', l: 'Chipmunk pitch shift' }, { v: 'mute', l: 'Drop audio' }] },
      { k: 'video', l: 'Input file', t: 'text', v: 'clip.mp4' }
    ],
    run(v) {
      const f = clamp(num(v.factor, 1), 0.05, 100);
      if (!(f > 0)) return guard('Speed factor must be greater than zero.');
      const d = Math.max(0.1, num(v.dur, 60));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const newD = d / f;
      const frames = Math.round(newD * fps);
      const vfName = safeName(v.video, 'input.mp4');
      const out = [];
      out.push(head('VIDEO SPEED CHANGE'));
      out.push(kv('Factor', nf(f, 3) + 'x  (' + (f > 1 ? 'faster' : f < 1 ? 'slower' : 'unchanged') + ')'));
      out.push(kv('Old duration', nf(d, 3) + ' s  (' + dur(d) + ')'));
      out.push(kv('New duration', nf(newD, 3) + ' s  (' + dur(newD) + ')'));
      out.push(kv('Timeline shrink', nf(d - newD, 2) + ' s'));
      out.push(kv('Frames at ' + nf(fps, 0) + ' fps', fmt(frames, 0) + ' (same picture count either way)'));
      out.push(kv('setpts multiplier', nf(1 / f, 6)));
      out.push('');
      // atempo chain
      const chain = [];
      let rem = f;
      if (rem > 1) {
        while (rem > 2.0001) { chain.push(2); rem /= 2; }
        chain.push(rem);
      } else if (rem < 1) {
        while (rem < 0.5001) { chain.push(0.5); rem /= 0.5; }
        chain.push(rem);
      } else {
        chain.push(1);
      }
      const atempo = chain.map((x) => 'atempo=' + nf(x, 4)).join(',');
      out.push(sub('Filter chain'));
      out.push(kv('Video', 'setpts=' + nf(1 / f, 6) + '*PTS'));
      out.push(kv('Audio (' + String(v.audio || 'tempo') + ')', (v.audio === 'pitch' ? 'asetrate=48000*' + nf(f, 3) + ',aresample=48000' : v.audio === 'mute' ? 'none' : atempo)));
      if (v.audio === 'tempo' && chain.length > 1) out.push(kv('Why chained', 'atempo accepts only 0.5-2.0 per instance; ' + chain.length + ' stages cover ' + nf(f, 2) + 'x'));
      out.push('');
      out.push(sub('FFmpeg command'));
      const vOut = vfName.replace(/(\.[a-z0-9]+)$/i, '_' + nf(f, 2).replace('.', 'p') + 'x$1');
      if (v.audio === 'mute') {
        out.push('ffmpeg -i ' + vfName + ' -vf "setpts=' + nf(1 / f, 6) + '*PTS" -an -c:v libx264 -crf 20 -preset medium -r ' + nf(fps, 0) + ' ' + vOut);
      } else if (v.audio === 'pitch') {
        out.push('ffmpeg -i ' + vfName + ' -filter_complex "[0:v]setpts=' + nf(1 / f, 6) + '*PTS[v];[0:a]asetrate=48000*' + nf(f, 3) + ',aresample=48000[a]" \\');
        out.push('  -map "[v]" -map "[a]" -c:v libx264 -crf 20 -preset medium ' + vOut);
      } else {
        out.push('ffmpeg -i ' + vfName + ' -filter_complex "[0:v]setpts=' + nf(1 / f, 6) + '*PTS[v];[0:a]' + atempo + '[a]" \\');
        out.push('  -map "[v]" -map "[a]" -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 160k ' + vOut);
      }
      out.push('');
      out.push(sub('Quality notes'));
      out.push('  * Speeding up drops frames at the same output fps - use -r ' + nf(fps * Math.min(f, 1), 0) + ' if the result looks choppy.');
      out.push('  * Slow motion below 0.5x benefits from frame interpolation (minterpolate) but costs 10-50x encode time.');
      out.push('  * 0.1x-0.25x on 30 fps source needs at least ' + nf(30 * Math.max(1, 1 / f), 0) + ' fps output to stay smooth.');
      out.push('  * Keep -movflags +faststart for web playback.');
      return out.join('\n');
    }
  });

  add({
    id: 'convert-video-for-twitter',
    name: 'Convert Video for Twitter (X)',
    group: 'Video Tools',
    desc: 'Checks a video against X limits and generates the exact scale, bitrate and FFmpeg settings.',
    fields: [
      { k: 'video', l: 'Input file', t: 'text', v: 'clip.mov' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '95' },
      { k: 'w', l: 'Source width', t: 'number', v: '1920' },
      { k: 'h', l: 'Source height', t: 'number', v: '1080' },
      { k: 'fps', l: 'Source fps', t: 'number', v: '30' },
      { k: 'size', l: 'Target max size (MB)', t: 'number', v: '480' },
      { k: 'orientation', l: 'Delivery', t: 'select', v: 'landscape', o: ['landscape', 'portrait', 'square'], opts: [{ v: 'landscape', l: 'Landscape 16:9' }, { v: 'portrait', l: 'Portrait 9:16' }, { v: 'square', l: 'Square 1:1' }] }
    ],
    run(v) {
      const d = Math.max(0.5, num(v.dur, 60));
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const fps = clamp(num(v.fps, 30), 1, 120);
      const cap = clamp(num(v.size, 480), 1, 512);
      const ori = String(v.orientation || 'landscape');
      const out = [];
      out.push(head('X (TWITTER) VIDEO EXPORT'));
      out.push(kv('Source', w + 'x' + h + ' @ ' + nf(fps, 0) + ' fps, ' + nf(d, 2) + ' s'));
      out.push(kv('Aspect', nf(w / h, 3) + ':1'));
      out.push('');
      out.push(sub('X limits (checked)'));
      const maxDur = 140;
      out.push(kv('Max length, standard', maxDur + ' s  ->  yours ' + nf(d, 1) + ' s: ' + (d <= maxDur ? 'OK' : 'TOO LONG, trim ' + nf(d - maxDur, 1) + ' s')));
      out.push(kv('Max file size', '512 MB  ->  yours ' + nf(cap, 0) + ' MB budget: OK'));
      out.push(kv('Video codec', 'H.264 High profile, yuv420p, 2 consecutive B-frames max'));
      out.push(kv('Audio codec', 'AAC-LC, 44.1 or 48 kHz, stereo, 128 kbps'));
      out.push(kv('Frame rate', '30 or 60 fps  ->  ' + (fps > 60 ? 'resample to 60' : fps > 30 ? 'resample to 30/60' : 'OK')));
      out.push('');
      const target = ori === 'portrait' ? [720, 1280] : ori === 'square' ? [720, 720] : [1280, 720];
      out.push(sub('Target encode'));
      out.push(kv('Resolution', target[0] + 'x' + target[1] + ' (platform-friendly 720p)'));
      const audioK = 128;
      const sizeK = kbpsFor(cap, d) * 0.94;
      const ceilingK = target[0] >= 1080 ? 12000 : 8000;
      const videoK = Math.max(300, Math.round(Math.min(sizeK - audioK, ceilingK)));
      out.push(kv('Size budget allows', nf(sizeK, 0) + ' kbps for ' + nf(cap, 0) + ' MB in ' + nf(d, 1) + ' s'));
      out.push(kv('Platform ceiling', nf(ceilingK, 0) + ' kbps at ' + target[0] + 'p'));
      out.push(kv('Video bitrate used', nf(videoK, 0) + ' kbps' + (sizeK - audioK > ceilingK ? ' (capped - the size budget is bigger than needed)' : '')));
      out.push(kv('Predicted size', nf((videoK + audioK) * d / 8000, 1) + ' MB'));
      out.push(kv('Bits per pixel', nf(videoK * 1000 / (target[0] * target[1] * Math.min(fps, 30)), 3)));
      out.push('');
      out.push(sub('FFmpeg command'));
      out.push('ffmpeg -i ' + safeName(v.video, 'input.mov') + ' -vf "scale=' + target[0] + ':' + target[1] + ':force_original_aspect_ratio=decrease,pad=' + target[0] + ':' + target[1] + ':(ow-iw)/2:(oh-ih)/2:color=black,fps=' + (fps > 45 ? 60 : 30) + ',format=yuv420p" \\');
      out.push('  -c:v libx264 -profile:v high -level 4.1 -preset slow -b:v ' + nf(videoK, 0) + 'k -maxrate ' + nf(videoK * 1.2, 0) + 'k -bufsize ' + nf(videoK * 2, 0) + 'k \\');
      out.push('  -c:a aac -b:a 128k -ar 48000 -ac 2 -movflags +faststart -t ' + nf(Math.min(d, maxDur), 1) + ' x_ready.mp4');
      out.push('');
      out.push(sub('Export checklist'));
      out.push('  * Crop instead of pad for vertical clips: scale=-2:' + target[1] + ',crop=' + target[0] + ':' + target[1]);
      out.push('  * Captions: burn them in - X autoplays muted, so most viewers read first.');
      out.push('  * Keep the first 3 seconds visually busy; that is the preview frame.');
      out.push('  * Verify with: ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,bit_rate x_ready.mp4');
      return out.join('\n');
    }
  });

  add({
    id: 'flip-video',
    name: 'Flip Video',
    group: 'Video Tools',
    desc: 'Plans a horizontal or vertical video mirror, including phone rotation-metadata fixes and the FFmpeg filter.',
    fields: [
      { k: 'video', l: 'Input file', t: 'text', v: 'selfie.mp4' },
      { k: 'dir', l: 'Flip direction', t: 'select', v: 'horizontal', o: ['horizontal', 'vertical', 'both'], opts: [{ v: 'horizontal', l: 'Horizontal (mirror left/right)' }, { v: 'vertical', l: 'Vertical (flip upside-down)' }, { v: 'both', l: 'Both (180 degrees)' }] },
      { k: 'w', l: 'Width', t: 'number', v: '1920' },
      { k: 'h', l: 'Height', t: 'number', v: '1080' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '30' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' }
    ],
    run(v) {
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const d = Math.max(0.1, num(v.dur, 30));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const dir = String(v.dir || 'horizontal');
      const filter = dir === 'horizontal' ? 'hflip' : dir === 'vertical' ? 'vflip' : 'hflip,vflip';
      const src = safeName(v.video, 'input.mp4');
      const dst = src.replace(/(\.[a-z0-9]+)$/i, '_' + dir + '$1');
      const out = [];
      out.push(head('FLIP VIDEO PLAN'));
      out.push(kv('Source', w + 'x' + h + ', ' + nf(d, 2) + ' s @ ' + nf(fps, 0) + ' fps'));
      out.push(kv('Direction', dir));
      out.push(kv('Filter', filter));
      out.push(kv('Frames to process', fmt(Math.round(d * fps), 0)));
      const spec = videoSpecs(w, h, fps, d, 1.5);
      out.push(kv('Working memory / frame', bytes(w * h * 1.5)));
      out.push(kv('Raw stream size', bytes(spec.bytes)));
      out.push('');
      out.push(sub('FFmpeg command'));
      out.push('ffmpeg -i ' + src + ' -vf "' + filter + '" -c:v libx264 -crf 20 -preset medium -c:a copy ' + dst);
      out.push('');
      out.push(sub('Phone footage warning'));
      out.push('  * iPhone/Android clips often store rotation in metadata. Check first:');
      out.push('    ffprobe -v error -select_streams v:0 -show_entries stream_tags=rotate,side_data_list -of default=nw=1 ' + src);
      out.push('  * If rotate=90 or 270 is present, flatten it before flipping or the axis will look wrong:');
      out.push('    ffmpeg -i ' + src + ' -vf "transpose=1,' + filter + '" -c:v libx264 -crf 20 ' + src.replace(/\.[a-z0-9]+$/i, '') + '_rotated_' + dir + '.mp4');
      out.push('  * Selfie video is already mirrored on screen but not in the file on most phones - flipping hflip once gives the familiar webcam look.');
      out.push('');
      out.push(sub('Quality notes'));
      out.push('  * Horizontal flip is lossless visually but still needs a re-encode; CRF 18-20 keeps detail.');
      out.push('  * Text and logos become readable backwards - flip only the take, not graphics overlays.');
      out.push('  * For lossless flip use -c:v ffv1 for archival or -c:v libx264 -qp 0 for near-lossless.');
      out.push('  * 4:2:0 chroma is mirrored cleanly with hflip/vflip; no chroma shift occurs.');
      return out.join('\n');
    }
  });

  add({
    id: 'fps-test',
    name: 'FPS Test',
    group: 'Video Tools',
    desc: 'Measures refresh and frame rate from a counted run, checks jitter and shows how to capture a real FPS trace.',
    fields: [
      { k: 'frames', l: 'Frames counted', t: 'number', v: '1800' },
      { k: 'seconds', l: 'Seconds elapsed', t: 'number', v: '30' },
      { k: 'refresh', l: 'Display refresh rate (Hz)', t: 'number', v: '60' },
      { k: 'gpu', l: 'Renderer', t: 'select', v: 'hardware', o: ['hardware', 'software'], opts: [{ v: 'hardware', l: 'GPU accelerated' }, { v: 'software', l: 'Software / CPU' }] }
    ],
    run(v) {
      const frames = Math.max(0, num(v.frames, 0));
      const secs = Math.max(0.001, num(v.seconds, 1));
      if (!(frames > 0)) return guard('Count at least one frame.');
      const hz = clamp(num(v.refresh, 60), 24, 500);
      const fps = frames / secs;
      const ms = 1000 / fps;
      const hzMs = 1000 / hz;
      const drop = Math.max(0, Math.round(hz * secs - frames));
      const out = [];
      out.push(head('FPS / REFRESH MEASUREMENT'));
      out.push(kv('Frames counted', fmt(frames, 0)));
      out.push(kv('Elapsed time', nf(secs, 3) + ' s'));
      out.push(kv('Measured FPS', nf(fps, 2)));
      out.push(kv('Frame time', nf(ms, 2) + ' ms'));
      out.push(kv('Display refresh', nf(hz, 0) + ' Hz  (' + nf(hzMs, 2) + ' ms per scan)'));
      out.push(kv('Frames the display could show', fmt(Math.round(hz * secs), 0)));
      out.push(kv('Shortfall vs refresh', fmt(drop, 0) + ' frames  (' + nf(safeDiv(drop, hz * secs) * 100, 1) + '%)'));
      out.push(kv('Effective render ratio', nf(safeDiv(fps, hz), 3) + 'x'));
      out.push('');
      out.push(sub('Verdict'));
      const ratio = fps / hz;
      out.push(kv('Sync state', ratio > 0.98 ? 'locked to refresh - ideal' : ratio > 0.9 ? 'occasional dropped frames' : ratio > 0.6 ? 'frame pacing problems' : 'heavy stutter or vsync cap'));
      out.push(kv('Renderer', String(v.gpu || 'hardware') === 'software' ? 'software - expect lower and uneven frame times' : 'hardware - check GPU utilisation'));
      out.push('  ' + bar(clamp(ratio, 0, 1), 30) + '  ' + pct(ratio, 1) + ' of refresh');
      out.push('');
      out.push(sub('Frame budget'));
      out.push(tab([['Refresh', 'Budget per frame', 'Frames in 10 s'], ['30 Hz', '33.33 ms', '300'], ['60 Hz', '16.67 ms', '600'], ['90 Hz', '11.11 ms', '900'], ['120 Hz', '8.33 ms', '1200'], ['144 Hz', '6.94 ms', '1440'], ['240 Hz', '4.17 ms', '2400']], [-10, -18, -14]));
      out.push('');
      out.push(sub('How to run a clean test'));
      out.push('  1. Close background apps; disable browser extensions and hardware acceleration toggles one at a time.');
      out.push('  2. Run a canvas animation loop with requestAnimationFrame for 30 s and count callbacks.');
      out.push('  3. Record frame deltas; anything above 1.5x the median is a hitch.');
      out.push('  4. Repeat three times - take the median FPS, not the best run.');
      out.push('');
      out.push(sub('What the numbers mean'));
      out.push('  * Browsers cap rAF to the display refresh; a 60 Hz panel cannot report 144 fps.');
      out.push('  * 60 fps in a 60 Hz panel shows 1 frame per scan; 120 fps shows 2 renders per scan and looks smoother only with motion blur.');
      out.push('  * Video playback FPS (24/25/30) is unrelated to display Hz; 24 fps in 60 Hz uses 3:2 pulldown.');
      return out.join('\n');
    }
  });

  add({
    id: 'gif-to-mp4-converter',
    name: 'GIF to MP4 Converter',
    group: 'Video Tools',
    desc: 'Plans a GIF to MP4 conversion with correct pixel format, loop handling and the FFmpeg command.',
    fields: [
      { k: 'gif', l: 'GIF file', t: 'text', v: 'sticker.gif' },
      { k: 'w', l: 'Width', t: 'number', v: '480' },
      { k: 'h', l: 'Height', t: 'number', v: '270' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '4' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '15' },
      { k: 'size', l: 'Source size (KB)', t: 'number', v: '2400' }
    ],
    run(v) {
      const w = even(Math.max(16, num(v.w, 480)));
      const h = even(Math.max(16, num(v.h, 270)));
      const d = Math.max(0.1, num(v.dur, 4));
      const fps = clamp(num(v.fps, 15), 1, 60);
      const kb = Math.max(1, num(v.size, 1000));
      const src = safeName(v.gif, 'input.gif');
      const out = [];
      out.push(head('GIF -> MP4 PLAN'));
      out.push(kv('Source', src + '  ' + w + 'x' + h + ', ' + nf(d, 2) + ' s, ~' + nf(fps, 0) + ' fps, ' + nf(kb, 0) + ' KB'));
      const frames = Math.max(1, Math.round(d * fps));
      out.push(kv('Frames', fmt(frames, 0)));
      out.push(kv('Raw RGB frames', bytes(w * h * 3 * frames)));
      out.push(kv('Typical H.264 output', nf(kb / 10, 0) + '-' + nf(kb / 8, 0) + ' KB (GIF is 8-15x larger for the same look)'));
      out.push('');
      out.push(sub('Why MP4 is smaller'));
      out.push('  GIF: 256 colours, LZW compressed, no inter-frame prediction, no audio.');
      out.push('  H.264: temporal prediction + yuv420p - a 480p clip usually drops to 5-10% of the GIF size.');
      out.push('');
      out.push(sub('FFmpeg command'));
      out.push('ffmpeg -i ' + src + ' -movflags +faststart -pix_fmt yuv420p \\');
      out.push('  -vf "scale=' + w + ':' + h + ':flags=lanczos,fps=' + nf(fps, 0) + '" \\');
      out.push('  -c:v libx264 -crf 20 -preset slow -an ' + safeName(src.replace(/\.gif$/i, ''), 'clip') + '.mp4');
      out.push('');
      out.push(sub('Loop and timing'));
      out.push('  * GIF loop count is metadata the MP4 container cannot carry: add -stream_loop 2 to bake three plays.');
      out.push('  * Variable frame delays are flattened by fps=' + nf(fps, 0) + '; keep it at the GIF native rate for fidelity.');
      out.push('  * Odd dimensions break yuv420p - the scale filter above forces even numbers.');
      out.push('');
      out.push(sub('Verification'));
      out.push('ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate out.mp4');
      out.push(kv('Target bitrate', nf(kb * 8 / d, 0) + ' kbps if you want a similar-size file'));
      return out.join('\n');
    }
  });

  add({
    id: 'mov-to-mp4-converter',
    name: 'MOV to MP4 Converter',
    group: 'Video Tools',
    desc: 'Plans a MOV to MP4 transcode with codec, CRF, size estimates and audio handling for QuickTime sources.',
    fields: [
      { k: 'mov', l: 'MOV file', t: 'text', v: 'camera.mov' },
      { k: 'w', l: 'Width', t: 'number', v: '1920' },
      { k: 'h', l: 'Height', t: 'number', v: '1080' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '45' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' },
      { k: 'codec', l: 'Source codec', t: 'select', v: 'h264', o: ['h264', 'prores', 'hevc', 'other'], opts: [{ v: 'h264', l: 'H.264' }, { v: 'prores', l: 'Apple ProRes' }, { v: 'hevc', l: 'HEVC / H.265' }, { v: 'other', l: 'Other / unknown' }] },
      { k: 'crf', l: 'Quality (CRF)', t: 'number', v: '20' }
    ],
    run(v) {
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const d = Math.max(0.1, num(v.dur, 45));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const crf = clamp(num(v.crf, 20), 0, 51);
      const src = safeName(v.mov, 'input.mov');
      const codec = String(v.codec || 'h264');
      const out = [];
      out.push(head('MOV -> MP4 TRANSCODE'));
      out.push(kv('Source', src + '  ' + w + 'x' + h + ' @ ' + nf(fps, 0) + ' fps, ' + nf(d, 1) + ' s'));
      out.push(kv('Source codec', codec));
      out.push(kv('Target', 'MP4 / H.264 / AAC, yuv420p, faststart'));
      out.push(kv('CRF', nf(crf, 0) + '  (' + (crf <= 18 ? 'visually lossless' : crf <= 23 ? 'high quality' : crf <= 28 ? 'small file' : 'draft') + ')'));
      out.push('');
      const bpp = 0.09 * Math.pow(2, (23 - crf) / 6);
      const estK = w * h * fps * bpp / 1000;
      out.push(sub('Bitrate estimate'));
      out.push(kv('Predicted video bitrate', nf(estK, 0) + ' kbps'));
      out.push(kv('Predicted file size', nf((estK + 160) * d / 8000, 1) + ' MB (with 160 kbps audio)'));
      out.push(kv('Per minute', nf((estK + 160) * 60 / 8000, 1) + ' MB/min'));
      out.push('');
      out.push(sub('FFmpeg command'));
      out.push('ffmpeg -i ' + src + ' -c:v libx264 -crf ' + nf(crf, 0) + ' -preset slow -profile:v high -level 4.1 \\');
      out.push('  -pix_fmt yuv420p -c:a aac -b:a 160k -ar 48000 -ac 2 -movflags +faststart \\');
      out.push('  ' + safeName(src.replace(/\.mov$/i, ''), 'clip') + '.mp4');
      out.push('');
      out.push(sub('Source-specific notes'));
      if (codec === 'prores') {
        out.push('  * ProRes is intra-frame and huge (roughly 220 Mbps at 1080p30) - expect a 10-20x size drop.');
        out.push('  * Keep a ProRes master; transcode a viewing copy rather than overwriting.');
      } else if (codec === 'hevc') {
        out.push('  * HEVC sources need a recent FFmpeg build; add -tag:v hvc1 only if you keep HEVC in MP4.');
        out.push('  * Re-encoding HEVC to H.264 is fine but loses ~30% of the source efficiency.');
      } else if (codec === 'h264') {
        out.push('  * If the H.264 stream is already compatible you can remux instead of re-encode:');
        out.push('    ffmpeg -i ' + src + ' -c copy -movflags +faststart remux.mp4');
      } else {
        out.push('  * Run ffprobe -v error -show_entries stream=codec_name,codec_type ' + src + ' before choosing settings.');
      }
      out.push('');
      out.push(sub('Common MOV pitfalls'));
      out.push('  * Timecode and chapter tracks are dropped unless you add -map 0 and keep them.');
      out.push('  * Rotated phone footage: add -vf "transpose=1" if ffprobe reports rotate=90.');
      out.push('  * Audio can be PCM or 24-bit; AAC at 160 kbps is transparent for speech.');
      return out.join('\n');
    }
  });

  add({
    id: 'mp4-to-gif-converter',
    name: 'MP4 to GIF Converter',
    group: 'Video Tools',
    desc: 'Plans a high-quality two-pass MP4 to GIF conversion with palette generation and size estimates.',
    fields: [
      { k: 'mp4', l: 'MP4 file', t: 'text', v: 'clip.mp4' },
      { k: 'start', l: 'Start time (s)', t: 'number', v: '2' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '5' },
      { k: 'fps', l: 'GIF frame rate', t: 'number', v: '12' },
      { k: 'width', l: 'Output width (px)', t: 'number', v: '480' },
      { k: 'dither', l: 'Dither', t: 'select', v: 'bayer', o: ['bayer', 'sierra2_4a', 'none'], opts: [{ v: 'bayer', l: 'Bayer (smaller)' }, { v: 'sierra2_4a', l: 'Sierra2 4a (smoother)' }, { v: 'none', l: 'No dither (flat colours)' }] }
    ],
    run(v) {
      const src = safeName(v.mp4, 'input.mp4');
      const start = Math.max(0, num(v.start, 0));
      const d = Math.max(0.2, num(v.dur, 5));
      const fps = clamp(num(v.fps, 12), 2, 30);
      const w = even(clamp(num(v.width, 480), 64, 1920));
      const dith = String(v.dither || 'bayer');
      const frames = Math.max(1, Math.round(d * fps));
      const out = [];
      out.push(head('MP4 -> GIF PLAN'));
      out.push(kv('Source', src));
      out.push(kv('Segment', nf(start, 2) + ' s to ' + nf(start + d, 2) + ' s  (' + nf(d, 2) + ' s)'));
      out.push(kv('Output', w + ' px wide, ' + nf(fps, 0) + ' fps, ' + frames + ' frames'));
      out.push(kv('Dither', dith));
      out.push('');
      out.push(sub('Two-pass palette (best quality)'));
      out.push('# 1) build the palette');
      out.push('ffmpeg -ss ' + nf(start, 2) + ' -t ' + nf(d, 2) + ' -i ' + src + ' -vf "fps=' + nf(fps, 0) + ',scale=' + w + ':-1:flags=lanczos,palettegen=max_colors=200:stats_mode=diff" palette.png');
      out.push('# 2) apply it');
      out.push('ffmpeg -ss ' + nf(start, 2) + ' -t ' + nf(d, 2) + ' -i ' + src + ' -i palette.png -lavfi "fps=' + nf(fps, 0) + ',scale=' + w + ':-1:flags=lanczos[x];[x][1:v]paletteuse=dither=' + dith + ':diff_mode=rectangle" -loop 0 out.gif');
      out.push('');
      out.push(sub('One-pass shortcut'));
      out.push('ffmpeg -ss ' + nf(start, 2) + ' -t ' + nf(d, 2) + ' -i ' + src + ' -vf "fps=' + nf(fps, 0) + ',scale=' + w + ':-1,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=' + dith + '" out.gif');
      out.push('');
      out.push(sub('Size estimate'));
      const gifBytes = w * (w * 9 / 16) * frames * 0.28;
      out.push(kv('Rough GIF size', nf(gifBytes / 1024, 0) + ' KB  (' + nf(gifBytes / 1048576, 2) + ' MB)'));
      out.push(kv('Same clip as MP4', nf(gifBytes / 12 / 1024, 0) + ' KB - roughly 12x smaller'));
      out.push(kv('Frame delay', nf(100 / fps, 1) + ' centiseconds per frame'));
      out.push('');
      out.push(sub('Rules that keep GIFs small'));
      out.push('  * 480 px wide and 12-15 fps is the practical ceiling for chat apps.');
      out.push('  * Under 5 s and under 10 MB for messaging; X allows up to 15 MB.');
      out.push('  * Crop before scaling: -vf "crop=iw*0.7:ih:iw*0.15:0" removes dead margins.');
      out.push('  * max_colors=128 with bayer dithering saves ~20% with little visible loss.');
      out.push('  * 256 colours is a hard GIF limit - photos with gradients will band.');
      return out.join('\n');
    }
  });

  /* toolkit marker: video block A end */

  add({
    id: 'online-teleprompter',
    name: 'Online Teleprompter',
    group: 'Video Tools',
    desc: 'Turns a script into a teleprompter plan: reading time, line count, scroll speed and font size for your screen.',
    fields: [
      { k: 'script', l: 'Script', t: 'textarea', v: 'Welcome back to the channel. Today we are building a small tool that converts units, plans videos and checks the numbers before you hit record. It runs entirely in the browser, so nothing is uploaded.' },
      { k: 'wpm', l: 'Reading pace (words per minute)', t: 'number', v: '140' },
      { k: 'font', l: 'Font size (px)', t: 'number', v: '48' },
      { k: 'width', l: 'Prompter width (px)', t: 'number', v: '1200' },
      { k: 'height', l: 'Visible height (px)', t: 'number', v: '600' },
      { k: 'lead', l: 'Countdown (s)', t: 'number', v: '3' }
    ],
    run(v) {
      const text = String(v.script || '').replace(/\s+/g, ' ').trim();
      if (!text) return guard('Paste the script you want to read.');
      const wpm = clamp(num(v.wpm, 140), 60, 300);
      const font = clamp(num(v.font, 48), 16, 200);
      const width = clamp(num(v.width, 1200), 320, 3840);
      const height = clamp(num(v.height, 600), 200, 2160);
      const lead = clamp(num(v.lead, 3), 0, 30);
      const words = text.split(' ').filter(Boolean).length;
      const chars = text.length;
      const lineH = font * 1.5;
      const charW = font * 0.5;
      const charsPerLine = Math.max(12, Math.floor(width / charW));
      const lines = Math.max(1, Math.ceil(chars / charsPerLine));
      const totalH = lines * lineH;
      const secs = words / wpm * 60;
      const speed = totalH / Math.max(secs, 0.1);
      const out = [];
      out.push(head('TELEPROMPTER SETUP'));
      out.push(kv('Words', fmt(words, 0)));
      out.push(kv('Characters', fmt(chars, 0)));
      out.push(kv('Reading pace', fmt(wpm, 0) + ' wpm  (' + nf(safeDiv(wpm * 5, 60), 2) + ' chars/s)'));
      out.push(kv('Read time', dur(secs) + '  (' + nf(secs / 60, 2) + ' min)'));
      out.push(kv('Start delay', nf(lead, 0) + ' s'));
      out.push(kv('Finish time', dur(secs + lead)));
      out.push('');
      out.push(sub('Layout at ' + font + ' px on a ' + width + ' px wide prompter'));
      out.push(kv('Chars per line', fmt(charsPerLine, 0) + '  (~' + Math.round(charsPerLine / 5.8) + ' words)'));
      out.push(kv('Rendered lines', fmt(lines, 0)));
      out.push(kv('Line height', nf(lineH, 0) + ' px'));
      out.push(kv('Total scroll height', nf(totalH, 0) + ' px  (' + nf(totalH / height, 2) + ' screens)'));
      out.push(kv('Scroll speed', nf(speed, 1) + ' px/s'));
      out.push(kv('Scroll speed (perceived)', nf(speed / lineH * 60, 1) + ' lines/min'));
      out.push('');
      out.push(sub('Tuning guidance'));
      if (font / height > 0.12) out.push('  Font is large relative to the window - you will scroll fast. Reduce to ' + Math.round(height * 0.09) + ' px or widen the window.');
      else out.push('  Font size is in a comfortable band (6-10% of window height).');
      if (charsPerLine > 64) out.push('  Lines are long (' + charsPerLine + ' chars). Aim for 40-60 so your eyes do not travel far.');
      else out.push('  Line length is easy to track at ' + charsPerLine + ' characters.');
      out.push('  Keep the reading line one third from the top of the screen.');
      out.push('  Add "//" at the start of a line to create a deliberate pause.');
      out.push('');
      out.push(sub('Delivery plan'));
      out.push('  1. Warm up the first 20 words out loud before recording.');
      out.push('  2. Press start, take a breath, wait for the countdown of ' + nf(lead, 0) + ' s.');
      out.push('  3. Keep your chin level; move your eyes, not your head.');
      out.push('  4. If you fluff a line, pause 2 s and restart the sentence - easier to cut later.');
      out.push('  5. Record 5% slower than ' + fmt(wpm, 0) + ' wpm for the first take, then speed up.');
      out.push('');
      out.push(sub('Short-form check'));
      const shortSecs = 60;
      const wordsFor60 = Math.round(wpm * shortSecs / 60);
      out.push(kv('Words for a 60 s cut', fmt(wordsFor60, 0)));
      out.push(kv('Fits a 60 s short?', secs <= 60 ? 'yes - ' + nf(60 - secs, 0) + ' s of spare room' : 'no - trim about ' + Math.round(words - wordsFor60) + ' words'));
      return out.join('\n');
    }
  });

  add({
    id: 'random-video-thumbnail-generator',
    name: 'Random Video Thumbnail Generator',
    group: 'Video Tools',
    desc: 'Picks reproducible thumbnail timestamps from a video and prints the FFmpeg frame-grab and contact-sheet commands.',
    fields: [
      { k: 'video', l: 'Video file', t: 'text', v: 'episode.mp4' },
      { k: 'dur', l: 'Video duration (s)', t: 'number', v: '600' },
      { k: 'count', l: 'Thumbnails', t: 'number', v: '6' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'ep-01' },
      { k: 'w', l: 'Thumbnail width (px)', t: 'number', v: '640' }
    ],
    run(v) {
      const src = safeName(v.video, 'input.mp4');
      const d = Math.max(1, num(v.dur, 600));
      const n = clamp(Math.trunc(num(v.count, 6)), 1, 40);
      const w = even(clamp(num(v.width || v.w, 640), 120, 1920));
      const r = rngOf(v.seed || 'seed');
      const margin = Math.min(0.08, 5 / d);
      const out = [];
      out.push(head('THUMBNAIL CANDIDATES'));
      out.push(kv('Video', src + '  (' + dur(d) + ')'));
      out.push(kv('Seed', String(v.seed || 'seed') + '  (same seed = same picks)'));
      out.push(kv('Candidates', n));
      out.push(kv('Sampling window', dur(d * margin) + ' - ' + dur(d * (1 - margin)) + ' (skips intro/outro)'));
      out.push('');
      const picks = [];
      const lo = d * margin;
      const hi = d * (1 - margin);
      for (let i = 0; i < n; i++) {
        const slot = (hi - lo) / n;
        const t = lo + slot * i + r() * slot;
        picks.push(Math.min(hi, Math.max(lo, t)));
      }
      picks.sort((a, b) => a - b);
      out.push(sub('Timestamps'));
      picks.forEach((t, i) => {
        const mm = Math.floor(t / 60);
        const ss = Math.floor(t % 60);
        const frac = Math.round((t - Math.floor(t)) * 100);
        out.push('  ' + String(i + 1).padStart(2) + '.  ' + pad2(mm) + ':' + pad2(ss) + '.' + pad2(frac) + '   (' + nf(t, 2) + ' s)');
      });
      out.push('');
      out.push(sub('Grab each frame'));
      picks.forEach((t, i) => {
        out.push('ffmpeg -ss ' + nf(t, 2) + ' -i ' + src + ' -frames:v 1 -vf "scale=' + w + ':-2" -q:v 2 thumb_' + pad2(i + 1) + '.jpg');
      });
      out.push('');
      out.push(sub('One contact sheet'));
      out.push('ffmpeg -i ' + src + ' -vf "fps=' + nf(n / Math.max(d, 1), 4) + ',scale=' + w + ':-2,tile=3x2" -frames:v 1 sheet.jpg');
      out.push('');
      out.push(sub('ImageMagick montage'));
      out.push('magick montage thumb_*.jpg -tile 3x2 -geometry +8+8 -background black sheet.jpg');
      out.push('');
      out.push(sub('Picking the winner'));
      out.push('  * Faces with open eyes beat scenery - thumbnails with a person get more clicks.');
      out.push('  * Leave the bottom-right clear: the duration badge sits there.');
      out.push('  * Text needs contrast; test at 120 px wide, if it is unreadable it fails.');
      out.push('  * File target: 1280x720 JPEG under 500 KB.');
      out.push(kv('Output size each', nf(w * 9 / 16, 0) + ' x ' + nf(w * 9 / 16, 0) + ' px at 16:9'));
      return out.join('\n');
    }
  });

  add({
    id: 'remove-audio-from-video',
    name: 'Remove Audio from Video',
    group: 'Video Tools',
    desc: 'Strips or mutes the audio track without touching the picture, with size-saving estimates and the FFmpeg command.',
    fields: [
      { k: 'video', l: 'Input file', t: 'text', v: 'clip.mp4' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '120' },
      { k: 'abitrate', l: 'Current audio bitrate (kbps)', t: 'number', v: '128' },
      { k: 'size', l: 'File size (MB)', t: 'number', v: '48' },
      { k: 'mode', l: 'Mode', t: 'select', v: 'strip', o: ['strip', 'mute', 'reencode'], opts: [{ v: 'strip', l: 'Strip track (copy video)' }, { v: 'mute', l: 'Keep silent track' }, { v: 'reencode', l: 'Re-encode video too' }] }
    ],
    run(v) {
      const src = safeName(v.video, 'input.mp4');
      const d = Math.max(0.1, num(v.dur, 60));
      const ab = clamp(num(v.abitrate, 128), 8, 512);
      const sizeMb = Math.max(0, num(v.size, 10));
      const mode = String(v.mode || 'strip');
      const audioMb = ab * d / 8000;
      const out = [];
      out.push(head('REMOVE AUDIO'));
      out.push(kv('Source', src));
      out.push(kv('Duration', nf(d, 1) + ' s'));
      out.push(kv('Audio bitrate', nf(ab, 0) + ' kbps'));
      out.push(kv('Audio payload', nf(audioMb, 2) + ' MB'));
      out.push(kv('File size now', nf(sizeMb, 2) + ' MB'));
      out.push(kv('Size after strip', nf(Math.max(0, sizeMb - audioMb), 2) + ' MB  (-' + nf(safeDiv(audioMb, sizeMb) * 100, 1) + '%)'));
      out.push(kv('Mode', mode));
      out.push('');
      out.push(sub('FFmpeg command'));
      const base = src.replace(/\.[a-z0-9]+$/i, '');
      if (mode === 'strip') {
        out.push('ffmpeg -i ' + src + ' -map 0:v -c:v copy -an ' + base + '_silent.mp4');
      } else if (mode === 'mute') {
        out.push('ffmpeg -i ' + src + ' -f lavfi -i anullsrc=r=48000:cl=stereo -map 0:v -map 1:a -c:v copy -c:a aac -b:a 64k -shortest ' + base + '_muted.mp4');
      } else {
        out.push('ffmpeg -i ' + src + ' -map 0:v -an -c:v libx264 -crf 20 -preset medium -movflags +faststart ' + base + '_silent.mp4');
      }
      out.push('');
      out.push(sub('Checks'));
      out.push('  * -c:v copy means zero quality loss and near-instant processing.');
      out.push('  * Stream copy keeps all video tracks (multi-angle, cover art) unless you map one: -map 0:v:0.');
      out.push('  * Some players expect an audio stream; use mute mode for old hardware players.');
      out.push('  * Subtitles and chapters survive stream copy; metadata like rotation is preserved.');
      out.push('');
      out.push('Verify: ffprobe -v error -show_entries stream=index,codec_type ' + base + '_silent.mp4  # only a video stream should list');
      out.push('');
      out.push(sub('Bitrate context'));
      out.push(tab([['Audio', 'MB per minute'], ['64 kbps', nf(64 * 60 / 8000, 2)], ['96 kbps', nf(96 * 60 / 8000, 2)], ['128 kbps', nf(128 * 60 / 8000, 2)], ['192 kbps', nf(192 * 60 / 8000, 2)], ['320 kbps', nf(320 * 60 / 8000, 2)]], [14, -14]));
      out.push(kv('Your clip per minute', nf(ab * 60 / 8000, 2) + ' MB'));
      return out.join('\n');
    }
  });

  add({
    id: 'reverse-video',
    name: 'Reverse Video',
    group: 'Video Tools',
    desc: 'Plans a video reversal with memory requirements, frame buffering warnings and a chunked FFmpeg method.',
    fields: [
      { k: 'video', l: 'Input file', t: 'text', v: 'clip.mp4' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '20' },
      { k: 'w', l: 'Width', t: 'number', v: '1920' },
      { k: 'h', l: 'Height', t: 'number', v: '1080' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' },
      { k: 'audio', l: 'Audio', t: 'select', v: 'reverse', o: ['reverse', 'drop', 'keep'], opts: [{ v: 'reverse', l: 'Reverse audio too' }, { v: 'drop', l: 'Drop audio' }, { v: 'keep', l: 'Keep original audio' }] }
    ],
    run(v) {
      const src = safeName(v.video, 'input.mp4');
      const d = Math.max(0.2, num(v.dur, 20));
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const frames = Math.round(d * fps);
      const raw = w * h * 1.5 * frames;
      const out = [];
      out.push(head('REVERSE VIDEO PLAN'));
      out.push(kv('Source', src));
      out.push(kv('Length', nf(d, 2) + ' s at ' + nf(fps, 0) + ' fps'));
      out.push(kv('Frames', fmt(frames, 0)));
      out.push(kv('Buffered yuv420p data', bytes(raw)));
      out.push(kv('Encoder overhead', bytes(raw * 1.6) + ' (plan for this much free RAM)'));
      out.push(kv('Realistic limit', raw > 2.5e9 ? 'TOO LARGE - use the chunked method below' : raw > 1e9 ? 'tight - close other apps or use the chunked method' : 'fine for a single pass'));
      out.push('');
      out.push(sub('FFmpeg command'));
      if (v.audio === 'drop') {
        out.push('ffmpeg -i ' + src + ' -vf reverse -an -c:v libx264 -crf 20 -preset medium ' + src.replace(/(\.[a-z0-9]+)$/i, '_reversed$1'));
      } else if (v.audio === 'keep') {
        out.push('ffmpeg -i ' + src + ' -vf reverse -c:v libx264 -crf 20 -preset medium -c:a copy ' + src.replace(/(\.[a-z0-9]+)$/i, '_reversed$1'));
      } else {
        out.push('ffmpeg -i ' + src + ' -vf reverse -af areverse -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 160k ' + src.replace(/(\.[a-z0-9]+)$/i, '_reversed$1'));
      }
      out.push('');
      out.push(sub('Chunked method (long clips)'));
      out.push('# 1) split into 5 s pieces');
      out.push('ffmpeg -i ' + src + ' -c copy -map 0 -segment_time 5 -f segment part_%03d.mp4');
      out.push('# 2) reverse each piece');
      out.push('for f in part_*.mp4; do ffmpeg -i "$f" -vf reverse -af areverse -c:v libx264 -crf 20 "rev_$f"; done');
      out.push('# 3) play them back in reverse filename order');
      out.push('ffmpeg -f concat -safe 0 -i <(ls -r rev_part_*.mp4 | sed "s/^/file \'/" | sed "s/$/\'/") -c copy reversed.mp4');
      out.push('');
      out.push(sub('Notes'));
      out.push('  * reverse buffers every frame before writing - that is why memory grows with length x resolution.');
      out.push('  * Audio reverse adds a matching buffer; drop it for very long clips.');
      out.push('  * Reversal is symmetric, so trim before reversing to keep the interesting moment at the start.');
      out.push('  * If the output plays backwards but sounds wrong, the container had a variable frame rate: add -vsync cfr.');
      out.push('');
      out.push(kv('Estimated output size', nf(w * h * fps * d * 0.00009 / 8, 1) + ' MB at CRF 20'));
      return out.join('\n');
    }
  });

  add({
    id: 'rotate-video',
    name: 'Rotate Video',
    group: 'Video Tools',
    desc: 'Rotates video 90, 180 or 270 degrees, with transpose filters versus metadata-only rotation explained.',
    fields: [
      { k: 'video', l: 'Input file', t: 'text', v: 'phone.mp4' },
      { k: 'angle', l: 'Rotation', t: 'select', v: '90cw', o: ['90cw', '90ccw', '180'], opts: [{ v: '90cw', l: '90 degrees clockwise' }, { v: '90ccw', l: '90 degrees counter-clockwise' }, { v: '180', l: '180 degrees' }] },
      { k: 'w', l: 'Width', t: 'number', v: '1920' },
      { k: 'h', l: 'Height', t: 'number', v: '1080' },
      { k: 'mode', l: 'Method', t: 'select', v: 'bake', o: ['bake', 'metadata'], opts: [{ v: 'bake', l: 'Bake pixels (transpose)' }, { v: 'metadata', l: 'Metadata flag only (no re-encode)' }] }
    ],
    run(v) {
      const src = safeName(v.video, 'input.mp4');
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const ang = String(v.angle || '90cw');
      const filter = ang === '90cw' ? 'transpose=1' : ang === '90ccw' ? 'transpose=2' : 'transpose=1,transpose=1';
      const newW = ang === '180' ? w : h;
      const newH = ang === '180' ? h : w;
      const out = [];
      out.push(head('ROTATE VIDEO'));
      out.push(kv('Source', src + '  ' + w + 'x' + h));
      out.push(kv('Rotation', ang));
      out.push(kv('Output frame', newW + 'x' + newH + '  (' + (newW > newH ? 'landscape' : newW < newH ? 'portrait' : 'square') + ')'));
      out.push(kv('Method', String(v.mode || 'bake')));
      out.push('');
      out.push(sub('FFmpeg command'));
      if (v.mode === 'metadata') {
        const deg = ang === '90cw' ? 90 : ang === '90ccw' ? 270 : 180;
        out.push('ffmpeg -i ' + src + ' -c copy -metadata:s:v:0 rotate=' + deg + ' ' + src.replace(/(\.[a-z0-9]+)$/i, '_tagged$1'));
        out.push('');
        out.push('  Newer builds prefer the display matrix form:');
        out.push('ffmpeg -display_rotation ' + deg + ' -i ' + src + ' -c copy tagged.mp4');
        out.push('');
        out.push('  WARNING: players disagree about rotate metadata. Many web players ignore it, so the');
        out.push('  clip can still look sideways. Bake the pixels for anything you publish.');
      } else {
        out.push('ffmpeg -i ' + src + ' -vf "' + filter + '" -c:v libx264 -crf 20 -preset medium -c:a copy ' + src.replace(/(\.[a-z0-9]+)$/i, '_rotated$1'));
        out.push('');
        out.push('  Flatten existing rotation metadata at the same time:');
        out.push('ffmpeg -i ' + src + ' -vf "transpose=1" -metadata:s:v:0 rotate=0 -c:v libx264 -crf 20 -c:a copy clean.mp4');
      }
      out.push('');
      out.push(sub('Filter reference'));
      out.push('  transpose=1  -> 90 clockwise');
      out.push('  transpose=2  -> 90 counter-clockwise');
      out.push('  transpose=1,transpose=1 -> 180');
      out.push('  transpose=3  -> 90 counter-clockwise then vertical flip');
      out.push('  hflip/vflip  -> mirror only');
      out.push('');
      out.push(sub('Checks'));
      out.push('  * Check for existing rotation first: ffprobe -v error -show_entries stream_tags=rotate ' + src);
      out.push('  * Doubling rotation (metadata + transpose) produces upside-down output - zero the metadata.');
      out.push('  * Aspect metadata (SAR/DAR) may need -aspect ' + newW + ':' + newH + ' for older players.');
      out.push('  * Rotating heats nothing but forces a full re-encode: expect roughly real-time speed at 1080p on CPU.');
      return out.join('\n');
    }
  });

  add({
    id: 'video-bitrate-calculator',
    name: 'Video Bitrate Calculator',
    group: 'Video Tools',
    desc: 'Solves video bitrate from target size or quality, with bits-per-pixel, CRF guidance and the exact encode command.',
    fields: [
      { k: 'w', l: 'Width', t: 'number', v: '1920' },
      { k: 'h', l: 'Height', t: 'number', v: '1080' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '300' },
      { k: 'size', l: 'Target size (MB)', t: 'number', v: '150' },
      { k: 'audio', l: 'Audio bitrate (kbps)', t: 'number', v: '128' },
      { k: 'overhead', l: 'Container overhead (%)', t: 'number', v: '2' }
    ],
    run(v) {
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const d = Math.max(0.5, num(v.dur, 60));
      const mb = Math.max(0.1, num(v.size, 100));
      const ab = clamp(num(v.audio, 128), 0, 512);
      const oh = clamp(num(v.overhead, 2), 0, 20);
      const totalK = mb * 8 * 1000 / d;
      const usable = totalK * (1 - oh / 100);
      const videoK = Math.max(50, usable - ab);
      const bpp = videoK * 1000 / (w * h * fps);
      const out = [];
      out.push(head('VIDEO BITRATE'));
      out.push(kv('Frame', w + 'x' + h + '  (' + nf(w * h / 1e6, 2) + ' MP)'));
      out.push(kv('Frame rate', nf(fps, 0) + ' fps'));
      out.push(kv('Duration', dur(d)));
      out.push(kv('Target size', nf(mb, 1) + ' MB'));
      out.push('');
      out.push(sub('Budget'));
      out.push(tab([['Item', 'Value'], ['Total bitrate available', nf(totalK, 0) + ' kbps'], ['Overhead (' + nf(oh, 1) + '%)', nf(totalK * oh / 100, 0) + ' kbps'], ['Audio', nf(ab, 0) + ' kbps'], ['Video budget', nf(videoK, 0) + ' kbps']], [-28, -16]));
      out.push(kv('Per second', nf(videoK / 8, 0) + ' KB/s video'));
      out.push(kv('Bits per pixel', nf(bpp, 4) + ' bpp'));
      out.push('');
      out.push(sub('Quality verdict'));
      const verdict = bpp >= 0.2 ? 'very high - visually transparent' : bpp >= 0.12 ? 'high - good for streaming' : bpp >= 0.07 ? 'good - standard web quality' : bpp >= 0.04 ? 'acceptable - motion may smear' : 'low - expect blocking in motion';
      out.push(kv('At this bpp', verdict));
      out.push(kv('H.264 reference', '0.06-0.10 bpp for 1080p30, 0.10-0.15 for 1080p60'));
      out.push(kv('x264 suggestion', bpp >= 0.15 ? 'CRF 18' : bpp >= 0.09 ? 'CRF 20-21' : bpp >= 0.05 ? 'CRF 23' : 'CRF 26 + accept softness'));
      out.push('');
      out.push(sub('Single-pass command'));
      out.push('ffmpeg -i input.mp4 -c:v libx264 -b:v ' + nf(videoK, 0) + 'k -maxrate ' + nf(videoK * 1.5, 0) + 'k -bufsize ' + nf(videoK * 2, 0) + 'k \\');
      out.push('  -c:a aac -b:a ' + nf(ab, 0) + 'k -movflags +faststart out.mp4');
      out.push('');
      out.push(sub('Two-pass (hits the size target)'));
      out.push('ffmpeg -i input.mp4 -c:v libx264 -b:v ' + nf(videoK, 0) + 'k -pass 1 -an -f mp4 /dev/null');
      out.push('ffmpeg -i input.mp4 -c:v libx264 -b:v ' + nf(videoK, 0) + 'k -pass 2 -c:a aac -b:a ' + nf(ab, 0) + 'k out.mp4');
      out.push('');
      out.push(sub('Reality check'));
      out.push('  * Two-pass matches the target within 1-2%; single-pass can overshoot 10%.');
      out.push(kv('Predicted size at budget', nf((videoK + ab) * d / 8000 * (1 + oh / 100), 1) + ' MB'));
      out.push('  * ' + nf(d, 0) + ' s of ' + h + 'p at ' + nf(videoK, 0) + ' kbps needs a steady disk write of ' + nf(videoK / 8, 0) + ' KB/s.');
      out.push('  * Keep keyframe interval at 2 s (or fps x 2) for seekable web video: -g ' + Math.round(fps * 2) + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'webcam-test',
    name: 'Webcam Test',
    group: 'Video Tools',
    desc: 'Checks webcam resolution, frame rate and bandwidth, with an FFmpeg capture test and a permission checklist.',
    fields: [
      { k: 'res', l: 'Resolution', t: 'select', v: '1280x720', o: ['640x480', '1280x720', '1920x1080', '2560x1440', '3840x2160'], opts: [{ v: '640x480', l: '640 x 480 (VGA)' }, { v: '1280x720', l: '1280 x 720 (HD)' }, { v: '1920x1080', l: '1920 x 1080 (Full HD)' }, { v: '2560x1440', l: '2560 x 1440 (QHD)' }, { v: '3840x2160', l: '3840 x 2160 (4K)' }] },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' },
      { k: 'dur', l: 'Test duration (s)', t: 'number', v: '10' },
      { k: 'codec', l: 'Capture codec', t: 'select', v: 'mjpeg', o: ['mjpeg', 'yuyv422', 'h264'], opts: [{ v: 'mjpeg', l: 'MJPEG (compressed)' }, { v: 'yuyv422', l: 'YUY2 raw' }, { v: 'h264', l: 'H.264 (camera encoder)' }] }
    ],
    run(v) {
      const parts = String(v.res || '1280x720').split('x');
      const w = even(parseInt(parts[0], 10) || 1280);
      const h = even(parseInt(parts[1], 10) || 720);
      const fps = clamp(num(v.fps, 30), 1, 120);
      const d = clamp(num(v.dur, 10), 1, 300);
      const codec = String(v.codec || 'mjpeg');
      const bytesPerFrame = w * h * (codec === 'yuyv422' ? 2 : 1.5);
      const rawRate = bytesPerFrame * fps;
      const compRate = codec === 'mjpeg' ? rawRate / 10 : codec === 'h264' ? rawRate / 40 : rawRate;
      const out = [];
      out.push(head('WEBCAM CAPABILITY CHECK'));
      out.push(kv('Mode', w + 'x' + h + ' @ ' + nf(fps, 0) + ' fps  (' + nf(w * h / 1e6, 2) + ' MP)'));
      out.push(kv('Pixel format', codec));
      out.push(kv('Bytes per frame (MiB)', bytes(w * h * (codec === 'yuyv422' ? 2 : 1.5))));
      out.push(kv('Raw bus bandwidth', nf(rawRate / 1e6, 1) + ' MB/s  (' + nf(rawRate * 8 / 1e6, 0) + ' Mbps)'));
      out.push(kv('Expected on-wire rate', nf(compRate / 1e6, 1) + ' MB/s'));
      out.push(kv('USB 2.0 load', nf(rawRate / 35e6 * 100, 0) + '% of the 35 MB/s practical limit'));
      const usbOk = rawRate < 35e6;
      out.push(kv('Feasible over USB 2.0', usbOk ? 'yes' : 'no - use MJPEG/H.264 or a USB 3 port'));
      out.push(kv('Data for ' + nf(d, 0) + ' s test', bytes(compRate * d)));
      out.push('');
      out.push(sub('Capture test commands'));
      out.push('# list devices and supported modes');
      out.push('ffmpeg -f v4l2 -list_formats all -i /dev/video0      # Linux');
      out.push('ffmpeg -f avfoundation -list_devices true -i ""     # macOS');
      out.push('ffmpeg -list_devices true -f dshow -i dummy         # Windows');
      out.push('');
      out.push('# 10 s capture, then inspect the real frame rate');
      out.push('ffmpeg -f v4l2 -input_format ' + (codec === 'yuyv422' ? 'yuyv422' : codec) + ' -video_size ' + w + 'x' + h + ' -framerate ' + nf(fps, 0) + ' -i /dev/video0 -t ' + nf(d, 0) + ' -c:v libx264 -crf 23 test.mp4');
      out.push('ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate,width,height,nb_frames test.mp4');
      out.push('');
      out.push(sub('Live checklist'));
      out.push('  1. Browser permission granted? Look for the camera icon in the address bar.');
      out.push('  2. Only one app can hold the camera on Windows/macOS - close Zoom, Teams, OBS.');
      out.push('  3. Green or black frame usually means another process owns the device.');
      out.push('  4. Check WebRTC stats while previewing: framesPerSecond, frameWidth, frameHeight, packetsLost.');
      out.push('  5. Good light matters more than resolution: 1080p in the dark looks worse than 720p lit.');
      out.push('');
      out.push(sub('Recommended modes'));
      out.push(tab([['Use', 'Mode', 'Why'], ['Calls', '1280x720 @ 30', 'best balance of sharpness and CPU'], ['Streaming', '1920x1080 @ 30', 'crop room for overlays'], ['Low light', '640x480 @ 30', 'bigger pixels, less noise'], ['4K', '3840x2160 @ 30', 'needs USB 3 and heavy CPU']], [-10, -16, -30]));
      out.push('');
      out.push(kv('Frame interval', nf(1000 / fps, 2) + ' ms'));
      out.push(kv('Frames in test', fmt(Math.round(d * fps), 0)));
      return out.join('\n');
    }
  });

  add({
    id: 'webm-to-mp4-converter',
    name: 'WebM to MP4 Converter',
    group: 'Video Tools',
    desc: 'Converts WebM (VP8/VP9/AV1 + Opus) to MP4 with H.264/AAC, including size and compatibility notes.',
    fields: [
      { k: 'webm', l: 'WebM file', t: 'text', v: 'screen.webm' },
      { k: 'w', l: 'Width', t: 'number', v: '1920' },
      { k: 'h', l: 'Height', t: 'number', v: '1080' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: '180' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: '30' },
      { k: 'crf', l: 'CRF (18-28)', t: 'number', v: '22' },
      { k: 'abitrate', l: 'Audio bitrate (kbps)', t: 'number', v: '160' }
    ],
    run(v) {
      const src = safeName(v.webm, 'input.webm');
      const w = even(Math.max(16, num(v.w, 1920)));
      const h = even(Math.max(16, num(v.h, 1080)));
      const d = Math.max(0.2, num(v.dur, 60));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const crf = clamp(num(v.crf, 22), 0, 51);
      const ab = clamp(num(v.abitrate, 160), 32, 320);
      const out = [];
      out.push(head('WEBM -> MP4'));
      out.push(kv('Source', src + '  ' + w + 'x' + h + ' @ ' + nf(fps, 0) + ' fps'));
      out.push(kv('Duration', dur(d)));
      out.push(kv('Target', 'H.264 High / AAC-LC / yuv420p / faststart'));
      out.push(kv('CRF', nf(crf, 0)));
      out.push('');
      const bpp = 0.09 * Math.pow(2, (23 - crf) / 6);
      const estK = w * h * fps * bpp / 1000;
      out.push(sub('Estimated output'));
      out.push(kv('Video bitrate', nf(estK, 0) + ' kbps'));
      out.push(kv('File size', nf((estK + ab) * d / 8000, 1) + ' MB'));
      out.push(kv('MP4 compatibility', 'plays in Safari, iOS, QuickTime, PowerPoint, smart TVs'));
      out.push('');
      out.push(sub('FFmpeg command'));
      out.push('ffmpeg -i ' + src + ' -c:v libx264 -crf ' + nf(crf, 0) + ' -preset medium -profile:v high -pix_fmt yuv420p \\');
      out.push('  -c:a aac -b:a ' + nf(ab, 0) + 'k -ar 48000 -movflags +faststart ' + src.replace(/\.webm$/i, '.mp4'));
      out.push('');
      out.push(sub('Stream copy when possible'));
      out.push('  * VP9/AV1 inside MP4 is allowed but poorly supported; convert to H.264 for delivery.');
      out.push('  * Opus can be muxed in MP4 with -c:a copy -strict -2, but AAC is safer.');
      out.push('  * If the WebM is already H.264 (rare), remux: ffmpeg -i ' + src + ' -c copy out.mp4');
      out.push('');
      out.push(sub('Notes for screen recordings'));
      out.push('  * Add -tune stillimage for slides, -tune film for camera footage.');
      out.push('  * Text edges: keep CRF <= 20 and add -x264-params aq-mode=3.');
      out.push('  * Variable frame rate WebM from OBS: add -vsync cfr -r ' + nf(fps, 0) + ' to fix audio drift.');
      out.push('  * Alpha-channel WebM loses transparency in MP4 - export a PNG sequence or use ProRes 4444 instead.');
      out.push('  * Keep the original WebM: it is the smaller copy for the web, MP4 is the compatible one.');
      out.push('');
      out.push('Verify: ffprobe -v error -show_entries stream=codec_name,width,height -show_entries format=duration,size ' + src.replace(/\.webm$/i, '.mp4'));
      return out.join('\n');
    }
  });

  /* toolkit marker: video block B end */

  /* ---------------- 4. volume converters ---------------- */

  const SYS = {
    us: { cup: 236.5882365, tbsp: 14.78676478125, tsp: 4.92892159375, floz: 29.5735295625, pint: 473.176473, quart: 946.352946, gallon: 3785.411784, ml: 1, l: 1000, label: 'US customary' },
    metric: { cup: 250, tbsp: 15, tsp: 5, floz: 29.5735295625, pint: 473.176473, quart: 946.352946, gallon: 3785.411784, ml: 1, l: 1000, label: 'metric (250 mL cup)' },
    imperial: { cup: 284.130625, tbsp: 17.75816406, tsp: 5.91938802, floz: 28.4130625, pint: 568.26125, quart: 1136.5225, gallon: 4546.09, ml: 1, l: 1000, label: 'UK imperial' }
  };
  const VOL_LABELS = { tsp: 'teaspoons', tbsp: 'tablespoons', floz: 'fluid ounces', cup: 'cups', pint: 'pints', quart: 'quarts', gallon: 'gallons', ml: 'millilitres', l: 'litres' };
  const INGREDIENTS = [
    ['All-purpose flour', 125], ['Granulated sugar', 200], ['Brown sugar (packed)', 220],
    ['Butter', 227], ['Water / milk', 240], ['Honey', 340], ['Cocoa powder', 85],
    ['Rolled oats', 90], ['Uncooked rice', 185], ['Table salt', 273]
  ];
  const VOL_SINGULAR = { tsp: 'teaspoon', tbsp: 'tablespoon', floz: 'fluid ounce', cup: 'cup', pint: 'pint', quart: 'quart', gallon: 'gallon', ml: 'millilitre', l: 'litre' };
  const volWord = (key, amt) => (Number(amt) === 1 ? VOL_SINGULAR[key] : VOL_LABELS[key]);
  const volTable = (ml, U, dp) => {
    const rows = [['Unit', 'Amount']];
    ['tsp', 'tbsp', 'floz', 'cup', 'pint', 'quart', 'gallon', 'ml', 'l'].forEach((k) => {
      rows.push([VOL_LABELS[k], nf(ml / U[k], dp)]);
    });
    return tab(rows, [-18, -16]);
  };
  const volRun = (v, cfg) => {
    const amt = num(v.amount, cfg.def);
    if (!Number.isFinite(amt)) return guard('Enter a numeric amount.');
    if (amt < 0) return guard('Amount cannot be negative.');
    const sysKey = SYS[v.sys] ? v.sys : 'us';
    const U = SYS[sysKey];
    const dp = clamp(Math.trunc(num(v.dp, 3)), 0, 6);
    const from = cfg.from;
    const to = cfg.to;
    const ml = amt * U[from];
    const res = ml / U[to];
    const out = [];
    out.push(head(cfg.title));
    out.push(kv('Input', nf(amt, dp) + ' ' + volWord(from, amt) + '  (' + U.label + ')'));
    out.push(kv('Result', nf(res, dp) + ' ' + volWord(to, res)));
    if (['cup', 'pint', 'quart', 'gallon'].indexOf(to) >= 0 && res < 0.01 && res > 0) out.push(kv('In metric', nf(ml, 1) + ' mL'));
    out.push('');
    out.push(sub('Full breakdown'));
    out.push(volTable(ml, U, dp));
    out.push('');
    out.push(sub('Formula'));
    out.push('  ' + nf(amt, dp) + ' x ' + nf(U[from], 6) + ' mL = ' + nf(ml, 3) + ' mL');
    out.push('  ' + nf(ml, 3) + ' mL / ' + nf(U[to], 6) + ' mL = ' + nf(res, dp) + ' ' + VOL_LABELS[to]);
    out.push('  1 ' + VOL_SINGULAR[from] + ' = ' + nf(U[from] / U[to], 6) + ' ' + VOL_LABELS[to]);
    out.push('  1 ' + VOL_SINGULAR[to] + ' = ' + nf(U[to] / U[from], 6) + ' ' + VOL_LABELS[from]);
    out.push('');
    out.push(sub('Reverse check'));
    out.push('  ' + nf(res, dp) + ' ' + volWord(to, res) + ' -> ' + nf(res * U[to] / U[from], dp) + ' ' + VOL_LABELS[from]);
    if (Math.abs(res * U[to] / U[from] - amt) > 1e-6) out.push('  (rounding only - the conversion is exact)');
    out.push('');
    out.push(sub('Kitchen equivalents (US)'));
    out.push('  3 tsp = 1 tbsp | 16 tbsp = 1 cup | 8 fl oz = 1 cup');
    out.push('  2 cups = 1 pint | 4 cups = 1 quart | 16 cups = 1 gallon');
    out.push('  1 US cup = 236.6 mL | 1 metric cup = 250 mL | 1 UK cup = 284.1 mL');
    out.push('');
    if (cfg.ing) {
      out.push(sub('Weight of ' + nf(amt, dp) + ' cups by ingredient (US cup)'));
      INGREDIENTS.forEach((ing) => {
        out.push('  ' + ing[0].padEnd(22, '.') + ' ' + nf(amt * ing[1], 0) + ' g');
      });
      out.push('');
    }
    if (sysKey === 'imperial') out.push('UK imperial measures are 20% larger than US ones - never swap the two in baking.');
    else if (sysKey === 'metric') out.push('Metric cups (250 mL) are the Australian/European standard and 5.6% larger than US cups.');
    else out.push('US customary is the default for American recipes; 1 US gallon = 3.785 L.');
    return out.join('\n');
  };
  const volFields = (def) => ([
    { k: 'amount', l: 'Amount', t: 'number', v: String(def) },
    { k: 'sys', l: 'Measurement system', t: 'select', v: 'us', o: ['us', 'metric', 'imperial'], opts: [{ v: 'us', l: 'US customary' }, { v: 'metric', l: 'Metric (250 mL cup)' }, { v: 'imperial', l: 'UK imperial' }] },
    { k: 'dp', l: 'Decimal places', t: 'number', v: '3' }
  ]);

  add({
    id: 'cups-to-gallons-converter',
    name: 'Cups to Gallons Converter',
    group: 'Volume Converters',
    desc: 'Converts cups to gallons and back with litres, quarts and a full kitchen breakdown.',
    fields: volFields(8),
    run(v) { return volRun(v, { title: 'CUPS -> GALLONS', from: 'cup', to: 'gallon', def: 8, ing: true }); }
  });

  add({
    id: 'cups-to-liters-converter',
    name: 'Cups to Liters Converter',
    group: 'Volume Converters',
    desc: 'Converts cups to litres using US, metric or UK cup sizes, with millilitre detail.',
    fields: volFields(4),
    run(v) { return volRun(v, { title: 'CUPS -> LITRES', from: 'cup', to: 'l', def: 4, ing: true }); }
  });

  add({
    id: 'cups-to-ounces-converter',
    name: 'Cups to Ounces Converter',
    group: 'Volume Converters',
    desc: 'Converts cups to fluid ounces and grams for common ingredients, with system differences flagged.',
    fields: volFields(2),
    run(v) {
      const base = volRun(v, { title: 'CUPS -> FLUID OUNCES', from: 'cup', to: 'floz', def: 2, ing: true });
      const amt = num(v.amount, 2);
      const extra = ['', 'Dry vs liquid: a cup of flour is about 4.4 oz by weight, not 8 fl oz.',
        'Fluid ounces measure volume; ounces on a scale measure weight.',
        'Your ' + nf(amt, 3) + ' cups = ' + nf(amt * 8, 3) + ' US fl oz = ' + nf(amt * 236.5882365, 1) + ' mL.'].join('\n');
      return base + extra;
    }
  });

  add({
    id: 'cups-to-quarts-converter',
    name: 'Cups to Quarts Converter',
    group: 'Volume Converters',
    desc: 'Converts cups to quarts with pints, litres and batch-scaling notes.',
    fields: volFields(6),
    run(v) {
      const out = volRun(v, { title: 'CUPS -> QUARTS', from: 'cup', to: 'quart', def: 6, ing: true });
      const amt = num(v.amount, 6);
      return out + '\nBatch note: ' + nf(amt, 3) + ' cups fills a ' + nf(amt / 4, 2) + '-quart pot to the brim; use a ' + nf(amt / 4 * 1.25, 2) + '-quart pot for headroom.';
    }
  });

  add({
    id: 'cups-to-tablespoons-converter',
    name: 'Cups to Tablespoons Converter',
    group: 'Volume Converters',
    desc: 'Converts cups to tablespoons and teaspoons, handy for scaling recipes without a cup measure.',
    fields: volFields(0.5),
    run(v) {
      const out = volRun(v, { title: 'CUPS -> TABLESPOONS', from: 'cup', to: 'tbsp', def: 0.5, ing: false });
      const amt = num(v.amount, 0.5);
      return out + '\nScoop maths: ' + nf(amt * 16, 2) + ' level tablespoons, or ' + nf(amt * 16 / 4, 2) + ' quarter-cup scoops.';
    }
  });

  add({
    id: 'cups-to-teaspoons-converter',
    name: 'Cups to Teaspoons Converter',
    group: 'Volume Converters',
    desc: 'Converts cups to teaspoons and tablespoons for small-portion and spice measurements.',
    fields: volFields(0.25),
    run(v) {
      const out = volRun(v, { title: 'CUPS -> TEASPOONS', from: 'cup', to: 'tsp', def: 0.25, ing: false });
      const amt = num(v.amount, 0.25);
      return out + '\nSmall measures: ' + nf(amt * 48, 1) + ' tsp is also ' + nf(amt * 16, 1) + ' tbsp or ' + nf(amt * 48 / 3, 1) + ' dessert spoons.';
    }
  });

  add({
    id: 'gallons-to-cups-converter',
    name: 'Gallons to Cups Converter',
    group: 'Volume Converters',
    desc: 'Converts gallons to cups with quarts, pints, litres and drink-serving estimates.',
    fields: volFields(1),
    run(v) {
      const out = volRun(v, { title: 'GALLONS -> CUPS', from: 'gallon', to: 'cup', def: 1, ing: false });
      const amt = num(v.amount, 1);
      return out + '\nServing plan: ' + nf(amt * 16, 0) + ' cups = ' + nf(amt * 16 / 1.5, 0) + ' mugs (1.5 cups each) or ' + nf(amt * 128 / 8, 0) + ' glasses (8 fl oz each).';
    }
  });

  add({
    id: 'gallons-to-liters-converter',
    name: 'Gallons to Liters Converter',
    group: 'Volume Converters',
    desc: 'Converts US or UK gallons to litres and millilitres with fuel and tank examples.',
    fields: volFields(1),
    run(v) {
      const out = volRun(v, { title: 'GALLONS -> LITRES', from: 'gallon', to: 'l', def: 1, ing: false });
      const amt = num(v.amount, 1);
      const sys = SYS[v.sys] ? v.sys : 'us';
      const lPer = SYS[sys].gallon / 1000;
      return out + '\nFuel note: ' + nf(amt, 3) + ' ' + (sys === 'imperial' ? 'UK' : sys === 'metric' ? 'metric' : 'US') + ' gallons = ' + nf(amt * lPer, 3) + ' L (1 gal = ' + nf(lPer, 4) + ' L).\nUS mpg x 0.4251 = L/100 km; UK mpg x 0.3540 = L/100 km.';
    }
  });

  add({
    id: 'liters-to-cups-converter',
    name: 'Liters to Cups Converter',
    group: 'Volume Converters',
    desc: 'Converts litres to cups using US, metric or imperial cup sizes, with recipe context.',
    fields: volFields(1),
    run(v) {
      const out = volRun(v, { title: 'LITRES -> CUPS', from: 'l', to: 'cup', def: 1, ing: false });
      const amt = num(v.amount, 1);
      return out + '\nRecipe note: ' + nf(amt, 3) + ' L is ' + nf(amt * 4, 2) + ' metric cups or ' + nf(amt * 1000 / 236.5882365, 2) + ' US cups - check which cup the recipe assumes.';
    }
  });

  add({
    id: 'liters-to-gallons-converter',
    name: 'Liters to Gallons Converter',
    group: 'Volume Converters',
    desc: 'Converts litres to US or UK gallons with quarts, pints and aquarium/fuel examples.',
    fields: volFields(10),
    run(v) {
      const out = volRun(v, { title: 'LITRES -> GALLONS', from: 'l', to: 'gallon', def: 10, ing: false });
      const amt = num(v.amount, 10);
      return out + '\nTank note: ' + nf(amt, 2) + ' L is ' + nf(amt / 3.785411784, 3) + ' US gal or ' + nf(amt / 4.54609, 3) + ' UK gal.\nBeware: a "10 gallon" aquarium is a US gallon tank = 37.9 L.';
    }
  });

  add({
    id: 'mg-to-ml-converter',
    name: 'Mg to Ml Converter',
    group: 'Volume Converters',
    desc: 'Converts milligrams to millilitres using substance density, with dosing and safety checks.',
    fields: [
      { k: 'mg', l: 'Mass (mg)', t: 'number', v: '500' },
      { k: 'density', l: 'Density (mg/mL)', t: 'number', v: '1000' },
      { k: 'substance', l: 'Substance preset', t: 'select', v: 'water', o: ['water', 'milk', 'oil', 'honey', 'flour', 'sugar', 'custom'], opts: [{ v: 'water', l: 'Water (1000 mg/mL)' }, { v: 'milk', l: 'Milk (1030)' }, { v: 'oil', l: 'Cooking oil (915)' }, { v: 'honey', l: 'Honey (1420)' }, { v: 'flour', l: 'Flour (530)' }, { v: 'sugar', l: 'Sugar (845)' }, { v: 'custom', l: 'Use my density above' }] }
    ],
    run(v) {
      const mg = num(v.mg, 0);
      const presets = { water: 1000, milk: 1030, oil: 915, honey: 1420, flour: 530, sugar: 845 };
      const subKey = String(v.substance || 'water');
      const dens = subKey === 'custom' ? num(v.density, 1000) : (presets[subKey] || 1000);
      if (!(mg >= 0)) return guard('Mass must be zero or more.');
      if (!(dens > 0)) return guard('Density must be greater than zero.');
      const ml = mg / dens;
      const out = [];
      out.push(head('MG -> ML'));
      out.push(kv('Mass', nf(mg, 3) + ' mg  (' + nf(mg / 1000, 4) + ' g)'));
      out.push(kv('Density', nf(dens, 0) + ' mg/mL  (' + nf(dens / 1000, 3) + ' g/mL)'));
      out.push(kv('Substance', subKey));
      out.push(kv('Volume', nf(ml, 4) + ' mL  (' + nf(ml / 1000, 5) + ' L)'));
      out.push('');
      out.push(sub('Other measures of the same amount'));
      out.push(tab([['Unit', 'Value'], ['millilitres', nf(ml, 4)], ['cubic centimetres', nf(ml, 4)], ['teaspoons (5 mL)', nf(ml / 5, 3)], ['tablespoons (15 mL)', nf(ml / 15, 3)], ['US fl oz', nf(ml / 29.5735295625, 4)], ['cups (240 mL)', nf(ml / 240, 4)]], [22, -14]));
      out.push('');
      out.push(sub('Formula'));
      out.push('  volume (mL) = mass (mg) / density (mg/mL)');
      out.push('  ' + nf(mg, 3) + ' mg / ' + nf(dens, 0) + ' mg/mL = ' + nf(ml, 4) + ' mL');
      out.push('  Water shortcut: 1 mg = 0.001 mL, so ' + nf(mg, 0) + ' mg = ' + nf(mg / 1000, 3) + ' mL.');
      out.push('');
      out.push(sub('Density reference'));
      out.push(tab([['Substance', 'mg/mL'], ['Water', '1000'], ['Milk', '1030'], ['Cooking oil', '915'], ['Honey', '1420'], ['Flour (sifted)', '530'], ['Sugar (granulated)', '845'], ['Salt', '1217']], [-18, -12]));
      out.push('');
      out.push(sub('Safety'));
      out.push('  * Never dose medicine from a density guess - use the label concentration (mg per mL).');
      out.push('  * A kitchen teaspoon is 5 mL by convention but can hold 4-7 mL in practice.');
      out.push('  * For powders, density depends on how tightly packed the scoop is.');
      if (subKey === 'custom') out.push('  * You supplied your own density: ' + nf(dens, 0) + ' mg/mL.');
      return out.join('\n');
    }
  });

  add({
    id: 'ml-to-oz-converter',
    name: 'ML to Oz Converter',
    group: 'Volume Converters',
    desc: 'Converts millilitres to US or UK fluid ounces with cups, tablespoons and bottle equivalents.',
    fields: [
      { k: 'ml', l: 'Millilitres', t: 'number', v: '500' },
      { k: 'system', l: 'Fluid ounce standard', t: 'select', v: 'us', o: ['us', 'uk'], opts: [{ v: 'us', l: 'US fluid ounce (29.574 mL)' }, { v: 'uk', l: 'UK fluid ounce (28.413 mL)' }] },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '2' }
    ],
    run(v) {
      const ml = num(v.ml, 0);
      if (!(ml >= 0)) return guard('Volume must be zero or more.');
      const uk = String(v.system || 'us') === 'uk';
      const dp = clamp(Math.trunc(num(v.dp, 2)), 0, 6);
      const oz = ml / (uk ? 28.4130625 : 29.5735295625);
      const out = [];
      out.push(head('ML -> FLUID OUNCES'));
      out.push(kv('Input', nf(ml, 3) + ' mL  (' + nf(ml / 1000, 4) + ' L)'));
      out.push(kv('Standard', uk ? 'UK imperial fl oz' : 'US customary fl oz'));
      out.push(kv('Fluid ounces', nf(oz, dp) + ' fl oz'));
      out.push(kv('US fl oz', nf(ml / 29.5735295625, dp)));
      out.push(kv('UK fl oz', nf(ml / 28.4130625, dp)));
      out.push('');
      out.push(sub('Breakdown'));
      out.push(tab([['Unit', 'Value'], ['cups (US, 236.6 mL)', nf(ml / 236.5882365, dp)], ['tablespoons (15 mL)', nf(ml / 15, dp)], ['teaspoons (5 mL)', nf(ml / 5, dp)], ['pints (US, 473 mL)', nf(ml / 473.176473, dp)], ['litres', nf(ml / 1000, dp + 1)]], [-26, -14]));
      out.push('');
      out.push(sub('Bottle sizes'));
      out.push(tab([['Bottle', 'mL', 'fl oz'], ['Shot', '44', nf(44 / 29.5735295625, 2)], ['Can', '330', nf(330 / 29.5735295625, 2)], ['Bottle', '500', nf(500 / 29.5735295625, 2)], ['Large', '750', nf(750 / 29.5735295625, 2)], ['1 L', '1000', nf(1000 / 29.5735295625, 2)], ['Gallon', '3785', nf(3785 / 29.5735295625, 2)]], [-8, -8, -10]));
      out.push('');
      out.push(sub('Formula'));
      out.push('  fl oz = mL / ' + (uk ? '28.4130625' : '29.5735295625'));
      out.push('  ' + nf(ml, 3) + ' / ' + (uk ? '28.4130625' : '29.5735295625') + ' = ' + nf(oz, dp));
      out.push('  ' + nf(oz, dp) + ' fl oz x ' + (uk ? '28.4130625' : '29.5735295625') + ' = ' + nf(ml, 3) + ' mL');
      out.push('');
      out.push('A US fluid ounce is 4% larger than a UK fluid ounce. US nutrition labels use 30 mL per fl oz as a rounded value.');
      return out.join('\n');
    }
  });

  add({
    id: 'ounces-to-cups-converter',
    name: 'Ounces to Cups Converter',
    group: 'Volume Converters',
    desc: 'Converts fluid ounces to cups and grams, separating liquid volume from dry weight.',
    fields: [
      { k: 'oz', l: 'Ounces', t: 'number', v: '8' },
      { k: 'kind', l: 'What are you measuring?', t: 'select', v: 'liquid', o: ['liquid', 'flour', 'sugar', 'butter', 'rice'], opts: [{ v: 'liquid', l: 'Liquid (volume)' }, { v: 'flour', l: 'Flour (weight)' }, { v: 'sugar', l: 'Sugar (weight)' }, { v: 'butter', l: 'Butter (weight)' }, { v: 'rice', l: 'Rice (weight)' }] },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '3' }
    ],
    run(v) {
      const oz = num(v.oz, 0);
      if (!(oz >= 0)) return guard('Ounces must be zero or more.');
      const dp = clamp(Math.trunc(num(v.dp, 3)), 0, 6);
      const kind = String(v.kind || 'liquid');
      const gramsPerCup = { liquid: 240, flour: 125, sugar: 200, butter: 227, rice: 185 }[kind] || 240;
      const out = [];
      out.push(head('OUNCES -> CUPS'));
      out.push(kv('Input', nf(oz, 3) + ' oz  (' + kind + ')'));
      if (kind === 'liquid') {
        const cups = oz / 8;
        out.push(kv('Cups (US)', nf(cups, dp)));
        out.push(kv('Volume', nf(oz * 29.5735295625, 2) + ' mL'));
        out.push(kv('Tablespoons', nf(oz * 2, dp)));
        out.push(kv('Teaspoons', nf(oz * 6, dp)));
        out.push(kv('UK fl oz', nf(oz * 29.5735295625 / 28.4130625, dp)));
      } else {
        const ozWeight = oz;
        const cups = ozWeight * 28.349523125 / gramsPerCup;
        out.push(kv('Cups by weight', nf(cups, dp)));
        out.push(kv('Weight', nf(ozWeight * 28.349523125, 1) + ' g'));
        out.push(kv('Grams per cup used', nf(gramsPerCup, 0) + ' g'));
        out.push('');
        out.push(sub('Why weight beats volume'));
        out.push('  1 cup of flour scooped can weigh 110-155 g - a 25% error in a recipe.');
        out.push('  A digital scale is the only way to repeat a bake exactly.');
      }
      out.push('');
      out.push(sub('Cup equivalents'));
      out.push(tab([['Amount', 'Cups'], ['2 fl oz', '0.25'], ['4 fl oz', '0.5'], ['6 fl oz', '0.75'], ['8 fl oz', '1'], ['12 fl oz', '1.5'], ['16 fl oz', '2']], [-12, -8]));
      out.push('');
      if (kind === 'liquid') out.push(kv('Your amount in cups', nf(oz / 8, dp) + ' cup(s) - 8 US fl oz make exactly 1 US cup.'));
      else out.push(kv('Your amount in cups', nf(oz * 28.349523125 / gramsPerCup, dp) + ' cup(s) of ' + kind));
      out.push('Dry ounces (weight) and fluid ounces (volume) are not interchangeable - check the recipe wording.');
      return out.join('\n');
    }
  });

  add({
    id: 'oz-to-ml-converter',
    name: 'Oz to ML Converter',
    group: 'Volume Converters',
    desc: 'Converts ounces to millilitres for US and UK fluid ounces with cups and tablespoons.',
    fields: [
      { k: 'oz', l: 'Ounces', t: 'number', v: '16' },
      { k: 'system', l: 'Ounce type', t: 'select', v: 'us', o: ['us', 'uk', 'weight'], opts: [{ v: 'us', l: 'US fluid ounce' }, { v: 'uk', l: 'UK fluid ounce' }, { v: 'weight', l: 'Weight ounce -> mL of water' }] },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '2' }
    ],
    run(v) {
      const oz = num(v.oz, 0);
      if (!(oz >= 0)) return guard('Ounces must be zero or more.');
      const sys = String(v.system || 'us');
      const dp = clamp(Math.trunc(num(v.dp, 2)), 0, 6);
      const factor = sys === 'uk' ? 28.4130625 : 29.5735295625;
      const ml = oz * factor;
      const out = [];
      out.push(head('OZ -> ML'));
      out.push(kv('Input', nf(oz, 3) + ' oz  (' + (sys === 'uk' ? 'UK fluid' : sys === 'weight' ? 'weight ounce' : 'US fluid') + ')'));
      out.push(kv('Millilitres', nf(ml, dp) + ' mL'));
      out.push(kv('Litres', nf(ml / 1000, dp + 1) + ' L'));
      out.push('');
      out.push(sub('Conversion'));
      out.push('  ' + nf(oz, 3) + ' x ' + nf(factor, 7) + ' = ' + nf(ml, dp) + ' mL');
      out.push('  1 ' + (sys === 'uk' ? 'UK' : 'US') + ' fl oz = ' + nf(factor, 5) + ' mL');
      out.push('');
      out.push(sub('Also equals'));
      out.push(tab([['Unit', 'Value'], ['cups (236.6 mL)', nf(ml / 236.5882365, dp)], ['tablespoons (15 mL)', nf(ml / 15, dp)], ['teaspoons (5 mL)', nf(ml / 5, dp)], ['US pints', nf(ml / 473.176473, dp)], ['US quarts', nf(ml / 946.352946, dp)]], [22, -14]));
      out.push('');
      out.push(sub('Quick reference'));
      out.push(tab([['oz', 'mL (US)', 'mL (UK)'], ['1', '29.57', '28.41'], ['2', '59.15', '56.83'], ['4', '118.29', '113.65'], ['8', '236.59', '227.30'], ['12', '354.88', '340.96'], ['16', '473.18', '454.61'], ['32', '946.35', '909.22']], [-6, -12, -12]));
      out.push('');
      if (sys === 'weight') out.push('Weight ounces converted at water density (1 g/mL): ' + nf(oz * 28.349523125, 2) + ' g of water = ' + nf(oz * 28.349523125, 2) + ' mL.');
      out.push('For water and thin liquids 1 mL = 1 g. For oil multiply by about 1.09, for honey by about 0.70.');
      return out.join('\n');
    }
  });

  add({
    id: 'quarts-to-cups-converter',
    name: 'Quarts to Cups Converter',
    group: 'Volume Converters',
    desc: 'Converts quarts to cups with pints, litres and container-size guidance.',
    fields: volFields(1),
    run(v) {
      const out = volRun(v, { title: 'QUARTS -> CUPS', from: 'quart', to: 'cup', def: 1, ing: true });
      const amt = num(v.amount, 1);
      return out + '\nContainer maths: ' + nf(amt, 3) + ' quarts needs a ' + nf(amt * 0.946352946, 2) + ' L vessel; a standard 2-quart saucepan holds 1.89 L.';
    }
  });

  add({
    id: 'tablespoons-to-cups-converter',
    name: 'Tablespoons to Cups Converter',
    group: 'Volume Converters',
    desc: 'Converts tablespoons to cups and millilitres, with pat-of-butter and scoop equivalents.',
    fields: volFields(8),
    run(v) {
      const out = volRun(v, { title: 'TABLESPOONS -> CUPS', from: 'tbsp', to: 'cup', def: 8, ing: false });
      const amt = num(v.amount, 8);
      return out + '\nButter note: 1 US tbsp of butter = 14.2 g; ' + nf(amt, 2) + ' tbsp = ' + nf(amt * 14.2, 1) + ' g (about ' + nf(amt / 8, 2) + ' stick).';
    }
  });

  add({
    id: 'tablespoons-to-teaspoons-converter',
    name: 'Tablespoons to Teaspoons Converter',
    group: 'Volume Converters',
    desc: 'Converts tablespoons to teaspoons with grams for spices, salt and leavening agents.',
    fields: [
      { k: 'amount', l: 'Tablespoons', t: 'number', v: '2' },
      { k: 'ingredient', l: 'Ingredient (for weight)', t: 'select', v: 'sugar', o: ['sugar', 'salt', 'flour', 'butter', 'honey', 'water'], opts: [{ v: 'sugar', l: 'Granulated sugar' }, { v: 'salt', l: 'Table salt' }, { v: 'flour', l: 'Flour' }, { v: 'butter', l: 'Butter' }, { v: 'honey', l: 'Honey' }, { v: 'water', l: 'Water' }] },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '3' }
    ],
    run(v) {
      const amt = num(v.amount, 0);
      if (!(amt >= 0)) return guard('Amount must be zero or more.');
      const dp = clamp(Math.trunc(num(v.dp, 3)), 0, 6);
      const tsp = amt * 3;
      const dens = { sugar: 0.845, salt: 1.217, flour: 0.53, butter: 0.955, honey: 1.42, water: 1.0 }[v.ingredient] || 1;
      const grams = amt * 15 * dens;
      const out = [];
      out.push(head('TABLESPOONS -> TEASPOONS'));
      out.push(kv('Input', nf(amt, dp) + ' tbsp'));
      out.push(kv('Teaspoons', nf(tsp, dp) + ' tsp'));
      out.push(kv('Millilitres', nf(amt * 15, dp) + ' mL'));
      out.push(kv('Cups', nf(amt / 16, dp)));
      out.push('');
      out.push(sub('Formula'));
      out.push('  tsp = tbsp x 3');
      out.push('  ' + nf(amt, dp) + ' x 3 = ' + nf(tsp, dp) + ' tsp');
      out.push('');
      out.push(sub('Weight of your ' + String(v.ingredient || 'sugar') + ' (' + nf(dens, 3) + ' g/mL)'));
      out.push(kv('Grams', nf(grams, 1) + ' g'));
      out.push(kv('Ounces', nf(grams / 28.349523125, 2) + ' oz'));
      out.push('');
      out.push(sub('Spoon ladder'));
      out.push(tab([['Spoons', 'Teaspoons', 'mL'], ['1/4 tsp', '0.25', '1.23'], ['1/2 tsp', '0.5', '2.46'], ['1 tsp', '1', '4.93'], ['1 tbsp', '3', '14.79'], ['2 tbsp', '6', '29.57'], ['4 tbsp', '12', '59.15']], [-10, -12, -8]));
      out.push('');
      out.push('In Australia a tablespoon is 20 mL (4 tsp) - adjust if the recipe is Australian.');
      out.push('Level spoons, not heaped: a heaped tablespoon of flour is roughly double.');
      return out.join('\n');
    }
  });

  add({
    id: 'teaspoons-to-cups-converter',
    name: 'Teaspoons to Cups Converter',
    group: 'Volume Converters',
    desc: 'Converts teaspoons to cups and millilitres, useful for scaling spice and leavening amounts.',
    fields: volFields(12),
    run(v) {
      const out = volRun(v, { title: 'TEASPOONS -> CUPS', from: 'tsp', to: 'cup', def: 12, ing: false });
      const amt = num(v.amount, 12);
      return out + '\nScaling note: ' + nf(amt, 2) + ' tsp = ' + nf(amt / 48, 3) + ' cup. Recipe tripled? Multiply both by 3.';
    }
  });

  add({
    id: 'teaspoons-to-tablespoons-converter',
    name: 'Teaspoons to Tablespoons Converter',
    group: 'Volume Converters',
    desc: 'Converts teaspoons to tablespoons and millilitres with common measure equivalents.',
    fields: [
      { k: 'amount', l: 'Teaspoons', t: 'number', v: '6' },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '3' }
    ],
    run(v) {
      const amt = num(v.amount, 0);
      if (!(amt >= 0)) return guard('Amount must be zero or more.');
      const dp = clamp(Math.trunc(num(v.dp, 3)), 0, 6);
      const tbsp = amt / 3;
      const out = [];
      out.push(head('TEASPOONS -> TABLESPOONS'));
      out.push(kv('Input', nf(amt, dp) + ' tsp'));
      out.push(kv('Tablespoons', nf(tbsp, dp) + ' tbsp'));
      out.push(kv('Millilitres', nf(amt * 4.92892159375, dp) + ' mL'));
      out.push(kv('Cups', nf(amt / 48, dp)));
      out.push(kv('Fluid ounces', nf(amt * 4.92892159375 / 29.5735295625, dp)));
      out.push('');
      out.push(sub('Formula'));
      out.push('  tbsp = tsp / 3');
      out.push('  ' + nf(amt, dp) + ' / 3 = ' + nf(tbsp, dp) + ' tbsp');
      out.push('');
      out.push(sub('Whole-spoon reading'));
      const whole = Math.floor(tbsp);
      const remTsp = amt - whole * 3;
      out.push('  ' + (whole ? whole + ' tbsp' : 'no full tablespoons') + (remTsp > 0.01 ? ' + ' + nf(remTsp, 2) + ' tsp' : ''));
      out.push('');
      out.push(sub('Common measures'));
      out.push(tab([['Teaspoons', 'Tablespoons', 'mL'], ['1', '0.333', '4.93'], ['2', '0.667', '9.86'], ['3', '1', '14.79'], ['6', '2', '29.57'], ['9', '3', '44.36'], ['12', '4', '59.15'], ['48', '16', '236.59']], [-10, -12, -8]));
      out.push('');
      out.push('3 teaspoons make 1 tablespoon in US, UK and metric cooking. Australian tablespoons are 4 teaspoons.');
      return out.join('\n');
    }
  });

  /* toolkit marker: volume block end */

  /* ---------------- 5. weight converters ---------------- */

  const G = { mg: 0.001, g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237, stone: 6350.29318, tola: 11.6638038, carat: 0.2, grain: 0.06479891 };
  const W_LABELS = { mg: 'milligrams', g: 'grams', kg: 'kilograms', oz: 'ounces', lb: 'pounds', stone: 'stone', tola: 'tola', carat: 'carats', grain: 'grains' };
  const massTable = (grams, dp) => {
    const rows = [['Unit', 'Amount']];
    ['mg', 'g', 'kg', 'oz', 'lb', 'stone', 'tola', 'carat', 'grain'].forEach((k) => {
      rows.push([W_LABELS[k], nf(grams / G[k], dp)]);
    });
    return tab(rows, [-16, -18]);
  };
  const wtRun = (v, cfg) => {
    const amt = num(v.amount, cfg.def);
    if (!Number.isFinite(amt)) return guard('Enter a numeric amount.');
    if (amt < 0) return guard('Amount cannot be negative.');
    const dp = clamp(Math.trunc(num(v.dp, 3)), 0, 6);
    const grams = amt * G[cfg.from];
    const res = grams / G[cfg.to];
    const out = [];
    out.push(head(cfg.title));
    out.push(kv('Input', nf(amt, dp) + ' ' + W_LABELS[cfg.from]));
    out.push(kv('Result', nf(res, dp) + ' ' + W_LABELS[cfg.to]));
    if (cfg.to === 'stone') {
      const st = Math.floor(grams / G.stone);
      const lbRem = (grams - st * G.stone) / G.lb;
      out.push(kv('Stone and pounds', st + ' st ' + nf(lbRem, 1) + ' lb'));
    }
    if (cfg.to === 'lb') {
      const lb = Math.floor(grams / G.lb);
      const ozRem = (grams - lb * G.lb) / G.oz;
      out.push(kv('Pounds and ounces', lb + ' lb ' + nf(ozRem, 2) + ' oz'));
    }
    out.push('');
    out.push(sub('All units'));
    out.push(massTable(grams, dp));
    out.push('');
    out.push(sub('Formula'));
    if (G[cfg.from] === 1) out.push('  ' + nf(amt, dp) + ' g stays ' + nf(grams, 5) + ' g');
    else out.push('  ' + nf(amt, dp) + ' x ' + nf(G[cfg.from], 7) + ' g = ' + nf(grams, 5) + ' g');
    out.push('  ' + nf(grams, 5) + ' g / ' + nf(G[cfg.to], 7) + ' g = ' + nf(res, dp) + ' ' + W_LABELS[cfg.to]);
    out.push('  1 ' + W_LABELS[cfg.from].replace(/s$/, '') + ' = ' + nf(G[cfg.from] / G[cfg.to], 6) + ' ' + W_LABELS[cfg.to]);
    out.push('');
    if (cfg.notes) cfg.notes.forEach((n) => out.push('  * ' + n));
    return out.join('\n');
  };
  const wtFields = (def) => ([
    { k: 'amount', l: 'Amount', t: 'number', v: String(def) },
    { k: 'dp', l: 'Decimal places', t: 'number', v: '3' }
  ]);

  add({
    id: 'grams-to-ounces-converter',
    name: 'Grams to Ounces Converter',
    group: 'Weight Converters',
    desc: 'Converts grams to ounces with pounds, kilograms and common food portion references.',
    fields: wtFields(100),
    run(v) {
      const out = wtRun(v, { title: 'GRAMS -> OUNCES', from: 'g', to: 'oz', def: 100, notes: [
        '1 oz = 28.3495 g; 100 g = 3.527 oz.',
        'Nutrition labels in the US round to 28 g per ounce.',
        'A stick of butter is 113 g = 4 oz.'
      ] });
      const g = num(v.amount, 100);
      return out + '\n\nPortion guide\n' + tab([
        ['Item', 'Grams', 'Ounces'],
        ['Slice of bread', '30', nf(30 / G.oz, 2)],
        ['Chicken breast', '170', nf(170 / G.oz, 2)],
        ['Apple (medium)', '182', nf(182 / G.oz, 2)],
        ['Cup of rice (cooked)', '158', nf(158 / G.oz, 2)],
        ['Your amount', nf(g, 0), nf(g / G.oz, 2)]
      ], [-20, -8, -8]);
    }
  });

  add({
    id: 'grams-to-pounds-converter',
    name: 'Grams to Pounds Converter',
    group: 'Weight Converters',
    desc: 'Converts grams to pounds and ounces with shipping and recipe weight context.',
    fields: wtFields(500),
    run(v) {
      return wtRun(v, { title: 'GRAMS -> POUNDS', from: 'g', to: 'lb', def: 500, notes: [
        '1 lb = 453.59237 g exactly.',
        'Shipping scales usually round up to the next ounce.',
        '500 g = 1.102 lb, the classic "half kilo" pack.'
      ] });
    }
  });

  add({
    id: 'kg-to-stone-converter',
    name: 'Kg to Stone Converter',
    group: 'Weight Converters',
    desc: 'Converts kilograms to stone and pounds with BMI-style body weight context.',
    fields: wtFields(70),
    run(v) {
      const out = wtRun(v, { title: 'KG -> STONE', from: 'kg', to: 'stone', def: 70, notes: [
        '1 stone = 14 lb = 6.35029 kg.',
        'UK body weight is quoted as stone and pounds; Ireland often uses kg.',
        'A 1 kg change is about 2.2 lb or 0.157 stone.'
      ] });
      const kg = num(v.amount, 70);
      return out + '\n\nBody weight view\n' + kv('Kilograms', nf(kg, 1)) + '\n' + kv('Pounds', nf(kg / G.lb, 1)) + '\n' + kv('Stone + pounds', Math.floor(kg / G.stone) + ' st ' + nf((kg - Math.floor(kg / G.stone) * G.stone) / G.lb, 1) + ' lb') + '\n' + kv('Ounces', nf(kg * 1000 / G.oz, 1));
    }
  });

  add({
    id: 'mcg-to-mg-converter',
    name: 'Mcg to Mg Converter',
    group: 'Weight Converters',
    desc: 'Converts micrograms to milligrams and grams, with supplement and lab-value context.',
    fields: [
      { k: 'amount', l: 'Micrograms (mcg)', t: 'number', v: '5000' },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '4' }
    ],
    run(v) {
      const mcg = num(v.amount, 0);
      if (!(mcg >= 0)) return guard('Amount must be zero or more.');
      const dp = clamp(Math.trunc(num(v.dp, 4)), 0, 8);
      const mg = mcg / 1000;
      const out = [];
      out.push(head('MCG -> MG'));
      out.push(kv('Input', nf(mcg, dp) + ' mcg (ug)'));
      out.push(kv('Milligrams', nf(mg, dp) + ' mg'));
      out.push(kv('Grams', nf(mg / 1000, dp + 2) + ' g'));
      out.push(kv('International units', 'not convertible - IU depends on the substance'));
      out.push('');
      out.push(sub('Conversion'));
      out.push('  1 mg = 1000 mcg    |    1 mcg = 0.001 mg');
      out.push('  ' + nf(mcg, dp) + ' / 1000 = ' + nf(mg, dp) + ' mg');
      out.push('');
      out.push(sub('Common values'));
      out.push(tab([['mcg', 'mg'], ['100', '0.1'], ['400', '0.4'], ['1000', '1'], ['2500', '2.5'], ['5000', '5'], ['10000', '10'], ['100000', '100']], [-8, -10]));
      out.push('');
      out.push(sub('Reference doses'));
      out.push('  Vitamin D: 10 mcg = 400 IU; 25 mcg = 1000 IU.');
      out.push('  Vitamin B12: 2.4 mcg daily for adults.');
      out.push('  Folic acid: 400 mcg daily; pregnancy 600 mcg.');
      out.push('  Levothyroxine tablets come in 25-200 mcg - always read the label twice.');
      out.push('');
      out.push(sub('Safety'));
      out.push('  * mcg and mg look alike on prescriptions - a 1000x error is the classic mistake.');
      out.push('  * 5 mg is 5000 mcg, not 500 mcg.');
      out.push('  * Ask a pharmacist before converting any dose yourself.');
      return out.join('\n');
    }
  });

  add({
    id: 'ounce-to-gram-converter',
    name: 'Ounce to Gram Converter',
    group: 'Weight Converters',
    desc: 'Converts ounces (weight) to grams with pounds, kilograms and kitchen portion references.',
    fields: wtFields(4),
    run(v) {
      return wtRun(v, { title: 'OUNCES -> GRAMS', from: 'oz', to: 'g', def: 4, notes: [
        '1 oz = 28.3495 g. A "rounded" ounce on packaging is 28 g.',
        'Butter: 4 oz = 113 g = 1 stick.',
        'Chocolate: 1 oz = 28 g; most bars are 100 g = 3.53 oz.'
      ] });
    }
  });

  add({
    id: 'pounds-to-grams-converter',
    name: 'Pounds to Grams Converter',
    group: 'Weight Converters',
    desc: 'Converts pounds to grams and kilograms with baking and shipping examples.',
    fields: wtFields(1),
    run(v) {
      const out = wtRun(v, { title: 'POUNDS -> GRAMS', from: 'lb', to: 'g', def: 1, notes: [
        '1 lb = 453.59237 g = 0.4536 kg.',
        'A 5 lb bag of flour is 2268 g (2.27 kg).',
        'US recipes use pounds for meat; EU packs use grams.'
      ] });
      const lb = num(v.amount, 1);
      return out + '\n\nHousehold scale\n' + tab([['Pounds', 'Grams', 'Kilograms'], ['0.25', '113', '0.113'], ['0.5', '227', '0.227'], ['1', '454', '0.454'], ['2', '907', '0.907'], ['5', '2268', '2.268'], ['10', '4536', '4.536']], [-10, -10, -11]) + '\n\nYour amount: ' + nf(lb * 453.59237, 1) + ' g';
    }
  });

  add({
    id: 'stone-to-kg-converter',
    name: 'Stone to Kg Converter',
    group: 'Weight Converters',
    desc: 'Converts stone to kilograms and pounds with a readable body-weight chart.',
    fields: [
      { k: 'stone', l: 'Stone', t: 'number', v: '11' },
      { k: 'pounds', l: 'Plus pounds', t: 'number', v: '4' },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '2' }
    ],
    run(v) {
      const st = num(v.stone, 0);
      const lb = num(v.pounds, 0);
      if (st < 0 || lb < 0) return guard('Stone and pounds must be zero or more.');
      if (!(st + lb > 0)) return guard('Enter a weight greater than zero.');
      const dp = clamp(Math.trunc(num(v.dp, 2)), 0, 6);
      const totalLb = st * 14 + lb;
      const kg = totalLb * 0.45359237;
      const out = [];
      out.push(head('STONE -> KG'));
      out.push(kv('Input', nf(st, 0) + ' st ' + nf(lb, 1) + ' lb'));
      out.push(kv('Total pounds', nf(totalLb, 2) + ' lb'));
      out.push(kv('Kilograms', nf(kg, dp) + ' kg'));
      out.push(kv('Grams', nf(kg * 1000, 0) + ' g'));
      out.push('');
      out.push(sub('Formula'));
      out.push('  kg = (stone x 14 + pounds) x 0.45359237');
      out.push('  (' + nf(st, 0) + ' x 14 + ' + nf(lb, 1) + ') x 0.45359237 = ' + nf(kg, dp) + ' kg');
      out.push('');
      out.push(sub('Chart'));
      out.push(tab([['Stone', 'Pounds', 'Kilograms']], [-8, -8, -11]));
      [8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20].forEach((s) => {
        out.push(tab([[String(s), String(s * 14), nf(s * 14 * 0.45359237, 1)]], [-8, -8, -11]));
      });
      out.push('');
      out.push(kv('Your position', nf(kg, 1) + ' kg sits between ' + Math.floor(kg / 6.35029) + ' st and ' + (Math.floor(kg / 6.35029) + 1) + ' st'));
      out.push('');
      out.push(sub('Notes'));
      out.push('  * 1 stone = 6.35029 kg = 14 lb.');
      out.push('  * UK scales show stone + pounds; gyms and hospitals use kg.');
      out.push('  * A 7 lb loss is half a stone (3.18 kg).');
      return out.join('\n');
    }
  });

  add({
    id: 'tola-to-gram-converter',
    name: 'Tola to Gram Converter',
    group: 'Weight Converters',
    desc: 'Converts tola to grams, milligrams and carats for gold and jewellery weighing.',
    fields: [
      { k: 'tola', l: 'Tola', t: 'number', v: '1' },
      { k: 'rate', l: 'Gold rate per 10 g (INR)', t: 'number', v: '72000' },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '3' }
    ],
    run(v) {
      const tola = num(v.tola, 0);
      if (!(tola >= 0)) return guard('Tola must be zero or more.');
      const dp = clamp(Math.trunc(num(v.dp, 3)), 0, 6);
      const rate = Math.max(0, num(v.rate, 0));
      const grams = tola * 11.6638038;
      const out = [];
      out.push(head('TOLA -> GRAMS'));
      out.push(kv('Input', nf(tola, dp) + ' tola'));
      out.push(kv('Grams', nf(grams, dp) + ' g'));
      out.push(kv('Milligrams', nf(grams * 1000, 0) + ' mg'));
      out.push(kv('Kilograms', nf(grams / 1000, dp + 3) + ' kg'));
      out.push('');
      out.push(sub('All units'));
      out.push(massTable(grams, dp));
      out.push('');
      out.push(sub('Formula'));
      out.push('  1 tola = 11.6638038 g (180 grains, the South Asian standard)');
      out.push('  ' + nf(tola, dp) + ' x 11.6638038 = ' + nf(grams, dp) + ' g');
      out.push('  1 g = ' + nf(1 / 11.6638038, 6) + ' tola');
      out.push('');
      out.push(sub('Jewellery maths'));
      out.push(kv('Tola to 10 g units', nf(grams / 10, 4)));
      const value = grams / 10 * rate;
      out.push(kv('Gold value at rate', money(value, 'Rs ')));
      out.push(kv('Rate used', money(rate, 'Rs ') + ' per 10 g'));
      out.push('');
      out.push(sub('Reference'));
      out.push(tab([['Tola', 'Grams', 'Carats'], ['0.5', '5.83', '29.16'], ['1', '11.66', '58.32'], ['2', '23.33', '116.64'], ['5', '58.32', '291.60'], ['10', '116.64', '583.20']], [-8, -10, -10]));
      out.push('');
      out.push('Tola is standard in India, Pakistan, Nepal and Bangladesh for gold. Rates exclude making charges and 3% GST.');
      return out.join('\n');
    }
  });

  /* toolkit marker: weight block end */

  /* ---------------- 6. randomness ---------------- */

  add({
    id: 'coin-flipper',
    name: 'Coin Flipper',
    group: 'Randomness',
    desc: 'Flips a coin many times with a seeded generator and reports the tally, streaks and fairness check.',
    fields: [
      { k: 'flips', l: 'Number of flips', t: 'number', v: '20' },
      { k: 'bias', l: 'Chance of heads (%)', t: 'number', v: '50' },
      { k: 'call', l: 'Your call', t: 'select', v: 'heads', o: ['heads', 'tails'], opts: [{ v: 'heads', l: 'Heads' }, { v: 'tails', l: 'Tails' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'flip-1' }
    ],
    run(v) {
      const n = clamp(Math.trunc(num(v.flips, 20)), 1, 5000);
      const bias = clamp(num(v.bias, 50), 0, 100) / 100;
      const r = rngOf(v.seed || 'seed');
      const seq = [];
      let heads = 0;
      let streak = 0;
      let bestStreak = 0;
      let bestSide = 'H';
      let curSide = '';
      for (let i = 0; i < n; i++) {
        const h = r() < bias;
        seq.push(h ? 'H' : 'T');
        if (h) heads++;
        if ((h ? 'H' : 'T') === curSide) streak++;
        else { curSide = h ? 'H' : 'T'; streak = 1; }
        if (streak > bestStreak) { bestStreak = streak; bestSide = curSide; }
      }
      const tails = n - heads;
      const call = String(v.call || 'heads');
      const callWins = call === 'heads' ? heads : tails;
      const out = [];
      out.push(head('COIN FLIP  (' + n + ' flips)'));
      out.push(kv('Seed', String(v.seed || 'seed') + '  (reusable)'));
      out.push(kv('Bias', nf(bias * 100, 1) + '% heads'));
      out.push('');
      out.push(sub('Sequence  (H = heads, T = tails)'));
      for (let i = 0; i < seq.length; i += 40) out.push('  ' + seq.slice(i, i + 40).join(' '));
      out.push('');
      out.push(sub('Tally'));
      out.push(tab([['Side', 'Count', 'Share', 'Bar'], ['Heads', fmt(heads, 0), nf(safeDiv(heads, n) * 100, 1) + '%', bar(safeDiv(heads, n), 18)], ['Tails', fmt(tails, 0), nf(safeDiv(tails, n) * 100, 1) + '%', bar(safeDiv(tails, n), 18)]], [-8, -7, -8, -22]));
      out.push('');
      out.push(kv('Longest run', bestStreak + ' x ' + (bestSide === 'H' ? 'heads' : 'tails')));
      out.push(kv('Difference from 50/50', nf(Math.abs(heads - tails), 0) + ' flips'));
      const expDiff = Math.sqrt(n) * 0.5;
      out.push(kv('Expected random drift', 'about ' + nf(expDiff, 1) + ' flips (1 sigma)'));
      out.push(kv('Verdict', Math.abs(heads - tails) <= expDiff * 2 ? 'consistent with the stated bias' : 'drift is larger than 2 sigma - check the seed/bias'));
      out.push('');
      out.push(kv('Your call', call + ': ' + (callWins > n - callWins ? 'won ' + callWins + ' of ' + n : 'lost ' + (n - callWins) + ' of ' + n)));
      out.push('');
      out.push(sub('Next flip'));
      out.push('  Fair coin: 50.0% heads / 50.0% tails, regardless of the last result.');
      out.push('  Gambler\'s fallacy: ' + bestStreak + ' in a row does not make the other side "due".');
      out.push('  With your bias: ' + nf(bias * 100, 1) + '% heads / ' + nf(100 - bias * 100, 1) + '% tails.');
      return out.join('\n');
    }
  });

  add({
    id: 'dice-roller',
    name: 'Dice Roller',
    group: 'Randomness',
    desc: 'Rolls dice with standard notation (2d6+3) and shows each die, totals, averages and the probability curve.',
    fields: [
      { k: 'notation', l: 'Dice notation', t: 'text', v: '2d6+3' },
      { k: 'rolls', l: 'Number of rolls', t: 'number', v: '6' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'dice-1' }
    ],
    run(v) {
      const m = /^\s*(\d{1,3})\s*d\s*(\d{1,4})\s*([+-]\s*\d{1,4})?\s*$/i.exec(String(v.notation || ''));
      if (!m) return guard('Use dice notation like 2d6, 1d20 or 3d8+2.');
      const count = clamp(parseInt(m[1], 10), 1, 100);
      const sides = clamp(parseInt(m[2], 10), 2, 1000);
      const mod = m[3] ? parseInt(m[3].replace(/\s+/g, ''), 10) : 0;
      const nRolls = clamp(Math.trunc(num(v.rolls, 6)), 1, 200);
      const r = rngOf(v.seed || 'seed');
      const out = [];
      out.push(head('DICE ROLL  ' + count + 'd' + sides + (mod ? (mod > 0 ? '+' + mod : mod) : '')));
      out.push(kv('Dice', count + ' x d' + sides));
      out.push(kv('Modifier', (mod >= 0 ? '+' : '') + mod));
      out.push(kv('Range per roll', (count + mod) + ' to ' + (count * sides + mod)));
      out.push(kv('Average per roll', nf(count * (sides + 1) / 2 + mod, 2)));
      out.push('');
      out.push(sub('Rolls'));
      const totals = [];
      for (let i = 0; i < nRolls; i++) {
        const dice = [];
        for (let d = 0; d < count; d++) dice.push(ri(r, 1, sides));
        const sum = dice.reduce((a, b) => a + b, 0) + mod;
        totals.push(sum);
        out.push('  ' + String(i + 1).padStart(2) + '.  [' + dice.join(' ') + ']  = ' + sum + (mod ? '  (' + (sum - mod) + (mod > 0 ? ' + ' : ' - ') + Math.abs(mod) + ')' : ''));
      }
      out.push('');
      const avg = totals.reduce((a, b) => a + b, 0) / totals.length;
      const hi = Math.max.apply(null, totals);
      const lo = Math.min.apply(null, totals);
      out.push(sub('Summary'));
      out.push(kv('Rolls', nRolls));
      out.push(kv('Total of all rolls', fmt(totals.reduce((a, b) => a + b, 0), 0)));
      out.push(kv('Average observed', nf(avg, 2)));
      out.push(kv('Expected average', nf(count * (sides + 1) / 2 + mod, 2)));
      out.push(kv('High / low', hi + ' / ' + lo));
      out.push('');
      if (count === 1 && sides <= 20) {
        out.push(sub('Chance of each result (1d' + sides + ')'));
        out.push('  each face: ' + nf(100 / sides, 2) + '%   (1 in ' + nf(sides, 0) + ')');
        out.push('  at least one 6 in 4 rolls: ' + nf((1 - Math.pow((sides - 1) / sides, 4)) * 100, 1) + '%');
        out.push('  same number twice in a row: ' + nf(100 / sides, 2) + '%');
      } else {
        const mean = count * (sides + 1) / 2 + mod;
        const sd = Math.sqrt(count * (sides * sides - 1) / 12);
        out.push(sub('Distribution'));
        out.push(kv('Mean', nf(mean, 2)));
        out.push(kv('Standard deviation', nf(sd, 2)));
        out.push(kv('68% of rolls fall in', nf(mean - sd, 1) + ' to ' + nf(mean + sd, 1)));
        out.push(kv('95% of rolls fall in', nf(mean - 2 * sd, 1) + ' to ' + nf(mean + 2 * sd, 1)));
      }
      out.push('');
      out.push(sub('Other common rolls'));
      out.push(tab([['Notation', 'Range', 'Average'], ['1d20', '1-20', '10.5'], ['2d6', '2-12', '7'], ['3d6', '3-18', '10.5'], ['4d6 drop lowest', '3-18', '12.24'], ['1d100', '1-100', '50.5']], [-18, -10, -8]));
      out.push('');
      out.push('Seed "' + String(v.seed || 'seed') + '" reproduces this exact set of rolls.');
      return out.join('\n');
    }
  });

  const VERSES = [
    { ref: 'John 3:16', topic: 'hope', text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
    { ref: 'Psalm 23:1', topic: 'comfort', text: 'The LORD is my shepherd; I shall not want.' },
    { ref: 'Philippians 4:13', topic: 'strength', text: 'I can do all things through Christ which strengtheneth me.' },
    { ref: 'Jeremiah 29:11', topic: 'hope', text: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.' },
    { ref: 'Proverbs 3:5', topic: 'wisdom', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
    { ref: 'Isaiah 41:10', topic: 'strength', text: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee.' },
    { ref: 'Romans 8:28', topic: 'hope', text: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
    { ref: 'Psalm 46:1', topic: 'comfort', text: 'God is our refuge and strength, a very present help in trouble.' },
    { ref: 'Matthew 11:28', topic: 'comfort', text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
    { ref: 'Joshua 1:9', topic: 'strength', text: 'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
    { ref: '1 Corinthians 13:4', topic: 'love', text: 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up.' },
    { ref: 'Psalm 119:105', topic: 'guidance', text: 'Thy word is a lamp unto my feet, and a light unto my path.' },
    { ref: 'Proverbs 22:6', topic: 'guidance', text: 'Train up a child in the way he should go: and when he is old, he will not depart from it.' },
    { ref: 'Galatians 5:22', topic: 'love', text: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.' },
    { ref: 'Hebrews 11:1', topic: 'faith', text: 'Now faith is the substance of things hoped for, the evidence of things not seen.' },
    { ref: 'James 1:5', topic: 'wisdom', text: 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.' },
    { ref: 'Psalm 34:18', topic: 'comfort', text: 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.' },
    { ref: 'Isaiah 40:31', topic: 'strength', text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.' },
    { ref: 'Romans 12:2', topic: 'guidance', text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind.' },
    { ref: 'Ephesians 2:8', topic: 'faith', text: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God.' },
    { ref: 'Psalm 27:1', topic: 'faith', text: 'The LORD is my light and my salvation; whom shall I fear? the LORD is the strength of my life; of whom shall I be afraid?' },
    { ref: 'Matthew 6:33', topic: 'guidance', text: 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.' },
    { ref: '2 Timothy 1:7', topic: 'strength', text: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.' },
    { ref: 'Psalm 121:2', topic: 'hope', text: 'My help cometh from the LORD, which made heaven and earth.' },
    { ref: 'John 14:6', topic: 'faith', text: 'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.' },
    { ref: 'Proverbs 16:3', topic: 'wisdom', text: 'Commit thy works unto the LORD, and thy thoughts shall be established.' },
    { ref: 'Micah 6:8', topic: 'guidance', text: 'What doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?' },
    { ref: '1 Peter 5:7', topic: 'comfort', text: 'Casting all your care upon him; for he careth for you.' },
    { ref: 'Psalm 37:4', topic: 'hope', text: 'Delight thyself also in the LORD; and he shall give thee the desires of thine heart.' },
    { ref: 'Lamentations 3:23', topic: 'hope', text: 'They are new every morning: great is thy faithfulness.' }
  ];

  add({
    id: 'random-bible-verse-generator',
    name: 'Random Bible Verse Generator',
    group: 'Randomness',
    desc: 'Draws a reproducible verse from a curated public-domain set, filtered by theme, with reflection prompts.',
    fields: [
      { k: 'topic', l: 'Theme', t: 'select', v: 'any', o: ['any', 'hope', 'comfort', 'strength', 'wisdom', 'guidance', 'faith', 'love'], opts: [{ v: 'any', l: 'Any theme' }, { v: 'hope', l: 'Hope' }, { v: 'comfort', l: 'Comfort' }, { v: 'strength', l: 'Strength' }, { v: 'wisdom', l: 'Wisdom' }, { v: 'guidance', l: 'Guidance' }, { v: 'faith', l: 'Faith' }, { v: 'love', l: 'Love' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'today' },
      { k: 'count', l: 'Verses to draw', t: 'number', v: '1' }
    ],
    run(v) {
      const allowed = ['any', 'hope', 'comfort', 'strength', 'wisdom', 'guidance', 'faith', 'love'];
      const topic = allowed.indexOf(String(v.topic)) >= 0 ? String(v.topic) : 'any';
      const pool = topic === 'any' ? VERSES.slice() : VERSES.filter((x) => x.topic === topic);
      const n = clamp(Math.trunc(num(v.count, 1)), 1, 5);
      const r = rngOf(v.seed || 'seed');
      const picked = [];
      const copy = pool.slice();
      while (picked.length < Math.min(n, copy.length)) {
        picked.push(copy.splice(Math.floor(r() * copy.length), 1)[0]);
      }
      if (!picked.length) picked.push(VERSES[0]);
      const out = [];
      out.push(head('VERSE FOR TODAY'));
      out.push(kv('Theme', topic === 'any' ? 'any' : topic));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push(kv('Library size', pool.length + ' verses (KJV, public domain)'));
      out.push('');
      picked.forEach((p, i) => {
        out.push('  ' + p.ref + '   [' + p.topic + ']');
        out.push('  "' + p.text + '"');
        if (i < picked.length - 1) out.push('');
      });
      out.push('');
      out.push(sub('Reflect'));
      out.push('  1. What word or phrase stands out to you right now?');
      out.push('  2. What situation in your week does this speak to?');
      out.push('  3. What is one action you can take from it today?');
      out.push('  4. Who could you share this with?');
      out.push('');
      out.push(sub('Read the whole chapter'));
      out.push('  ' + picked[0].ref.split(':')[0] + ' - context changes the meaning; a verse alone is a fragment.');
      out.push('  Cross-reference with Psalm 46, Romans 8 or Isaiah 40 for parallel themes.');
      out.push('');
      out.push('Quotations are from the King James Version (public domain). Same seed always draws the same verse.');
      return out.join('\n');
    }
  });

  add({
    id: 'random-credit-card-generator',
    name: 'Random Credit Card Generator',
    group: 'Randomness',
    desc: 'Creates Luhn-valid test card numbers for software testing, clearly marked as non-working samples.',
    fields: [
      { k: 'network', l: 'Network', t: 'select', v: 'visa', o: ['visa', 'mastercard', 'amex', 'discover'], opts: [{ v: 'visa', l: 'Visa (16 digits, 4...)' }, { v: 'mastercard', l: 'Mastercard (16 digits, 51-55)' }, { v: 'amex', l: 'American Express (15 digits, 34/37)' }, { v: 'discover', l: 'Discover (16 digits, 6011)' }] },
      { k: 'count', l: 'How many', t: 'number', v: '5' },
      { k: 'exp', l: 'Expiry (MM/YY)', t: 'text', v: '09/29' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'qa-1' }
    ],
    run(v) {
      const net = String(v.network || 'visa');
      const n = clamp(Math.trunc(num(v.count, 5)), 1, 20);
      const r = rngOf(v.seed || 'seed');
      const spec = {
        visa: { prefix: '4', len: 16 },
        mastercard: { prefix: '5', len: 16, second: '12345' },
        amex: { prefix: '37', len: 15 },
        discover: { prefix: '6011', len: 16 }
      }[net] || { prefix: '4', len: 16 };
      const luhn = (s) => {
        let sum = 0;
        let dbl = false;
        for (let i = s.length - 1; i >= 0; i--) {
          let d = parseInt(s.charAt(i), 10);
          if (dbl) { d *= 2; if (d > 9) d -= 9; }
          sum += d;
          dbl = !dbl;
        }
        return sum % 10 === 0;
      };
      const out = [];
      out.push(head('TEST CARD NUMBERS (NOT REAL CARDS)'));
      out.push(kv('Network', net));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push(kv('Expiry shown', String(v.exp || '09/29')));
      out.push('');
      const cards = [];
      for (let i = 0; i < n; i++) {
        let body = spec.prefix;
        if (spec.second) body += spec.second.charAt(Math.floor(r() * spec.second.length));
        while (body.length < spec.len - 1) body += String(Math.floor(r() * 10));
        // compute check digit
        for (let d = 0; d <= 9; d++) {
          const cand = body + d;
          if (luhn(cand)) { cards.push(cand); break; }
        }
      }
      out.push(sub('Numbers'));
      cards.forEach((c, i) => {
        const pretty = c.replace(/(.{4})/g, '$1 ').trim();
        out.push('  ' + String(i + 1).padStart(2) + '. ' + pretty + '   ' + (luhn(c) ? 'Luhn OK' : 'Luhn FAIL') + '   exp ' + String(v.exp || '09/29') + '   CVV ' + (net === 'amex' ? '1234' : '123'));
      });
      out.push('');
      out.push(sub('Luhn check digit'));
      const sample = cards[0];
      out.push('  ' + sample + ' passes the mod-10 checksum used by all major networks.');
      out.push('  The last digit is calculated from the preceding digits - it is not random.');
      out.push('');
      out.push(sub('Use them for'));
      out.push('  * Form validation and checkout UI testing.');
      out.push('  * Database seed data with realistic lengths and prefixes.');
      out.push('  * Luhn algorithm unit tests.');
      out.push('');
      out.push(sub('IMPORTANT'));
      out.push('  These are synthetic numbers. They are not issued by any bank, have no account');
      out.push('  behind them, and will be declined by every payment gateway.');
      out.push('  Using generated numbers to obtain goods or services is fraud.');
      out.push('  For real sandbox testing use your gateway\'s documented test cards');
      out.push('  (Stripe 4242 4242 4242 4242, PayPal sandbox, etc.).');
      out.push('');
      out.push(kv('Length by network', 'Visa/MC/Discover 16, Amex 15'));
      out.push(kv('Checksum', 'Luhn (mod 10) verified above'));
      return out.join('\n');
    }
  });

  add({
    id: 'random-decimal-number-generator',
    name: 'Random Decimal Number Generator',
    group: 'Randomness',
    desc: 'Generates seeded random decimals in a range with fixed precision, sorting and a distribution summary.',
    fields: [
      { k: 'min', l: 'Minimum', t: 'number', v: '0' },
      { k: 'max', l: 'Maximum', t: 'number', v: '1' },
      { k: 'dec', l: 'Decimal places', t: 'number', v: '2' },
      { k: 'count', l: 'How many', t: 'number', v: '10' },
      { k: 'sort', l: 'Order', t: 'select', v: 'none', o: ['none', 'asc', 'desc'], opts: [{ v: 'none', l: 'As generated' }, { v: 'asc', l: 'Low to high' }, { v: 'desc', l: 'High to low' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'rnd-1' }
    ],
    run(v) {
      const lo = num(v.min, 0);
      const hi = num(v.max, 1);
      if (hi < lo) return guard('Maximum must be greater than or equal to the minimum.');
      const dec = clamp(Math.trunc(num(v.dec, 2)), 0, 8);
      const n = clamp(Math.trunc(num(v.count, 10)), 1, 200);
      const r = rngOf(v.seed || 'seed');
      const f = Math.pow(10, dec);
      const vals = [];
      for (let i = 0; i < n; i++) vals.push(Math.round((lo + r() * (hi - lo)) * f) / f);
      const shown = String(v.sort || 'none') === 'asc' ? vals.slice().sort((a, b) => a - b) : String(v.sort) === 'desc' ? vals.slice().sort((a, b) => b - a) : vals;
      const out = [];
      out.push(head('RANDOM DECIMALS'));
      out.push(kv('Range', nf(lo, dec) + ' to ' + nf(hi, dec)));
      out.push(kv('Decimal places', nf(dec, 0)));
      out.push(kv('Count', nf(n, 0)));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push(kv('Distinct values possible', fmt((hi - lo) * f + 1, 0)));
      out.push('');
      out.push(sub('Numbers'));
      for (let i = 0; i < shown.length; i += 5) {
        out.push('  ' + shown.slice(i, i + 5).map((x) => x.toFixed(dec).padStart(13)).join(''));
      }
      out.push('');
      const sum = vals.reduce((a, b) => a + b, 0);
      const mean = sum / vals.length;
      const sorted = vals.slice().sort((a, b) => a - b);
      const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const variance = vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / vals.length;
      out.push(sub('Summary'));
      out.push(kv('Sum', nf(sum, dec)));
      out.push(kv('Mean', nf(mean, dec + 1)));
      out.push(kv('Median', nf(median, dec)));
      out.push(kv('Min / max generated', nf(sorted[0], dec) + ' / ' + nf(sorted[sorted.length - 1], dec)));
      out.push(kv('Standard deviation', nf(Math.sqrt(variance), dec + 1)));
      out.push(kv('Expected mean', nf((lo + hi) / 2, dec + 1)));
      out.push('');
      out.push('Copied as CSV: ' + shown.map((x) => nf(x, dec)).join(', '));
      out.push('');
      out.push(kv('Uniqueness', (new Set(vals).size === vals.length ? 'all ' + vals.length + ' values distinct' : (vals.length - new Set(vals).size) + ' duplicate(s) - expected when the range is small')));
      out.push(kv('Uniformity', 'each value has a 1 in ' + fmt((hi - lo) * f + 1, 0) + ' chance if the range is discrete'));
      return out.join('\n');
    }
  });

  add({
    id: 'random-domain-name-generator',
    name: 'Random Domain Name Generator',
    group: 'Randomness',
    desc: 'Generates brandable domain name candidates from keywords and syllables, with length and pronounceability checks.',
    fields: [
      { k: 'keyword', l: 'Keyword or theme', t: 'text', v: 'split' },
      { k: 'tld', l: 'Extension', t: 'select', v: '.com', o: ['.com', '.io', '.ai', '.co', '.app', '.dev', '.in'], opts: [{ v: '.com', l: '.com' }, { v: '.io', l: '.io' }, { v: '.ai', l: '.ai' }, { v: '.co', l: '.co' }, { v: '.app', l: '.app' }, { v: '.dev', l: '.dev' }, { v: '.in', l: '.in' }] },
      { k: 'count', l: 'How many', t: 'number', v: '10' },
      { k: 'style', l: 'Style', t: 'select', v: 'brandable', o: ['brandable', 'compound', 'prefix'], opts: [{ v: 'brandable', l: 'Brandable blends' }, { v: 'compound', l: 'Two-word compounds' }, { v: 'prefix', l: 'Prefix + keyword' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'domain-1' }
    ],
    run(v) {
      const kw = String(v.keyword || 'brand').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'brand';
      const tld = ['.com', '.io', '.ai', '.co', '.app', '.dev', '.in'].indexOf(String(v.tld)) >= 0 ? String(v.tld) : '.com';
      const n = clamp(Math.trunc(num(v.count, 10)), 1, 30);
      const style = String(v.style || 'brandable');
      const r = rngOf(v.seed || 'seed');
      const pre = ['get', 'use', 'try', 'go', 'my', 'the', 'hey', 'join', 'with', 'on'];
      const suf = ['ly', 'ify', 'hub', 'lab', 'kit', 'base', 'flow', 'forge', 'wise', 'nest', 'works', 'stack', 'loop', 'grid'];
      const sylA = ['ka', 've', 'zo', 'mi', 'tra', 'lu', 'no', 'ri', 'sa', 'tul', 'bri', 'co', 'da', 'fe', 'gra', 'hel'];
      const sylB = ['va', 'lo', 'mi', 'ra', 'to', 'ni', 'so', 'dex', 'kit', 'za', 'po', 'lin'];
      const pick = (arr) => arr[Math.floor(r() * arr.length)];
      const score = (name) => {
        let s = 82;
        const len = name.length;
        if (len < 5) s -= (5 - len) * 8;
        else if (len > 12) s -= (len - 12) * 6;
        else if (len >= 6 && len <= 11) s += 8;
        const vowels = (name.match(/[aeiou]/g) || []).length;
        const vr = vowels / Math.max(1, len);
        if (vr >= 0.32 && vr <= 0.55) s += 5;
        else if (vr < 0.2) s -= 16;
        else if (vr > 0.65) s -= 8;
        if (/(.)\1\1/.test(name)) s -= 14;
        if (/[^aeiou]{4}/.test(name)) s -= 14;
        if (/(.)\1(.)\2/.test(name)) s -= 6;
        if (/[aeiou]$/.test(name)) s += 4;
        if (/^[bcdfghjklmnpqrstvwxz]/.test(name)) s += 2;
        return clamp(Math.round(s), 20, 99);
      };
      const names = [];
      let guardCount = 0;
      while (names.length < n && guardCount < 400) {
        guardCount++;
        let base;
        if (style === 'compound') base = kw + pick(suf);
        else if (style === 'prefix') base = pick(pre) + kw;
        else base = pick(sylA) + pick(sylB) + (r() < 0.35 ? pick(suf) : '');
        base = base.replace(/[^a-z0-9]/g, '').slice(0, 20);
        if (base.length < 4 || names.some((x) => x.base === base)) continue;
        names.push({ base, score: score(base) });
      }
      const out = [];
      out.push(head('DOMAIN NAME IDEAS'));
      out.push(kv('Keyword', kw));
      out.push(kv('Extension', tld));
      out.push(kv('Style', style));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      out.push(sub('Candidates'));
      out.push(tab([['#', 'Domain', 'Len', 'Score']], [3, -26, 4, 6]));
      names.forEach((x, i) => out.push(tab([[String(i + 1), x.base + tld, String((x.base + tld).length), String(x.score)]], [3, -26, 4, 6])));
      out.push('');
      const best = names.slice().sort((a, b) => b.score - a.score)[0];
      out.push(sub('Best of the batch'));
      out.push('  ' + best.base + tld + '  - score ' + best.score + '/100');
      out.push('  ' + (best.score >= 80 ? 'easy to say, short, likely memorable' : best.score >= 65 ? 'usable - say it out loud twice before buying' : 'risky - hard to spell or pronounce'));
      out.push('');
      out.push(sub('Before you buy'));
      out.push('  * Check availability at a registrar (Namecheap, Cloudflare, GoDaddy) - this tool cannot.');
      out.push('  * Search the trademark register in your country for conflicts.');
      out.push('  * Check the social handles (@' + best.base + ' on X, Instagram, GitHub, YouTube).');
      out.push('  * Avoid hyphens and digits - they get lost when spoken aloud.');
      out.push('  * Say it to someone and ask them to spell it back.');
      out.push('');
      out.push(kv('Total generated', names.length));
      out.push(kv('Average score', nf(names.reduce((a, b) => a + b.score, 0) / names.length, 1)));
      return out.join('\n');
    }
  });

  add({
    id: 'random-line-picker',
    name: 'Random Line Picker',
    group: 'Randomness',
    desc: 'Picks winners or samples from a list without repetition, showing original positions and a fairness note.',
    fields: [
      { k: 'lines', l: 'List (one entry per line)', t: 'textarea', v: 'Priya\nArjun\nMeera\nRahul\nSneha\nVikram\nAnanya\nKaran' },
      { k: 'count', l: 'How many to pick', t: 'number', v: '1' },
      { k: 'unique', l: 'Repeat entries', t: 'select', v: 'unique', o: ['unique', 'allow'], opts: [{ v: 'unique', l: 'Pick different entries' }, { v: 'allow', l: 'Allow repeats' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'draw-1' }
    ],
    run(v) {
      const all = linesList(v.lines).map((s) => s.trim()).filter(Boolean);
      if (!all.length) return guard('Add at least one line to pick from.');
      const n = clamp(Math.trunc(num(v.count, 1)), 1, 100);
      const unique = String(v.unique || 'unique') === 'unique';
      if (unique && n > all.length) return guard('Asked for ' + n + ' picks but only ' + all.length + ' entries. Lower the count or allow repeats.');
      const r = rngOf(v.seed || 'seed');
      const out = [];
      out.push(head('RANDOM PICK'));
      out.push(kv('Entries', all.length));
      out.push(kv('Picks', n));
      out.push(kv('Mode', unique ? 'no repeats' : 'repeats allowed'));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push(kv('Chance per entry', nf(100 * n / all.length, 2) + '%' + (unique ? ' (first draw)' : ' per draw')));
      out.push('');
      const chosen = [];
      const usedIdx = [];
      for (let i = 0; i < n; i++) {
        let idx;
        if (unique) {
          do { idx = Math.floor(r() * all.length); } while (usedIdx.indexOf(idx) >= 0);
          usedIdx.push(idx);
        } else {
          idx = Math.floor(r() * all.length);
        }
        chosen.push({ text: all[idx], idx });
      }
      out.push(sub('Result'));
      chosen.forEach((c, i) => out.push('  ' + String(i + 1).padStart(2) + '. ' + c.text + '   (line ' + (c.idx + 1) + ')'));
      out.push('');
      out.push(sub('Order of draw (uniform shuffle)'));
      const order = shuffle(all.map((x, i) => ({ x, i })), r);
      out.push('  ' + order.slice(0, Math.min(10, order.length)).map((o) => o.x).join('  >  '));
      out.push('');
      out.push(sub('Did not pick'));
      const notPicked = all.filter((x) => !chosen.some((c) => c.text === x));
      out.push(notPicked.length ? '  ' + notPicked.slice(0, 12).join(', ') + (notPicked.length > 12 ? ' ...' : '') : '  everyone was picked');
      out.push('');
      out.push(sub('Fairness note'));
      out.push('  * The seed makes the draw reproducible: same seed + same list = same winner.');
      out.push('  * For a public draw, change the seed after announcing it, or use a published hash.');
      out.push('  * Duplicate lines make duplicate winners more likely in "allow repeats" mode.');
      out.push(kv('Entries after de-duplication', new Set(all).size));
      return out.join('\n');
    }
  });

  const NAMES = {
    indian: {
      male: ['Aarav', 'Vihaan', 'Arjun', 'Rohan', 'Kabir', 'Ishaan', 'Rahul', 'Aditya', 'Karan', 'Dev', 'Nikhil', 'Siddharth'],
      female: ['Ananya', 'Diya', 'Meera', 'Priya', 'Sneha', 'Kavya', 'Isha', 'Neha', 'Riya', 'Pooja', 'Aditi', 'Sanya'],
      last: ['Sharma', 'Verma', 'Patel', 'Iyer', 'Reddy', 'Khan', 'Singh', 'Gupta', 'Nair', 'Mehta', 'Joshi', 'Rao', 'Kapoor', 'Desai', 'Pillai', 'Bhatt']
    },
    western: {
      male: ['James', 'Oliver', 'Noah', 'Liam', 'Ethan', 'Lucas', 'Daniel', 'Henry', 'Jack', 'Leo', 'Owen', 'Miles'],
      female: ['Olivia', 'Emma', 'Amelia', 'Sophie', 'Chloe', 'Grace', 'Isla', 'Mia', 'Ella', 'Lucy', 'Nora', 'Hazel'],
      last: ['Smith', 'Johnson', 'Williams', 'Brown', 'Taylor', 'Wilson', 'Clark', 'Hall', 'Young', 'Walker', 'Turner', 'Bennett']
    },
    spanish: {
      male: ['Mateo', 'Santiago', 'Diego', 'Sebastian', 'Alejandro', 'Javier', 'Andres', 'Pablo', 'Luis', 'Carlos'],
      female: ['Sofia', 'Valentina', 'Camila', 'Isabella', 'Lucia', 'Elena', 'Marta', 'Paula', 'Carmen', 'Rosa'],
      last: ['Garcia', 'Rodriguez', 'Martinez', 'Lopez', 'Gonzalez', 'Perez', 'Sanchez', 'Ramirez', 'Torres', 'Flores']
    },
    japanese: {
      male: ['Haruto', 'Yuto', 'Sota', 'Ren', 'Kaito', 'Riku', 'Daiki', 'Takumi', 'Hiroshi', 'Kenji'],
      female: ['Yui', 'Aoi', 'Hina', 'Sakura', 'Mei', 'Rin', 'Akari', 'Emi', 'Nana', 'Kaori'],
      last: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato']
    }
  };

  add({
    id: 'random-name-generator',
    name: 'Random Name Generator',
    group: 'Randomness',
    desc: 'Generates realistic character or placeholder names by culture and gender, with initials and usernames.',
    fields: [
      { k: 'culture', l: 'Name style', t: 'select', v: 'indian', o: ['indian', 'western', 'spanish', 'japanese'], opts: [{ v: 'indian', l: 'Indian' }, { v: 'western', l: 'Western / English' }, { v: 'spanish', l: 'Spanish' }, { v: 'japanese', l: 'Japanese' }] },
      { k: 'gender', l: 'Gender', t: 'select', v: 'female', o: ['female', 'male', 'mixed'], opts: [{ v: 'female', l: 'Female' }, { v: 'male', l: 'Male' }, { v: 'mixed', l: 'Mixed' }] },
      { k: 'count', l: 'How many', t: 'number', v: '10' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'cast-1' }
    ],
    run(v) {
      const culture = NAMES[v.culture] ? v.culture : 'indian';
      const data = NAMES[culture];
      const gIn = String(v.gender || 'female');
      const g = ['female', 'male', 'mixed'].indexOf(gIn) >= 0 ? gIn : 'female';
      const n = clamp(Math.trunc(num(v.count, 10)), 1, 50);
      const r = rngOf(v.seed || 'seed');
      const pick = (a) => a[Math.floor(r() * a.length)];
      const out = [];
      out.push(head('RANDOM NAMES'));
      out.push(kv('Style', culture));
      out.push(kv('Gender', g));
      out.push(kv('Count', n));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      out.push(tab([['#', 'Name', 'Initials', 'Handle']], [3, -22, -8, -18]));
      const used = new Set();
      for (let i = 0; i < n; i++) {
        const sex = g === 'mixed' ? (r() < 0.5 ? 'male' : 'female') : g;
        let first = pick(data[sex]);
        let last = pick(data.last);
        let tries = 0;
        while (used.has(first + ' ' + last) && tries < 20) { first = pick(data[sex]); last = pick(data.last); tries++; }
        used.add(first + ' ' + last);
        const initials = first.charAt(0) + last.charAt(0);
        const handle = (first + '.' + last).toLowerCase().replace(/[^a-z.]/g, '') + (r() < 0.4 ? String(ri(r, 1, 99)) : '');
        out.push(tab([[String(i + 1), first + ' ' + last, initials, '@' + handle]], [3, -22, -8, -18]));
      }
      out.push('');
      out.push(sub('Use them for'));
      out.push('  * Test data and UI mockups (never real customer records).');
      out.push('  * Character names for fiction - mix two cultures for variety.');
      out.push('  * Placeholder attendees for a rehearsal schedule.');
      out.push('');
      out.push(kv('Distinct combinations', (data[g === 'mixed' ? 'male' : g].length * data.last.length) + ' before repeats'));
      out.push(kv('Uniqueness in this batch', new Set(Array.from(used)).size + ' of ' + n));
      out.push('');
      out.push('Names are drawn from fixed local lists - no personal data is used or fetched.');
      return out.join('\n');
    }
  });

  /* toolkit marker: random block A end */

  add({
    id: 'random-pin-generator',
    name: 'Random PIN Generator',
    group: 'Randomness',
    desc: 'Generates numeric PINs with entropy maths and flags weak patterns like repeats and sequences.',
    fields: [
      { k: 'len', l: 'PIN length', t: 'number', v: '4' },
      { k: 'count', l: 'How many', t: 'number', v: '10' },
      { k: 'avoid', l: 'Avoid weak patterns', t: 'select', v: 'yes', o: ['yes', 'no'], opts: [{ v: 'yes', l: 'Skip repeats, runs, common PINs' }, { v: 'no', l: 'Allow anything' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'pin-1' }
    ],
    run(v) {
      const len = clamp(Math.trunc(num(v.len, 4)), 3, 12);
      const n = clamp(Math.trunc(num(v.count, 10)), 1, 50);
      const strict = String(v.avoid || 'yes') !== 'no';
      const r = rngOf(v.seed || 'seed');
      const common = { 4: ['1234', '1111', '0000', '1212', '7777', '1004', '2000', '4444', '2222', '6969', '9999', '3333', '5555', '6666', '1122', '1313', '8888', '4321', '2001', '1010'] };
      const weak = (p) => {
        if (/^(\d)\1+$/.test(p)) return 'all digits identical';
        if (/(0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210)/.test(p)) return 'sequential run';
        if (common[len] && common[len].indexOf(p) >= 0) return 'common PIN';
        if (/(\d)\1\1/.test(p)) return 'triple repeat';
        if (/^(\d\d)\1+$/.test(p)) return 'repeating pair';
        if (p === p.split('').reverse().join('')) return 'palindrome';
        return '';
      };
      const pins = [];
      let tries = 0;
      while (pins.length < n && tries < 5000) {
        tries++;
        let p = '';
        for (let i = 0; i < len; i++) p += String(Math.floor(r() * 10));
        if (p.charAt(0) === '0' && len > 3 && r() < 0.5) continue;
        if (strict && weak(p)) continue;
        if (pins.indexOf(p) >= 0) continue;
        pins.push(p);
      }
      const entropy = len * Math.log2(10);
      const out = [];
      out.push(head('RANDOM PIN GENERATOR'));
      out.push(kv('Length', len + ' digits'));
      out.push(kv('Count', pins.length));
      out.push(kv('Pattern filter', strict ? 'on (repeats, runs and common PINs skipped)' : 'off'));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      out.push(sub('PINs'));
      pins.forEach((p, i) => {
        const w = weak(p);
        out.push('  ' + String(i + 1).padStart(2) + '. ' + p.split('').join(' ') + '   ' + (w ? 'weak: ' + w : 'ok'));
      });
      out.push('');
      out.push(sub('Strength'));
      out.push(kv('Search space', fmt(Math.pow(10, len), 0) + ' combinations'));
      out.push(kv('Entropy', nf(entropy, 1) + ' bits'));
      out.push(kv('Half the space at 10 tries/s', dur(Math.pow(10, len) / 2 / 10)));
      out.push(kv('Half the space at 1000 tries/s', dur(Math.pow(10, len) / 2 / 1000)));
      out.push('');
      out.push(sub('Reality check'));
      out.push('  * 4 digits is 10,000 combinations - a phone thief with a script tries that in minutes.');
      out.push('  * 6 digits: 1,000,000 (about 20 bits). 8 digits: 100,000,000 (about 27 bits).');
      out.push('  * Never reuse a PIN across cards, SIMs or lockers.');
      out.push('  * Do not store these in a plain text file or a note app.');
      out.push('  * Any PIN from this page is public - generate the real one on your own device.');
      out.push('');
      out.push(sub('Patterns avoided'));
      out.push('  0000, 1111 (identical digits) | 1234, 9876 (runs) | 1212, 123123 (repeats) | 1999 (palindromes)');
      return out.join('\n');
    }
  });

  add({
    id: 'random-port-number-generator',
    name: 'Random Port Number Generator',
    group: 'Randomness',
    desc: 'Generates random TCP/UDP ports in a range, labels known services and flags reserved or risky picks.',
    fields: [
      { k: 'count', l: 'How many ports', t: 'number', v: '10' },
      { k: 'min', l: 'Lowest port', t: 'number', v: '1024' },
      { k: 'max', l: 'Highest port', t: 'number', v: '65535' },
      { k: 'proto', l: 'Protocol', t: 'select', v: 'tcp', o: ['tcp', 'udp', 'both'], opts: [{ v: 'tcp', l: 'TCP' }, { v: 'udp', l: 'UDP' }, { v: 'both', l: 'Either' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'port-1' }
    ],
    run(v) {
      const n = clamp(Math.trunc(num(v.count, 10)), 1, 50);
      let lo = clamp(Math.trunc(num(v.min, 1024)), 1, 65535);
      let hi = clamp(Math.trunc(num(v.max, 65535)), 1, 65535);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const r = rngOf(v.seed || 'seed');
      const known = {
        20: 'FTP data', 21: 'FTP control', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 67: 'DHCP', 68: 'DHCP',
        69: 'TFTP', 80: 'HTTP', 110: 'POP3', 123: 'NTP', 137: 'NetBIOS', 143: 'IMAP', 161: 'SNMP', 179: 'BGP',
        389: 'LDAP', 443: 'HTTPS', 445: 'SMB', 465: 'SMTPS', 514: 'Syslog', 587: 'SMTP submission', 631: 'IPP printing',
        636: 'LDAPS', 873: 'rsync', 993: 'IMAPS', 995: 'POP3S', 1080: 'SOCKS proxy', 1433: 'MS SQL', 1521: 'Oracle',
        1723: 'PPTP', 1883: 'MQTT', 2049: 'NFS', 2181: 'Zookeeper', 2375: 'Docker API', 3000: 'dev server (Node/React)',
        3306: 'MySQL', 3389: 'RDP', 4200: 'Angular dev', 5000: 'Flask / dev', 5432: 'PostgreSQL', 5601: 'Kibana',
        5672: 'RabbitMQ', 5900: 'VNC', 6379: 'Redis', 6443: 'Kubernetes API', 8000: 'dev HTTP', 8080: 'HTTP alt',
        8081: 'HTTP alt', 8443: 'HTTPS alt', 8888: 'Jupyter', 9000: 'PHP-FPM / SonarQube', 9092: 'Kafka',
        9200: 'Elasticsearch', 9300: 'Elasticsearch transport', 11211: 'Memcached', 15672: 'RabbitMQ UI',
        27017: 'MongoDB', 50051: 'gRPC'
      };
      const picks = [];
      let tries = 0;
      while (picks.length < n && tries < 10000) {
        tries++;
        const p = lo + Math.floor(r() * (hi - lo + 1));
        if (picks.indexOf(p) >= 0) continue;
        picks.push(p);
      }
      picks.sort((a, b) => a - b);
      const out = [];
      out.push(head('RANDOM PORT NUMBERS'));
      out.push(kv('Range', lo + ' - ' + hi));
      out.push(kv('Protocol', String(v.proto || 'tcp')));
      out.push(kv('Count', picks.length));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push(kv('Range size', fmt(hi - lo + 1, 0) + ' ports'));
      out.push('');
      out.push(sub('Ports'));
      out.push(tab([['Port', 'Service', 'Status']], [-7, -24, -18]));
      picks.forEach((p) => {
        const svc = known[p] || (p < 1024 ? 'system / well-known' : p < 49152 ? 'registered range' : 'dynamic / ephemeral');
        const status = p < 1024 ? 'needs root' : known[p] ? 'often in use' : p >= 49152 ? 'safe for apps' : 'check before binding';
        out.push(tab([[String(p), svc, status]], [-7, -24, -18]));
      });
      out.push('');
      out.push(sub('Port ranges'));
      out.push('  0-1023      well-known, require administrator rights');
      out.push('  1024-49151  registered by IANA, commonly used by services');
      out.push('  49152-65535 dynamic/ephemeral, best for local apps');
      out.push('');
      out.push(sub('Picking a safe dev port'));
      out.push('  * Stay above 1024 unless you know why not.');
      out.push('  * Avoid 3000, 5000, 8000, 8080 if other projects may already use them.');
      out.push('  * Check first: ss -ltnp | grep :PORT   (Linux) or netstat -ano | findstr :PORT');
      out.push('  * On macOS, port 5000 is taken by AirPlay Receiver by default.');
      out.push('');
      out.push(kv('Suggested picks', picks.filter((p) => p >= 49152).slice(0, 5).join(', ') || picks.slice(0, 5).join(', ')));
      out.push(kv('Uniqueness', picks.length + ' distinct ports from ' + fmt(hi - lo + 1, 0) + ' possibilities'));
      return out.join('\n');
    }
  });

  add({
    id: 'random-string-generator',
    name: 'Random String Generator',
    group: 'Randomness',
    desc: 'Generates random strings in several alphabets with exact entropy and ambiguity checks.',
    fields: [
      { k: 'len', l: 'Length', t: 'number', v: '16' },
      { k: 'count', l: 'How many', t: 'number', v: '5' },
      { k: 'charset', l: 'Character set', t: 'select', v: 'alnum', o: ['lower', 'upper', 'alpha', 'alnum', 'hex', 'base32', 'symbols'], opts: [{ v: 'lower', l: 'a-z' }, { v: 'upper', l: 'A-Z' }, { v: 'alpha', l: 'a-z A-Z' }, { v: 'alnum', l: 'a-z A-Z 0-9' }, { v: 'hex', l: 'Hexadecimal 0-9 a-f' }, { v: 'base32', l: 'Base32 (A-Z 2-7)' }, { v: 'symbols', l: 'Alphanumeric + symbols' }] },
      { k: 'ambiguous', l: 'Ambiguous characters', t: 'select', v: 'skip', o: ['skip', 'keep'], opts: [{ v: 'skip', l: 'Remove 0/O/1/l/I' }, { v: 'keep', l: 'Keep everything' }] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'str-1' }
    ],
    run(v) {
      const len = clamp(Math.trunc(num(v.len, 16)), 1, 128);
      const n = clamp(Math.trunc(num(v.count, 5)), 1, 50);
      const sets = {
        lower: 'abcdefghijklmnopqrstuvwxyz',
        upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        alpha: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
        alnum: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
        hex: '0123456789abcdef',
        base32: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
        symbols: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*-_=+?'
      };
      const cs = String(v.charset || 'alnum');
      let set = sets[cs] || sets.alnum;
      if (String(v.ambiguous || 'skip') === 'skip') set = set.replace(/[0O1lI]/g, '');
      const r = rngOf(v.seed || 'seed');
      const out = [];
      out.push(head('RANDOM STRINGS'));
      out.push(kv('Alphabet', cs + ' (' + set.length + ' characters)'));
      out.push(kv('Length', len));
      out.push(kv('Count', n));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      out.push(sub('Strings'));
      const list = [];
      for (let i = 0; i < n; i++) {
        let s = '';
        for (let c = 0; c < len; c++) s += set.charAt(Math.floor(r() * set.length));
        list.push(s);
        out.push('  ' + String(i + 1).padStart(2) + '. ' + s);
      }
      out.push('');
      const bits = len * Math.log2(set.length);
      out.push(sub('Strength'));
      out.push(kv('Entropy per string', nf(bits, 1) + ' bits'));
      out.push(kv('Search space', 'about 10^' + nf(bits / 3.32, 0) + ' combinations'));
      out.push(kv('Classification', bits >= 128 ? 'cryptographically strong' : bits >= 80 ? 'strong' : bits >= 60 ? 'adequate for tokens' : 'short - use at least 16 chars for secrets'));
      out.push(kv('Chars that were removed', String(v.ambiguous || 'skip') === 'skip' && /[0O1lI]/.test(sets[cs] || '') ? '0 O 1 l I' : 'none'));
      out.push('');
      out.push(sub('Before you use these'));
      out.push('  * This uses a seeded PRNG for reproducibility, not a cryptographic source.');
      out.push('  * For real passwords or API keys use crypto.getRandomValues() or your OS generator.');
      out.push('  * Never paste generated secrets into a chat, ticket or shared document.');
      out.push('  * Store them in a password manager, not in code.');
      out.push('');
      out.push(kv('Copy as CSV', list.join(', ')));
      return out.join('\n');
    }
  });

  add({
    id: 'random-tournament-bracket-generator',
    name: 'Random Tournament Bracket Generator',
    group: 'Randomness',
    desc: 'Builds a single-elimination bracket with byes, seeded matchups and a timed match schedule.',
    fields: [
      { k: 'teams', l: 'Teams / players (one per line)', t: 'textarea', v: 'Rajasthan Royals\nMumbai Indians\nChennai Kings\nDelhi Capitals\nKolkata Riders\nPunjab Lions\nBangalore Suns\nHyderabad Stars\nGujarat Titans\nLucknow Giants' },
      { k: 'seed', l: 'Random seed', t: 'text', v: 'cup-1' },
      { k: 'start', l: 'First match start (HH:MM)', t: 'text', v: '10:00' },
      { k: 'slot', l: 'Minutes per match slot', t: 'number', v: '45' }
    ],
    run(v) {
      const teams = linesList(v.teams).map((s) => s.trim()).filter(Boolean);
      if (teams.length < 2) return guard('Enter at least 2 teams, one per line.');
      if (teams.length > 64) return guard('Keep it to 64 teams or fewer.');
      const r = rngOf(v.seed || 'seed');
      const draw = shuffle(teams, r);
      const size = Math.pow(2, Math.ceil(Math.log2(teams.length)));
      const byes = size - teams.length;
      const rounds = Math.round(Math.log2(size));
      const start = parseClock(v.start, 10 * 60);
      const slot = clamp(num(v.slot, 45), 5, 240);
      const out = [];
      out.push(head('TOURNAMENT BRACKET'));
      out.push(kv('Entries', teams.length));
      out.push(kv('Bracket size', size + ' slots'));
      out.push(kv('Byes', byes + (byes === 0 ? ' (perfect fit)' : ' (top seeds advance free)')));
      out.push(kv('Rounds', rounds));
      out.push(kv('Total matches', teams.length - 1));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      out.push(sub('Draw order'));
      draw.forEach((t, i) => out.push('  ' + String(i + 1).padStart(2) + '. ' + t));
      out.push('');
      // build round 1: `byes` teams advance alone, the rest pair up
      const byeTeams = draw.slice(0, byes);
      const playing = draw.slice(byes);
      const r1 = [];
      for (let i = 0; i < playing.length; i += 2) r1.push([playing[i], playing[i + 1] || null]);
      let clockMin = start;
      out.push(sub('Round 1  -  ' + r1.length + ' match' + (r1.length === 1 ? '' : 'es') + ' + ' + byeTeams.length + ' byes'));
      r1.forEach((mt, i) => {
        if (!mt[1]) out.push('  ' + mt[0] + '  advances (bye)');
        else {
          out.push('  M' + (i + 1) + '  ' + mt[0] + '  vs  ' + mt[1] + '     ' + clock(clockMin));
          clockMin += slot;
        }
      });
      if (byeTeams.length) {
        out.push('');
        out.push('  Byes: ' + byeTeams.join(', '));
      }
      out.push('');
      // participants for round 2: bye teams + winners, then pair sequentially
      let participants = byeTeams.map((t) => t + ' (bye)').concat(r1.map((mt, i) => 'Winner M' + (i + 1)));
      let roundNo = 2;
      let matchBase = r1.length;
      while (participants.length > 1) {
        const matches = [];
        for (let i = 0; i < participants.length; i += 2) matches.push([participants[i], participants[i + 1] || 'TBD']);
        const name = matches.length === 1 ? 'FINAL' : matches.length === 2 ? 'SEMI-FINALS' : matches.length === 4 ? 'QUARTER-FINALS' : 'ROUND ' + roundNo;
        out.push(sub(name + '  -  ' + matches.length + ' match' + (matches.length === 1 ? '' : 'es')));
        matches.forEach((mt, i) => {
          out.push('  ' + mt[0] + '  vs  ' + mt[1] + '     ' + clock(clockMin));
          clockMin += slot;
          matchBase++;
        });
        out.push('');
        participants = matches.map((mt, i) => (matches.length === 1 ? 'Champion' : 'Winner ' + name.toLowerCase().split(' ')[0] + ' ' + (i + 1)));
        if (name === 'FINAL') break;
        roundNo++;
      }
      out.push(sub('Schedule summary'));
      out.push(kv('First match', clock(start)));
      out.push(kv('Last match starts', clock(clockMin - slot)));
      out.push(kv('Slot length', slot + ' min'));
      out.push(kv('Total event window', dur((clockMin - start + slot) * 60)));
      out.push('');
      out.push(sub('Byes explained'));
      out.push('  With ' + teams.length + ' entries the bracket is padded to ' + size + ' slots.');
      out.push('  ' + byes + ' entr' + (byes === 1 ? 'y' : 'ies') + ' skip round 1 - normally the top seeds.');
      out.push('  ' + (teams.length - 1) + ' matches in total: ' + (teams.length - byes) / 2 + ' in round 1 plus ' + (size / 2 - 1) + ' later.');
      out.push('');
      out.push(sub('Running it'));
      out.push('  * Publish the draw before the first match so nobody disputes it.');
      out.push('  * Reserve ' + Math.max(1, Math.round(slot * 0.25)) + ' min between matches for warm-up and score entry.');
      out.push('  * Add a buffer of ' + dur(slot * 60) + ' for the whole day.');
      return out.join('\n');
    }
  });

  add({
    id: 'spin-the-wheel',
    name: 'Spin the Wheel',
    group: 'Randomness',
    desc: 'Spins a named wheel with exact segment angles, reproducible results and a distribution check.',
    fields: [
      { k: 'options', l: 'Wheel options (one per line)', t: 'textarea', v: 'Pizza\nBurgers\nSushi\nSalad\nPasta\nTacos' },
      { k: 'spins', l: 'Spins', t: 'number', v: '5' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'spin-1' }
    ],
    run(v) {
      const opts = linesList(v.options).map((s) => s.trim()).filter(Boolean);
      if (opts.length < 2) return guard('Add at least two options to spin.');
      if (opts.length > 60) return guard('Keep the wheel to 60 options or fewer.');
      const n = clamp(Math.trunc(num(v.spins, 5)), 1, 500);
      const r = rngOf(v.seed || 'seed');
      const seg = 360 / opts.length;
      const out = [];
      out.push(head('SPIN THE WHEEL'));
      out.push(kv('Segments', opts.length));
      out.push(kv('Each segment', nf(seg, 2) + ' degrees'));
      out.push(kv('Spins', n));
      out.push(kv('Seed', String(v.seed || 'seed')));
      out.push('');
      out.push(sub('Wheel layout'));
      out.push(tab([['#', 'Option', 'From', 'To']], [3, -20, -9, -9]));
      opts.forEach((o, i) => {
        out.push(tab([[(i + 1) + '', o, nf(i * seg, 1) + ' deg', nf((i + 1) * seg, 1) + ' deg']], [3, -20, -9, -9]));
      });
      out.push('');
      out.push(sub('Spins'));
      const wins = new Array(opts.length).fill(0);
      const results = [];
      for (let i = 0; i < n; i++) {
        const angle = r() * 360;
        const idx = Math.min(opts.length - 1, Math.floor(angle / seg));
        wins[idx]++;
        results.push({ angle, idx });
        out.push('  Spin ' + String(i + 1).padStart(2) + ':  pointer at ' + nf(angle, 1) + ' deg  ->  ' + opts[idx]);
      }
      out.push('');
      const top = wins.indexOf(Math.max.apply(null, wins));
      out.push(sub('Result'));
      out.push(kv('Latest spin', opts[results[results.length - 1].idx]));
      out.push(kv('Most frequent across spins', opts[top] + ' (' + wins[top] + '/' + n + ')'));
      out.push(kv('Distinct winners', wins.filter((w) => w > 0).length + ' of ' + opts.length));
      out.push('');
      out.push(sub('Distribution'));
      out.push(tab([['Option', 'Wins', 'Share']], [-20, 6, 8]));
      opts.forEach((o, i) => out.push(tab([[o, String(wins[i]), nf(wins[i] / n * 100, 1) + '%']], [-20, 6, 8])));
      out.push('');
      out.push(sub('Fairness'));
      out.push('  * A fair wheel gives every option 1 in ' + opts.length + ' (' + nf(100 / opts.length, 2) + '%).');
      out.push('  * With only ' + n + ' spins the shares will look uneven - that is normal variance.');
      out.push('  * Equal segments matter more than the spin: verify each angle is ' + nf(seg, 2) + ' degrees.');
      out.push('  * To award prizes publicly, publish the seed before spinning.');
      return out.join('\n');
    }
  });

  /* toolkit marker: random block B end */
})();
