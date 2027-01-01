(() => {
  'use strict';
  const { fmt, num } = window.B10;
  const t = window.B10.t;

  t('b11-tz-meet', 'text', 'prod', 'Meeting Time Planner', 'Convert a time between three cities at once.', [['time', 'Time (24h HH:MM)', '15:00', 'text'], ['from', 'From city', 'ist', 'select', [['ist', 'India UTC+5:30'], ['dubai', 'Dubai UTC+4'], ['london', 'London UTC+0'], ['ny', 'New York UTC-5'], ['la', 'Los Angeles UTC-8'], ['tokyo', 'Tokyo UTC+9']]]], (v) => {
    const off = { ist: 5.5, dubai: 4, london: 0, ny: -5, la: -8, tokyo: 9 };
    const m = String(v.time || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return 'Enter time as HH:MM (24h)';
    const utc = num(m[1], 0) + num(m[2], 0) / 60 - off[v.from];
    const out = Object.keys(off).map((k) => {
      const h = ((utc + off[k]) % 24 + 24) % 24;
      const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
      return `${k.toUpperCase().padEnd(8)} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    });
    return out.join('\n');
  });

  t('b11-pomodoro', 'text', 'prod', 'Pomodoro Session Plan', 'Plan work and break blocks for a study session.', [['mins', 'Total minutes', 120], ['work', 'Work block (min)', 25], ['brk', 'Break (min)', 5], ['long', 'Long break (min)', 15]], (v) => {
    let left = num(v.mins, 120), n = 0, out = [];
    while (left > 0 && n < 30) {
      n++;
      const w = Math.min(num(v.work, 25), left);
      out.push(`#${n} work ${w} min, break ${n % 4 === 0 ? num(v.long, 15) : num(v.brk, 5)} min`);
      left -= w + (n % 4 === 0 ? num(v.long, 15) : num(v.brk, 5));
    }
    return `${out.length} pomodoros\n` + out.join('\n');
  });

  t('b11-email-sig', 'text', 'prod', 'Email Signature Generator', 'Plain HTML email signature block.', [['name', 'Name', 'Rohit', 'text'], ['role', 'Role', 'Developer', 'text'], ['company', 'Company', 'SplitCraft', 'text'], ['phone', 'Phone', '+91 00000 00000', 'text']], (v) => {
    const s = (x) => String(x || '').replace(/[<>]/g, '');
    return `<table cellpadding="0" cellspacing="0"><tr><td><strong>${s(v.name)}</strong><br>${s(v.role)}<br>${s(v.company)}<br>${s(v.phone)}</td></tr></table>`;
  });

  t('b11-wordcloud', 'text', 'prod', 'Word Frequency Cloud', 'Top words by frequency from any text.', [['text', 'Text', 'browser tools are free tools that run in your browser', 'text']], (v) => {
    const stop = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'is', 'it', 'that', 'for', 'on', 'are', 'you', 'your', 'with', 'be', 'as', 'at']);
    const freq = {};
    (String(v.text || '').toLowerCase().match(/[a-z0-9]+/g) || []).forEach((w) => { if (w.length > 2 && !stop.has(w)) freq[w] = (freq[w] || 0) + 1; });
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 15);
    return top.length ? top.map(([w, c]) => `${w} × ${c}`).join('\n') : 'Paste some text';
  });

  t('b11-md-slides', 'text', 'prod', 'Markdown to Slides Outline', 'Split markdown into slides on --- and list them.', [['md', 'Markdown', '# Slide 1\ntext\n---\n# Slide 2', 'text']], (v) => {
    const parts = String(v.md || '').split(/^---$/m).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return 'Add markdown with --- between slides';
    return `Slides: ${parts.length}\n\n` + parts.map((p, i) => `Slide ${i + 1}: ${(p.split('\n')[0] || '').replace(/^#+\s*/, '')}`).join('\n');
  });

  t('b11-typing-wpm', 'text', 'prod', 'Typing Speed (WPM)', 'Words per minute and accuracy from a test result.', [['words', 'Words typed', 240], ['seconds', 'Time (seconds)', 60], ['errors', 'Errors', 4]], (v) => {
    const s = num(v.seconds, 60) || 60;
    const wpm = num(v.words, 0) / s * 60;
    const err = num(v.errors, 0);
    return `Gross WPM: ${fmt(wpm, 1)}\nNet WPM: ${fmt(Math.max(0, wpm - err / s * 60), 1)}\nAccuracy: ${fmt(Math.max(0, 100 - err / Math.max(1, num(v.words, 1)) * 100), 1)}%`;
  });

  t('b11-teleprompter', 'text', 'prod', 'Teleprompter Formatter', 'Break a script into short readable lines.', [['text', 'Script', 'Paste your script here and it will be split into short lines.', 'text'], ['words', 'Words per line', 7]], (v) => {
    const w = String(v.text || '').split(/\s+/).filter(Boolean);
    const n = Math.max(2, Math.round(num(v.words, 7)));
    const out = [];
    for (let i = 0; i < w.length; i += n) out.push(w.slice(i, i + n).join(' '));
    return out.join('\n') || 'Paste a script';
  });

  t('b11-kanban', 'text', 'prod', 'Kanban Board (text)', 'Turn task lines into a three-column board.', [['tasks', 'Tasks (one per line)', 'Design page\nWrite copy\nDeploy', 'text']], (v) => {
    const l = String(v.tasks || '').split(/\n/).map((s) => s.trim()).filter(Boolean);
    if (!l.length) return 'Add one task per line';
    const per = Math.ceil(l.length / 3);
    return `TODO\n` + l.slice(0, per).map((x) => '  - ' + x).join('\n') + `\n\nDOING\n` + l.slice(per, per * 2).map((x) => '  - ' + x).join('\n') + `\n\nDONE\n` + l.slice(per * 2).map((x) => '  - ' + x).join('\n');
  });

  t('b11-flashcards', 'text', 'prod', 'Flashcard Set Builder', 'Turn question|answer lines into a card list.', [['cards', 'Q|A per line', 'Capital of India|New Delhi', 'text']], (v) => {
    const rows = String(v.cards || '').split(/\n/).map((s) => s.split('|')).filter((p) => p.length >= 2 && p[0].trim());
    if (!rows.length) return 'Write lines like: Question|Answer';
    return `${rows.length} cards\n` + rows.map((r, i) => `${i + 1}. ${r[0].trim()} → ${r.slice(1).join('|').trim()}`).join('\n');
  });

  t('b11-habit-streak', 'text', 'prod', 'Habit Completion Rate', 'Completion percentage and streak estimate.', [['target', 'Target days', 30], ['done', 'Days done', 22], ['streak', 'Current streak', 5]], (v) => {
    const p = num(v.done, 0) / Math.max(1, num(v.target, 30)) * 100;
    return `Completion: ${fmt(p, 1)}%\nCurrent streak: ${fmt(num(v.streak, 0), 0)} days\n${p >= 80 ? 'On track' : p >= 50 ? 'Keep pushing' : 'Rebuild the habit with a smaller target'}`;
  });

  t('b11-expense-split', 'text', 'prod', 'Expense List Totals', 'Total and biggest items from name:amount lines.', [['list', 'name:amount per line', 'food:250\nbus:60\nbooks:400', 'text']], (v) => {
    const rows = String(v.list || '').split(/\n/).map((s) => s.split(':')).filter((p) => p.length === 2 && Number.isFinite(parseFloat(p[1])));
    if (!rows.length) return 'Write lines like: food:250';
    const total = rows.reduce((a, r) => a + parseFloat(r[1]), 0);
    const top = rows.slice().sort((a, b) => parseFloat(b[1]) - parseFloat(a[1])).slice(0, 3);
    return `Items: ${rows.length}\nTotal: ${fmt(total, 2)}\nBiggest: ${top.map((r) => r[0] + ' ' + r[1]).join(', ')}`;
  });

  t('b11-invoice-calc', 'text', 'prod', 'Invoice Total Calculator', 'Subtotal, tax and total from item lines.', [['items', 'item:qty:rate per line', 'design:2:500\nhosting:1:300', 'text'], ['tax', 'Tax %', 18]], (v) => {
    const rows = String(v.items || '').split(/\n/).map((s) => s.split(':')).filter((p) => p.length === 3).map((p) => ({ n: p[0].trim(), q: parseFloat(p[1]) || 0, r: parseFloat(p[2]) || 0 }));
    if (!rows.length) return 'Write lines like: design:2:500';
    const sub = rows.reduce((a, r) => a + r.q * r.r, 0);
    const tax = sub * num(v.tax, 0) / 100;
    return rows.map((r) => `${r.n}: ${r.q} × ${r.r} = ${fmt(r.q * r.r, 2)}`).join('\n') + `\n\nSubtotal: ${fmt(sub, 2)}\nTax: ${fmt(tax, 2)}\nTotal: ${fmt(sub + tax, 2)}`;
  });

  t('b11-resume-text', 'text', 'prod', 'Plain Text Resume Builder', 'Clean text resume from basic fields.', [['name', 'Name', 'Rohit', 'text'], ['role', 'Role', 'Frontend Developer', 'text'], ['skills', 'Skills', 'HTML, CSS, JavaScript', 'text'], ['exp', 'Experience', 'SplitCraft Studio — builder', 'text']], (v) => {
    const s = (x) => String(x || '').trim();
    return `${s(v.name).toUpperCase()}\n${s(v.role)}\n${'-'.repeat(30)}\nSKILLS\n${s(v.skills)}\n\nEXPERIENCE\n${s(v.exp)}`;
  });

  t('b11-mermaid-flow', 'text', 'prod', 'Flowchart Code (Mermaid)', 'Build a Mermaid flowchart from A>B steps.', [['steps', 'Steps A>B per line', 'Start>Plan\nPlan>Build\nBuild>Ship', 'text']], (v) => {
    const rows = String(v.steps || '').split(/\n/).map((s) => s.split('>')).filter((p) => p.length === 2 && p[0].trim() && p[1].trim());
    if (!rows.length) return 'Write lines like: Start>Plan';
    const id = (x) => 'N' + x.trim().replace(/[^a-zA-Z0-9]/g, '');
    return 'flowchart TD\n' + rows.map((r) => `  ${id(r[0])}["${r[0].trim()}"] --> ${id(r[1])}["${r[1].trim()}"]`).join('\n');
  });

  t('b11-mermaid-gantt', 'text', 'prod', 'Gantt Chart Code (Mermaid)', 'Mermaid gantt from task:days lines.', [['tasks', 'task:days per line', 'Design:3\nBuild:7\nLaunch:1', 'text']], (v) => {
    const rows = String(v.tasks || '').split(/\n/).map((s) => s.split(':')).filter((p) => p.length === 2 && p[0].trim());
    if (!rows.length) return 'Write lines like: Design:3';
    return 'gantt\n  dateFormat YYYY-MM-DD\n  title Project\n' + rows.map((r) => `  ${r[0].trim()} : ${Math.max(1, Math.round(num(r[1], 1)))}d`).join('\n');
  });

  t('b11-timetable', 'text', 'prod', 'Timetable Generator', 'Simple day timetable from subject:periods lines.', [['subjects', 'subject:periods', 'Maths:3\nScience:2\nEnglish:2', 'text'], ['days', 'Days per week', 5]], (v) => {
    const rows = String(v.subjects || '').split(/\n/).map((s) => s.split(':')).filter((p) => p.length === 2);
    if (!rows.length) return 'Write lines like: Maths:3';
    const days = Math.max(1, Math.round(num(v.days, 5)));
    const slots = [];
    rows.forEach((r) => { for (let i = 0; i < Math.max(1, Math.round(num(r[1], 1))); i++) slots.push(r[0].trim()); });
    const per = Math.ceil(slots.length / days);
    const lines = [];
    for (let d = 0; d < days; d++) lines.push(`Day ${d + 1}: ` + slots.slice(d * per, d * per + per).join(', '));
    return lines.join('\n');
  });

  t('b11-ean13', 'text', 'prod', 'EAN-13 Check Digit', 'Validate or complete an EAN-13 barcode number.', [['code', '12 or 13 digits', '590123412345', 'text']], (v) => {
    const s = String(v.code || '').replace(/\D/g, '');
    if (s.length !== 12 && s.length !== 13) return 'Enter 12 or 13 digits';
    const base = s.slice(0, 12);
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += (+base[i]) * (i % 2 ? 3 : 1);
    const check = (10 - sum % 10) % 10;
    return `Check digit: ${check}\nFull code: ${base}${check}\n${s.length === 13 ? (s[12] === String(check) ? 'Valid ✓' : 'Invalid ✗') : ''}`;
  });

  t('b11-srt-txt', 'text', 'prod', 'SRT to Plain Text', 'Strip timestamps out of a subtitle file.', [['srt', 'SRT content', '1\n00:00:01,000 --> 00:00:03,000\nHello world', 'text']], (v) => {
    const lines = String(v.srt || '').split(/\r?\n/).filter((l) => !/^\d+$/.test(l.trim()) && !/-->/.test(l) && l.trim() !== '');
    return lines.join('\n') || 'Paste an SRT file';
  });

  t('b11-srt-shift', 'text', 'prod', 'SRT Time Shift', 'Shift all subtitle timestamps by seconds.', [['srt', 'SRT content', '1\n00:00:01,000 --> 00:00:03,000\nHello', 'text'], ['shift', 'Shift (seconds)', 2]], (v) => {
    const toMs = (t) => { const m = t.match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? ((+m[1]) * 3600 + (+m[2]) * 60 + (+m[3])) * 1000 + (+m[4]) : 0; };
    const fmtT = (ms) => { ms = Math.max(0, Math.round(ms)); const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000), r = ms % 1000; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`; };
    const d = num(v.shift, 0) * 1000;
    return String(v.srt || '').replace(/(\d{2}:\d{2}:\d{2},\d{3})/g, (m) => fmtT(toMs(m) + d)) || 'Paste an SRT file';
  });

  t('b11-srt-renumber', 'text', 'prod', 'SRT Renumber', 'Renumber subtitle blocks sequentially.', [['srt', 'SRT content', '5\n00:00:01,000 --> 00:00:03,000\nHi', 'text']], (v) => {
    let n = 0;
    return String(v.srt || '').split(/\r?\n/).map((l) => { if (/^\d+$/.test(l.trim())) { n++; return String(n); } return l; }).join('\n');
  });

  t('b11-csv-json', 'text', 'prod', 'CSV ↔ JSON', 'Turn CSV rows into JSON objects.', [['csv', 'CSV text', 'id,name\n1,A\n2,B', 'text']], (v) => {
    const rows = String(v.csv || '').trim().split(/\r?\n/).map((r) => r.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
    if (rows.length < 2) return 'Need a header row and at least one data row';
    const head = rows[0];
    const out = rows.slice(1).filter((r) => r.length).map((r) => { const o = {}; head.forEach((h, i) => { o[h] = r[i] == null ? '' : r[i]; }); return o; });
    return JSON.stringify(out, null, 2);
  });

  // ---------- fun & occult ----------
  t('b11-zodiac', 'text', 'fun', 'Zodiac Sign Finder', 'Western zodiac sign from a birth date.', [['d', 'Birth date', '1998-05-15', 'text']], (v) => {
    const d = new Date(v.d); if (isNaN(d.getTime())) return 'Enter a date';
    const m = d.getMonth() + 1, day = d.getDate();
    const signs = [['Capricorn', 1, 19], ['Aquarius', 2, 18], ['Pisces', 3, 20], ['Aries', 4, 19], ['Taurus', 5, 20], ['Gemini', 6, 20], ['Cancer', 7, 22], ['Leo', 8, 22], ['Virgo', 9, 22], ['Libra', 10, 22], ['Scorpio', 11, 21], ['Sagittarius', 12, 21]];
    let sign = 'Capricorn';
    for (const [name, mm, dd] of signs) { if (m === mm && day >= dd) sign = name; else if (m === mm + 1 && day < dd) sign = name; }
    return `Sign: ${sign}`;
  });

  t('b11-zodiac-compat', 'text', 'fun', 'Zodiac Compatibility (fun)', 'Element-based compatibility note for two signs.', [['a', 'Sign A', 'aries', 'select', [['aries', 'Aries'], ['taurus', 'Taurus'], ['gemini', 'Gemini'], ['cancer', 'Cancer'], ['leo', 'Leo'], ['virgo', 'Virgo'], ['libra', 'Libra'], ['scorpio', 'Scorpio'], ['sagittarius', 'Sagittarius'], ['capricorn', 'Capricorn'], ['aquarius', 'Aquarius'], ['pisces', 'Pisces']]], ['b', 'Sign B', 'leo', 'select', [['aries', 'Aries'], ['taurus', 'Taurus'], ['gemini', 'Gemini'], ['cancer', 'Cancer'], ['leo', 'Leo'], ['virgo', 'Virgo'], ['libra', 'Libra'], ['scorpio', 'Scorpio'], ['sagittarius', 'Sagittarius'], ['capricorn', 'Capricorn'], ['aquarius', 'Aquarius'], ['pisces', 'Pisces']]]], (v) => {
    const el = { aries: 'fire', leo: 'fire', sagittarius: 'fire', taurus: 'earth', virgo: 'earth', capricorn: 'earth', gemini: 'air', libra: 'air', aquarius: 'air', cancer: 'water', scorpio: 'water', pisces: 'water' };
    const rel = (a, b) => a === b ? 'same element — easy flow' : (['fire', 'air'].indexOf(a) > -1 && ['fire', 'air'].indexOf(b) > -1) || (['earth', 'water'].indexOf(a) > -1 && ['earth', 'water'].indexOf(b) > -1) ? 'supportive elements' : 'opposite energies — needs work';
    return `${v.a} (${el[v.a]}) + ${v.b} (${el[v.b]}): ${rel(el[v.a], el[v.b])}\n(Just for fun.)`;
  });

  t('b11-life-path', 'text', 'fun', 'Numerology Life Path Number', 'Life path number from a birth date.', [['d', 'Birth date', '1998-05-15', 'text']], (v) => {
    const digits = String(v.d || '').replace(/\D/g, '');
    if (!digits) return 'Enter a date';
    let sum = digits.split('').reduce((a, c) => a + (+c), 0);
    while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) sum = String(sum).split('').reduce((a, c) => a + (+c), 0);
    const mean = { 1: 'leader', 2: 'diplomat', 3: 'creator', 4: 'builder', 5: 'explorer', 6: 'carer', 7: 'thinker', 8: 'achiever', 9: 'humanitarian', 11: 'intuitive', 22: 'master builder', 33: 'teacher' };
    return `Life path: ${sum} — ${mean[sum] || ''}`;
  });

  t('b11-chinese-zodiac', 'text', 'fun', 'Chinese Zodiac Animal', 'Animal sign from a birth year.', [['y', 'Birth year', 1998]], (v) => {
    const a = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
    const y = Math.round(num(v.y, 1998));
    return `${y} → ${a[((y - 4) % 12 + 12) % 12]}`;
  });

  t('b11-birthstone', 'text', 'fun', 'Birthstone & Flower', 'Month stone and flower.', [['m', 'Month', 5]], (v) => {
    const stones = ['Garnet', 'Amethyst', 'Aquamarine', 'Diamond', 'Emerald', 'Pearl', 'Ruby', 'Peridot', 'Sapphire', 'Opal', 'Topaz', 'Turquoise'];
    const flowers = ['Carnation', 'Violet', 'Daffodil', 'Daisy', 'Lily of the valley', 'Rose', 'Larkspur', 'Gladiolus', 'Aster', 'Marigold', 'Chrysanthemum', 'Poinsettia'];
    const m = Math.max(1, Math.min(12, Math.round(num(v.m, 1))));
    return `Month ${m}: ${stones[m - 1]} · ${flowers[m - 1]}`;
  });

  t('b11-angel-number', 'text', 'fun', 'Angel Number Meaning (fun)', 'Short playful meaning for repeated-digit numbers.', [['n', 'Number', 111, 'text']], (v) => {
    const map = { '111': 'new beginnings', '222': 'balance', '333': 'growth', '444': 'stability', '555': 'change', '666': 'rebalance', '777': 'luck', '888': 'abundance', '999': 'completion' };
    const k = String(v.n || '').replace(/\D/g, '');
    const key = k.length > 3 ? k[0].repeat(3) : k;
    return map[key] ? `${key} — ${map[key]}` : 'Try 111 to 999';
  });

  t('b11-bingo', 'text', 'fun', 'Bingo Card Generator', '5×5 bingo card with a free centre.', [['seed', 'Seed', 42]], (v) => {
    let s = Math.abs(Math.round(num(v.seed, 42))) || 1;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const pool = Array.from({ length: 75 }, (_, i) => i + 1);
    const rows = [];
    for (let r = 0; r < 5; r++) {
      const row = [];
      for (let c = 0; c < 5; c++) {
        if (r === 2 && c === 2) { row.push('FREE'); continue; }
        const i = Math.floor(rnd() * pool.length);
        row.push(String(pool.splice(i, 1)[0]).padStart(2, ' '));
      }
      rows.push(row.join(' | '));
    }
    return rows.join('\n');
  });

  t('b11-wyr', 'text', 'fun', 'Would You Rather Prompts', 'A fun prompt pair for friends.', [['seed', 'Seed', 7]], (v) => {
    const list = [['only text for a year', 'only voice notes for a year'], ['no music for a month', 'no sweets for a month'], ['live by the sea', 'live in the mountains'], ['always be 10 min early', 'always be 5 min late']];
    const p = list[Math.abs(Math.round(num(v.seed, 7))) % list.length];
    return `Would you rather ${p[0]} OR ${p[1]}?`;
  });

  t('b11-truth-dare', 'text', 'fun', 'Truth or Dare Picker', 'Random truth or dare prompt.', [['seed', 'Seed', 3], ['mode', 'Mode', 'truth', 'select', [['truth', 'Truth'], ['dare', 'Dare']]]], (v) => {
    const t1 = ['What is your most used app?', 'What is a habit you want to drop?', 'Who did you last text?'];
    const d1 = ['Talk in a movie accent for 3 minutes', 'Send a random emoji to the 3rd chat', 'Sing the chorus of the last song you heard'];
    const arr = v.mode === 'dare' ? d1 : t1;
    return arr[Math.abs(Math.round(num(v.seed, 3))) % arr.length];
  });

  t('b11-bracket', 'text', 'fun', 'Tournament Bracket Maker', 'Seed a knockout bracket from a name list.', [['names', 'Players (comma separated)', 'A, B, C, D, E, F, G, H', 'text']], (v) => {
    const p = String(v.names || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (p.length < 2) return 'Add at least 2 names';
    const lines = [];
    let round = 1, cur = p.slice();
    while (cur.length > 1) {
      lines.push(`Round ${round}`);
      const next = [];
      for (let i = 0; i < cur.length; i += 2) {
        if (cur[i + 1] == null) { next.push(cur[i]); lines.push(`  ${cur[i]} (bye)`); }
        else { lines.push(`  ${cur[i]} vs ${cur[i + 1]}`); next.push(`W(${cur[i]} / ${cur[i + 1]})`); }
      }
      cur = next; round++;
    }
    lines.push('Champion: ' + (cur[0] || ''));
    return lines.join('\n');
  });

  t('b11-wordsearch', 'text', 'fun', 'Word Search Grid Maker', 'Make a letter grid with your words hidden.', [['words', 'Words (comma separated)', 'CODE, TOOLS, HUB, WEB', 'text'], ['size', 'Grid size', 10], ['seed', 'Seed', 11]], (v) => {
    const words = String(v.words || '').toUpperCase().split(/[,\s]+/).filter((w) => w.length > 1 && /^[A-Z]+$/.test(w));
    const n = Math.max(6, Math.min(20, Math.round(num(v.size, 10))));
    if (!words.length) return 'Add words like: CODE, TOOLS';
    let s = Math.abs(Math.round(num(v.seed, 11))) || 1;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const g = Array.from({ length: n }, () => Array(n).fill(''));
    words.forEach((w) => {
      if (w.length > n) return;
      for (let tries = 0; tries < 30; tries++) {
        const r = Math.floor(rnd() * n), c = Math.floor(rnd() * (n - w.length + 1));
        let ok = true;
        for (let i = 0; i < w.length; i++) if (g[r][c + i] && g[r][c + i] !== w[i]) { ok = false; break; }
        if (ok) { for (let i = 0; i < w.length; i++) g[r][c + i] = w[i]; return; }
      }
    });
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    return g.map((row) => row.map((ch) => ch || A[Math.floor(rnd() * 26)]).join(' ')).join('\n') + '\n\nWords: ' + words.join(', ');
  });
})();
