(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, itemsList, numList, randInt, pick, shuffle } = window.B15_HELPERS;
  const add = window.B15_ADD;

  // --- SPORTS CALCULATORS (20) ---
  add({ id: 'b15-at-bats-per-hr', group: 'Sports', cat: 'math', name: 'At Bats per Home Run Calculator', desc: 'Calculate baseball AB/HR ratio.', fields: [{ k: 'ab', l: 'At Bats (AB)', t: 'number', v: '500' }, { k: 'hr', l: 'Home Runs (HR)', t: 'number', v: '32' }], run: (v) => `AB/HR Ratio: ${fmt(safeDiv(num(v.ab), num(v.hr)), 2)} at bats per home run` });

  add({ id: 'b15-bowling-score', group: 'Sports', cat: 'math', name: 'Bowling Score Calculator', desc: 'Score a 10-frame bowling roll list (e.g. X 7 / 9 0 ...).', fields: [{ k: 'rolls', l: 'Rolls (space-separated, X=strike, /=spare)', t: 'text', v: 'X 7 / 9 0 X 0 8 8 / 0 6 X X X 8 1' }], run: (v) => {
    const tokens = String(v.rolls || '').trim().toUpperCase().split(/\s+/).filter(Boolean);
    const pins = [];
    for (const t of tokens) {
      if (t === 'X') pins.push(10);
      else if (t === '/') pins.push(10 - (pins[pins.length - 1] || 0));
      else pins.push(clamp(parseInt(t, 10) || 0, 0, 10));
    }
    let total = 0, i = 0;
    const frames = [];
    for (let f = 1; f <= 10 && i < pins.length; f++) {
      if (pins[i] === 10) { const s = 10 + (pins[i + 1] || 0) + (pins[i + 2] || 0); total += s; frames.push(`F${f}: ${total}`); i += 1; }
      else if ((pins[i] || 0) + (pins[i + 1] || 0) === 10) { const s = 10 + (pins[i + 2] || 0); total += s; frames.push(`F${f}: ${total}`); i += 2; }
      else { const s = (pins[i] || 0) + (pins[i + 1] || 0); total += s; frames.push(`F${f}: ${total}`); i += 2; }
    }
    return `Total Bowling Score: ${total}\n${frames.join(' | ')}`;
  } });

  add({ id: 'b15-dart-checkout', group: 'Sports', cat: 'math', name: 'Dart Checkout Calculator', desc: 'Find a valid 3-dart double-out finish for scores 2–170.', fields: [{ k: 'score', l: 'Remaining Score (2-170)', t: 'number', v: '100' }], run: (v) => {
    const target = Math.floor(num(v.score, 100));
    const bogey = [159, 162, 163, 165, 166, 168, 169];
    if (target < 2 || target > 170 || bogey.includes(target)) return `No 3-dart double-out checkout for ${target}.`;
    const doubles = [];
    for (let i = 1; i <= 20; i++) doubles.push({ l: 'D' + i, v: i * 2 });
    doubles.push({ l: 'BULL', v: 50 });
    const all = [];
    for (let i = 20; i >= 1; i--) all.push({ l: 'T' + i, v: i * 3 });
    all.push({ l: 'BULL', v: 50 });
    for (let i = 20; i >= 1; i--) all.push({ l: 'D' + i, v: i * 2 });
    all.push({ l: 'SBULL', v: 25 });
    for (let i = 20; i >= 1; i--) all.push({ l: 'S' + i, v: i });
    for (const d of doubles) if (d.v === target) return `1-Dart Checkout: ${d.l}`;
    for (const a of all) for (const d of doubles) if (a.v + d.v === target) return `2-Dart Checkout: ${a.l} → ${d.l}`;
    for (const a of all) for (const b of all) for (const d of doubles) if (a.v + b.v + d.v === target) return `3-Dart Checkout: ${a.l} → ${b.l} → ${d.l}`;
    return `No checkout found for ${target}.`;
  } });

  add({ id: 'b15-efg-calculator', group: 'Sports', cat: 'math', name: 'Effective Field Goal Percentage Calculator', desc: 'Basketball eFG% = (FGM + 0.5 × 3PM) / FGA.', fields: [{ k: 'fgm', l: 'FG Made', t: 'number', v: '35' }, { k: 'tpm', l: '3PT Made', t: 'number', v: '12' }, { k: 'fga', l: 'FG Attempted', t: 'number', v: '80' }], run: (v) => `eFG%: ${fmt(safeDiv(num(v.fgm) + 0.5 * num(v.tpm), num(v.fga)) * 100, 2)}%` });

  add({ id: 'b15-fg-percentage', group: 'Sports', cat: 'math', name: 'Field Goal Percentage Calculator', desc: 'Basketball FG% = (FGM / FGA) × 100.', fields: [{ k: 'fgm', l: 'FG Made', t: 'number', v: '38' }, { k: 'fga', l: 'FG Attempted', t: 'number', v: '82' }], run: (v) => `FG%: ${fmt(safeDiv(num(v.fgm), num(v.fga)) * 100, 2)}%` });

  add({ id: 'b15-fip-calculator', group: 'Sports', cat: 'math', name: 'FIP Calculator', desc: 'Baseball Fielding Independent Pitching.', fields: [{ k: 'hr', l: 'HR', t: 'number', v: '15' }, { k: 'bb', l: 'BB', t: 'number', v: '40' }, { k: 'hbp', l: 'HBP', t: 'number', v: '5' }, { k: 'k', l: 'K', t: 'number', v: '180' }, { k: 'ip', l: 'Innings Pitched', t: 'number', v: '175' }, { k: 'c', l: 'FIP Constant', t: 'number', v: '3.1' }], run: (v) => `FIP: ${fmt(safeDiv(13 * num(v.hr) + 3 * (num(v.bb) + num(v.hbp)) - 2 * num(v.k), num(v.ip)) + num(v.c, 3.1), 2)}` });

  add({ id: 'b15-fishing-knot-strength', group: 'Sports', cat: 'math', name: 'Fishing Knot Strength Calculator', desc: 'Estimate effective breaking strength after knot retention %.', fields: [{ k: 'lb', l: 'Line Test (lb)', t: 'number', v: '20' }, { k: 'knot', l: 'Knot Type', t: 'select', v: '95', opts: [{ v: '95', l: 'Palomar (~95%)' }, { v: '90', l: 'Uni (~90%)' }, { v: '85', l: 'Improved Clinch (~85%)' }, { v: '92', l: 'FG Knot (~92%)' }, { v: '75', l: 'Loop (~75%)' }] }], run: (v) => { const eff = num(v.lb) * (num(v.knot) / 100); return `Effective Strength: ${fmt(eff, 2)} lb (${fmt(eff * 0.453592, 2)} kg)\nRetention: ${v.knot}%`; } });

  add({ id: 'b15-obp-calculator', group: 'Sports', cat: 'math', name: 'On Base Percentage Calculator', desc: 'Baseball OBP = (H + BB + HBP) / (AB + BB + HBP + SF).', fields: [{ k: 'h', l: 'Hits', t: 'number', v: '150' }, { k: 'bb', l: 'Walks (BB)', t: 'number', v: '60' }, { k: 'hbp', l: 'HBP', t: 'number', v: '5' }, { k: 'ab', l: 'At Bats', t: 'number', v: '520' }, { k: 'sf', l: 'Sac Flies', t: 'number', v: '4' }], run: (v) => `OBP: ${safeDiv(num(v.h) + num(v.bb) + num(v.hbp), num(v.ab) + num(v.bb) + num(v.hbp) + num(v.sf)).toFixed(3)}` });

  add({ id: 'b15-ops-calculator', group: 'Sports', cat: 'math', name: 'OPS Calculator', desc: 'Baseball OPS = OBP + SLG.', fields: [{ k: 'obp', l: 'OBP (e.g. 0.365)', t: 'number', v: '0.365' }, { k: 'slg', l: 'SLG (e.g. 0.512)', t: 'number', v: '0.512' }], run: (v) => { const ops = num(v.obp) + num(v.slg); return `OPS: ${ops.toFixed(3)} (${ops >= 0.9 ? 'All-Star tier' : ops >= 0.78 ? 'Above Average' : 'Average/Below'})`; } });

  add({ id: 'b15-per-calculator', group: 'Sports', cat: 'math', name: 'PER Calculator (Simplified)', desc: 'Estimate basketball efficiency rating per minute played.', fields: [{ k: 'pts', l: 'PTS', t: 'number', v: '22' }, { k: 'reb', l: 'REB', t: 'number', v: '7' }, { k: 'ast', l: 'AST', t: 'number', v: '6' }, { k: 'stl', l: 'STL', t: 'number', v: '1.5' }, { k: 'blk', l: 'BLK', t: 'number', v: '0.8' }, { k: 'tov', l: 'TOV', t: 'number', v: '2.5' }, { k: 'min', l: 'Minutes', t: 'number', v: '34' }], run: (v) => { const raw = num(v.pts) + num(v.reb) + num(v.ast) + num(v.stl) + num(v.blk) - num(v.tov); return `Game Eff Score: ${fmt(raw, 2)}\nApprox PER-scale (36m norm): ${fmt(safeDiv(raw, num(v.min)) * 22, 1)}`; } });

  add({ id: 'b15-rebound-rate', group: 'Sports', cat: 'math', name: 'Rebound Rate Calculator', desc: 'Estimate player Total Rebound Percentage (TRB%).', fields: [{ k: 'trb', l: 'Player Rebounds', t: 'number', v: '10' }, { k: 'tmp', l: 'Team Minutes', t: 'number', v: '240' }, { k: 'mp', l: 'Player Minutes', t: 'number', v: '32' }, { k: 'teamTrb', l: 'Team Rebounds', t: 'number', v: '44' }, { k: 'oppTrb', l: 'Opp Rebounds', t: 'number', v: '42' }], run: (v) => `TRB%: ${fmt(safeDiv(100 * num(v.trb) * (num(v.tmp) / 5), num(v.mp) * (num(v.teamTrb) + num(v.oppTrb))), 2)}%` });

  add({ id: 'b15-slugging-pct', group: 'Sports', cat: 'math', name: 'Slugging Percentage Calculator', desc: 'Baseball SLG = Total Bases / At Bats.', fields: [{ k: 's1', l: 'Singles', t: 'number', v: '95' }, { k: 's2', l: 'Doubles', t: 'number', v: '32' }, { k: 's3', l: 'Triples', t: 'number', v: '3' }, { k: 'hr', l: 'Home Runs', t: 'number', v: '28' }, { k: 'ab', l: 'At Bats', t: 'number', v: '530' }], run: (v) => { const tb = num(v.s1) + 2 * num(v.s2) + 3 * num(v.s3) + 4 * num(v.hr); return `Total Bases: ${tb}\nSLG: ${safeDiv(tb, num(v.ab)).toFixed(3)}`; } });

  add({ id: 'b15-soccer-xg', group: 'Sports', cat: 'math', name: 'Soccer xG (Expected Goals) Calculator', desc: 'Estimate shot xG from distance, angle, and shot type.', fields: [{ k: 'dist', l: 'Distance to Goal (m)', t: 'number', v: '12' }, { k: 'angle', l: 'Angle (deg, 90=straight)', t: 'number', v: '65' }, { k: 'type', l: 'Shot Type', t: 'select', v: 'foot', opts: [{ v: 'foot', l: 'Open Play Foot' }, { v: 'head', l: 'Header' }, { v: 'pen', l: 'Penalty' }, { v: 'fk', l: 'Free Kick' }] }], run: (v) => {
    if (v.type === 'pen') return 'Penalty xG: ~0.76 – 0.79 (standard benchmark)';
    const base = Math.exp(-0.14 * num(v.dist, 12)) * Math.sin(clamp(num(v.angle, 65), 5, 90) * Math.PI / 180);
    const mult = v.type === 'head' ? 0.55 : v.type === 'fk' ? 0.45 : 1.0;
    const xg = clamp(base * 0.95 * mult, 0.01, 0.92);
    return `Estimated xG: ${xg.toFixed(3)} (${(xg * 100).toFixed(1)}% goal probability)`;
  } });

  add({ id: 'b15-stableford-calc', group: 'Sports', cat: 'math', name: 'Stableford Calculator', desc: 'Golf Stableford hole points from net strokes vs par.', fields: [{ k: 'par', l: 'Hole Par', t: 'number', v: '4' }, { k: 'strokes', l: 'Gross Strokes', t: 'number', v: '5' }, { k: 'hcp', l: 'Handicap Strokes on Hole', t: 'number', v: '1' }], run: (v) => {
    const net = num(v.strokes) - num(v.hcp);
    const diff = net - num(v.par);
    const pts = Math.max(0, 2 - diff);
    return `Net Score: ${net} (vs Par ${v.par})\nStableford Points: ${pts}`;
  } });

  add({ id: 'b15-k-bb-ratio', group: 'Sports', cat: 'math', name: 'Strikeout-to-Walk Ratio Calculator', desc: 'Pitching K/BB ratio.', fields: [{ k: 'k', l: 'Strikeouts (K)', t: 'number', v: '185' }, { k: 'bb', l: 'Walks (BB)', t: 'number', v: '42' }], run: (v) => `K/BB Ratio: ${fmt(safeDiv(num(v.k), num(v.bb)), 2)}` });

  add({ id: 'b15-tennis-score', group: 'Sports', cat: 'math', name: 'Tennis Score Tracker', desc: 'Convert point counts in a game to tennis scoring (0, 15, 30, 40, Deuce, Adv).', fields: [{ k: 'p1', l: 'Player 1 Points', t: 'number', v: '3' }, { k: 'p2', l: 'Player 2 Points', t: 'number', v: '3' }], run: (v) => {
    const a = Math.max(0, Math.floor(num(v.p1))), b = Math.max(0, Math.floor(num(v.p2)));
    const labels = ['0', '15', '30', '40'];
    if (a >= 3 && b >= 3) {
      if (a === b) return 'Score: DEUCE';
      if (a - b === 1) return 'Score: Advantage Player 1';
      if (b - a === 1) return 'Score: Advantage Player 2';
      return a > b ? 'GAME Player 1' : 'GAME Player 2';
    }
    if (a >= 4) return 'GAME Player 1';
    if (b >= 4) return 'GAME Player 2';
    return `Score: ${labels[a]} – ${labels[b]}`;
  } });

  add({ id: 'b15-total-bases', group: 'Sports', cat: 'math', name: 'Total Bases Calculator', desc: 'Calculate total bases = 1B + 2×2B + 3×3B + 4×HR.', fields: [{ k: 's1', l: '1B', t: 'number', v: '80' }, { k: 's2', l: '2B', t: 'number', v: '25' }, { k: 's3', l: '3B', t: 'number', v: '4' }, { k: 'hr', l: 'HR', t: 'number', v: '20' }], run: (v) => `Total Bases: ${num(v.s1) + 2 * num(v.s2) + 3 * num(v.s3) + 4 * num(v.hr)}` });

  add({ id: 'b15-usage-rate', group: 'Sports', cat: 'math', name: 'Usage Rate Calculator', desc: 'Basketball USG% = 100 × ((FGA + 0.44×FTA + TOV) × (TmMP/5)) / (MP × (TmFGA + 0.44×TmFTA + TmTOV)).', fields: [{ k: 'fga', l: 'Player FGA', t: 'number', v: '18' }, { k: 'fta', l: 'Player FTA', t: 'number', v: '6' }, { k: 'tov', l: 'Player TOV', t: 'number', v: '3' }, { k: 'mp', l: 'Player MP', t: 'number', v: '34' }, { k: 'tfga', l: 'Team FGA', t: 'number', v: '86' }, { k: 'tfta', l: 'Team FTA', t: 'number', v: '22' }, { k: 'ttov', l: 'Team TOV', t: 'number', v: '13' }, { k: 'tmp', l: 'Team MP', t: 'number', v: '240' }], run: (v) => {
    const numPart = (num(v.fga) + 0.44 * num(v.fta) + num(v.tov)) * (num(v.tmp) / 5);
    const denPart = num(v.mp) * (num(v.tfga) + 0.44 * num(v.tfta) + num(v.ttov));
    return `Usage Rate (USG%): ${fmt(safeDiv(100 * numPart, denPart), 2)}%`;
  } });

  add({ id: 'b15-war-calculator', group: 'Sports', cat: 'math', name: 'WAR Calculator (Estimated)', desc: 'Simple baseball Wins Above Replacement estimate from runs above replacement.', fields: [{ k: 'bat', l: 'Batting Runs', t: 'number', v: '25' }, { k: 'bas', l: 'Base Running Runs', t: 'number', v: '3' }, { k: 'fld', l: 'Fielding Runs', t: 'number', v: '5' }, { k: 'pos', l: 'Positional Adj', t: 'number', v: '2' }, { k: 'rep', l: 'Replacement Runs', t: 'number', v: '20' }], run: (v) => `Estimated WAR: ${fmt((num(v.bat) + num(v.bas) + num(v.fld) + num(v.pos) + num(v.rep)) / 10, 2)} wins` });

  add({ id: 'b15-whip-calculator', group: 'Sports', cat: 'math', name: 'WHIP Calculator', desc: 'Baseball Walks plus Hits per Inning Pitched.', fields: [{ k: 'bb', l: 'Walks (BB)', t: 'number', v: '38' }, { k: 'h', l: 'Hits (H)', t: 'number', v: '125' }, { k: 'ip', l: 'Innings Pitched', t: 'number', v: '165' }], run: (v) => `WHIP: ${fmt(safeDiv(num(v.bb) + num(v.h), num(v.ip)), 3)}` });

  // --- RANDOMNESS GENERATORS (49) ---
  const quickRand = (id, name, desc, fn) => add({ id, group: 'Randomness', cat: 'text', name, desc, fields: [{ k: 'n', l: 'Count', t: 'number', v: '1' }], run: (v) => { const c = clamp(Math.floor(num(v.n, 1)), 1, 25); return Array.from({ length: c }, () => fn()).join('\n'); } });

  quickRand('b15-arrow-spinner', 'Arrow Spinner', 'Spin a random compass direction and angle (0–359°).', () => { const a = randInt(0, 359); const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; return `Angle: ${a}° (${dirs[Math.round(a / 45) % 8]})`; });

  add({ id: 'b15-gaussian-dist-gen', group: 'Randomness', cat: 'math', name: 'Gaussian Distribution Generator', desc: 'Sample normal (Box-Muller) random numbers with custom mean & SD.', fields: [{ k: 'mean', l: 'Mean (μ)', t: 'number', v: '0' }, { k: 'sd', l: 'Std Dev (σ)', t: 'number', v: '1' }, { k: 'n', l: 'Samples', t: 'number', v: '10' }], run: (v) => {
    const m = num(v.mean, 0), s = num(v.sd, 1), c = clamp(Math.floor(num(v.n, 10)), 1, 100);
    const out = [];
    for (let i = 0; i < c; i++) {
      const u1 = Math.max(1e-12, Math.random()), u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      out.push((m + z * s).toFixed(4));
    }
    return out.join(', ');
  } });

  add({ id: 'b15-list-randomizer', group: 'Randomness', cat: 'text', name: 'List Randomizer', desc: 'Shuffle any list of items randomly.', fields: [{ k: 'items', l: 'Items (one per line)', t: 'textarea', v: 'Alpha\nBeta\nGamma\nDelta\nEpsilon' }], run: (v) => shuffle(itemsList(v.items)).join('\n') });

  add({ id: 'b15-lottery-number-gen', group: 'Randomness', cat: 'text', name: 'Lottery Number Generator', desc: 'Draw unique sorted lottery numbers.', fields: [{ k: 'count', l: 'Numbers to pick', t: 'number', v: '6' }, { k: 'max', l: 'Max number', t: 'number', v: '49' }], run: (v) => {
    const mx = clamp(Math.floor(num(v.max, 49)), 2, 1000);
    const cnt = clamp(Math.floor(num(v.count, 6)), 1, mx);
    const pool = Array.from({ length: mx }, (_, i) => i + 1);
    return 'Lucky Numbers: ' + shuffle(pool).slice(0, cnt).sort((a, b) => a - b).join('  ');
  } });

  quickRand('b15-magic-8-ball', 'Magic 8-Ball', 'Ask a yes/no question and get a classic Magic 8-Ball reply.', () => pick(['It is certain.', 'Without a doubt.', 'Yes definitely.', 'Outlook good.', 'Signs point to yes.', 'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.', 'My reply is no.', 'Very doubtful.']));

  add({ id: 'b15-name-randomizer', group: 'Randomness', cat: 'text', name: 'Name Randomizer', desc: 'Pick a random name from your list.', fields: [{ k: 'names', l: 'Names (one per line or comma)', t: 'textarea', v: 'Aarav\nDiya\nKabir\nMeera\nRohan' }], run: (v) => { const arr = itemsList(v.names); return arr.length ? 'Winner: ' + pick(arr) : 'Add at least one name.'; } });

  add({ id: 'b15-number-randomizer', group: 'Randomness', cat: 'math', name: 'Number Randomizer', desc: 'Generate random numbers within a min/max range.', fields: [{ k: 'lo', l: 'Min', t: 'number', v: '1' }, { k: 'hi', l: 'Max', t: 'number', v: '100' }, { k: 'n', l: 'Count', t: 'number', v: '5' }], run: (v) => Array.from({ length: clamp(Math.floor(num(v.n, 5)), 1, 100) }, () => randInt(Math.floor(num(v.lo, 1)), Math.floor(num(v.hi, 100)))).join(', ') });

  quickRand('b15-rand-activity', 'Random Activity Generator', 'Beat boredom with a quick random activity.', () => pick(['Take a 15-minute walk without your phone', 'Sketch something on your desk in 5 minutes', 'Learn 3 new keyboard shortcuts', 'Clean one drawer or desktop folder', 'Cook a quick 2-ingredient snack', 'Call a friend you have not spoken to this month', 'Write down 5 app ideas']));
  quickRand('b15-rand-animal', 'Random Animal Generator', 'Pick a random animal from around the world.', () => pick(['Snow Leopard', 'Axolotl', 'Red Panda', 'Octopus', 'Narwhal', 'Fennec Fox', 'Pangolin', 'Peregrine Falcon', 'Quokka', 'Capybara', 'Manta Ray', 'Honey Badger']));
  quickRand('b15-rand-verse', 'Random Wisdom / Verse Generator', 'Generate an inspiring classic proverb or reflection.', () => pick(['Start small, stay consistent, finish strong.', 'A calm mind solves harder problems.', 'Every expert started as a curious beginner.', 'Discipline beats motivation on slow days.', 'Listen twice as much as you speak.']));
  quickRand('b15-rand-birthday', 'Random Birthday Generator', 'Generate a random calendar birthday.', () => { const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return `${pick(m)} ${randInt(1, 28)}, ${randInt(1965, 2008)}`; });
  quickRand('b15-rand-pet-name', 'Random Cat/Dog Name Generator', 'Pick a fun pet name.', () => pick(['Milo', 'Luna', 'Kulfi', 'Biscuit', 'Nova', 'Zorro', 'Chai', 'Shadow', 'Pebble', 'Oreo', 'Simba', 'Mochi']));
  quickRand('b15-rand-chess-opening', 'Random Chess Opening Generator', 'Pick a chess opening to practice next.', () => pick(['Sicilian Defense (1.e4 c5)', 'Italian Game (1.e4 e5 2.Nf3 Nc6 3.Bc4)', 'Queen’s Gambit (1.d4 d5 2.c4)', 'French Defense (1.e4 e6)', 'Caro-Kann Defense (1.e4 c6)', 'Ruy Lopez (1.e4 e5 2.Nf3 Nc6 3.Bb5)', 'King’s Indian Defense (1.d4 Nf6 2.c4 g6)']));
  quickRand('b15-rand-chord', 'Random Chord Generator', 'Generate a random musical chord for practice.', () => `${pick(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'])}${pick(['maj', 'min', '7', 'maj7', 'min7', 'sus2', 'sus4', 'dim', 'add9'])}`);
  quickRand('b15-rand-cocktail', 'Random Cocktail Recipe Generator', 'Pick a classic mocktail/drink idea.', () => pick(['Virgin Mojito: mint, lime, sugar, soda water', 'Sunrise Spritz: orange juice, grenadine, sparkling water', 'Ginger Mule: ginger beer, lime, mint', 'Berry Smash: muddled berries, lemon, tonic', 'Cucumber Cooler: cucumber, mint, lime, club soda']));
  quickRand('b15-rand-coord', 'Random Coordinate Generator', 'Generate a random latitude/longitude pair.', () => `${(Math.random() * 180 - 90).toFixed(5)}, ${(Math.random() * 360 - 180).toFixed(5)}`);
  quickRand('b15-rand-country', 'Random Country Generator', 'Pick a random country.', () => pick(['India', 'Japan', 'Norway', 'Brazil', 'Iceland', 'New Zealand', 'Vietnam', 'Morocco', 'Portugal', 'Canada', 'South Korea', 'Mexico', 'Egypt', 'Australia', 'Thailand']));
  quickRand('b15-rand-debate', 'Random Debate Topic Generator', 'Pick a thought-provoking debate prompt.', () => pick(['Should homework be replaced by project labs?', 'Is remote work better than office work long term?', 'Should social media require age verification?', 'Are electric cars truly greener end-to-end?', 'Should schools teach personal finance before calculus?']));
  quickRand('b15-rand-emoji', 'Random Emoji Generator', 'Generate a random fun emoji.', () => pick(['🔥', '⚡', '🚀', '🎯', '🧠', '🌊', '🎧', '✨', '🛠️', '🌈', '🪐', '🎮', '🍀', '💎', '🤖']));
  quickRand('b15-rand-excuse', 'Random Excuse Generator', 'Generate a lighthearted excuse.', () => pick(['My Wi-Fi took an unscheduled coffee break.', 'Windows decided to update right then.', 'Got stuck rescuing a runaway tab.', 'My alarm clock was silently judging me.']));

  add({ id: 'b15-rand-group', group: 'Randomness', cat: 'text', name: 'Random Group Generator', desc: 'Split names evenly into N random teams.', fields: [{ k: 'names', l: 'Names (one per line)', t: 'textarea', v: 'Aarav\nDiya\nKabir\nMeera\nRohan\nSara\nVikram\nAnanya' }, { k: 'groups', l: 'Number of Groups', t: 'number', v: '2' }], run: (v) => {
    const arr = shuffle(itemsList(v.names));
    const g = clamp(Math.floor(num(v.groups, 2)), 1, Math.max(1, arr.length));
    const buckets = Array.from({ length: g }, () => []);
    arr.forEach((n, i) => buckets[i % g].push(n));
    return buckets.map((b, i) => `Team ${i + 1}: ${b.join(', ')}`).join('\n');
  } });

  quickRand('b15-rand-haiku', 'Random Haiku Generator', 'Generate a 5-7-5 nature haiku.', () => pick(['Cold rain taps the glass\nNeon puddles hum below\nMidnight starts to breathe', 'Silent amber leaves\nDrift across the quiet pond\nAutumn stays awhile', 'Soft clouds cross the moon\nSilver wind bends tallest pines\nNight keeps every dream']));

  quickRand('b15-rand-imei', 'Random IMEI Generator (Test)', 'Generate a Luhn-valid synthetic 15-digit test IMEI (not tied to any device).', () => {
    const digits = Array.from({ length: 14 }, () => randInt(0, 9));
    let sum = 0;
    for (let i = 0; i < 14; i++) { let d = digits[i]; if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; } sum += d; }
    digits.push((10 - (sum % 10)) % 10);
    return digits.join('');
  });

  add({ id: 'b15-rand-integer', group: 'Randomness', cat: 'math', name: 'Random Integer Generator', desc: 'Pick random integers in [min, max].', fields: [{ k: 'lo', l: 'Min', t: 'number', v: '0' }, { k: 'hi', l: 'Max', t: 'number', v: '1000' }, { k: 'n', l: 'Count', t: 'number', v: '10' }], run: (v) => Array.from({ length: clamp(Math.floor(num(v.n, 10)), 1, 100) }, () => randInt(Math.floor(num(v.lo, 0)), Math.floor(num(v.hi, 1000)))).join(', ') });

  add({ id: 'b15-rand-json', group: 'Randomness', cat: 'dev', name: 'Random JSON Generator', desc: 'Generate mock JSON user/product records for testing.', fields: [{ k: 'n', l: 'Records', t: 'number', v: '3' }], run: (v) => {
    const names = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sara'];
    const c = clamp(Math.floor(num(v.n, 3)), 1, 20);
    const out = Array.from({ length: c }, (_, i) => ({ id: i + 1, name: pick(names), score: randInt(40, 100), active: Math.random() > 0.3 }));
    return JSON.stringify(out, null, 2);
  } });

  quickRand('b15-rand-loadout', 'Random Loadout Generator', 'Generate a fun game loadout combo.', () => `Primary: ${pick(['Assault Rifle', 'SMG', 'Bow', 'DMR', 'Shotgun'])} | Secondary: ${pick(['Sidearm', 'Grapple', 'Shield'])} | Perk: ${pick(['Stealth', 'Speed Boost', 'Quick Reload', 'Scout'])}`);
  quickRand('b15-rand-meal', 'Random Meal Generator', 'Pick a quick meal idea.', () => pick(['Paneer Tikka Wrap', 'Masala Dosa', 'Veg Fried Rice', 'Dal Tadka & Jeera Rice', 'Pasta Arrabbiata', 'Chole Bhature', 'Poha with Peanuts', 'Grilled Cheese & Tomato Soup']));
  quickRand('b15-rand-nanoid', 'Random NanoID Generator', 'Generate a 21-char URL-safe NanoID string.', () => { const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; return Array.from({ length: 21 }, () => alpha[randInt(0, alpha.length - 1)]).join(''); });
  quickRand('b15-rand-object', 'Random Object Generator', 'Pick a random everyday object.', () => pick(['Compass', 'Hourglass', 'Mechanical Keyboard', 'Origami Crane', 'Headphones', 'Water Bottle', 'Sunglasses', 'Notebook', 'Keychain']));
  quickRand('b15-rand-paragraph', 'Random Paragraph Generator', 'Generate a clean placeholder paragraph.', () => 'Modern web tools run fast, private, and completely inside your browser. Zero uploads mean your files stay on your device while delivering instant results across calculators, converters, and generators.');
  quickRand('b15-rand-poker-hand', 'Random Poker Hand Generator', 'Deal a random 5-card poker hand.', () => { const s = ['♠', '♥', '♦', '♣'], r = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']; const deck = []; s.forEach((x) => r.forEach((y) => deck.push(y + x))); return shuffle(deck).slice(0, 5).join('  '); });
  quickRand('b15-rand-question', 'Random Question Generator', 'Generate an icebreaker question.', () => pick(['What skill would you learn overnight if you could?', 'Which city would you live in for a year?', 'What is a movie you can rewatch anytime?', 'What small habit improved your week the most?']));
  quickRand('b15-rand-rpg-char', 'Random RPG Character Generator', 'Roll a fantasy RPG character sheet.', () => `Class: ${pick(['Mage', 'Ranger', 'Paladin', 'Rogue', 'Artificer'])} | Race: ${pick(['Human', 'Elf', 'Dwarf', 'Orc'])} | STR ${randInt(8, 18)} DEX ${randInt(8, 18)} INT ${randInt(8, 18)}`);
  quickRand('b15-rand-sentence', 'Random Sentence Generator', 'Generate a simple creative sentence.', () => `${pick(['A curious fox', 'The old clock', 'A quiet coder', 'The bright comet'])} ${pick(['crossed', 'discovered', 'rebuilt', 'followed'])} ${pick(['the misty ridge', 'a hidden archive', 'the midnight signal', 'a glowing lantern'])}.`);
  quickRand('b15-rand-sound-freq', 'Random Sound Frequency Generator', 'Pick a random audible frequency (20–20,000 Hz).', () => `${randInt(110, 4000)} Hz`);
  quickRand('b15-rand-superpower', 'Random Superpower Generator', 'Pick a fun superpower.', () => pick(['Time pause for 10 seconds', 'Instant language fluency', 'Gravity flip on command', 'Photographic memory', 'Weather whisperer', 'Perfect musical ear']));
  quickRand('b15-rand-time', 'Random Time Generator', 'Generate a random 24-hour clock time.', () => `${String(randInt(0, 23)).padStart(2, '0')}:${String(randInt(0, 59)).padStart(2, '0')}`);
  quickRand('b15-rand-us-state', 'Random US State Generator', 'Pick a random US state.', () => pick(['California', 'Texas', 'New York', 'Florida', 'Washington', 'Colorado', 'Oregon', 'Illinois', 'Massachusetts', 'Arizona', 'Nevada', 'Virginia', 'Georgia', 'Ohio']));
  quickRand('b15-rand-user-agent', 'Random User-Agent Generator', 'Generate a realistic browser User-Agent string.', () => pick(['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0']));
  quickRand('b15-rand-persona', 'Random User Persona Generator', 'Generate a synthetic UX user persona.', () => `Name: ${pick(['Ananya', 'Dev', 'Maya', 'Zayn'])} | Age: ${randInt(19, 45)} | Goal: ${pick(['Save time on daily tasks', 'Compare prices quickly', 'Learn coding faster'])} | Device: ${pick(['Android 5G', 'Windows Laptop', 'MacBook Air'])}`);
  quickRand('b15-rand-word', 'Random Word Generator', 'Generate a random English word.', () => pick(['horizon', 'lantern', 'cascade', 'prism', 'cipher', 'cobalt', 'breeze', 'matrix', 'ember', 'velvet', 'pulse', 'atlas']));
  quickRand('b15-rand-writing-prompt', 'Random Writing Prompt Generator', 'Get a short story starter.', () => pick(['Your phone receives a message from tomorrow with only three words.', 'A hidden door behind your bookshelf opens to an empty railway station.', 'Every clock in the city stops at 03:14 except yours.']));

  add({ id: 'b15-randomize-lines', group: 'Randomness', cat: 'text', name: 'Randomize Lines', desc: 'Shuffle multi-line text randomly.', fields: [{ k: 'txt', l: 'Lines', t: 'textarea', v: 'Line 1\nLine 2\nLine 3\nLine 4' }], run: (v) => shuffle(String(v.txt || '').split('\n').filter(Boolean)).join('\n') });

  add({ id: 'b15-randomize-numbers', group: 'Randomness', cat: 'math', name: 'Randomize Numbers', desc: 'Shuffle a list of numbers randomly.', fields: [{ k: 'nums', l: 'Numbers (comma/line)', t: 'textarea', v: '1, 2, 3, 4, 5, 6, 7, 8' }], run: (v) => shuffle(numList(v.nums)).join(', ') });

  quickRand('b15-rps-gen', 'Rock Paper Scissors Generator', 'Throw a random Rock, Paper, or Scissors move.', () => pick(['Rock 🪨', 'Paper 📄', 'Scissors ✂️']));

  add({ id: 'b15-round-robin', group: 'Randomness', cat: 'math', name: 'Round Robin Schedule Generator', desc: 'Generate a balanced round-robin tournament schedule.', fields: [{ k: 'teams', l: 'Teams (one per line)', t: 'textarea', v: 'Team A\nTeam B\nTeam C\nTeam D' }], run: (v) => {
    const t = itemsList(v.teams);
    if (t.length < 2) return 'Enter at least 2 teams.';
    if (t.length % 2 === 1) t.push('BYE');
    const rounds = [];
    const n = t.length;
    const arr = t.slice();
    for (let r = 0; r < n - 1; r++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) pairs.push(`${arr[i]} vs ${arr[n - 1 - i]}`);
      rounds.push(`Round ${r + 1}: ${pairs.join(' | ')}`);
      arr.splice(1, 0, arr.pop());
    }
    return rounds.join('\n');
  } });

  quickRand('b15-what-to-eat', 'What Should I Eat?', 'Quick random food decision maker.', () => pick(['Pizza', 'Tacos', 'Ramen', 'Biryani', 'Burger & Fries', 'Pasta', 'Sandwich', 'Momos', 'Dosa']));
  quickRand('b15-where-to-eat', 'Where Should I Eat?', 'Pick a spot category when you cannot decide.', () => pick(['Local street food spot', 'Cozy cafe near you', 'South Indian tiffin center', 'Family dhaba / diner', 'Asian noodle bar', 'Rooftop bakery']));
})();
