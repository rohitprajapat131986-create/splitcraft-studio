(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ------------------------------------------------------------------
     local formatting + layout helpers (original, dependency free)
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
  const grp = (x) => {
    const n = Math.round(Number(x));
    if (!Number.isFinite(n)) return '0';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  const money = (x, sym = '₹') => {
    const n = Number(x);
    if (!Number.isFinite(n)) return sym + '0.00';
    const neg = n < 0;
    const parts = Math.abs(n).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + sym + parts.join('.');
  };
  const pct = (x, d = 1) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const row = (cells, widths) => cells.map((c, i) => {
    const w = Math.abs(Number(widths[i]) || 10);
    const s = String(c == null ? '' : c);
    return widths[i] < 0 ? s.padEnd(w).slice(0, w) : s.padStart(w);
  }).join(' ').replace(/\s+$/, '');
  const head = (t) => {
    const s = String(t);
    return s + '\n' + '='.repeat(Math.max(10, Math.min(s.length, 58)));
  };
  const sub = (t) => {
    const s = String(t);
    return s + '\n' + '-'.repeat(Math.max(8, Math.min(s.length, 58)));
  };
  const kv = (k, val, w = 30) => {
    const lab = String(k);
    return (lab.length >= w ? lab + ' ' : lab.padEnd(w)) + String(val);
  };
  const bar = (frac, width = 20) => {
    const f = clamp(Number(frac) || 0, 0, 1);
    const n = Math.round(f * width);
    return '[' + '#'.repeat(n) + '.'.repeat(Math.max(0, width - n)) + '] ' + nf(f * 100, 1) + '%';
  };
  const clean = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n');
  const F = (k, l, v) => ({ k: k, l: l, t: 'number', v: String(v) });
  const X = (k, l, v) => ({ k: k, l: l, t: 'text', v: String(v) });
  const TA = (k, l, v) => ({ k: k, l: l, t: 'textarea', v: String(v) });
  const SEL = (k, l, opts, v) => ({ k: k, l: l, t: 'select', v: String(v), opts: opts, o: opts });
  const block = (s, pre = '  ') => String(s).split('\n').map((x) => pre + x).join('\n');
  const oneLine = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

  const rng = (seed) => {
    let a = (Number(seed) || 1) >>> 0;
    if (a === 0) a = 0x9e3779b9;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const pick = (arr, rand) => arr[Math.floor(rand() * arr.length) % arr.length];
  const shuffle = (arr, rand) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1)) % (i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  const uniqTake = (arr, n, rand) => {
    const out = [];
    const pool = shuffle(arr, rand);
    for (let i = 0; i < pool.length && out.length < n; i++) out.push(pool[i]);
    let k = 0;
    while (out.length < n && arr.length) { out.push(arr[k % arr.length]); k++; }
    return out;
  };

  /* ==================================================================
     ELECTRONICS TOOLS
     ================================================================== */

  const COND_AREA = {
    '14': 0.0097, '12': 0.0133, '10': 0.0211, '8': 0.0366, '6': 0.0507, '4': 0.0824,
    '3': 0.0973, '2': 0.1158, '1': 0.1562, '1/0': 0.1855, '2/0': 0.2223,
    '3/0': 0.2679, '4/0': 0.3237
  };
  const COND_FACTOR = { THHN: 1, THWN: 1, 'THWN-2': 1, XHHW: 1.18, 'XHHW-2': 1.22, THW: 1.35, USE: 1.4, SE: 1.55 };
  const CONDUIT_AREA = {
    EMT: { '1/2': 0.304, '3/4': 0.533, '1': 0.864, '1-1/4': 1.496, '1-1/2': 2.036, '2': 3.356, '2-1/2': 5.858, '3': 8.846, '3-1/2': 11.545, '4': 14.753 },
    'PVC 40': { '1/2': 0.285, '3/4': 0.495, '1': 0.832, '1-1/4': 1.442, '1-1/2': 1.99, '2': 3.291, '2-1/2': 5.805, '3': 8.712, '3-1/2': 11.345, '4': 14.4 },
    'PVC 80': { '1/2': 0.217, '3/4': 0.409, '1': 0.698, '1-1/4': 1.243, '1-1/2': 1.764, '2': 2.907, '2-1/2': 5.153, '3': 7.829, '3-1/2': 10.43, '4': 13.01 },
    RMC: { '1/2': 0.314, '3/4': 0.549, '1': 0.887, '1-1/4': 1.526, '1-1/2': 2.071, '2': 3.408, '2-1/2': 5.936, '3': 8.947, '3-1/2': 11.671, '4': 14.907 }
  };
  const SIZES = ['1/2', '3/4', '1', '1-1/4', '1-1/2', '2', '2-1/2', '3', '3-1/2', '4'];
  const sizeOpts = SIZES.map((s) => ({ v: s, l: s + ' inch' }));

  add({
    id: 'conduit-fill-calculator',
    name: 'Conduit Fill Calculator',
    group: 'Electronics Tools',
    desc: 'Totals conductor cross-sections against NEC Chapter 9 conduit areas and reports fill percentage and minimum trade size.',
    fields: [
      SEL('cdt', 'Conduit type', [{ v: 'EMT', l: 'EMT (steel)' }, { v: 'PVC 40', l: 'PVC Schedule 40' }, { v: 'PVC 80', l: 'PVC Schedule 80' }, { v: 'RMC', l: 'Rigid metal' }], 'EMT'),
      SEL('size', 'Conduit trade size', sizeOpts, '3/4'),
      TA('cond', 'Conductors (size, insulation, count)', '12 THHN x3\n10 THHN x2')
    ],
    run(v) {
      const type = String(v.cdt || 'EMT');
      const size = String(v.size || '3/4');
      const tbl = CONDUIT_AREA[type] || CONDUIT_AREA.EMT;
      const cArea = Number(tbl[size]);
      const out = [head('CONDUIT FILL — ' + type + ', ' + size + ' inch')];
      if (!cArea) return out.concat(['Unknown conduit size. Pick a trade size from the list.']).join('\n');
      let total = 0;
      let count = 0;
      const rows = [];
      const bad = [];
      linesList(v.cond).forEach((line) => {
        const s = line.trim();
        if (!s) return;
        const m = s.match(/^(?:awg\s*)?(1\/0|2\/0|3\/0|4\/0|\d{1,2})\s*(?:awg)?[\s,:;x*\/-]*(thhn|thwn-2|thwn|thw|xhhw-2|xhhw|use|se)?[\s,:;x*]*(\d{1,3})?\s*$/i);
        if (!m) { bad.push(s); return; }
        const gauge = m[1];
        const ins = (m[2] || 'THHN').toUpperCase();
        const qty = m[3] ? parseInt(m[3], 10) : 1;
        const base = COND_AREA[gauge];
        if (!base || !qty) { bad.push(s); return; }
        const f = COND_FACTOR[ins] || 1.25;
        const each = base * f;
        const lineTotal = each * qty;
        total += lineTotal;
        count += qty;
        rows.push(row([gauge + ' AWG', ins, String(qty), nf(each, 4), nf(lineTotal, 4)], [-8, -8, 5, 10, 10]));
      });
      out.push('Conduit internal area : ' + nf(cArea, 3) + ' sq in');
      out.push('Conductors counted    : ' + count);
      if (!count) {
        out.push('', 'No usable conductor lines found. Use e.g. "12 THHN x3".');
        return out.join('\n');
      }
      const limitFrac = count === 1 ? 0.53 : count === 2 ? 0.31 : 0.4;
      const allowed = cArea * limitFrac;
      const fill = total / cArea;
      out.push('Total conductor area  : ' + nf(total, 4) + ' sq in');
      out.push('NEC fill limit        : ' + nf(limitFrac * 100, 0) + '% = ' + nf(allowed, 4) + ' sq in');
      out.push('Fill used             : ' + bar(fill));
      out.push('');
      out.push(sub('Conductor breakdown'));
      out.push(row(['Size', 'Insul', 'Qty', 'Each', 'Subtotal'], [-8, -8, 5, 10, 10]));
      out.push(rows.join('\n'));
      out.push('');
      out.push(fill <= limitFrac
        ? 'VERDICT: legal fill — ' + nf((limitFrac - fill) * 100, 1) + ' percentage points of headroom left.'
        : 'VERDICT: overfilled by ' + nf((fill - limitFrac) * 100, 1) + ' points. Use a larger raceway.');
      let minSize = '';
      for (let i = 0; i < SIZES.length; i++) {
        const a = Number(tbl[SIZES[i]]);
        if (a && total <= a * limitFrac) { minSize = SIZES[i]; break; }
      }
      out.push('Smallest ' + type + ' that fits: ' + (minSize ? minSize + ' inch (fill ' + nf((total / tbl[minSize]) * 100, 1) + '%)' : 'none in this table — split into two runs'));
      if (bad.length) out.push('', 'Ignored lines: ' + bad.join(' | '));
      out.push('', 'Reference: NEC Chapter 9 Table 1 fill limits (53% / 31% / 40%) with Table 4 raceway areas and Table 5 conductor areas.');
      return out.join('\n');
    }
  });

  add({
    id: 'decibel-db-calculator',
    name: 'Decibel (dB) Calculator',
    group: 'Electronics Tools',
    desc: 'Converts between power or voltage ratios and decibels, plus dBm/dBW power levels into watts and microvolts.',
    fields: [
      SEL('mode', 'Conversion', [
        { v: 'p2db', l: 'Power ratio -> dB' },
        { v: 'db2p', l: 'dB -> power ratio' },
        { v: 'v2db', l: 'Voltage ratio -> dB' },
        { v: 'db2v', l: 'dB -> voltage ratio' },
        { v: 'dbm', l: 'dBm -> power / volts' },
        { v: 'dbw', l: 'Watts -> dBW / dBm' }
      ], 'p2db'),
      F('a', 'Value 1 (P1, ratio, dB, dBm or watts)', 2),
      F('b', 'Value 2 (P2 or V2)', 1),
      F('z', 'System impedance (ohm)', 50)
    ],
    run(v) {
      const mode = String(v.mode || 'p2db');
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const z = num(v.z, 50) > 0 ? num(v.z, 50) : 50;
      const out = [head('DECIBEL CONVERSION — ' + mode.toUpperCase())];
      const guard = (ok, msg) => { if (!ok) out.push(msg); return ok; };
      if (mode === 'p2db') {
        if (!guard(a > 0 && b > 0, 'Both power values must be greater than zero.')) return out.join('\n');
        const db = 10 * Math.log10(b / a);
        out.push(kv('P1', nf(a, 4) + ' W'));
        out.push(kv('P2', nf(b, 4) + ' W'));
        out.push(kv('Power ratio P2/P1', nf(b / a, 6)));
        out.push(kv('Gain', nf(db, 3) + ' dB'));
        out.push('', sub('Equivalent figures'));
        out.push(kv('Voltage ratio for same power', nf(Math.sqrt(b / a), 5) + ' (20log = ' + nf(db, 3) + ' dB)'));
        out.push(kv('In 3 dB steps', nf(db / 3.0103, 2) + ' steps of doubling or halving'));
      } else if (mode === 'db2p') {
        if (!guard(Number.isFinite(a), 'Enter a numeric dB value.')) return out.join('\n');
        const ratio = Math.pow(10, a / 10);
        out.push(kv('Decibels', nf(a, 3) + ' dB'));
        out.push(kv('Power ratio', nf(ratio, 6) + ' : 1'));
        out.push(kv('Percentage change', nf((ratio - 1) * 100, 2) + ' %'));
        out.push(kv('Voltage ratio', nf(Math.sqrt(ratio), 6) + ' : 1'));
        out.push('', 'Rule of thumb: +3 dB = 2x power, +10 dB = 10x power, -3 dB = half power.');
      } else if (mode === 'v2db') {
        if (!guard(a > 0 && b > 0, 'Both voltage values must be greater than zero.')) return out.join('\n');
        const db = 20 * Math.log10(b / a);
        out.push(kv('V1', nf(a, 4) + ' V'));
        out.push(kv('V2', nf(b, 4) + ' V'));
        out.push(kv('Voltage ratio', nf(b / a, 6)));
        out.push(kv('Gain', nf(db, 3) + ' dB'));
        out.push(kv('Power ratio (same Z)', nf((b / a) * (b / a), 5)));
        out.push(kv('Power change', nf(20 * Math.log10(b / a), 3) + ' dB = same in dB'));
      } else if (mode === 'db2v') {
        const ratio = Math.pow(10, a / 20);
        out.push(kv('Decibels', nf(a, 3) + ' dB'));
        out.push(kv('Voltage ratio', nf(ratio, 6) + ' : 1'));
        out.push(kv('Power ratio', nf(ratio * ratio, 6) + ' : 1'));
        out.push(kv('Percent voltage change', nf((ratio - 1) * 100, 2) + ' %'));
      } else if (mode === 'dbm') {
        const mw = Math.pow(10, a / 10);
        const vrms = Math.sqrt(mw / 1000 * z);
        out.push(kv('Level', nf(a, 3) + ' dBm'));
        out.push(kv('Power', nf(mw, 4) + ' mW = ' + nf(mw / 1000, 6) + ' W'));
        out.push(kv('Equivalent', nf(a - 30, 3) + ' dBW'));
        out.push(kv('RMS volts into ' + nf(z, 0) + ' ohm', vrms < 0.001 ? nf(vrms * 1e6, 1) + ' uV' : nf(vrms, 4) + ' V'));
        const fmtV = (x) => (x < 0.001 ? nf(x * 1e6, 1) + ' uV' : nf(x, 4) + ' V');
        out.push(kv('Peak volts', fmtV(vrms * Math.SQRT2)));
        out.push(kv('Peak-to-peak', fmtV(vrms * 2 * Math.SQRT2)));
        out.push('', 'Handy: 0 dBm = 1 mW, 30 dBm = 1 W, -73 dBm = 50 uV into 50 ohm (S9 reference).');
      } else {
        const w = a;
        if (!guard(w > 0, 'Enter a power in watts greater than zero.')) return out.join('\n');
        const dbw = 10 * Math.log10(w);
        out.push(kv('Power', nf(w, 6) + ' W'));
        out.push(kv('Level', nf(dbw, 3) + ' dBW'));
        out.push(kv('Same level', nf(dbw + 30, 3) + ' dBm'));
        out.push(kv('Milliwatts', nf(w * 1000, 4) + ' mW'));
      }
      out.push('', sub('Reference ladder'));
      out.push(row(['dB', 'Power', 'Voltage'], [6, 10, 10]));
      [-20, -10, -6, -3, 0, 3, 6, 10, 20].forEach((d) => {
        out.push(row([nf(d, 0), nf(Math.pow(10, d / 10), 4) + 'x', nf(Math.pow(10, d / 20), 4) + 'x'], [6, 10, 10]));
      });
      return out.join('\n');
    }
  });

  add({
    id: 'generator-size-calculator',
    name: 'Generator Size Calculator',
    group: 'Electronics Tools',
    desc: 'Adds appliance running watts and the largest motor start surge to size a generator in kW and kVA.',
    fields: [
      TA('loads', 'Appliances: name, running watts, qty, surge multiplier', 'Refrigerator, 700, 1, 3\nLED lights, 60, 8, 1\nAir conditioner 1.5 ton, 1600, 1, 3\nCeiling fans, 75, 3, 2\nTV and router, 150, 1, 1'),
      F('pf', 'Generator power factor', 0.8),
      F('volt', 'System voltage', 230),
      SEL('phase', 'Phase', [{ v: '1', l: 'Single phase' }, { v: '3', l: 'Three phase' }], '1'),
      F('fuel', 'Fuel price per litre', 105),
      F('tank', 'Tank size (litres)', 15)
    ],
    run(v) {
      const out = [head('GENERATOR SIZING')];
      const lines = linesList(v.loads).filter((x) => x.trim());
      const pf = clamp(num(v.pf, 0.8), 0.1, 1);
      const volt = num(v.volt, 230) > 0 ? num(v.volt, 230) : 230;
      const three = String(v.phase) === '3';
      const fuelPrice = num(v.fuel, 105);
      const tank = num(v.tank, 15);
      const rows = [];
      let running = 0;
      let worstExtra = 0;
      let worstName = '-';
      let startTotal = 0;
      lines.forEach((ln) => {
        const parts = ln.split(',').map((x) => x.trim());
        const name = parts[0] || 'load';
        const watts = Math.max(0, parseFloat(parts[1]) || 0);
        const qty = Math.max(0, parseInt(parts[2], 10) || 1);
        const mult = Math.max(1, parseFloat(parts[3]) || 1);
        const runW = watts * qty;
        running += runW;
        const extra = runW * (mult - 1);
        if (extra > worstExtra) { worstExtra = extra; worstName = name; }
        startTotal += runW;
        rows.push(row([name.slice(0, 22), grp(runW), nf(mult, 1), grp(runW + extra)], [-22, 7, 6, 8]));
      });
      if (!lines.length || running <= 0) {
        out.push('Add at least one appliance line such as "Refrigerator, 700, 1, 3".');
        return out.join('\n');
      }
      const peak = startTotal + worstExtra;
      const recommendedRun = running * 1.25;
      const continuous = Math.max(recommendedRun, running);
      const kvaRun = continuous / pf / 1000;
      const kvaPeak = (peak / pf / 1000) * 1.1;
      const pick = Math.ceil(Math.max(kvaRun, kvaPeak) * 2) / 2;
      out.push(sub('Connected load'));
      out.push(row(['Appliance', 'Watts', 'Surge', 'Start'], [-22, 7, 6, 8]));
      out.push(rows.join('\n'));
      out.push('');
      out.push(kv('Total running load', grp(running) + ' W'));
      out.push(kv('Largest starting surge', grp(peak) + ' W (from ' + worstName + ')'));
      out.push(kv('25% continuous margin', grp(recommendedRun) + ' W'));
      out.push(kv('Running kVA at PF ' + nf(pf, 2), nf(kvaRun, 2) + ' kVA'));
      out.push(kv('Surge kVA (with 10% headroom)', nf(kvaPeak, 2) + ' kVA'));
      out.push(kv('Suggested generator class', nf(pick, 1) + ' kVA / ' + nf(pick * pf, 1) + ' kW'));
      const amps = safeDiv(continuous, volt * (three ? Math.sqrt(3) : 1) * pf, 0);
      out.push(kv('Running current', nf(amps, 1) + ' A per line'));
      out.push(kv('Surge current (approx)', nf(safeDiv(peak, volt * (three ? Math.sqrt(3) : 1) * pf, 0), 1) + ' A'));
      out.push('', sub('Fuel and runtime (4-stroke petrol, ~0.42 L/kWh at 75% load)'));
      const lph = pick * 0.75 * 0.42;
      out.push(kv('Estimated consumption', nf(lph, 2) + ' L/hour'));
      out.push(kv('Cost per hour', money(lph * fuelPrice)));
      out.push(kv('Runtime on ' + nf(tank, 0) + ' L', nf(safeDiv(tank, lph, 0), 1) + ' hours'));
      out.push(kv('Cost per kWh generated', money(safeDiv(lph * fuelPrice, Math.max(pick * 0.75, 0.1), 0))));
      out.push('');
      out.push('Notes: start motors one at a time; keep the largest motor off until the generator is stable. Diesel sets use roughly 0.28 L/kWh, inverter sets about 0.35 L/kWh.');
      return out.join('\n');
    }
  });

  add({
    id: 'impedance-calculator',
    name: 'Impedance Calculator',
    group: 'Electronics Tools',
    desc: 'Computes series or parallel RLC impedance, phase angle, current and resonant frequency from R, L and C.',
    fields: [
      SEL('top', 'Circuit', [{ v: 'series', l: 'Series RLC' }, { v: 'parallel', l: 'Parallel RLC' }], 'series'),
      F('r', 'Resistance (ohm)', 100),
      F('l', 'Inductance (mH)', 10),
      F('c', 'Capacitance (uF)', 10),
      F('f', 'Frequency (Hz)', 1000),
      F('v', 'Applied voltage (V)', 12)
    ],
    run(v) {
      const series = String(v.top || 'series') === 'series';
      const r = Math.max(0, num(v.r, 100));
      const L = Math.max(0, num(v.l, 10)) / 1000;
      const C = Math.max(0, num(v.c, 10)) / 1e6;
      const f = Math.max(0, num(v.f, 1000));
      const vs = Math.max(0, num(v.v, 12));
      const out = [head('IMPEDANCE — ' + (series ? 'SERIES' : 'PARALLEL') + ' RLC')];
      const w = 2 * Math.PI * f;
      const xl = w * L;
      const xc = C > 0 ? 1 / (w * C) : 0;
      out.push(kv('Frequency', nf(f, 2) + ' Hz (omega ' + nf(w, 2) + ' rad/s)'));
      out.push(kv('Inductive reactance XL', nf(xl, 3) + ' ohm'));
      out.push(kv('Capacitive reactance XC', C > 0 ? nf(xc, 3) + ' ohm' : 'open circuit (no capacitor)'));
      let zr;
      let zi;
      if (series) {
        zr = r;
        zi = xl - xc;
      } else {
        const gr = r > 0 ? 1 / r : 0;
        const bi = (C > 0 ? w * C : 0) - (xl > 0 ? 1 / xl : 0);
        const den = gr * gr + bi * bi;
        if (den <= 0) {
          out.push('', 'Parallel network is open: provide a finite R or a reactive branch.');
          return out.join('\n');
        }
        zr = gr / den;
        zi = -bi / den;
      }
      const mag = Math.sqrt(zr * zr + zi * zi);
      const phase = Math.atan2(zi, zr) * 180 / Math.PI;
      const current = mag > 0 ? vs / mag : 0;
      out.push(kv('Complex impedance', nf(zr, 3) + (zi >= 0 ? ' + j' : ' - j') + nf(Math.abs(zi), 3) + ' ohm'));
      out.push(kv('|Z|', nf(mag, 3) + ' ohm'));
      out.push(kv('Phase angle', nf(phase, 2) + ' deg (' + (phase > 0.01 ? 'inductive' : phase < -0.01 ? 'capacitive' : 'resistive') + ')'));
      out.push(kv('Current at ' + nf(vs, 2) + ' V', nf(current, 4) + ' A'));
      out.push(kv('Power factor', nf(Math.cos(phase * Math.PI / 180), 4)));
      out.push(kv('Real power', nf(vs * current * Math.cos(phase * Math.PI / 180), 3) + ' W'));
      out.push(kv('Reactive power', nf(vs * current * Math.sin(phase * Math.PI / 180), 3) + ' var'));
      const f0 = (L > 0 && C > 0) ? 1 / (2 * Math.PI * Math.sqrt(L * C)) : 0;
      out.push('');
      out.push(sub('Resonance'));
      out.push(kv('Resonant frequency', f0 > 0 ? nf(f0, 2) + ' Hz' : 'needs both L and C'));
      if (f0 > 0) {
        out.push(kv('Period at resonance', nf(1e6 / f0, 2) + ' us'));
        const q = r > 0 ? (2 * Math.PI * f0 * L) / r : 0;
        out.push(kv('Quality factor Q', q > 0 ? nf(q, 2) : 'infinite (lossless)'));
        if (q > 0) {
          out.push(kv('Bandwidth', nf(f0 / q, 2) + ' Hz'));
          out.push(kv('Half-power points', nf(Math.max(0, f0 - f0 / (2 * q)), 1) + ' Hz to ' + nf(f0 + f0 / (2 * q), 1) + ' Hz'));
        }
        out.push(kv('Impedance at f0 (' + (series ? 'series' : 'parallel') + ')', series ? nf(r, 3) + ' ohm' : (r > 0 ? nf(r, 3) + ' ohm (tank)' : 'very high')));
      }
      out.push('');
      out.push('Step check: XL = 2*pi*f*L = ' + nf(xl, 3) + ', XC = 1/(2*pi*f*C) = ' + (C > 0 ? nf(xc, 3) : 'n/a') + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'inductive-reactance-calculator',
    name: 'Inductive Reactance Calculator',
    group: 'Electronics Tools',
    desc: 'Solves XL = 2*pi*f*L for whichever of reactance, frequency or inductance you leave out.',
    fields: [
      SEL('solve', 'Solve for', [{ v: 'xl', l: 'Reactance XL' }, { v: 'f', l: 'Frequency f' }, { v: 'l', l: 'Inductance L' }], 'xl'),
      F('xl', 'Reactance XL (ohm)', 62.83),
      F('f', 'Frequency (Hz)', 1000),
      F('l', 'Inductance (mH)', 10),
      F('v', 'Voltage across coil (V)', 12)
    ],
    run(v) {
      const mode = String(v.solve || 'xl');
      const out = [head('INDUCTIVE REACTANCE')];
      let xl = num(v.xl, 0);
      let f = num(v.f, 0);
      let L = num(v.l, 0) / 1000;
      if (mode === 'xl') {
        if (f <= 0 || L <= 0) { out.push('Frequency and inductance must both be greater than zero.'); return out.join('\n'); }
        xl = 2 * Math.PI * f * L;
      } else if (mode === 'f') {
        if (L <= 0 || xl <= 0) { out.push('Reactance and inductance must both be greater than zero.'); return out.join('\n'); }
        f = xl / (2 * Math.PI * L);
      } else {
        if (f <= 0 || xl <= 0) { out.push('Reactance and frequency must both be greater than zero.'); return out.join('\n'); }
        L = xl / (2 * Math.PI * f);
      }
      const vs = Math.max(0, num(v.v, 12));
      const i = xl > 0 ? vs / xl : 0;
      out.push(kv('Frequency', nf(f, 4) + ' Hz'));
      out.push(kv('Inductance', nf(L * 1000, 4) + ' mH (' + nf(L, 6) + ' H)'));
      out.push(kv('Reactance XL', nf(xl, 4) + ' ohm'));
      out.push(kv('At ' + nf(vs, 2) + ' V RMS', nf(i, 4) + ' A RMS'));
      out.push(kv('Reactive power', nf(vs * i, 3) + ' var'));
      out.push(kv('Energy stored at peak', nf(0.5 * L * i * i * 1000, 4) + ' mJ'));
      out.push(kv('Time constant L/R (R = XL)', nf(1000 * L / Math.max(xl, 1e-9), 3) + ' ms'));
      out.push('');
      out.push(sub('XL at other frequencies (same coil)'));
      [0.5, 1, 2, 5, 10].forEach((k) => {
        out.push(kv('  ' + nf(f * k, 1) + ' Hz', nf(2 * Math.PI * f * k * L, 3) + ' ohm'));
      });
      out.push('', 'Reactance doubles with frequency, so a coil blocks high frequencies and passes DC.');
      return out.join('\n');
    }
  });

  add({
    id: 'kva-calculator',
    name: 'kVA Calculator',
    group: 'Electronics Tools',
    desc: 'Converts between volts, amps, kVA, kW and power factor for single-phase and three-phase supplies.',
    fields: [
      SEL('mode', 'Find', [{ v: 'vi', l: 'kVA from volts and amps' }, { v: 'kw', l: 'kW from kVA and PF' }, { v: 'kva', l: 'kVA from kW and PF' }, { v: 'amps', l: 'Amps from kVA' }], 'vi'),
      F('volt', 'Voltage (V)', 230),
      F('amp', 'Current (A)', 16),
      SEL('phase', 'Phase', [{ v: '1', l: 'Single phase' }, { v: '3', l: 'Three phase' }], '1'),
      F('kva', 'Apparent power (kVA)', 10),
      F('kw', 'Real power (kW)', 8),
      F('pf', 'Power factor', 0.8)
    ],
    run(v) {
      const mode = String(v.mode || 'vi');
      const phase = String(v.phase) === '3';
      const volt = Math.max(0, num(v.volt, 230));
      const amp = Math.max(0, num(v.amp, 16));
      const pf = clamp(num(v.pf, 0.8), 0.01, 1);
      let kva = Math.max(0, num(v.kva, 10));
      let kw = Math.max(0, num(v.kw, 8));
      const out = [head('kVA / kW / AMPS')];
      const mult = phase ? Math.sqrt(3) : 1;
      if (mode === 'vi') {
        if (volt <= 0) { out.push('Voltage must be greater than zero.'); return out.join('\n'); }
        kva = volt * amp * mult / 1000;
        kw = kva * pf;
      } else if (mode === 'kw') {
        kw = kva * pf;
      } else if (mode === 'kva') {
        kva = kw / pf;
      } else {
        if (volt <= 0) { out.push('Voltage must be greater than zero.'); return out.join('\n'); }
        const a = kva * 1000 / (volt * mult);
        out.push(kv('Apparent power', nf(kva, 3) + ' kVA'));
        out.push(kv('Real power at PF ' + nf(pf, 2), nf(kva * pf, 3) + ' kW'));
        out.push(kv('Reactive power', nf(kva * Math.sqrt(Math.max(0, 1 - pf * pf)), 3) + ' kvar'));
        out.push(kv('Line current', nf(a, 2) + ' A'));
        const brk = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400].filter((x) => x >= a * 1.25)[0];
        out.push(kv('Breaker at 125%', nf(a * 1.25, 1) + ' A -> next standard: ' + (brk ? brk + ' A' : 'parallel runs needed above 400 A')));
        out.push('', 'Three-phase current = kVA * 1000 / (sqrt(3) * V); single phase = kVA * 1000 / V.');
        return out.join('\n');
      }
      const current = kva * 1000 / (Math.max(volt, 1) * mult);
      out.push(kv('System', phase ? 'Three phase, 400 V class' : 'Single phase'));
      out.push(kv('Apparent power', nf(kva, 3) + ' kVA'));
      out.push(kv('Real power', nf(kw, 3) + ' kW'));
      out.push(kv('Reactive power', nf(kva * Math.sqrt(Math.max(0, 1 - pf * pf)), 3) + ' kvar'));
      out.push(kv('Power factor', nf(pf, 2)));
      out.push(kv('Current at ' + nf(volt, 0) + ' V', nf(current, 2) + ' A'));
      out.push(kv('kWh per hour at this load', nf(kw, 3) + ' kWh'));
      out.push(kv('Monthly energy (8 h/day)', nf(kw * 8 * 30, 1) + ' kWh'));
      out.push('');
      out.push(sub('Capacity ladder'));
      [1, 2, 3, 5, 7.5, 10, 15, 25, 50, 100, 250, 500].forEach((k) => {
        out.push(kv('  ' + nf(k, 1) + ' kVA', nf(k * 1000 / (Math.max(volt, 1) * mult), 1) + ' A'));
      });
      return out.join('\n');
    }
  });

  add({
    id: 'led-resistor-calculator',
    name: 'LED Resistor Calculator',
    group: 'Electronics Tools',
    desc: 'Finds the current-limiting resistor for LED strings, the nearest standard value and the resistor wattage needed.',
    fields: [
      F('vs', 'Supply voltage (V)', 12),
      F('vf', 'LED forward voltage (V)', 2),
      F('if', 'LED forward current (mA)', 20),
      F('n', 'LEDs in each series string', 3),
      F('strings', 'Parallel strings', 1),
      SEL('vcc', 'Supply type', [{ v: 'dc', l: 'Regulated DC' }, { v: 'ac', l: 'Rectified / unregulated DC' }], 'dc')
    ],
    run(v) {
      const vs = num(v.vs, 12);
      const vf = Math.max(0.1, num(v.vf, 2));
      const ima = Math.max(0.1, num(v.if, 20));
      const n = Math.max(1, Math.round(num(v.n, 3)));
      const strings = Math.max(1, Math.round(num(v.strings, 1)));
      const out = [head('LED SERIES RESISTOR')];
      const drop = vs - n * vf;
      if (drop <= 0) {
        out.push('Supply ' + nf(vs, 2) + ' V cannot drive ' + n + ' LEDs of ' + nf(vf, 2) + ' V (needs ' + nf(n * vf, 2) + ' V).');
        out.push('Reduce the string to ' + Math.floor(vs / vf) + ' LEDs, or raise the supply above ' + nf(n * vf + 0.5, 1) + ' V.');
        return out.join('\n');
      }
      const i = ima / 1000;
      const rExact = drop / i;
      const e24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
      const decade = Math.pow(10, Math.floor(Math.log10(rExact)));
      let best = rExact;
      let bestDiff = Infinity;
      [0.1, 1, 10].forEach((k) => {
        e24.forEach((b) => {
          const cand = b * decade * k;
          if (cand >= rExact * 0.7 && Math.abs(cand - rExact) < bestDiff) { best = cand; bestDiff = Math.abs(cand - rExact); }
        });
      });
      const nearestUp = best >= rExact ? best : best * 1.1;
      const actualI = drop / nearestUp * 1000;
      const power = (actualI / 1000) * (actualI / 1000) * nearestUp;
      const wattRating = [0.125, 0.25, 0.5, 1, 2, 3, 5].filter((w) => w >= power * 2)[0] || Math.ceil(power * 2);
      out.push(kv('String', n + ' LEDs x ' + nf(vf, 2) + ' V = ' + nf(n * vf, 2) + ' V'));
      out.push(kv('Voltage across resistor', nf(drop, 3) + ' V'));
      out.push(kv('Target current', nf(ima, 1) + ' mA'));
      out.push(kv('Exact resistance', nf(rExact, 1) + ' ohm'));
      out.push(kv('Nearest E24 value', nf(nearestUp, 1) + ' ohm (' + (nearestUp >= 1000 ? nf(nearestUp / 1000, 2) + ' k' : nf(nearestUp, 0)) + ')'));
      out.push(kv('Actual current', nf(actualI, 2) + ' mA (' + nf((actualI / ima - 1) * 100, 1) + '% vs target)'));
      out.push(kv('Resistor dissipation', nf(power, 4) + ' W'));
      out.push(kv('Use a resistor rated', wattRating + ' W or more'));
      out.push(kv('Total LED power', nf(n * vf * (actualI / 1000) * strings, 3) + ' W'));
      out.push(kv('Total draw from supply', nf(strings * actualI, 1) + ' mA, resistor loss ' + nf(strings * power, 3) + ' W'));
      out.push(kv('Efficiency', nf((n * vf) / vs * 100, 1) + '% (higher with fewer volts across the resistor)'));
      out.push('');
      out.push(sub('Resistor options'));
      [0.9, 1, 1.1, 1.2].forEach((k) => {
        const rr = nearestUp * k;
        const ii = drop / rr * 1000;
        out.push(kv('  ' + nf(rr, 1) + ' ohm', nf(ii, 2) + ' mA, ' + nf(drop * ii / 1000, 3) + ' W'));
      });
      if (String(v.vcc) === 'ac') out.push('', 'On rectified but unsmoothed DC the peak voltage is 1.414 x RMS; size the resistor on the peak and expect flicker at twice mains frequency.');
      out.push('', 'Power check: P = I^2 * R. Choose at least 2x the calculated dissipation so the resistor stays cool.');
      return out.join('\n');
    }
  });

  add({
    id: 'logic-gate-simulator',
    name: 'Logic Gate Simulator',
    group: 'Electronics Tools',
    desc: 'Evaluates a chosen logic gate bit by bit across a bus and prints its full truth table and Boolean expression.',
    fields: [
      SEL('gate', 'Gate', [
        { v: 'AND', l: 'AND' }, { v: 'OR', l: 'OR' }, { v: 'NOT', l: 'NOT (inverter)' },
        { v: 'NAND', l: 'NAND' }, { v: 'NOR', l: 'NOR' }, { v: 'XOR', l: 'XOR' }, { v: 'XNOR', l: 'XNOR' }
      ], 'AND'),
      SEL('width', 'Bit width', [{ v: '4', l: '4 bit' }, { v: '8', l: '8 bit' }, { v: '16', l: '16 bit' }], '4'),
      F('a', 'Input A (decimal)', 12),
      F('b', 'Input B (decimal)', 10),
      F('c', 'Input C (decimal, 3-input only)', 1)
    ],
    run(v) {
      const gate = String(v.gate || 'AND').toUpperCase();
      const width = clamp(parseInt(v.width, 10) || 4, 1, 32);
      const mask = width >= 32 ? 0xffffffff : (Math.pow(2, width) - 1);
      const a = (Math.abs(Math.round(num(v.a, 0))) & mask) >>> 0;
      const b = (Math.abs(Math.round(num(v.b, 0))) & mask) >>> 0;
      const c = (Math.abs(Math.round(num(v.c, 0))) & mask) >>> 0;
      const out = [head('LOGIC GATE — ' + gate + ', ' + width + ' bit')];
      const bin = (x) => x.toString(2).padStart(width, '0');
      const apply = (x, y, z) => {
        switch (gate) {
          case 'AND': return x & y;
          case 'OR': return x | y;
          case 'NOT': return (~x) & mask;
          case 'NAND': return (~(x & y)) & mask;
          case 'NOR': return (~(x | y)) & mask;
          case 'XOR': return x ^ y;
          case 'XNOR': return (~(x ^ y)) & mask;
          default: return x & y;
        }
      };
      const isThree = gate === 'AND' || gate === 'OR' || gate === 'NAND' || gate === 'NOR' || gate === 'XOR' || gate === 'XNOR';
      const res = gate === 'NOT' ? apply(a, 0, 0) : apply(a, b, c);
      out.push(kv('Input A', bin(a) + '  (' + a + ')'));
      if (gate !== 'NOT') out.push(kv('Input B', bin(b) + '  (' + b + ')'));
      out.push(kv('Output', bin(res) + '  (' + res + ')'));
      out.push(kv('Hex', '0x' + res.toString(16).toUpperCase().padStart(width / 4, '0')));
      out.push(kv('Inverted output', bin((~res) & mask)));
      out.push('');
      out.push(sub('Truth table'));
      if (gate === 'NOT') {
        out.push(row(['A', 'Y'], [3, 3]));
        [0, 1].forEach((x) => out.push(row([String(x), String(apply(x, 0, 0) & 1)], [3, 3])));
      } else if (isThree) {
        out.push(row(['A', 'B', 'C', 'Y'], [3, 3, 3, 3]));
        [0, 1].forEach((x) => [0, 1].forEach((y) => [0, 1].forEach((z) => {
          out.push(row([String(x), String(y), String(z), String(apply(x, y, z) & 1)], [3, 3, 3, 3]));
        })));
      } else {
        out.push(row(['A', 'B', 'Y'], [3, 3, 3]));
        [0, 1].forEach((x) => [0, 1].forEach((y) => out.push(row([String(x), String(y), String(apply(x, y, 0) & 1)], [3, 3, 3]))));
      }
      out.push('');
      out.push(sub('Expression'));
      const expr = {
        AND: 'Y = A . B', OR: 'Y = A + B', NOT: 'Y = A\u0305', NAND: 'Y = (A . B)\u0305',
        NOR: 'Y = (A + B)\u0305', XOR: 'Y = A \u2295 B', XNOR: 'Y = (A \u2295 B)\u0305'
      }[gate] || 'Y = A . B';
      out.push('  ' + expr);
      out.push('');
      out.push(sub('Per-bit result'));
      out.push(gate === 'NOT' ? '  position  A  Y' : '  position  A  B  Y');
      for (let i = width - 1; i >= 0; i--) {
        const ab = (a >> i) & 1;
        const bb = (b >> i) & 1;
        const yy = (res >> i) & 1;
        out.push('  ' + String(i).padStart(5) + '     ' + ab + (gate === 'NOT' ? '  ' : '  ' + bb + '  ') + yy);
      }
      out.push('');
      out.push('NAND and NOR are universal: any other gate can be built from them alone.');
      return out.join('\n');
    }
  });

  add({
    id: 'lumens-to-watts-converter',
    name: 'Lumens to Watts Converter',
    group: 'Electronics Tools',
    desc: 'Turns light output in lumens into electrical watts for common lamp types, with annual running cost.',
    fields: [
      F('lumens', 'Luminous flux (lumens)', 800),
      SEL('type', 'Lamp technology', [
        { v: '80', l: 'LED bulb, 80 lm/W' },
        { v: '110', l: 'Premium LED, 110 lm/W' },
        { v: '60', l: 'CFL, 60 lm/W' },
        { v: '90', l: 'Linear fluorescent tube, 90 lm/W' },
        { v: '25', l: 'Halogen, 25 lm/W' },
        { v: '15', l: 'Incandescent, 15 lm/W' }
      ], '80'),
      F('hours', 'Hours used per day', 5),
      F('rate', 'Electricity rate per kWh', 8),
      F('qty', 'Number of lamps', 1)
    ],
    run(v) {
      const lumens = Math.max(1, num(v.lumens, 800));
      const eff = Math.max(1, num(v.type, 80));
      const hours = clamp(num(v.hours, 5), 0, 24);
      const rate = Math.max(0, num(v.rate, 8));
      const qty = Math.max(1, Math.round(num(v.qty, 1)));
      const watts = lumens / eff;
      const out = [head('LUMENS TO WATTS')];
      out.push(kv('Luminous flux', grp(lumens) + ' lm per lamp'));
      out.push(kv('Efficacy used', nf(eff, 0) + ' lm/W'));
      out.push(kv('Electrical power', nf(watts, 2) + ' W per lamp'));
      out.push(kv(qty === 1 ? 'For 1 lamp' : 'For ' + qty + ' lamps', nf(watts * qty, 1) + ' W total'));
      out.push(kv('Equivalent incandescent', nf(lumens / 15, 1) + ' W'));
      out.push(kv('Energy per year', nf(watts * qty * hours * 365 / 1000, 2) + ' kWh'));
      out.push(kv('Running cost per year', money(watts * qty * hours * 365 / 1000 * rate)));
      out.push(kv('Cost per 1000 hours', money(watts * qty * 1000 / 1000 * rate)));
      out.push('');
      out.push(sub('Same light from other technologies'));
      out.push(row(['Lamp', 'Watts', 'kWh/yr', 'Cost/yr'], [-22, 8, 8, 11]));
      [['LED 80', 80], ['Premium LED 110', 110], ['CFL 60', 60], ['Fluorescent 90', 90], ['Halogen 25', 25], ['Incandescent 15', 15]].forEach((pair) => {
        const w2 = lumens / pair[1] * qty;
        const kwh = w2 * hours * 365 / 1000;
        out.push(row([pair[0], nf(lumens / pair[1], 1), nf(kwh, 1), money(kwh * rate)], [-22, 8, 8, 11]));
      });
      out.push('');
      out.push(sub('Room check'));
      [10, 20, 30].forEach((area) => {
        out.push(kv('  ' + area + ' sq m at 150 lux', grp(area * 150) + ' lm -> ' + nf(area * 150 / lumens, 1) + ' lamps'));
      });
      out.push('', 'Lumens describe visible light; watts describe power drawn. Efficacy (lm/W) links them and varies by technology.');
      return out.join('\n');
    }
  });

  add({
    id: 'lux-to-lumens-calculator',
    name: 'Lux to Lumens Calculator',
    group: 'Electronics Tools',
    desc: 'Converts illuminance in lux to lumens for a surface area, or via distance and beam angle for a spotlight.',
    fields: [
      F('lux', 'Illuminance (lux)', 300),
      F('area', 'Area to light (sq m)', 20),
      F('dist', 'Throw distance (m)', 3),
      F('beam', 'Beam angle (degrees)', 60),
      F('eff', 'Lamp efficacy (lm/W)', 90)
    ],
    run(v) {
      const lux = Math.max(0, num(v.lux, 300));
      const area = Math.max(0.01, num(v.area, 20));
      const dist = Math.max(0.01, num(v.dist, 3));
      const beam = clamp(num(v.beam, 60), 1, 179);
      const eff = Math.max(1, num(v.eff, 90));
      const out = [head('LUX TO LUMENS')];
      const total = lux * area;
      out.push(kv('Target illuminance', nf(lux, 1) + ' lux'));
      out.push(kv('Area', nf(area, 2) + ' sq m'));
      out.push(kv('Lumens required on surface', grp(total) + ' lm'));
      out.push(kv('Watts at ' + nf(eff, 0) + ' lm/W', nf(total / eff, 1) + ' W'));
      const half = beam / 2 * Math.PI / 180;
      const solid = 2 * Math.PI * (1 - Math.cos(half));
      const candela = lux * dist * dist;
      const beamLumens = candela * solid;
      out.push('');
      out.push(sub('Spot / downlight check at ' + nf(dist, 2) + ' m'));
      out.push(kv('Required intensity', grp(candela) + ' cd'));
      out.push(kv('Beam solid angle', nf(solid, 4) + ' sr'));
      out.push(kv('Lumens inside beam', grp(beamLumens) + ' lm'));
      out.push(kv('Beam diameter at that distance', nf(2 * dist * Math.tan(half), 2) + ' m'));
      out.push(kv('Fixtures at 800 lm each', nf(beamLumens / 800, 1) + ' to cover the beam'));
      out.push('');
      out.push(sub('Lux values by space (approx.)'));
      [['Living room', 150], ['Bedroom', 100], ['Kitchen worktop', 300], ['Office desk', 500], ['Bathroom mirror', 400], ['Workshop detail', 750], ['Warehouse aisle', 150]].forEach((p) => {
        out.push(kv('  ' + p[0], String(p[1]) + ' lux -> ' + grp(p[1] * area) + ' lm for this area'));
      });
      out.push('', 'Formula: lumens = lux x area (sq m). Inverse square: lux falls with the square of distance.');
      return out.join('\n');
    }
  });

  add({
    id: 'mah-to-wh-converter',
    name: 'mAh to Wh Converter',
    group: 'Electronics Tools',
    desc: 'Converts battery capacity between mAh and watt-hours at a chosen voltage and estimates device runtime.',
    fields: [
      SEL('mode', 'Direction', [{ v: 'm2w', l: 'mAh -> Wh' }, { v: 'w2m', l: 'Wh -> mAh' }], 'm2w'),
      F('mah', 'Capacity (mAh)', 10000),
      F('wh', 'Energy (Wh)', 37),
      F('volt', 'Nominal voltage (V)', 3.7),
      F('load', 'Device draw (mA)', 500),
      F('eff', 'Usable capacity (%)', 85)
    ],
    run(v) {
      const mode = String(v.mode || 'm2w');
      const volt = Math.max(0.1, num(v.volt, 3.7));
      const eff = clamp(num(v.eff, 85), 1, 100) / 100;
      const out = [head('BATTERY CAPACITY')];
      let mah;
      let wh;
      if (mode === 'm2w') {
        mah = Math.max(0, num(v.mah, 10000));
        wh = mah / 1000 * volt;
      } else {
        wh = Math.max(0, num(v.wh, 37));
        mah = wh / volt * 1000;
      }
      if (mah <= 0 || wh <= 0) { out.push('Provide a positive capacity value.'); return out.join('\n'); }
      out.push(kv('Nominal voltage', nf(volt, 2) + ' V'));
      out.push(kv('Capacity', nf(mah, 0) + ' mAh'));
      out.push(kv('Energy', nf(wh, 3) + ' Wh'));
      out.push(kv('In kWh', nf(wh / 1000, 5) + ' kWh'));
      out.push(kv('Usable energy at ' + nf(eff * 100, 0) + '%', nf(wh * eff, 3) + ' Wh'));
      out.push(kv('Charge in coulombs', grp(mah * 3.6) + ' C'));
      const load = Math.max(1, num(v.load, 500));
      const runtime = mah * eff / load;
      out.push('');
      out.push(sub('Runtime at ' + grp(load) + ' mA'));
      out.push(kv('Hours', nf(runtime, 2) + ' h'));
      out.push(kv('Hours and minutes', Math.floor(runtime) + ' h ' + Math.round((runtime - Math.floor(runtime)) * 60) + ' min'));
      out.push(kv('Days at 2 h/day use', nf(runtime / 2, 1)));
      out.push('');
      out.push(sub('Same energy at other voltages'));
      [3.7, 5, 9, 12, 24, 48].forEach((vv) => {
        out.push(kv('  ' + nf(vv, 1) + ' V', nf(wh / vv * 1000, 0) + ' mAh'));
      });
      out.push('');
      out.push(sub('Charging'));
      out.push(kv('5 V 2 A charger, 70% avg efficiency', nf(wh / (5 * 2 * 0.7), 2) + ' h'));
      out.push(kv('Energy from wall', nf(wh / 0.85 / 1000, 4) + ' kWh'));
      out.push('', 'mAh is charge, Wh is energy: Wh = mAh x V / 1000. Two packs with the same Wh run the same device for the same time regardless of voltage.');
      return out.join('\n');
    }
  });

  add({
    id: 'ohm-s-law-calculator',
    name: "Ohm's Law Calculator",
    group: 'Electronics Tools',
    desc: "Solves V = I x R and P = V x I from any known pair, filling in volts, amps, ohms and watts at once.",
    fields: [
      SEL('pair', 'Known values', [
        { v: 'vr', l: 'Voltage and resistance' },
        { v: 'vi', l: 'Voltage and current' },
        { v: 'ir', l: 'Current and resistance' },
        { v: 'pr', l: 'Power and resistance' },
        { v: 'pv', l: 'Power and voltage' },
        { v: 'pi', l: 'Power and current' }
      ], 'vr'),
      F('a', 'First known value', 12),
      F('b', 'Second known value', 100)
    ],
    run(v) {
      const pair = String(v.pair || 'vr');
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const out = [head("OHM'S LAW")];
      let V = 0, I = 0, R = 0, P = 0;
      if (pair === 'vr') { V = a; R = b; I = safeDiv(V, R, 0); P = V * I; }
      else if (pair === 'vi') { V = a; I = b; R = safeDiv(V, I, 0); P = V * I; }
      else if (pair === 'ir') { I = a; R = b; V = I * R; P = V * I; }
      else if (pair === 'pr') { P = a; R = b; V = Math.sqrt(Math.max(0, P * R)); I = safeDiv(V, R, 0); }
      else if (pair === 'pv') { P = a; V = b; I = safeDiv(P, V, 0); R = safeDiv(V, I, 0); }
      else { P = a; I = b; V = safeDiv(P, I, 0); R = safeDiv(V, I, 0); }
      if (![V, I, R, P].every((x) => Number.isFinite(x)) || R < 0) {
        out.push('Check the inputs: resistance and voltage must be positive for this pair.');
        return out.join('\n');
      }
      out.push(kv('Voltage (V)', nf(V, 4) + ' V'));
      out.push(kv('Current (I)', nf(I, 4) + ' A (' + nf(I * 1000, 1) + ' mA)'));
      out.push(kv('Resistance (R)', nf(R, 4) + ' ohm'));
      out.push(kv('Power (P)', nf(P, 4) + ' W'));
      out.push('');
      out.push(sub('All forms'));
      out.push('  V = I x R = ' + nf(I, 4) + ' x ' + nf(R, 3) + ' = ' + nf(V, 3) + ' V');
      out.push('  I = V / R = ' + nf(V, 3) + ' / ' + nf(R, 3) + ' = ' + nf(I, 4) + ' A');
      out.push('  R = V / I = ' + nf(V, 3) + ' / ' + nf(I, 4) + ' = ' + nf(R, 3) + ' ohm');
      out.push('  P = V x I = ' + nf(P, 3) + ' W = I^2 R = ' + nf(I * I * R, 3) + ' W = V^2 / R = ' + nf(V * V / Math.max(R, 1e-12), 3) + ' W');
      out.push('');
      out.push(sub('Practical checks'));
      out.push(kv('Resistor size at 2x margin', nf(P * 2, 2) + ' W'));
      out.push(kv('Fuse suggestion', nf(I * 1.5, 2) + ' A continuous'));
      out.push(kv('Voltage drop over 1 m of 1 sq mm wire', nf(I * 0.0172 * 2, 3) + ' V'));
      out.push(kv('Energy in 1 hour', nf(P / 1000, 4) + ' kWh'));
      out.push(kv('Cost for 24 h at 8/unit', money(P / 1000 * 24 * 8)));
      out.push(kv('Current density at 1 sq mm', nf(I, 3) + ' A/sq mm'));
      out.push('', 'Two independent quantities fix the other two; every result above is derived from the same pair.');
      return out.join('\n');
    }
  });

  add({
    id: 'parallel-resistor-calculator',
    name: 'Parallel Resistor Calculator',
    group: 'Electronics Tools',
    desc: 'Combines any list of parallel resistors, shows each branch current and the nearest single-value equivalent.',
    fields: [
      TA('list', 'Resistor values (ohm, one per line)', '100\n220\n470'),
      F('volt', 'Voltage across the network (V)', 12),
      F('pmin', 'Power rating per resistor (W)', 0.25)
    ],
    run(v) {
      const vals = numList(v.list).filter((x) => x > 0);
      const volt = Math.max(0, num(v.volt, 12));
      const prate = Math.max(0.01, num(v.pmin, 0.25));
      const out = [head('PARALLEL RESISTORS')];
      if (!vals.length) { out.push('Enter at least one positive resistance, one per line.'); return out.join('\n'); }
      let inv = 0;
      let totalI = 0;
      const rows = [];
      vals.forEach((r, i) => {
        inv += 1 / r;
        const iBranch = volt / r;
        totalI += iBranch;
        const p = volt * iBranch;
        rows.push(row(['R' + (i + 1), nf(r, 2), nf(iBranch, 3), nf(p, 3), p > prate ? 'OVER' : 'ok'], [-5, 10, 9, 8, 6]));
      });
      const req = inv > 0 ? 1 / inv : 0;
      const minR = Math.min.apply(null, vals);
      out.push(sub('Branches at ' + nf(volt, 2) + ' V'));
      out.push(row(['#', 'Ohm', 'Amp', 'Watt', 'Fit'], [-5, 10, 9, 8, 6]));
      out.push(rows.join('\n'));
      out.push('');
      out.push(kv('Equivalent resistance', nf(req, 4) + ' ohm'));
      out.push(kv('Total conductance', nf(inv, 5) + ' S'));
      out.push(kv('Total current', nf(totalI, 4) + ' A'));
      out.push(kv('Total power', nf(volt * totalI, 3) + ' W'));
      out.push(kv('Must be below the smallest', nf(minR, 3) + ' ohm — check: ' + (req < minR ? 'yes' : 'no')));
      out.push(kv('Reduction from smallest', nf((1 - req / minR) * 100, 1) + '%'));
      out.push('');
      out.push(sub('Nearest E24 single resistor'));
      const e24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
      const dec = Math.pow(10, Math.floor(Math.log10(Math.max(req, 1e-9))));
      let near = req;
      let dmin = Infinity;
      e24.forEach((b) => {
        [0.1, 1, 10].forEach((k) => {
          const c = b * dec * k;
          if (Math.abs(c - req) < dmin) { dmin = Math.abs(c - req); near = c; }
        });
      });
      out.push(kv('Closest E24', nf(near, 2) + ' ohm (' + nf((near / req - 1) * 100, 2) + '% off)'));
      out.push(kv('Power each would see', nf(volt * volt / near, 4) + ' W'));
      out.push('', 'Equal resistors: R_total = R / n. Two resistors: R = R1*R2/(R1+R2). Total is always lower than the smallest branch.');
      return out.join('\n');
    }
  });

  add({
    id: 'pcb-trace-width-calculator',
    name: 'PCB Trace Width Calculator',
    group: 'Electronics Tools',
    desc: 'Sizes copper traces with the IPC-2221 curve for a current, copper weight and allowed temperature rise.',
    fields: [
      F('amp', 'Current (A)', 2),
      SEL('oz', 'Copper weight', [{ v: '1', l: '1 oz (35 um)' }, { v: '2', l: '2 oz (70 um)' }, { v: '0.5', l: '0.5 oz (17.5 um)' }, { v: '3', l: '3 oz (105 um)' }], '1'),
      F('rise', 'Allowed temperature rise (deg C)', 10),
      SEL('layer', 'Layer', [{ v: 'ext', l: 'External (air)' }, { v: 'int', l: 'Internal (buried)' }], 'ext'),
      F('len', 'Trace length (mm)', 30),
      F('amb', 'Ambient temperature (deg C)', 25)
    ],
    run(v) {
      const I = Math.max(0.01, num(v.amp, 2));
      const oz = Math.max(0.25, num(v.oz, 1));
      const rise = clamp(num(v.rise, 10), 1, 100);
      const ext = String(v.layer || 'ext') === 'ext';
      const len = Math.max(0.1, num(v.len, 30));
      const amb = num(v.amb, 25);
      const out = [head('PCB TRACE WIDTH — IPC-2221')];
      const k = ext ? 0.048 : 0.024;
      const areaMil = Math.pow(I / (k * Math.pow(rise, 0.44)), 1 / 0.725);
      const thickMil = oz * 1.378;
      const widthMil = areaMil / thickMil;
      const widthMm = widthMil * 0.0254;
      const rho = 1.72e-8;
      const areaM2 = (widthMm / 1000) * (oz * 35e-6);
      const res = rho * (len / 1000) / Math.max(areaM2, 1e-12);
      const drop = I * res;
      const loss = I * I * res;
      out.push(kv('Current', nf(I, 2) + ' A'));
      out.push(kv('Copper weight', nf(oz, 1) + ' oz (' + nf(oz * 35, 0) + ' um thick)'));
      out.push(kv('Allowed rise', nf(rise, 0) + ' deg C (trace reaches ' + nf(amb + rise, 0) + ' deg C)'));
      out.push(kv('Layer', ext ? 'External — better cooling' : 'Internal — half the copper area per unit width'));
      out.push(kv('Required cross-section', nf(areaMil, 1) + ' sq mil (' + nf(areaMil * 0.00064516, 4) + ' sq mm)'));
      out.push(kv('Minimum width', nf(widthMil, 1) + ' mil = ' + nf(widthMm, 3) + ' mm'));
      out.push(kv('Suggested width (+20% margin)', nf(widthMil * 1.2, 1) + ' mil = ' + nf(widthMm * 1.2, 3) + ' mm'));
      out.push('');
      out.push(sub('Electrical check over ' + nf(len, 1) + ' mm'));
      out.push(kv('Trace resistance', nf(res * 1000, 4) + ' mOhm'));
      out.push(kv('Voltage drop', nf(drop * 1000, 3) + ' mV (' + nf(safeDiv(drop, 3.3, 0) * 100, 2) + '% of 3.3 V)'));
      out.push(kv('Power dissipated', nf(loss, 4) + ' W'));
      out.push(kv('Current density', nf(I / Math.max(areaMil * 0.00064516, 1e-9), 2) + ' A/sq mm'));
      out.push('');
      out.push(sub('Width needed at other currents (same stack)'));
      [0.5, 1, 2, 3, 5, 8].forEach((ii) => {
        const a2 = Math.pow(ii / (k * Math.pow(rise, 0.44)), 1 / 0.725);
        out.push(kv('  ' + nf(ii, 1) + ' A', nf(a2 / thickMil, 1) + ' mil (' + nf(a2 / thickMil * 0.0254, 2) + ' mm)'));
      });
      out.push('', 'IPC-2221: A = (I / (k * dT^0.44))^(1/0.725), k = 0.048 external, 0.024 internal, A in sq mil. Add margin for connectors and thermal vias.');
      return out.join('\n');
    }
  });

  add({
    id: 'power-factor-calculator',
    name: 'Power Factor Calculator',
    group: 'Electronics Tools',
    desc: 'Derives power factor, phase angle and reactive power, and sizes the capacitor bank for a target PF.',
    fields: [
      SEL('mode', 'Input mode', [{ v: 'kwkva', l: 'kW and kVA' }, { v: 'vi', l: 'Volts, amps and kW' }], 'kwkva'),
      F('kw', 'Real power (kW)', 8),
      F('kva', 'Apparent power (kVA)', 10),
      F('volt', 'Voltage (V)', 415),
      F('amp', 'Current (A)', 14),
      F('target', 'Target power factor', 0.95),
      F('freq', 'Frequency (Hz)', 50)
    ],
    run(v) {
      const mode = String(v.mode || 'kwkva');
      const kw = Math.max(0.001, num(v.kw, 8));
      const volt = Math.max(1, num(v.volt, 415));
      const amp = Math.max(0.01, num(v.amp, 14));
      const target = clamp(num(v.target, 0.95), 0.5, 1);
      const f = clamp(num(v.freq, 50), 1, 400);
      let kva;
      if (mode === 'vi') kva = Math.sqrt(3) * volt * amp / 1000;
      else kva = Math.max(0.001, num(v.kva, 10));
      const out = [head('POWER FACTOR')];
      if (kva < kw) {
        out.push('Apparent power (' + nf(kva, 2) + ' kVA) cannot be lower than real power (' + nf(kw, 2) + ' kW).');
        out.push('Increase the kVA figure or reduce kW.');
        return out.join('\n');
      }
      const pf = clamp(kw / kva, 0.001, 1);
      const angle = Math.acos(pf) * 180 / Math.PI;
      const kvar = Math.sqrt(Math.max(0, kva * kva - kw * kw));
      out.push(kv('Real power', nf(kw, 3) + ' kW'));
      out.push(kv('Apparent power', nf(kva, 3) + ' kVA'));
      out.push(kv('Reactive power', nf(kvar, 3) + ' kvar'));
      out.push(kv('Power factor', nf(pf, 4) + ' (' + nf(angle, 2) + ' deg lagging assumed)'));
      out.push(kv('Current at ' + nf(volt, 0) + ' V', nf(kva * 1000 / (Math.sqrt(3) * volt), 2) + ' A'));
      out.push(kv('Losses vs PF = 1', nf((1 / (pf * pf) - 1) * 100, 1) + '% extra I^2R loss'));
      const tan1 = Math.tan(Math.acos(pf));
      const tan2 = Math.tan(Math.acos(target));
      const need = Math.max(0, kw * (tan1 - tan2));
      const cap = need > 0 ? need * 1000 / (2 * Math.PI * f * volt * volt) : 0;
      out.push('');
      out.push(sub('Correction to PF ' + nf(target, 2)));
      out.push(kv('Capacitor bank required', nf(need, 3) + ' kvar'));
      out.push(kv('Capacitance (delta)', nf(cap * 1e6, 1) + ' uF at ' + nf(volt, 0) + ' V'));
      out.push(kv('New apparent power', nf(kw / target, 3) + ' kVA'));
      out.push(kv('kVA released', nf(kva - kw / target, 3) + ' kVA'));
      out.push(kv('Current after correction', nf(kw / target * 1000 / (Math.sqrt(3) * volt), 2) + ' A'));
      out.push(kv('Monthly saving at 8/kVA demand', money((kva - kw / target) * 8)));
      out.push('');
      out.push(sub('Reference'));
      out.push(row(['PF', 'Angle', 'kVA per kW', 'Loss index'], [-6, 8, 11, 11]));
      [1, 0.95, 0.9, 0.85, 0.8, 0.7, 0.6].forEach((p) => {
        out.push(row([nf(p, 2), nf(Math.acos(p) * 180 / Math.PI, 1) + ' deg', nf(1 / p, 3), nf(1 / (p * p), 3)], [-6, 8, 11, 11]));
      });
      out.push('', 'Low power factor means the same kW needs more current, so cables, transformers and switchgear must be larger.');
      return out.join('\n');
    }
  });

  add({
    id: 'rc-time-constant-calculator',
    name: 'RC Time Constant Calculator',
    group: 'Electronics Tools',
    desc: 'Shows the RC time constant, cutoff frequency and the charge curve at each time constant.',
    fields: [
      F('r', 'Resistance (kOhm)', 10),
      F('c', 'Capacitance (uF)', 100),
      F('v', 'Supply voltage (V)', 5),
      F('t', 'Elapsed time (ms) for a single check', 1000)
    ],
    run(v) {
      const rk = Math.max(0.001, num(v.r, 10));
      const cu = Math.max(0.001, num(v.c, 100));
      const vs = Math.max(0, num(v.v, 5));
      const tcheck = Math.max(0, num(v.t, 1000));
      const R = rk * 1000;
      const C = cu * 1e-6;
      const tau = R * C;
      const out = [head('RC TIME CONSTANT')];
      out.push(kv('Resistance', nf(rk, 3) + ' kOhm'));
      out.push(kv('Capacitance', nf(cu, 3) + ' uF'));
      out.push(kv('Time constant tau = RC', nf(tau * 1000, 3) + ' ms'));
      out.push(kv('Cutoff frequency', nf(1 / (2 * Math.PI * tau), 2) + ' Hz'));
      out.push(kv('Rise time (10-90%)', nf(2.2 * tau * 1000, 2) + ' ms'));
      out.push(kv('Full charge (5 tau)', nf(5 * tau * 1000, 2) + ' ms'));
      out.push(kv('Energy stored at full charge', nf(0.5 * C * vs * vs * 1000, 4) + ' mJ'));
      out.push(kv('Peak charging current', nf(vs / R * 1000, 3) + ' mA'));
      out.push('');
      out.push(sub('Charge curve (V = Vs x (1 - e^(-t/tau)))'));
      out.push(row(['tau', 'Time', 'Volts', 'Percent'], [-6, 11, 8, 8]));
      [0.5, 1, 2, 3, 4, 5].forEach((k) => {
        const t = k * tau;
        const vc = vs * (1 - Math.exp(-k));
        out.push(row([nf(k, 1), nf(t * 1000, 2) + ' ms', nf(vc, 3), nf((1 - Math.exp(-k)) * 100, 1) + '%'], [-6, 11, 8, 8]));
      });
      out.push('');
      const vAt = vs * (1 - Math.exp(-safeDiv(tcheck / 1000, tau, 0)));
      out.push(sub('At t = ' + nf(tcheck, 1) + ' ms'));
      out.push(kv('Charging voltage', nf(vAt, 4) + ' V (' + nf(safeDiv(vAt, vs, 0) * 100, 1) + '% of supply)'));
      out.push(kv('Capacitor current', nf(vs / R * Math.exp(-safeDiv(tcheck / 1000, tau, 0)) * 1000, 4) + ' mA'));
      out.push('');
      out.push(sub('Same capacitor, other resistors'));
      [1, 4.7, 10, 47, 100].forEach((rr) => {
        out.push(kv('  ' + nf(rr, 1) + ' kOhm', nf(rr * 1000 * C * 1000, 2) + ' ms, cutoff ' + nf(1 / (2 * Math.PI * rr * 1000 * C), 3) + ' Hz'));
      });
      out.push('', 'One tau charges to 63.2%. After five tau the capacitor is within 1% of the supply.');
      return out.join('\n');
    }
  });

  add({
    id: 'resistor-color-code-calculator',
    name: 'Resistor Color Code Calculator',
    group: 'Electronics Tools',
    desc: 'Decodes 4, 5 or 6 band resistor colours into value, tolerance range and temperature drift.',
    fields: [
      SEL('bands', 'Band count', [{ v: '4', l: '4 bands' }, { v: '5', l: '5 bands' }, { v: '6', l: '6 bands' }], '4'),
      SEL('b1', 'Band 1', ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'].map((c) => ({ v: c, l: c })), 'brown'),
      SEL('b2', 'Band 2', ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'].map((c) => ({ v: c, l: c })), 'black'),
      SEL('b3', 'Band 3 (5/6 band)', ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'].map((c) => ({ v: c, l: c })), 'red'),
      SEL('mult', 'Multiplier', ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white', 'gold', 'silver'].map((c) => ({ v: c, l: c })), 'red'),
      SEL('tol', 'Tolerance', ['brown', 'red', 'green', 'blue', 'violet', 'grey', 'gold', 'silver'].map((c) => ({ v: c, l: c })), 'gold'),
      SEL('tc', 'Temp coefficient (6 band)', ['brown', 'red', 'orange', 'yellow', 'blue', 'violet'].map((c) => ({ v: c, l: c })), 'brown')
    ],
    run(v) {
      const DIG = { black: 0, brown: 1, red: 2, orange: 3, yellow: 4, green: 5, blue: 6, violet: 7, grey: 8, white: 9 };
      const MULT = { black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, violet: 1e7, grey: 1e8, white: 1e9, gold: 0.1, silver: 0.01 };
      const TOL = { brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, grey: 0.05, gold: 5, silver: 10 };
      const TC = { brown: 100, red: 50, orange: 15, yellow: 25, blue: 10, violet: 5 };
      const bands = parseInt(v.bands, 10) || 4;
      const c1 = String(v.b1 || 'brown');
      const c2 = String(v.b2 || 'black');
      const c3 = String(v.b3 || 'red');
      const cm = String(v.mult || 'red');
      const ct = String(v.tol || 'gold');
      const out = [head('RESISTOR COLOUR CODE — ' + bands + ' BAND')];
      const d1 = DIG[c1] == null ? 0 : DIG[c1];
      const d2 = DIG[c2] == null ? 0 : DIG[c2];
      const d3 = DIG[c3] == null ? 0 : DIG[c3];
      const mult = MULT[cm] || 1;
      const tol = TOL[ct] == null ? 5 : TOL[ct];
      let sig = bands >= 5 ? d1 * 100 + d2 * 10 + d3 : d1 * 10 + d2;
      const value = sig * mult;
      const shown = value >= 1e6 ? nf(value / 1e6, 4) + ' MOhm' : value >= 1e3 ? nf(value / 1e3, 4) + ' kOhm' : nf(value, 4) + ' ohm';
      out.push(sub('Bands read'));
      const names = bands >= 5 ? [c1, c2, c3, cm, ct] : [c1, c2, cm, ct];
      const labels = bands >= 5 ? ['digit 1', 'digit 2', 'digit 3', 'multiplier', 'tolerance'] : ['digit 1', 'digit 2', 'multiplier', 'tolerance'];
      names.forEach((n, i) => {
        const detail = i < (bands >= 5 ? 3 : 2) ? String(DIG[n]) : i === (bands >= 5 ? 3 : 2) ? 'x' + nf(mult, 4) : '±' + nf(tol, 2) + '%';
        out.push(kv('  ' + labels[i], n + ' (' + detail + ')'));
      });
      if (bands === 6) out.push(kv('  temp coefficient', String(v.tc) + ' (' + nf(TC[String(v.tc)] || 100, 0) + ' ppm/K)'));
      out.push('');
      out.push(kv('Nominal value', shown));
      out.push(kv('Tolerance', '±' + nf(tol, 2) + '%'));
      out.push(kv('Range', nf(value * (1 - tol / 100), 2) + ' to ' + nf(value * (1 + tol / 100), 2) + ' ohm'));
      out.push(kv('E-series', tol <= 1 ? (tol <= 0.1 ? 'E96 / E192' : 'E96') : tol <= 2 ? 'E48 / E96' : 'E24'));
      if (bands === 6) {
        const tc = TC[String(v.tc)] || 100;
        out.push(kv('Drift over 50 deg C', '±' + nf(value * tc * 50 / 1e6, 4) + ' ohm'));
      }
      out.push('');
      out.push(sub('Colour key'));
      out.push(row(['Colour', 'Digit', 'Multiplier'], [-9, 6, 11]));
      Object.keys(DIG).forEach((c) => {
        out.push(row([c, String(DIG[c]), 'x' + nf(MULT[c], 4)], [-9, 6, 11]));
      });
      out.push('');
      out.push(kv('gold / silver multiplier', 'x0.1 / x0.01 (also tolerance ±5% / ±10%)'));
      out.push('Memory aid: BB ROY of Great Britain has a Very Good Wife.');
      return out.join('\n');
    }
  });

  add({
    id: 'resistors-in-series-calculator',
    name: 'Resistors in Series Calculator',
    group: 'Electronics Tools',
    desc: 'Adds series resistors, showing the voltage drop and power dissipated by each one.',
    fields: [
      TA('list', 'Resistor values (ohm, one per line)', '1000\n2200\n4700'),
      F('volt', 'Applied voltage (V)', 12),
      F('amp', 'Current limit (A, 0 = compute)', 0)
    ],
    run(v) {
      const vals = numList(v.list).filter((x) => x > 0);
      const vs = Math.max(0, num(v.volt, 12));
      const out = [head('SERIES RESISTORS')];
      if (!vals.length) { out.push('Enter one positive resistance per line.'); return out.join('\n'); }
      const total = vals.reduce((a, b) => a + b, 0);
      const i = vs / total;
      const rows = [];
      let acc = 0;
      vals.forEach((r, k) => {
        const drop = i * r;
        acc += drop;
        rows.push(row(['R' + (k + 1), nf(r, 2), nf(drop, 3), nf(i * 1000, 2), nf(i * i * r * 1000, 2)], [-5, 10, 9, 9, 9]));
      });
      out.push(sub('Chain at ' + nf(vs, 2) + ' V'));
      out.push(row(['#', 'Ohm', 'Volt drop', 'mA', 'mW'], [-5, 10, 9, 9, 9]));
      out.push(rows.join('\n'));
      out.push('');
      out.push(kv('Total resistance', nf(total, 3) + ' ohm'));
      out.push(kv('Current', nf(i * 1000, 3) + ' mA'));
      out.push(kv('Sum of drops', nf(acc, 3) + ' V (matches supply)'));
      out.push(kv('Total power', nf(vs * i, 4) + ' W'));
      out.push(kv('Largest share', 'R' + (vals.indexOf(Math.max.apply(null, vals)) + 1) + ' at ' + nf(Math.max.apply(null, vals) / total * 100, 1) + '% of the voltage'));
      out.push(kv('Midpoint voltage', nf(i * vals[0], 3) + ' V after the first resistor'));
      out.push('');
      out.push(sub('Design notes'));
      out.push(kv('Two equal resistors', nf(total / 2, 2) + ' ohm each halve the supply'));
      out.push(kv('Need 5 V from 12 V', 'ratio 0.4167 — R2/R1 = ' + nf(5 / 7, 4)));
      out.push(kv('Power per resistor at 2x margin', nf(vs * i / vals.length * 2, 3) + ' W typical'));
      out.push(kv('Tolerance stack (all 5%)', '±' + nf(total * 0.05, 1) + ' ohm worst case'));
      out.push('', 'Series: R_total = R1 + R2 + ...; the same current flows through every element and the drops add to the supply.');
      return out.join('\n');
    }
  });

  add({
    id: 'resonant-frequency-calculator',
    name: 'Resonant Frequency Calculator',
    group: 'Electronics Tools',
    desc: 'Finds LC resonant frequency, quality factor, bandwidth and impedance at resonance.',
    fields: [
      F('l', 'Inductance (mH)', 10),
      F('c', 'Capacitance (uF)', 10),
      F('r', 'Coil resistance (ohm)', 5),
      F('v', 'Drive voltage (V)', 10),
      SEL('top', 'Circuit', [{ v: 'series', l: 'Series LC' }, { v: 'parallel', l: 'Parallel LC' }], 'series')
    ],
    run(v) {
      const L = Math.max(1e-9, num(v.l, 10) / 1000);
      const C = Math.max(1e-12, num(v.c, 10) / 1e6);
      const r = Math.max(0.001, num(v.r, 5));
      const vs = Math.max(0, num(v.v, 10));
      const series = String(v.top || 'series') === 'series';
      const out = [head('LC RESONANCE — ' + (series ? 'SERIES' : 'PARALLEL'))];
      const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
      const w0 = 2 * Math.PI * f0;
      const xl = w0 * L;
      const q = xl / r;
      const bw = f0 / q;
      out.push(kv('Inductance', nf(L * 1000, 3) + ' mH'));
      out.push(kv('Capacitance', nf(C * 1e6, 3) + ' uF'));
      out.push(kv('Resonant frequency', nf(f0, 2) + ' Hz (' + nf(f0 / 1000, 3) + ' kHz)'));
      out.push(kv('Period', nf(1e6 / f0, 2) + ' us'));
      out.push(kv('Reactance at f0', nf(xl, 2) + ' ohm (XL = XC)'));
      out.push(kv('Quality factor Q', nf(q, 2)));
      out.push(kv('Bandwidth', nf(bw, 2) + ' Hz'));
      out.push(kv('Lower / upper cutoff', nf(Math.max(0, f0 - bw / 2), 1) + ' / ' + nf(f0 + bw / 2, 1) + ' Hz'));
      out.push(kv('Impedance at f0', series ? nf(r, 2) + ' ohm (minimum)' : nf(r * (1 + q * q), 1) + ' ohm (maximum, tank)'));
      const zAt = series ? r : r;
      const iAt = vs / zAt;
      out.push(kv('Current at f0', nf(iAt, 2) + ' A'));
      if (series) {
        out.push(kv('Voltage across L and C', nf(iAt * xl, 1) + ' V each (Q times the drive)'));
        out.push(kv('Capacitor rating needed', nf(iAt * xl * 1.5, 0) + ' V minimum'));
      }
      out.push('');
      out.push(sub('Response around resonance'));
      out.push(row(['Frequency', 'XL', 'XC', 'Gain'], [-13, 9, 9, 8]));
      [0.8, 0.9, 0.95, 1, 1.05, 1.1, 1.2].forEach((k) => {
        const f = f0 * k;
        const zl = 2 * Math.PI * f * L;
        const zc = 1 / (2 * Math.PI * f * C);
        const z = series ? Math.sqrt(r * r + (zl - zc) * (zl - zc)) : 1 / Math.sqrt(1 / (r * r) + Math.pow(1 / zl - 1 / zc, 2));
        out.push(row([nf(f, 1) + ' Hz', nf(zl, 1), nf(zc, 1), nf(safeDiv(iAt, vs / z, 0), 3) + 'x'], [-13, 9, 9, 8]));
      });
      out.push('');
      out.push(sub('Tuning'));
      out.push(kv('To halve f0', 'quadruple L or C'));
      out.push(kv('To double f0', 'quarter L or C'));
      out.push(kv('Capacitor for a target f', nf(1 / (Math.pow(2 * Math.PI * f0, 2) * L) * 1e6, 3) + ' uF at this L'));
      out.push('', 'f0 = 1 / (2*pi*sqrt(LC)). At resonance the reactances cancel; Q = XL/R sets how sharp the peak is.');
      return out.join('\n');
    }
  });

  add({
    id: 'room-lighting-calculator',
    name: 'Room Lighting Calculator',
    group: 'Electronics Tools',
    desc: 'Computes lumens needed for a room from its use and size, then the fixture count, layout and running cost.',
    fields: [
      F('len', 'Room length (m)', 5),
      F('wid', 'Room width (m)', 4),
      F('hgt', 'Ceiling height (m)', 2.8),
      SEL('use', 'Room use', [
        { v: '150', l: 'Living room (150 lux)' },
        { v: '100', l: 'Bedroom (100 lux)' },
        { v: '300', l: 'Kitchen (300 lux)' },
        { v: '500', l: 'Office / study (500 lux)' },
        { v: '200', l: 'Bathroom (200 lux)' },
        { v: '100', l: 'Garage / store (100 lux)' },
        { v: '750', l: 'Workshop detail (750 lux)' }
      ], '300'),
      F('lumen', 'Lumens per fixture', 1600),
      F('watt', 'Watts per fixture', 18),
      F('hours', 'Hours per day', 5),
      F('rate', 'Rate per kWh', 8)
    ],
    run(v) {
      const len = Math.max(0.5, num(v.len, 5));
      const wid = Math.max(0.5, num(v.wid, 4));
      const hgt = Math.max(1.8, num(v.hgt, 2.8));
      const lux = Math.max(10, num(v.use, 300));
      const lumen = Math.max(50, num(v.lumen, 1600));
      const watt = Math.max(1, num(v.watt, 18));
      const hours = clamp(num(v.hours, 5), 0, 24);
      const rate = Math.max(0, num(v.rate, 8));
      const area = len * wid;
      const volume = area * hgt;
      const util = 0.7;
      const maint = 0.8;
      const needed = lux * area;
      const delivered = needed / (util * maint);
      const count = Math.max(1, Math.ceil(delivered / lumen));
      const out = [head('ROOM LIGHTING')];
      out.push(kv('Room', nf(len, 2) + ' x ' + nf(wid, 2) + ' m, ' + nf(area, 2) + ' sq m'));
      out.push(kv('Ceiling height', nf(hgt, 2) + ' m, volume ' + nf(volume, 1) + ' cu m'));
      out.push(kv('Target illuminance', nf(lux, 0) + ' lux'));
      out.push(kv('Utilisation / maintenance', nf(util, 2) + ' / ' + nf(maint, 2)));
      out.push(kv('Lumens on the surface', grp(needed) + ' lm'));
      out.push(kv('Lumens fixtures must emit', grp(delivered) + ' lm'));
      out.push(kv('Fixtures required', count + ' x ' + grp(lumen) + ' lm'));
      const cols = Math.ceil(Math.sqrt(count * len / wid));
      const rowsN = Math.ceil(count / cols);
      out.push(kv('Suggested grid', cols + ' columns x ' + rowsN + ' rows'));
      out.push(kv('Spacing', nf(len / cols, 2) + ' m along length, ' + nf(wid / rowsN, 2) + ' m across'));
      const totalLumens = count * lumen * util * maint;
      const achieved = totalLumens / area;
      out.push(kv('Achieved illuminance', nf(achieved, 0) + ' lux (' + nf(achieved / lux * 100, 1) + '% of target)'));
      out.push(kv('Lumens per sq m', nf(totalLumens / area, 0)));
      out.push('');
      out.push(sub('Power and cost'));
      out.push(kv('Connected load', nf(count * watt, 1) + ' W'));
      out.push(kv('Watts per sq m', nf(count * watt / area, 2) + ' W/sq m'));
      out.push(kv('Energy per year', nf(count * watt * hours * 365 / 1000, 1) + ' kWh'));
      out.push(kv('Cost per year', money(count * watt * hours * 365 / 1000 * rate)));
      out.push(kv('Efficacy of chosen lamp', nf(lumen / watt, 0) + ' lm/W'));
      out.push('');
      out.push(sub('Sanity checks'));
      out.push(kv('Mounting height guide', nf(hgt - 0.75, 2) + ' m above desk, spacing <= ' + nf((hgt - 0.75) * 1.5, 2) + ' m'));
      out.push(kv('Task light for desk', Math.max(1, Math.round(500 / lumen * 1.6)) + ' additional fixture(s) at 500 lux local'));
      out.push(kv('Wall wash accent', nf(totalLumens * 0.15, 0) + ' lm on one wall'));
      out.push('', 'Lumens needed = lux x area / (utilisation x maintenance). Recheck after lamp ageing: LEDs lose about 20% output over 25,000 h.');
      return out.join('\n');
    }
  });

  add({
    id: 'series-parallel-capacitor-calculator',
    name: 'Series/Parallel Capacitor Calculator',
    group: 'Electronics Tools',
    desc: 'Combines capacitors in series or parallel and reports stored energy and voltage sharing.',
    fields: [
      SEL('mode', 'Connection', [{ v: 'series', l: 'Series' }, { v: 'parallel', l: 'Parallel' }], 'series'),
      TA('list', 'Capacitance values (uF, one per line)', '10\n22\n47'),
      F('volt', 'Voltage across the bank (V)', 25),
      F('esr', 'ESR per capacitor (ohm)', 0.1)
    ],
    run(v) {
      const vals = numList(v.list).filter((x) => x > 0);
      const vs = Math.max(0, num(v.volt, 25));
      const esr = Math.max(0, num(v.esr, 0.1));
      const out = [head('CAPACITORS IN ' + (String(v.mode) === 'parallel' ? 'PARALLEL' : 'SERIES'))];
      if (!vals.length) { out.push('Enter at least one positive capacitance.'); return out.join('\n'); }
      const series = String(v.mode || 'series') !== 'parallel';
      let total;
      if (series) {
        const inv = vals.reduce((a, c) => a + 1 / c, 0);
        total = 1 / inv;
      } else {
        total = vals.reduce((a, c) => a + c, 0);
      }
      const energy = 0.5 * total * 1e-6 * vs * vs;
      out.push(kv('Capacitors', vals.map((c) => nf(c, 1) + ' uF').join(' + ')));
      out.push(kv('Total capacitance', nf(total, 3) + ' uF'));
      out.push(kv('Stored energy at ' + nf(vs, 0) + ' V', nf(energy * 1000, 3) + ' mJ'));
      out.push(kv('Charge Q = CV', nf(total * 1e-6 * vs * 1e6, 2) + ' uC'));
      out.push(kv('Equivalent ESR', nf(series ? esr * vals.length : safeDiv(esr, vals.length, 0), 4) + ' ohm'));
      out.push(kv('Ripple current rating', 'check per part at the operating frequency'));
      out.push('');
      out.push(sub('Voltage across each part'));
      const rows = [];
      if (series) {
        const q = total * vs;
        vals.forEach((c, i) => {
          const vc = q / c;
          rows.push(row(['C' + (i + 1), nf(c, 2), nf(vc, 3), nf(0.5 * c * 1e-6 * vc * vc * 1000, 3), vc > vs ? 'check' : 'ok'], [-5, 9, 9, 10, 6]));
        });
        out.push(row(['#', 'uF', 'Volts', 'mJ', 'Fit'], [-5, 9, 9, 10, 6]));
        out.push(rows.join('\n'));
        out.push('', kv('Smallest capacitor takes the most volts', 'yes — series strings need equal values or balancing resistors'));
        out.push(kv('Balance resistor suggestion', nf(1e6 / Math.max(1, vals.length), 0) + ' ohm 1 W across each'));
      } else {
        vals.forEach((c, i) => {
          rows.push(row(['C' + (i + 1), nf(c, 2), nf(vs, 2), nf(0.5 * c * 1e-6 * vs * vs * 1000, 3), 'ok'], [-5, 9, 9, 10, 6]));
        });
        out.push(row(['#', 'uF', 'Volts', 'mJ', 'Fit'], [-5, 9, 9, 10, 6]));
        out.push(rows.join('\n'));
        out.push('', kv('Every part sees the full', nf(vs, 2) + ' V — rate each capacitor above it'));
      }
      out.push('');
      out.push(sub('For the same parts the other way'));
      const alt = series ? vals.reduce((a, c) => a + c, 0) : 1 / vals.reduce((a, c) => a + 1 / c, 0);
      out.push(kv(series ? 'Parallel instead' : 'Series instead', nf(alt, 3) + ' uF'));
      out.push(kv('Energy in that arrangement', nf(0.5 * alt * 1e-6 * vs * vs * 1000, 3) + ' mJ'));
      out.push('', 'Series capacitors add like parallel resistors (1/C total = sum of 1/C); parallel capacitors simply add.');
      return out.join('\n');
    }
  });

  add({
    id: 'transformer-calculator',
    name: 'Transformer Calculator',
    group: 'Electronics Tools',
    desc: 'Works out turns ratio, winding currents, wire sizes and fuse rating for a mains transformer.',
    fields: [
      F('vp', 'Primary voltage (V)', 230),
      F('vs', 'Secondary voltage (V)', 12),
      F('kva', 'Transformer rating (kVA)', 0.5),
      F('freq', 'Frequency (Hz)', 50),
      SEL('phase', 'Phase', [{ v: '1', l: 'Single phase' }, { v: '3', l: 'Three phase' }], '1'),
      F('eff', 'Efficiency (%)', 92)
    ],
    run(v) {
      const vp = Math.max(1, num(v.vp, 230));
      const vs = Math.max(0.1, num(v.vs, 12));
      const kva = Math.max(0.001, num(v.kva, 0.5));
      const f = clamp(num(v.freq, 50), 10, 400);
      const three = String(v.phase) === '3';
      const eff = clamp(num(v.eff, 92), 50, 99.9) / 100;
      const out = [head('TRANSFORMER DESIGN')];
      const ratio = vp / vs;
      const ip = kva * 1000 / vp * (three ? 1 / Math.sqrt(3) : 1);
      const is = kva * 1000 / vs * (three ? 1 / Math.sqrt(3) : 1);
      const coreCm2 = 1.1 * Math.sqrt(kva * 1000) * Math.sqrt(50 / f);
      const vPerTurn = 4.44 * f * 1.2 * coreCm2 * 1e-4;
      const turnsPrimary = vp / Math.max(vPerTurn, 1e-9);
      out.push(kv('Primary / secondary', nf(vp, 1) + ' V / ' + nf(vs, 1) + ' V'));
      out.push(kv('Rating', nf(kva, 3) + ' kVA (' + nf(kva * eff, 3) + ' kW output)'));
      out.push(kv('Turns ratio', nf(ratio, 3) + ' : 1'));
      out.push(kv('Turns per volt', nf(1 / Math.max(vPerTurn, 1e-9), 2) + ' at this core size'));
      out.push(kv('Primary current', nf(ip, 3) + ' A'));
      out.push(kv('Secondary current', nf(is, 3) + ' A'));
      out.push(kv('Copper wire (3 A/sq mm)', nf(Math.sqrt(ip / 3 / Math.PI) * 2, 2) + ' mm dia primary, ' + nf(Math.sqrt(is / 3 / Math.PI) * 2, 2) + ' mm dia secondary'));
      out.push(kv('Fuse (primary, 1.5x)', nf(ip * 1.5, 2) + ' A slow-blow'));
      out.push(kv('Core area estimate', nf(coreCm2, 1) + ' sq cm (EI, 1.2 T)'));
      out.push(kv('Volts per turn', nf(vPerTurn, 3) + ' V/turn'));
      out.push(kv('Primary turns', grp(turnsPrimary) + ' approx.'));
      out.push('');
      out.push(sub('Loading table'));
      out.push(row(['Load %', 'kVA', 'Primary A', 'Secondary A', 'Losses W'], [-7, 8, 10, 11, 9]));
      [25, 50, 75, 100, 125].forEach((l) => {
        const k = l / 100;
        const loss = kva * 1000 * (1 / eff - 1) * k * k;
        out.push(row([String(l), nf(kva * k, 3), nf(ip * k, 2), nf(is * k, 2), nf(loss, 1)], [-7, 8, 10, 11, 9]));
      });
      out.push('');
      out.push(sub('Practical notes'));
      out.push(kv('Voltage regulation', 'expect 3-8% droop at full load on small EI cores'));
      out.push(kv('No-load current', nf(ip * 0.06, 3) + ' A typical for a ' + nf(kva, 2) + ' kVA unit'));
      out.push(kv('Temperature rise', 'design for 40-50 K above ambient in open frame'));
      out.push(kv('Secondary protection', nf(is * 1.25, 1) + ' A fuse or breaker'));
      out.push('', 'Turns ratio = Vp/Vs; currents scale inversely. Keep flux density near 1.2 T to avoid saturation and hum.');
      return out.join('\n');
    }
  });

  const AWG = {
    '14': { d: 1.628, a: 2.081, ohm: 8.286, amp: 15 },
    '12': { d: 2.053, a: 3.309, ohm: 5.211, amp: 20 },
    '10': { d: 2.588, a: 5.261, ohm: 3.277, amp: 30 },
    '8': { d: 3.264, a: 8.367, ohm: 2.061, amp: 40 },
    '6': { d: 4.115, a: 13.3, ohm: 1.296, amp: 55 },
    '4': { d: 5.189, a: 21.15, ohm: 0.815, amp: 70 },
    '2': { d: 6.544, a: 33.62, ohm: 0.513, amp: 95 },
    '1/0': { d: 8.252, a: 53.49, ohm: 0.323, amp: 125 },
    '2/0': { d: 9.266, a: 67.43, ohm: 0.256, amp: 145 },
    '3/0': { d: 10.4, a: 85.01, ohm: 0.203, amp: 165 },
    '4/0': { d: 11.68, a: 107.2, ohm: 0.161, amp: 195 }
  };
  const gaugeOpts = Object.keys(AWG).map((k) => ({ v: k, l: k + ' AWG' }));

  add({
    id: 'voltage-drop-calculator',
    name: 'Voltage Drop Calculator',
    group: 'Electronics Tools',
    desc: 'Calculates cable voltage drop and loss for a run, then finds the smallest gauge that meets a 3% limit.',
    fields: [
      F('volt', 'Supply voltage (V)', 230),
      F('amp', 'Load current (A)', 20),
      F('len', 'One-way cable length (m)', 30),
      SEL('gauge', 'Conductor size', gaugeOpts, '4'),
      SEL('phase', 'System', [{ v: '1', l: 'Single phase (2 wires)' }, { v: '3', l: 'Three phase' }], '1'),
      SEL('mat', 'Conductor material', [{ v: 'cu', l: 'Copper' }, { v: 'al', l: 'Aluminium' }], 'cu'),
      F('limit', 'Allowed drop (%)', 3)
    ],
    run(v) {
      const volt = Math.max(1, num(v.volt, 230));
      const amp = Math.max(0, num(v.amp, 20));
      const len = Math.max(0, num(v.len, 30));
      const gauge = String(v.gauge || '4');
      const three = String(v.phase) === '3';
      const al = String(v.mat) === 'al';
      const limit = clamp(num(v.limit, 3), 0.5, 15);
      const out = [head('VOLTAGE DROP')];
      const base = AWG[gauge];
      if (!base) { out.push('Choose a conductor size from the list.'); return out.join('\n'); }
      const factor = al ? 1.64 : 1;
      const ohmPerKm = base.ohm * factor;
      const rRun = ohmPerKm / 1000 * len * (three ? 1 : 2);
      const vd = amp * rRun;
      const dropPct = vd / volt * 100;
      const loss = amp * amp * rRun;
      out.push(kv('Cable', gauge + ' AWG ' + (al ? 'aluminium' : 'copper') + ', ' + nf(len, 1) + ' m one way'));
      out.push(kv('Loop resistance', nf(rRun, 4) + ' ohm'));
      out.push(kv('Voltage at load', nf(volt - vd, 2) + ' V'));
      out.push(kv('Voltage drop', nf(vd, 2) + ' V (' + nf(dropPct, 2) + '%)'));
      out.push(kv('Drop limit', nf(limit, 1) + '% = ' + nf(volt * limit / 100, 2) + ' V'));
      out.push(kv('Verdict', dropPct <= limit ? 'PASS' : 'FAIL — go up in size'));
      out.push(kv('Cable loss', nf(loss, 2) + ' W'));
      out.push(kv('Loss per metre', nf(safeDiv(loss, len, 0), 3) + ' W/m'));
      out.push('');
      out.push(sub('Gauge sweep for this run'));
      out.push(row(['AWG', 'mm2', 'Volt drop', '%', 'Loss W'], [-5, 7, 10, 7, 8]));
      let smallest = '';
      ['14', '12', '10', '8', '6', '4', '2', '1/0', '2/0', '3/0', '4/0'].forEach((g) => {
        const d = AWG[g];
        const rr = d.ohm * factor / 1000 * len * (three ? 1 : 2);
        const vv = amp * rr;
        const pp = vv / volt * 100;
        out.push(row([g, nf(d.a, 2), nf(vv, 2), nf(pp, 2), nf(amp * amp * rr, 1)], [-5, 7, 10, 7, 8]));
        if (!smallest && pp <= limit) smallest = g;
      });
      out.push('');
      out.push(kv('Smallest gauge meeting limit', smallest ? smallest + ' AWG (' + nf(AWG[smallest].a, 2) + ' sq mm)' : 'none listed — shorten the run'));
      out.push(kv('Max length at limit', nf(safeDiv(volt * limit / 100, amp * ohmPerKm / 1000 * (three ? 1 : 2), 0), 1) + ' m'));
      out.push(kv('Ampacity of selected cable', AWG[gauge].amp + ' A (60 deg C, in conduit)'));
      out.push('', 'Single phase: VD = 2 x I x R x L. Three phase: VD = sqrt(3) x I x R x L. Keep drops under 3% for feeders and 5% overall.');
      return out.join('\n');
    }
  });

  add({
    id: 'wire-gauge-calculator',
    name: 'Wire Gauge Calculator',
    group: 'Electronics Tools',
    desc: 'Converts between AWG and square millimetres, with diameter, resistance, ampacity and fusing current.',
    fields: [
      SEL('mode', 'Direction', [{ v: 'awg', l: 'AWG -> mm2' }, { v: 'mm2', l: 'mm2 -> nearest AWG' }], 'awg'),
      SEL('gauge', 'Wire gauge', gaugeOpts.concat([{ v: '16', l: '16 AWG' }, { v: '18', l: '18 AWG' }, { v: '20', l: '20 AWG' }, { v: '22', l: '22 AWG' }, { v: '24', l: '24 AWG' }, { v: '1', l: '1 AWG' }, { v: '3', l: '3 AWG' }]), '12'),
      F('mm2', 'Cross-section (sq mm)', 4),
      F('amp', 'Current to check (A)', 15),
      F('len', 'Run length one way (m)', 10)
    ],
    run(v) {
      const mode = String(v.mode || 'awg');
      const out = [head('WIRE GAUGE')];
      const extra = { '16': { d: 1.291, a: 1.309, ohm: 13.17, amp: 10 }, '18': { d: 1.024, a: 0.823, ohm: 20.95, amp: 7 }, '20': { d: 0.812, a: 0.518, ohm: 33.31, amp: 5 }, '22': { d: 0.644, a: 0.326, ohm: 52.96, amp: 3 }, '24': { d: 0.511, a: 0.205, ohm: 84.22, amp: 2 }, '1': { d: 7.348, a: 42.41, ohm: 0.407, amp: 110 }, '3': { d: 5.827, a: 26.67, ohm: 0.646, amp: 85 } };
      const all = Object.assign({}, AWG, extra);
      const amp = Math.max(0, num(v.amp, 15));
      const len = Math.max(0, num(v.len, 10));
      let key;
      if (mode === 'mm2') {
        const target = Math.max(0.01, num(v.mm2, 4));
        let best = '12';
        let diff = Infinity;
        Object.keys(all).forEach((k) => {
          const d = Math.abs(all[k].a - target);
          if (d < diff) { diff = d; best = k; }
        });
        key = best;
        out.push(kv('Requested cross-section', nf(target, 3) + ' sq mm'));
        out.push(kv('Nearest standard', best + ' AWG at ' + nf(all[best].a, 3) + ' sq mm'));
        const above = Object.keys(all).filter((k) => all[k].a >= target).sort((a, b) => all[a].a - all[b].a)[0];
        if (above && above !== best) out.push(kv('Next size up', above + ' AWG at ' + nf(all[above].a, 3) + ' sq mm'));
      } else {
        key = String(v.gauge || '12');
        if (!all[key]) { out.push('Unknown gauge — pick one from the list.'); return out.join('\n'); }
      }
      const d = all[key];
      out.push('');
      out.push(kv('Gauge', key + ' AWG'));
      out.push(kv('Diameter', nf(d.d, 3) + ' mm (' + nf(d.d * 0.03937, 4) + ' inch)'));
      out.push(kv('Cross-section', nf(d.a, 3) + ' sq mm (' + nf(d.a * 1973.5, 0) + ' cmil)'));
      out.push(kv('Resistance', nf(d.ohm, 3) + ' ohm/km (' + nf(d.ohm * 0.3048, 3) + ' ohm/1000 ft)'));
      out.push(kv('Typical ampacity', d.amp + ' A (60 deg C, conduit)'));
      out.push(kv('Fusing current (approx.)', nf(d.amp * 2.5, 0) + ' A for short durations'));
      const rRun = d.ohm / 1000 * len * 2;
      const vd = amp * rRun;
      out.push('');
      out.push(sub('Run check: ' + nf(amp, 1) + ' A over ' + nf(len, 1) + ' m'));
      out.push(kv('Loop resistance', nf(rRun, 4) + ' ohm'));
      out.push(kv('Voltage drop at 230 V', nf(vd, 2) + ' V (' + nf(vd / 230 * 100, 2) + '%)'));
      out.push(kv('Power lost in cable', nf(amp * amp * rRun, 2) + ' W'));
      out.push(kv('Ampacity verdict', amp <= d.amp ? 'within the 60 deg C rating' : 'over rating — derate or upsize'));
      out.push(kv('Current density', nf(amp / d.a, 2) + ' A/sq mm'));
      out.push('');
      out.push(sub('Nearest sizes'));
      out.push(row(['AWG', 'mm', 'mm2', 'ohm/km', 'A'], [5, 7, 8, 9, 5]));
      Object.keys(all).sort((a, b) => all[a].a - all[b].a).forEach((k) => {
        out.push(row([k, nf(all[k].d, 2), nf(all[k].a, 2), nf(all[k].ohm, 2), String(all[k].amp)], [5, 7, 8, 9, 5]));
      });
      out.push('', 'Every three AWG steps roughly halves the area and doubles the resistance (about 20% change per step).');
      return out.join('\n');
    }
  });

  /* ==================================================================
     ENCODERS AND DECODERS
     ================================================================== */

  const sha256Words = (bytes) => {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const data = [];
    for (let i = 0; i < bytes.length; i++) data.push(bytes[i] & 255);
    const bitLen = bytes.length * 8;
    data.push(0x80);
    while (data.length % 64 !== 56) data.push(0);
    const hi = Math.floor(bitLen / 4294967296);
    const lo = bitLen >>> 0;
    data.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    data.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    const w = new Array(64);
    for (let off = 0; off < data.length; off += 64) {
      for (let t = 0; t < 16; t++) {
        w[t] = ((data[off + 4 * t] << 24) | (data[off + 4 * t + 1] << 16) | (data[off + 4 * t + 2] << 8) | data[off + 4 * t + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t++) {
        const x = w[t - 15];
        const y = w[t - 2];
        const s0 = (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) >>> 0;
        const s1 = (rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10)) >>> 0;
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let t = 0; t < 64; t++) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ (~e & g)) >>> 0;
        const t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H;
  };
  const utf8Bytes = (str) => {
    const s = String(str == null ? '' : str);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const c2 = s.charCodeAt(++i);
        const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  };
  const hexOf = (words) => words.map((x) => ('00000000' + (x >>> 0).toString(16)).slice(-8)).join('');
  const b64Bytes = (bytes) => {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const b0 = bytes[i] & 255;
      const b1 = i + 1 < bytes.length ? bytes[i + 1] & 255 : 0;
      const b2 = i + 2 < bytes.length ? bytes[i + 2] & 255 : 0;
      out += A[b0 >> 2] + A[((b0 & 3) << 4) | (b1 >> 4)] + (i + 1 < bytes.length ? A[((b1 & 15) << 2) | (b2 >> 6)] : '=') + (i + 2 < bytes.length ? A[b2 & 63] : '=');
    }
    return out;
  };
  const b64url = (bytes) => b64Bytes(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const hmacSha256 = (keyStr, msgStr) => {
    let key = utf8Bytes(keyStr);
    if (key.length > 64) key = sha256Words(key).flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
    const block = new Array(64).fill(0);
    for (let i = 0; i < key.length; i++) block[i] = key[i];
    const ipad = block.map((b) => b ^ 0x36);
    const opad = block.map((b) => b ^ 0x5c);
    const inner = sha256Words(ipad.concat(utf8Bytes(msgStr))).flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
    return hexOf(sha256Words(opad.concat(inner)));
  };

  add({
    id: 'atbash-cipher-tool',
    name: 'Atbash Cipher Tool',
    group: 'Encoders And Decoders',
    desc: 'Swaps each letter with its mirror in the alphabet (A-Z, a-z and 0-9) with the same routine for encode and decode.',
    fields: [
      TA('text', 'Text', 'The quick brown fox jumps over 13 lazy dogs.'),
      SEL('mode', 'Mode', [{ v: 'enc', l: 'Encode' }, { v: 'dec', l: 'Decode' }], 'enc'),
      SEL('keep', 'Non-letters', [{ v: 'keep', l: 'Keep punctuation and spaces' }, { v: 'strip', l: 'Remove them' }], 'keep')
    ],
    run(v) {
      const text = clean(v.text);
      const strip = String(v.keep) === 'strip';
      const out = [head('ATBASH CIPHER')];
      if (!text.trim()) { out.push('Type some text to mirror.'); return out.join('\n'); }
      let changed = 0;
      let untouched = 0;
      const res = text.split('').map((ch) => {
        const c = ch.charCodeAt(0);
        if (c >= 65 && c <= 90) { changed++; return String.fromCharCode(90 - (c - 65)); }
        if (c >= 97 && c <= 122) { changed++; return String.fromCharCode(122 - (c - 97)); }
        if (c >= 48 && c <= 57) { return String.fromCharCode(57 - (c - 48)); }
        if (strip && !/[ \n]/.test(ch)) { untouched++; return ''; }
        return ch;
      }).join('');
      out.push(kv('Mode', String(v.mode) === 'dec' ? 'Decode (self-inverse)' : 'Encode'));
      out.push(kv('Characters mirrored', grp(changed)));
      if (strip) out.push(kv('Punctuation removed', grp(untouched)));
      out.push('');
      out.push(sub('Output'));
      out.push(res.trim());
      out.push('');
      out.push(sub('Mapping used'));
      out.push('  A<->Z  B<->Y  C<->X  D<->W  E<->V  F<->U  G<->T  H<->S');
      out.push('  I<->R  J<->Q  K<->P  L<->O  M<->N  0<->9  1<->8  2<->7');
      out.push('');
      out.push('Atbash is reciprocal: running it twice returns the original text. It appears in the Hebrew alphabet and in classical cipher puzzles.');
      return out.join('\n');
    }
  });

  add({
    id: 'jwt-generator',
    name: 'JWT Generator',
    group: 'Encoders And Decoders',
    desc: 'Builds a signed HS256 JWT with a real SHA-256 HMAC, showing header, payload, signature and expiry.',
    fields: [
      TA('header', 'Header JSON', '{"alg":"HS256","typ":"JWT"}'),
      TA('payload', 'Payload JSON', '{"sub":"1234567890","name":"Asha Verma","iat":1798752000,"exp":1798755600}'),
      X('secret', 'Signing secret', 'dev-secret-change-me'),
      SEL('alg', 'Algorithm', [{ v: 'HS256', l: 'HS256 (HMAC-SHA256)' }], 'HS256')
    ],
    run(v) {
      const out = [head('JWT BUILDER — HS256')];
      const header = String(v.header == null ? '' : v.header).trim() || '{"alg":"HS256","typ":"JWT"}';
      const payload = String(v.payload == null ? '' : v.payload).trim();
      const secret = String(v.secret == null ? '' : v.secret);
      if (!payload) { out.push('Enter a JSON payload, for example {"sub":"user-1","exp":1767229200}.'); return out.join('\n'); }
      let h;
      let pl;
      try { h = JSON.parse(header); } catch (e) { out.push('Header is not valid JSON: ' + e.message); return out.join('\n'); }
      try { pl = JSON.parse(payload); } catch (e) { out.push('Payload is not valid JSON: ' + e.message); return out.join('\n'); }
      if (!secret) out.push('Warning: empty secret produces an unsigned-looking token that no server should trust.', '');
      if (!h || typeof h !== 'object') h = { alg: 'HS256', typ: 'JWT' };
      h.alg = 'HS256';
      if (!h.typ) h.typ = 'JWT';
      const segH = b64url(utf8Bytes(JSON.stringify(h)));
      const segP = b64url(utf8Bytes(JSON.stringify(pl)));
      const signingInput = segH + '.' + segP;
      const sigHex = hmacSha256(secret, signingInput);
      const sigBytes = [];
      for (let i = 0; i < sigHex.length; i += 2) sigBytes.push(parseInt(sigHex.substr(i, 2), 16));
      const token = signingInput + '.' + b64url(sigBytes);
      out.push(kv('Header', JSON.stringify(h)));
      out.push(kv('Payload keys', Object.keys(pl).join(', ') || '(none)'));
      out.push(kv('Signature hex', sigHex));
      out.push(kv('Token length', token.length + ' characters'));
      if (pl.exp != null) {
        const exp = Number(pl.exp);
        if (Number.isFinite(exp)) {
          const ms = exp * 1000;
          const d = new Date(ms);
          out.push(kv('Expires (exp)', Number.isNaN(d.getTime()) ? 'value out of range' : d.toISOString() + ' UTC'));
          const now = 1798752000;
          out.push(kv('Relative to 1 Jan 2027 UTC', nf((exp - now) / 60, 1) + ' minutes'));
        }
      }
      if (pl.iat != null && Number.isFinite(Number(pl.iat))) {
        const d2 = new Date(Number(pl.iat) * 1000);
        out.push(kv('Issued (iat)', Number.isNaN(d2.getTime()) ? 'value out of range' : d2.toISOString() + ' UTC'));
      }
      out.push('');
      out.push(sub('Signed token'));
      out.push(token);
      out.push('');
      out.push(sub('Parts'));
      out.push('  header    ' + segH);
      out.push('  payload   ' + segP);
      out.push('  signature ' + b64url(sigBytes));
      out.push('');
      out.push(sub('Server-side check (Node)'));
      out.push('  const [h2,p2] = token.split(".");');
      out.push('  const expected = crypto.createHmac("sha256", secret).update(h2+"."+p2).digest("base64url");');
      out.push('  if (expected !== token.split(".")[2]) throw new Error("bad signature");');
      out.push('');
      out.push('The payload is only base64url encoded, never encrypted: anyone holding the token can read it. Keep secrets out of it and always verify the signature on the server.');
      return out.join('\n');
    }
  });

  const MORSE = {
    a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
    k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
    u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.',
    '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-',
    '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-', '@': '.--.-.'
  };
  const MORSE_REV = (() => {
    const m = {};
    Object.keys(MORSE).forEach((k) => { m[MORSE[k]] = k; });
    return m;
  })();

  add({
    id: 'morse-code-decoder',
    name: 'Morse Code Decoder',
    group: 'Encoders And Decoders',
    desc: 'Decodes dots, dashes and spacing back into text, handling slashes, pipes and uneven gaps.',
    fields: [
      TA('code', 'Morse code', '.... . .-.. .-.. --- / .-- --- .-. .-.. -..'),
      SEL('gap', 'Letter gaps written as', [{ v: 'space', l: 'Spaces between letters' }, { v: 'slash', l: 'Slashes between letters' }], 'space'),
      SEL('speed', 'Keying speed (WPM)', [{ v: '12', l: '12 WPM (beginner)' }, { v: '20', l: '20 WPM' }, { v: '25', l: '25 WPM (exam)' }], '20')
    ],
    run(v) {
      const raw = String(v.code == null ? '' : v.code).trim();
      const out = [head('MORSE CODE DECODER')];
      if (!raw) { out.push('Paste morse such as ".... . .-.. .-.. ---".'); return out.join('\n'); }
      const norm = raw.replace(/\r/g, '').replace(/[|]/g, '/').replace(/\n+/g, ' / ').replace(/\s+/g, ' ').trim();
      const words = norm.split(/\s*\/\s*/);
      const decodedWords = [];
      const unknown = [];
      let letters = 0;
      words.forEach((word) => {
        const parts = word.trim().split(/\s+/).filter(Boolean);
        const lettersOut = [];
        parts.forEach((codes) => {
          if (/^[.\-]+$/.test(codes)) {
            const ch = MORSE_REV[codes];
            if (ch) { lettersOut.push(ch); letters++; } else { lettersOut.push('?'); unknown.push(codes); }
          } else {
            const pieces = codes.split(/(?<=\-)(?=\.)|(?<=\.)(?=\-)/);
            pieces.forEach((p) => {
              if (!p) return;
              const ch = MORSE_REV[p];
              if (ch) { lettersOut.push(ch); letters++; } else { lettersOut.push('?'); unknown.push(p); }
            });
          }
        });
        if (lettersOut.length) decodedWords.push(lettersOut.join(''));
      });
      const text = decodedWords.join(' ');
      const wpm = clamp(num(v.speed, 20), 5, 60);
      const unit = 1200 / wpm;
      out.push(kv('Symbols received', grp((norm.match(/[.\-]/g) || []).length) + ' dots/dashes'));
      out.push(kv('Words decoded', grp(decodedWords.length)));
      out.push(kv('Letters decoded', grp(letters)));
      out.push('');
      out.push(sub('Plain text'));
      out.push(text || '(nothing recognised)');
      out.push('');
      out.push(sub('Timing at ' + nf(wpm, 0) + ' WPM'));
      out.push(kv('Dit', nf(unit, 1) + ' ms'));
      out.push(kv('Dah', nf(unit * 3, 1) + ' ms'));
      out.push(kv('Gap inside a letter', nf(unit, 1) + ' ms'));
      out.push(kv('Gap between letters', nf(unit * 3, 1) + ' ms'));
      out.push(kv('Gap between words', nf(unit * 7, 1) + ' ms'));
      if (unknown.length) {
        out.push('');
        out.push(sub('Unrecognised groups'));
        out.push('  ' + unknown.slice(0, 10).join('  '));
      }
      out.push('');
      out.push('Morse has no case: the decoder returns lower case. Numbers and punctuation are decoded where they follow the ITU table.');
      return out.join('\n');
    }
  });

  add({
    id: 'morse-code-generator',
    name: 'Morse Code Generator',
    group: 'Encoders And Decoders',
    desc: 'Encodes text into standard Morse with per-character timing, symbol counts and an audio plan.',
    fields: [
      TA('text', 'Text to encode', 'Hello world'),
      SEL('fmt', 'Letter separator', [{ v: 'space', l: 'Single space' }, { v: 'slash', l: 'Slash between letters' }], 'space'),
      SEL('speed', 'Keying speed (WPM)', [{ v: '12', l: '12 WPM' }, { v: '20', l: '20 WPM' }, { v: '25', l: '25 WPM' }], '20'),
      F('freq', 'Tone frequency (Hz)', 600)
    ],
    run(v) {
      const text = clean(v.text).trim();
      const out = [head('MORSE CODE GENERATOR')];
      if (!text) { out.push('Type a word or sentence to encode.'); return out.join('\n'); }
      const slash = String(v.fmt) === 'slash';
      const wpm = clamp(num(v.speed, 20), 5, 60);
      const freq = clamp(num(v.freq, 600), 200, 1500);
      const unit = 1200 / wpm;
      const codes = [];
      let unsupported = 0;
      let symbols = 0;
      let durationMs = 0;
      const words = text.split(/\s+/).filter(Boolean);
      words.forEach((word) => {
        const letters = [];
        for (let i = 0; i < word.length; i++) {
          const ch = word[i].toLowerCase();
          const code = MORSE[ch];
          if (!code) { unsupported++; continue; }
          letters.push(code);
          symbols += code.length;
          let ms = 0;
          for (let k = 0; k < code.length; k++) {
            ms += code[k] === '.' ? unit : unit * 3;
            if (k < code.length - 1) ms += unit;
          }
          durationMs += ms + unit * 3;
        }
        if (letters.length) codes.push(letters.join(slash ? ' / ' : ' '));
      });
      const morse = codes.join(' / ');
      out.push(kv('Input length', text.length + ' characters, ' + words.length + ' words'));
      out.push(kv('Encoded symbols', grp(symbols)));
      out.push(kv('Unsupported characters', grp(unsupported)));
      out.push(kv('Keying speed', nf(wpm, 0) + ' WPM, unit ' + nf(unit, 1) + ' ms'));
      out.push(kv('Estimated duration', nf(durationMs / 1000, 2) + ' s'));
      out.push(kv('Characters per minute', nf(text.length / Math.max(durationMs / 60000, 0.0001), 1)));
      out.push('');
      out.push(sub('Morse'));
      out.push(morse);
      out.push('');
      out.push(sub('Per character'));
      const seen = {};
      text.toLowerCase().split('').forEach((ch) => {
        if (MORSE[ch] && !seen[ch]) { seen[ch] = true; out.push('  ' + ch + '  ' + MORSE[ch]); }
      });
      out.push('');
      out.push(sub('Audio plan'));
      out.push(kv('Tone', nf(freq, 0) + ' Hz sine, 60% duty on dits'));
      out.push(kv('Amplitude envelope', '5 ms rise and fall to avoid key clicks'));
      out.push(kv('Bandwidth needed', nf(freq * 0.15, 0) + ' Hz around the tone'));
      out.push(kv('Practice target', 'read at ' + nf(wpm, 0) + ' WPM with 90% accuracy before increasing'));
      out.push('');
      out.push('Use " / " between words when replaying. Standard spacing: 1 unit dit, 3 units dah, 1 between symbols, 3 between letters, 7 between words.');
      return out.join('\n');
    }
  });

  add({
    id: 'text-to-binary-hex-ascii-converter',
    name: 'Text to Binary/Hex/ASCII Converter',
    group: 'Encoders And Decoders',
    desc: 'Shows UTF-8 bytes for any text as binary, hex, decimal, octal and base64, with a per-character table.',
    fields: [
      TA('text', 'Text', 'Hi 5!'),
      SEL('sep', 'Group separator', [{ v: 'space', l: 'Space' }, { v: 'none', l: 'None' }, { v: 'colon', l: 'Colon' }], 'space'),
      SEL('eol', 'Line ending for CR/LF check', [{ v: 'lf', l: 'LF (Unix)' }, { v: 'crlf', l: 'CRLF (Windows)' }], 'lf')
    ],
    run(v) {
      const text = clean(v.text);
      const out = [head('TEXT TO BINARY / HEX / ASCII')];
      if (!text) { out.push('Type some text to convert.'); return out.join('\n'); }
      const bytes = [];
      const table = [];
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const cp = text.codePointAt(i);
        const bs = utf8Bytes(ch);
        bs.forEach((b) => bytes.push(b));
        table.push(row([JSON.stringify(ch), 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'), String(cp), bs.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '), bs.map((b) => b.toString(2).padStart(8, '0')).join(' ')], [-5, 8, 6, 12, -34]));
        if (cp > 0xffff) i++;
      }
      const sep = String(v.sep) === 'none' ? '' : String(v.sep) === 'colon' ? ':' : ' ';
      const bin = bytes.map((b) => b.toString(2).padStart(8, '0')).join(sep);
      const hex = bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(sep);
      const dec = bytes.join(sep);
      const oct = bytes.map((b) => b.toString(8).padStart(3, '0')).join(sep);
      out.push(kv('Characters', grp(text.length)));
      out.push(kv('UTF-8 bytes', grp(bytes.length)));
      out.push(kv('Bits', grp(bytes.length * 8)));
      out.push(kv('ASCII-only', bytes.length === text.length ? 'yes' : 'no — ' + (bytes.length - text.length) + ' extra byte(s) for multi-byte characters'));
      out.push('');
      out.push(sub('Binary'));
      out.push(block(bin, '  '));
      out.push('');
      out.push(sub('Hexadecimal'));
      out.push(block(hex, '  '));
      out.push('');
      out.push(sub('Decimal'));
      out.push(block(dec, '  '));
      out.push('');
      out.push(sub('Octal'));
      out.push(block(oct, '  '));
      out.push('');
      out.push(sub('Base64'));
      out.push('  ' + b64Bytes(bytes));
      out.push('');
      out.push(sub('Per character'));
      out.push(row(['Char', 'Code', 'Dec', 'Hex', 'Binary'], [-6, 8, 8, 14, -34]));
      table.forEach((r) => out.push(r));
      out.push('');
      out.push(sub('Line endings'));
      out.push(kv('LF bytes', '0A (1 byte)'));
      out.push(kv('CRLF bytes', '0D 0A (2 bytes)'));
      out.push(kv('Chosen style', String(v.eol) === 'crlf' ? 'CRLF adds ' + (text.split('\n').length - 1) + ' byte(s) to this text' : 'LF keeps it compact'));
      out.push('');
      out.push('UTF-8 is variable width: ASCII uses 1 byte, most European and Indic scripts 2-3, emoji 4.');
      return out.join('\n');
    }
  });

  add({
    id: 'url-decoder',
    name: 'URL Decoder',
    group: 'Encoders And Decoders',
    desc: 'Decodes percent escapes back to readable text, reporting invalid sequences and reserved characters found.',
    fields: [
      TA('url', 'Encoded text or URL', 'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dcaf%C3%A9%2Bmenu%26page%3D2'),
      SEL('plus', 'Treat + as', [{ v: 'space', l: 'Space (form encoding)' }, { v: 'plus', l: 'Literal plus' }], 'space'),
      SEL('mode', 'Decode', [{ v: 'component', l: 'Component (decode all escapes)' }, { v: 'url', l: 'Full URL (keep structure)' }], 'component')
    ],
    run(v) {
      const src = clean(v.url).trim();
      const out = [head('URL DECODER')];
      if (!src) { out.push('Paste an encoded string such as "caf%C3%A9%20menu".'); return out.join('\n'); }
      const plusToSpace = String(v.plus) !== 'plus';
      const prepared = plusToSpace ? src.replace(/\+/g, ' ') : src;
      const bad = [];
      const escapes = src.match(/%[0-9a-fA-F]{2}/g) || [];
      const loose = src.match(/%(?![0-9a-fA-F]{2})/g) || [];
      if (loose.length) bad.push(loose.length + ' stray percent sign(s)');
      let decoded = '';
      let ok = true;
      try {
        decoded = decodeURIComponent(prepared);
      } catch (e) {
        ok = false;
        decoded = prepared.replace(/(?:%[0-9a-fA-F]{2})+/g, (seq) => {
          try { return decodeURIComponent(seq); } catch (e2) { bad.push(seq); return seq; }
        });
      }
      const multipart = /^[a-z][a-z0-9+.-]*:\/\//i.test(decoded);
      out.push(kv('Input length', grp(src.length) + ' characters'));
      out.push(kv('Percent escapes', grp(escapes.length)));
      out.push(kv('Status', ok ? 'decoded cleanly' : 'invalid UTF-8 sequence found — partial decode shown'));
      out.push(kv('Looks like a URL', multipart ? 'yes' : 'no'));
      out.push('');
      out.push(sub('Decoded'));
      out.push(decoded || '(empty)');
      out.push('');
      out.push(sub('Analysis'));
      out.push(kv('Characters produced', grp(decoded.length)));
      out.push(kv('Byte saving vs plain', grp(Math.max(0, src.length - decoded.length)) + ' characters of encoding overhead'));
      out.push(kv('Reserved characters present', (decoded.match(/[&?=#/:;,@+$]/g) || []).length > 0 ? 'yes — & ? = # / : ; , @ + $' : 'none'));
      out.push(kv('Space handling', plusToSpace ? 'plus signs became spaces' : 'plus signs kept as literal +'));
      out.push(kv('Query parameters', (decoded.split('?')[1] || '').split('&').filter((x) => x.indexOf('=') > 0).length));
      out.push('');
      out.push(sub('Common escapes'));
      out.push(row(['Escape', 'Char'], [-8, -8]));
      [['%20', 'space'], ['%2F', '/'], ['%3F', '?'], ['%26', '&'], ['%3D', '='], ['%23', '#'], ['%2B', '+'], ['%25', '%']].forEach((p2) => {
        out.push(row([p2[0], p2[1]], [-8, -8]));
      });
      if (bad.length) {
        out.push('');
        out.push(sub('Problems'));
        bad.slice(0, 6).forEach((b) => out.push('  ' + b));
      }
      out.push('');
      out.push('Only %XX escapes and the + convention are handled; decoding never executes or fetches the link.');
      return out.join('\n');
    }
  });

  add({
    id: 'url-encoder',
    name: 'URL Encoder',
    group: 'Encoders And Decoders',
    desc: 'Percent-encodes text for query strings or full URLs and lists every character it had to escape.',
    fields: [
      TA('text', 'Text or URL', 'https://example.com/search?q=café menu&page=2'),
      SEL('mode', 'Encoding rule', [{ v: 'component', l: 'encodeURIComponent (safe for values)' }, { v: 'url', l: 'encodeURI (keep : / ? & =)' }], 'component'),
      SEL('space', 'Space becomes', [{ v: '%20', l: '%20' }, { v: '+', l: '+' }], '%20'),
      X('base', 'Base URL to append the query to', 'https://example.com/search')
    ],
    run(v) {
      const text = clean(v.text);
      const out = [head('URL ENCODER')];
      if (!text.trim()) { out.push('Type text to encode.'); return out.join('\n'); }
      let enc;
      try {
        enc = String(v.mode) === 'url' ? encodeURI(text) : encodeURIComponent(text);
      } catch (e) {
        out.push('That text contains an unpaired surrogate and cannot be encoded as UTF-8.');
        return out.join('\n');
      }
      if (String(v.space) === '+') enc = enc.replace(/%20/g, '+');
      const changed = [];
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const e = String(v.mode) === 'url' ? encodeURI(ch) : encodeURIComponent(ch);
        if (e !== ch) changed.push([ch, e]);
      }
      const uniqChanged = [];
      const seen = {};
      changed.forEach((pair) => {
        const k = pair[0] + '|' + pair[1];
        if (!seen[k]) { seen[k] = true; uniqChanged.push(pair); }
      });
      let query = '';
      try {
        query = String(v.base || 'https://example.com/search').replace(/[?&]+$/, '') + '?q=' + encodeURIComponent(text).replace(/%20/g, String(v.space) === '+' ? '+' : '%20');
      } catch (e) {
        query = '(base URL could not be combined)';
      }
      out.push(kv('Input characters', grp(text.length)));
      out.push(kv('Encoded length', grp(enc.length)));
      out.push(kv('Escaped characters', grp(changed.length) + ' of ' + text.length));
      out.push('');
      out.push(sub('Encoded'));
      out.push(enc);
      out.push('');
      out.push(sub('Ready-to-use link'));
      out.push(query);
      out.push('');
      out.push(sub('Escapes applied'));
      if (!uniqChanged.length) out.push('  nothing needed escaping');
      uniqChanged.slice(0, 30).forEach((pair) => out.push('  ' + JSON.stringify(pair[0]) + ' -> ' + pair[1]));
      out.push('');
      out.push(sub('Rules'));
      out.push('  Unreserved: A-Z a-z 0-9 - _ . ~ (never escaped)');
      out.push('  Reserved: : / ? # [ ] @ ! $ & \' ( ) * + , ; = (escaped in values)');
      out.push('  encodeURIComponent escapes reserved characters, encodeURI keeps URL structure.');
      out.push('', 'Always encode query values, never the whole URL twice.');
      return out.join('\n');
    }
  });

  add({
    id: 'uuid-validator-decoder',
    name: 'UUID Validator/Decoder',
    group: 'Encoders And Decoders',
    desc: 'Validates a UUID, extracts version and variant, and decodes v1/v7 timestamps into UTC dates.',
    fields: [
      X('uuid', 'UUID', '550e8400-e29b-41d4-a716-446655440000'),
      SEL('case', 'Output case', [{ v: 'lower', l: 'lower case' }, { v: 'upper', l: 'UPPER CASE' }], 'lower')
    ],
    run(v) {
      const raw = String(v.uuid == null ? '' : v.uuid).trim();
      const out = [head('UUID DECODER')];
      if (!raw) { out.push('Paste a UUID such as 550e8400-e29b-41d4-a716-446655440000.'); return out.join('\n'); }
      const clean16 = raw.replace(/[{}\s]/g, '').replace(/^urn:uuid:/i, '');
      const hexOnly = clean16.replace(/-/g, '');
      const valid = /^[0-9a-f]{32}$/i.test(hexOnly);
      out.push(kv('Input', raw));
      out.push(kv('Format', raw.indexOf('-') > 0 ? 'hyphenated' : 'compact (32 hex digits)'));
      out.push(kv('Valid', valid ? 'yes' : 'no — expects 8-4-4-4-12 hex digits'));
      if (!valid) {
        out.push('', 'Checks: braces, urn:uuid: prefixes and stray spaces are tolerated; anything else is rejected.');
        return out.join('\n');
      }
      const norm = (hexOnly.substr(0, 8) + '-' + hexOnly.substr(8, 4) + '-' + hexOnly.substr(12, 4) + '-' + hexOnly.substr(16, 4) + '-' + hexOnly.substr(20)).toLowerCase();
      const finalForm = String(v.case) === 'upper' ? norm.toUpperCase() : norm;
      const version = parseInt(hexOnly.substr(12, 1), 16);
      const variantNibble = parseInt(hexOnly.substr(16, 1), 16);
      let variant = 'reserved (NCS)';
      if ((variantNibble & 0x8) === 0) variant = 'NCS backward compatible';
      else if ((variantNibble & 0xc) === 0x8) variant = 'RFC 4122 / RFC 9562';
      else if ((variantNibble & 0xe) === 0xc) variant = 'Microsoft GUID';
      else variant = 'future definition';
      out.push(kv('Normalised', finalForm));
      out.push(kv('Version', 'v' + version + (version === 1 ? ' (time + MAC)' : version === 3 ? ' (MD5 name)' : version === 4 ? ' (random)' : version === 5 ? ' (SHA-1 name)' : version === 7 ? ' (time-ordered)' : ' (unknown)')));
      out.push(kv('Variant', variant));
      out.push(kv('Nil UUID', /^0{32}$/.test(hexOnly) ? 'yes — all zero, means "no value"' : 'no'));
      out.push(kv('Max UUID', /^f{32}$/i.test(hexOnly) ? 'yes — all ones' : 'no'));
      out.push('');
      out.push(sub('Fields'));
      out.push('  time_low     ' + hexOnly.substr(0, 8));
      out.push('  time_mid     ' + hexOnly.substr(8, 4));
      out.push('  time_hi      ' + hexOnly.substr(12, 4));
      out.push('  clock_seq    ' + hexOnly.substr(16, 4));
      out.push('  node         ' + hexOnly.substr(20, 12));
      out.push('');
      out.push(sub('Bit layout'));
      out.push(kv('128-bit integer', '0x' + hexOnly.toUpperCase()));
      out.push(kv('Bytes', hexOnly.match(/.{2}/g).join(' ')));
      let bitCount = 0;
      hexOnly.split('').forEach((ch) => { bitCount += [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4][parseInt(ch, 16)] || 0; });
      out.push(kv('Bits set', grp(bitCount) + ' of 128'));
      if (version === 1) {
        const timeLow = parseInt(hexOnly.substr(0, 8), 16);
        const timeMid = parseInt(hexOnly.substr(8, 4), 16);
        const timeHi = parseInt(hexOnly.substr(12, 4), 16) & 0x0fff;
        const ticks = timeHi * 4294967296 * 65536 + timeMid * 4294967296 + timeLow;
        const ms = ticks / 10000 - 12219292800000;
        const d = new Date(ms);
        const valid2 = ms > -62135596800000 && ms < 253402300799999;
        out.push('');
        out.push(sub('v1 timestamp'));
        out.push(kv('60-bit ticks', grp(ticks)));
        out.push(kv('Since 1582-10-15', nf(ticks / 1e7 / 86400, 1) + ' days'));
        out.push(kv('UTC time', valid2 && !Number.isNaN(d.getTime()) ? d.toISOString() : 'outside the representable range'));
        const node = hexOnly.substr(20, 12);
        out.push(kv('Node', node.toUpperCase() + (node === '000000000000' ? ' (random, MAC withheld)' : ' (48-bit MAC)')));
        out.push(kv('Clock sequence', parseInt(hexOnly.substr(16, 4), 16) & 0x3fff));
      } else if (version === 7) {
        const ms = parseInt(hexOnly.substr(0, 12), 16);
        const d = new Date(ms);
        out.push('');
        out.push(sub('v7 timestamp'));
        out.push(kv('Unix milliseconds', grp(ms)));
        out.push(kv('UTC time', !Number.isNaN(d.getTime()) && ms < 253402300799999 ? d.toISOString() : 'outside the representable range'));
        out.push(kv('Sorts before UUIDs created later', 'yes — v7 is time-ordered for database keys'));
      } else if (version === 4) {
        out.push('');
        out.push(sub('v4 entropy'));
        out.push(kv('Random bits', '122 bits, about 5.3 x 10^36 possible values'));
        out.push(kv('Collision odds at 1 billion UUIDs', 'about 1 in 10^19'));
      }
      out.push('');
      out.push('A UUID is 128 bits written as 32 hex digits; the version nibble and the two variant bits are the only structured parts.');
      return out.join('\n');
    }
  });

  add({
    id: 'vigen-re-cipher-tool',
    name: 'Vigenère Cipher Tool',
    group: 'Encoders And Decoders',
    desc: 'Encrypts or decrypts with the Vigenère tableau, preserving case and showing the repeating key stream.',
    fields: [
      TA('text', 'Text', 'Meet me at the library at noon'),
      X('key', 'Keyword', 'LEMON'),
      SEL('mode', 'Mode', [{ v: 'enc', l: 'Encrypt' }, { v: 'dec', l: 'Decrypt' }], 'enc'),
      SEL('alpha', 'Alphabet', [{ v: 'en', l: 'A-Z only' }, { v: 'digits', l: 'A-Z and 0-9' }], 'en')
    ],
    run(v) {
      const text = clean(v.text);
      const keyRaw = String(v.key || '').toUpperCase().replace(/[^A-Z]/g, '');
      const dec = String(v.mode) === 'dec';
      const digits = String(v.alpha) === 'digits';
      const out = [head('VIGENERE CIPHER — ' + (dec ? 'DECRYPT' : 'ENCRYPT'))];
      if (!text.trim()) { out.push('Type the message to process.'); return out.join('\n'); }
      if (!keyRaw) { out.push('Enter a keyword made of letters, for example LEMON.'); return out.join('\n'); }
      let keyIdx = 0;
      const keyStream = [];
      const shifts = [];
      let skipped = 0;
      const res = text.split('').map((ch) => {
        const up = ch >= 'A' && ch <= 'Z';
        const lo = ch >= 'a' && ch <= 'z';
        if (!up && !lo) { skipped++; return ch; }
        const base = up ? 65 : 97;
        const k = keyRaw.charCodeAt(keyIdx % keyRaw.length) - 65;
        keyIdx++;
        const orig = ch.charCodeAt(0) - base;
        const next = dec ? (orig - k + 26) % 26 : (orig + k) % 26;
        keyStream.push(keyRaw[(keyIdx - 1) % keyRaw.length]);
        shifts.push(k);
        return String.fromCharCode(base + next);
      }).join('');
      out.push(kv('Keyword', keyRaw + ' (' + keyRaw.length + ' letters)'));
      out.push(kv('Effective period', keyRaw.length + ' characters'));
      out.push(kv('Letters processed', grp(keyIdx)));
      out.push(kv('Characters left alone', grp(skipped)));
      out.push(kv('Alphabet', digits ? 'A-Z (digits pass through)' : 'A-Z'));
      out.push('');
      out.push(sub('Output'));
      out.push(res);
      out.push('');
      out.push(sub('Key stream (first 40)'));
      out.push('  ' + keyStream.slice(0, 40).join(''));
      out.push(sub('Shifts (first 40)'));
      out.push('  ' + shifts.slice(0, 40).map((s) => String(s).padStart(2, '0')).join(' '));
      out.push('');
      out.push(sub('Worked example'));
      const sample = text.split('').filter((c) => /[a-z]/i.test(c)).slice(0, 5);
      sample.forEach((ch, i) => {
        if (i >= 4) return;
        const up = ch >= 'A' && ch <= 'Z';
        const base = up ? 65 : 97;
        const o = ch.charCodeAt(0) - base;
        const k = keyRaw.charCodeAt(i % keyRaw.length) - 65;
        const r = dec ? (o - k + 26) % 26 : (o + k) % 26;
        out.push('  ' + ch + '(' + o + ') ' + (dec ? '-' : '+') + ' ' + keyRaw[i % keyRaw.length] + '(' + k + ') = ' + r + ' -> ' + String.fromCharCode(base + r));
      });
      out.push('');
      out.push(sub('Strength note'));
      out.push(kv('Key space', grp(Math.pow(26, keyRaw.length)) + ' combinations'));
      out.push(kv('Breaks with', 'Kasiski examination or index of coincidence once the text is ~5x the key length'));
      out.push(kv('Better choice today', 'AES-GCM or ChaCha20-Poly1305, never a hand cipher'));
      return out.join('\n');
    }
  });

  /* ==================================================================
     ENVIRONMENTAL CALCULATORS
     ================================================================== */

  add({
    id: 'air-purifier-cadr-calculator',
    name: 'Air Purifier CADR Calculator',
    group: 'Environmental Calculators',
    desc: 'Turns room volume and CADR into air changes per hour, clean-air time and the CADR a room actually needs.',
    fields: [
      F('len', 'Room length (m)', 4.5),
      F('wid', 'Room width (m)', 3.6),
      F('hgt', 'Ceiling height (m)', 2.7),
      F('cadr', 'Purifier CADR (cu m/h)', 300),
      SEL('use', 'Room use', [{ v: 'home', l: 'Home / bedroom' }, { v: 'office', l: 'Office' }, { v: 'clinic', l: 'Clinic / sensitive' }, { v: 'kitchen', l: 'Kitchen / smoke' }], 'home'),
      F('particles', 'Current particle count (per litre)', 40),
      F('hours', 'Hours run per day', 8),
      F('watt', 'Power draw (W)', 45)
    ],
    run(v) {
      const len = Math.max(0.5, num(v.len, 4.5));
      const wid = Math.max(0.5, num(v.wid, 3.6));
      const hgt = Math.max(1.8, num(v.hgt, 2.7));
      const cadr = Math.max(1, num(v.cadr, 300));
      const use = String(v.use || 'home');
      const particles = Math.max(0, num(v.particles, 40));
      const hours = clamp(num(v.hours, 8), 0, 24);
      const watt = Math.max(1, num(v.watt, 45));
      const target = use === 'clinic' ? 6 : use === 'kitchen' ? 8 : use === 'office' ? 5 : 4;
      const area = len * wid;
      const volume = area * hgt;
      const ach = cadr / volume;
      const out = [head('AIR PURIFIER CADR CHECK')];
      out.push(kv('Room', nf(len, 2) + ' x ' + nf(wid, 2) + ' x ' + nf(hgt, 2) + ' m'));
      out.push(kv('Floor area / volume', nf(area, 2) + ' sq m / ' + nf(volume, 1) + ' cu m'));
      out.push(kv('Purifier CADR', grp(cadr) + ' cu m/h'));
      out.push(kv('Air changes per hour', nf(ach, 2) + ' ACH'));
      out.push(kv('Recommended for ' + use, target + ' ACH = ' + grp(target * volume) + ' cu m/h CADR'));
      out.push(kv('Verdict', ach >= target ? 'adequate' : 'undersized — need ' + grp(Math.ceil(target * volume)) + ' cu m/h'));
      out.push('');
      out.push(sub('Cleanup time (single pass, no new particles)'));
      [50, 75, 90, 95, 99].forEach((p) => {
        const minutes = -Math.log(1 - p / 100) / ach * 60;
        out.push(kv('  ' + p + '% removed', nf(minutes, 0) + ' min'));
      });
      const residual = particles * Math.exp(-ach * hours);
      out.push(kv('Particles after ' + nf(hours, 1) + ' h', residual < 0.01 ? 'effectively zero' : nf(residual, 1) + ' per litre'));
      out.push('');
      out.push(sub('Placement and airflow'));
      out.push(kv('Coverage rule of thumb', nf(cadr / 5, 0) + ' sq m at 2.4 m ceiling for 5 ACH'));
      out.push(kv('Clean air per person', nf(cadr / Math.max(1, Math.round(area / 9)), 0) + ' cu m/h (want 30+)'));
      out.push(kv('Keep clear of walls', nf(0.3, 1) + ' m on intake and exhaust sides'));
      out.push(kv('Filter change', 'HEPA every 12 months, prefilter monthly'));
      out.push('');
      out.push(sub('Running cost'));
      const kwh = watt * hours * 365 / 1000;
      out.push(kv('Energy per year', nf(kwh, 1) + ' kWh'));
      out.push(kv('Cost at 8/unit', money(kwh * 8)));
      out.push(kv('Filter cost per year', money(1800)));
      out.push('', 'CADR is measured smoke/pollen/dust; real rooms leak, so treat the result as an upper bound on performance.');
      return out.join('\n');
    }
  });

  add({
    id: 'carbon-footprint-calculator',
    name: '🌍 Carbon Footprint Calculator',
    group: 'Environmental Calculators',
    desc: 'Adds home energy, transport, flights and diet into an annual CO2e total with offset and target comparisons.',
    fields: [
      F('kwh', 'Electricity used per month (kWh)', 250),
      F('lpg', 'LPG cylinders per month (14.2 kg)', 1),
      F('km', 'Car distance per week (km)', 120),
      F('mileage', 'Car efficiency (km per litre)', 15),
      SEL('fuel', 'Car fuel', [{ v: 'petrol', l: 'Petrol' }, { v: 'diesel', l: 'Diesel' }, { v: 'cng', l: 'CNG' }, { v: 'ev', l: 'Electric' }], 'petrol'),
      F('flights', 'Return flights per year (medium haul)', 2),
      SEL('diet', 'Diet', [{ v: 'meat', l: 'Daily meat' }, { v: 'mixed', l: 'Mixed / occasional meat' }, { v: 'veg', l: 'Vegetarian' }, { v: 'vegan', l: 'Vegan' }], 'mixed'),
      F('people', 'People in household', 4)
    ],
    run(v) {
      const kwh = Math.max(0, num(v.kwh, 250));
      const lpg = Math.max(0, num(v.lpg, 1));
      const km = Math.max(0, num(v.km, 120));
      const mileage = Math.max(1, num(v.mileage, 15));
      const fuel = String(v.fuel || 'petrol');
      const flights = Math.max(0, num(v.flights, 2));
      const diet = String(v.diet || 'mixed');
      const people = Math.max(1, Math.round(num(v.people, 4)));
      const out = [head('CARBON FOOTPRINT')];
      const elec = kwh * 12 * 0.71;
      const gas = lpg * 12 * 42.5;
      const fuelFactor = fuel === 'diesel' ? 2.68 : fuel === 'cng' ? 1.6 : fuel === 'ev' ? 0 : 2.31;
      let car = 0;
      if (fuel === 'ev') car = km * 52 * 0.15 * 0.71;
      else car = km * 52 / mileage * fuelFactor;
      const air = flights * 1600 * 0.15;
      const dietKg = diet === 'meat' ? 3300 : diet === 'mixed' ? 2500 : diet === 'veg' ? 1700 : 1500;
      const total = elec + gas + car + air + dietKg;
      const perPerson = total / people / 1000;
      out.push(sub('Emissions by source (kg CO2e per year)'));
      out.push(row(['Source', 'kg', 'Share'], [-24, 10, 8]));
      const parts = [['Electricity', elec], ['LPG / cooking gas', gas], ['Car travel', car], ['Flights', air], ['Food and diet', dietKg]];
      parts.forEach((p) => {
        out.push(row([p[0], grp(p[1]), nf(p[1] / total * 100, 1) + '%'], [-24, 10, 8]));
      });
      out.push('');
      out.push(kv('Household total', nf(total / 1000, 2) + ' tonnes CO2e/year'));
      out.push(kv('Per person', nf(perPerson, 2) + ' tonnes CO2e/year'));
      out.push(kv('India average', '1.9 t — you are ' + nf(perPerson / 1.9, 2) + 'x'));
      out.push(kv('Global average', '4.7 t — you are ' + nf(perPerson / 4.7, 2) + 'x'));
      out.push(kv('Paris-aligned 2030 target', '2.3 t per person -> ' + (perPerson <= 2.3 ? 'already there' : 'cut ' + nf((perPerson - 2.3) * 1000, 0) + ' kg')));
      out.push('');
      out.push(sub('Offsets'));
      out.push(kv('Mature trees needed', grp(total / 22) + ' (22 kg absorbed per tree per year)'));
      out.push(kv('Solar panels to offset electricity', nf(elec / 0.71 / 1500, 1) + ' kW of rooftop solar'));
      out.push(kv('Equivalent car km avoided', grp(total / 0.18)));
      out.push('');
      out.push(sub('Biggest levers'));
      out.push('  1. Switch grid electricity to rooftop solar: saves ' + grp(elec) + ' kg/year.');
      out.push('  2. Replace one medium-haul return flight: saves 240 kg.');
      out.push('  3. Two meat-free days a week: about ' + grp(dietKg * 0.12) + ' kg.');
      out.push('  4. Efficient fans, LEDs and AC setpoint at 26 C: 10-15% of home electricity.');
      out.push('', 'Factors: grid 0.71 kg/kWh, LPG 3.0 kg/kg, petrol 2.31 kg/L, diesel 2.68 kg/L, medium-haul flight ~0.15 kg per passenger-km. Estimates, not an audit.');
      return out.join('\n');
    }
  });

  add({
    id: 'electricity-generation-cost-calculator',
    name: 'Electricity Generation Cost Calculator',
    group: 'Environmental Calculators',
    desc: 'Builds a levelised cost of electricity from capex, capacity factor, fuel and O&M over the plant lifetime.',
    fields: [
      F('cap', 'Plant capacity (MW)', 100),
      F('cf', 'Capacity factor (%)', 75),
      F('capex', 'Capital cost per kW', 60000),
      F('fuel', 'Fuel cost per kWh generated', 2.5),
      F('om', 'Fixed O&M per kW per year', 1200),
      F('life', 'Life (years)', 25),
      F('disc', 'Discount rate (%)', 9),
      F('heat', 'Auxiliary consumption (%)', 6)
    ],
    run(v) {
      const cap = Math.max(0.1, num(v.cap, 100));
      const cf = clamp(num(v.cf, 75), 1, 100) / 100;
      const capex = Math.max(1, num(v.capex, 60000));
      const fuel = Math.max(0, num(v.fuel, 2.5));
      const om = Math.max(0, num(v.om, 1200));
      const life = clamp(Math.round(num(v.life, 25)), 1, 60);
      const disc = clamp(num(v.disc, 9), 0, 30) / 100;
      const aux = clamp(num(v.aux, 6), 0, 30) / 100;
      const out = [head('LEVELISED COST OF ELECTRICITY')];
      const grossKwh = cap * 1000 * 8760 * cf;
      const netKwh = grossKwh * (1 - aux);
      const capexTotal = capex * cap * 1000;
      const crf = disc > 0 ? disc * Math.pow(1 + disc, life) / (Math.pow(1 + disc, life) - 1) : 1 / life;
      const annualCapex = capexTotal * crf;
      const annualOm = om * cap * 1000;
      const annualFuel = fuel * netKwh;
      const lcoe = (annualCapex + annualOm + annualFuel) / netKwh;
      out.push(kv('Capacity', nf(cap, 1) + ' MW'));
      out.push(kv('Capacity factor', nf(cf * 100, 1) + '%'));
      out.push(kv('Gross generation', nf(grossKwh / 1e6, 2) + ' GWh/year'));
      out.push(kv('Net of auxiliary use', nf(netKwh / 1e6, 2) + ' GWh/year'));
      out.push(kv('Capital cost total', '₹' + nf(capexTotal / 1e7, 2) + ' crore'));
      out.push(kv('Capital recovery factor', nf(crf, 4)));
      out.push('');
      out.push(sub('Annual cost stack'));
      out.push(row(['Item', '₹ crore/yr', '₹/kWh'], [-22, 12, 9]));
      out.push(row(['Capital recovery', nf(annualCapex / 1e7, 2), nf(annualCapex / netKwh, 3)], [-22, 12, 9]));
      out.push(row(['Fixed O&M', nf(annualOm / 1e7, 2), nf(annualOm / netKwh, 3)], [-22, 12, 9]));
      out.push(row(['Fuel', nf(annualFuel / 1e7, 2), nf(annualFuel / netKwh, 3)], [-22, 12, 9]));
      out.push(row(['Total', nf((annualCapex + annualOm + annualFuel) / 1e7, 2), nf(lcoe, 3)], [-22, 12, 9]));
      out.push('');
      out.push(kv('Levelised cost', '₹' + nf(lcoe, 3) + ' per kWh'));
      out.push(kv('Total lifetime cost', '₹' + nf((annualCapex + annualOm + annualFuel) * life / 1e7, 1) + ' crore'));
      out.push(kv('Lifetime units', nf(netKwh * life / 1e9, 1) + ' TWh'));
      out.push('');
      out.push(sub('Sensitivity (LCOE ₹/kWh)'));
      out.push(row(['Fuel ₹/kWh', 'CF 50%', 'CF 75%', 'CF 90%'], [-12, 10, 10, 10]));
      [0, 2, 4, 6].forEach((f2) => {
        const rowVals = [0.5, 0.75, 0.9].map((c2) => {
          const e = cap * 1000 * 8760 * c2 * (1 - aux);
          return nf((annualCapex + annualOm + f2 * e) / e, 2);
        });
        out.push(row([nf(f2, 1), rowVals[0], rowVals[1], rowVals[2]], [-12, 10, 10, 10]));
      });
      out.push('');
      out.push(kv('Fixed-charge share', nf((annualCapex + annualOm) / (annualCapex + annualOm + annualFuel) * 100, 1) + '%'));
      out.push(kv('Breakeven tariff needed at 15% margin', '₹' + nf(lcoe / 0.85, 3) + '/kWh'));
      out.push('', 'Renewables have zero fuel cost, so their LCOE is dominated by capex and capacity factor; thermal plants move with fuel price and load factor.');
      return out.join('\n');
    }
  });

  add({
    id: 'ev-charging-time-calculator',
    name: 'EV Charging Time Calculator',
    group: 'Environmental Calculators',
    desc: 'Estimates EV charging time from battery size, state of charge and charger power, with cost and range added.',
    fields: [
      F('batt', 'Battery capacity (kWh)', 40),
      F('soc', 'Current charge (%)', 20),
      F('target', 'Target charge (%)', 80),
      F('power', 'Charger power (kW)', 7.4),
      F('eff', 'Charging efficiency (%)', 90),
      F('range', 'Rated range (km)', 350),
      F('rate', 'Electricity rate per kWh', 8),
      F('tail', 'Tail-off above 80% (extra minutes)', 25)
    ],
    run(v) {
      const batt = Math.max(1, num(v.batt, 40));
      const soc = clamp(num(v.soc, 20), 0, 100);
      const target = clamp(num(v.target, 80), 0, 100);
      const power = Math.max(0.1, num(v.power, 7.4));
      const eff = clamp(num(v.eff, 90), 50, 100) / 100;
      const range = Math.max(10, num(v.range, 350));
      const rate = Math.max(0, num(v.rate, 8));
      const tail = clamp(num(v.tail, 25), 0, 180);
      const out = [head('EV CHARGING TIME')];
      if (target <= soc) { out.push('Target charge (' + nf(target, 0) + '%) must be above the current charge (' + nf(soc, 0) + '%).'); return out.join('\n'); }
      const energy = batt * (target - soc) / 100;
      const drawn = energy / eff;
      const hours = drawn / power;
      const tailHours = target > 80 ? tail / 60 * (1 - Math.max(0, 80 - soc) / Math.max(1, target - soc)) : 0;
      const total = hours + tailHours;
      out.push(kv('Battery', nf(batt, 1) + ' kWh'));
      out.push(kv('Charge window', nf(soc, 0) + '% -> ' + nf(target, 0) + '%'));
      out.push(kv('Energy into battery', nf(energy, 2) + ' kWh'));
      out.push(kv('Energy from the grid', nf(drawn, 2) + ' kWh (at ' + nf(eff * 100, 0) + '% efficiency)'));
      out.push(kv('Charger power', nf(power, 1) + ' kW'));
      out.push(kv('Bulk charge time', nf(hours, 2) + ' h (' + Math.floor(hours) + ' h ' + Math.round((hours % 1) * 60) + ' min)'));
      if (tailHours > 0) out.push(kv('Above-80% tail', '+' + nf(tailHours * 60, 0) + ' min'));
      out.push(kv('Total time', nf(total, 2) + ' h (' + Math.floor(total) + ' h ' + Math.round((total % 1) * 60) + ' min)'));
      out.push('');
      out.push(sub('Cost and range'));
      out.push(kv('Cost of this session', money(drawn * rate)));
      out.push(kv('Cost per km', money(drawn * rate / Math.max(1, range * (target - soc) / 100))));
      out.push(kv('Range added', nf(range * (target - soc) / 100, 0) + ' km'));
      out.push(kv('Range added per hour', nf(range * (target - soc) / 100 / total, 0) + ' km/h'));
      out.push(kv('Full-charge cost (0-100%)', money(batt / eff * rate)));
      out.push('');
      out.push(sub('Same battery on other chargers'));
      out.push(row(['Charger', 'Time', 'km/h'], [-16, 10, 8]));
      [3.3, 7.4, 11, 22, 50, 150].forEach((p2) => {
        const h2 = drawn / p2;
        out.push(row([nf(p2, 1) + ' kW', nf(h2, 1) + ' h', nf(range * (target - soc) / 100 / h2, 0)], [-16, 10, 8]));
      });
      out.push('');
      out.push(sub('Planning'));
      out.push(kv('Best daily habit', 'charge 20-80%, keep the battery in its happy middle'));
      out.push(kv('Home circuit at 7.4 kW', nf(power * 1000 / 230, 0) + ' A — needs a 40 A dedicated line'));
      out.push(kv('Public DC cost', money(drawn * rate * 2.2) + ' at roughly 2.2x home tariff'));
      out.push('', 'Charging is not linear: the last 20% is deliberately slow to protect the cells, and cold packs accept less power.');
      return out.join('\n');
    }
  });

  add({
    id: 'ev-range-calculator',
    name: 'EV Range Calculator',
    group: 'Environmental Calculators',
    desc: 'Adjusts rated EV range for temperature, speed, load and climate use, with energy and cost per kilometre.',
    fields: [
      F('batt', 'Usable battery (kWh)', 40),
      F('cons', 'Rated consumption (Wh/km)', 130),
      F('temp', 'Outside temperature (deg C)', 32),
      SEL('terrain', 'Terrain', [{ v: 'flat', l: 'Mostly flat' }, { v: 'rolling', l: 'Rolling hills' }, { v: 'hilly', l: 'Hilly / ghats' }], 'flat'),
      F('speed', 'Average speed (km/h)', 60),
      F('people', 'Occupants', 2),
      F('ac', 'Air conditioning use (%)', 40)
    ],
    run(v) {
      const batt = Math.max(1, num(v.batt, 40));
      const cons = Math.max(20, num(v.cons, 130));
      const temp = clamp(num(v.temp, 32), -20, 50);
      const terrain = String(v.terrain || 'flat');
      const speed = clamp(num(v.speed, 60), 10, 160);
      const people = clamp(num(v.people, 2), 1, 8);
      const ac = clamp(num(v.ac, 40), 0, 100) / 100;
      const out = [head('EV RANGE')];
      const tempFactor = temp < 0 ? 1.35 : temp < 10 ? 1.15 : temp > 38 ? 1.08 : temp > 30 ? 1.04 : 1;
      const speedFactor = 1 + Math.max(0, (speed - 70)) * 0.006 + Math.max(0, (50 - speed)) * 0.001;
      const terrainFactor = terrain === 'hilly' ? 1.18 : terrain === 'rolling' ? 1.07 : 1;
      const loadFactor = 1 + (people - 1) * 0.012;
      const acFactor = 1 + ac * 0.13;
      const real = cons * tempFactor * speedFactor * terrainFactor * loadFactor * acFactor;
      const range = batt * 1000 / real;
      const ratedRange = batt * 1000 / cons;
      out.push(kv('Usable battery', nf(batt, 1) + ' kWh'));
      out.push(kv('Rated consumption', nf(cons, 0) + ' Wh/km -> ' + nf(ratedRange, 0) + ' km'));
      out.push(kv('Real-world consumption', nf(real, 0) + ' Wh/km'));
      out.push(kv('Estimated range', nf(range, 0) + ' km (' + nf(range / ratedRange * 100, 0) + '% of rated)'));
      out.push(kv('Range lost to conditions', nf(ratedRange - range, 0) + ' km'));
      out.push('');
      out.push(sub('Adjustment factors'));
      out.push(row(['Factor', 'Multiplier'], [-26, 10]));
      out.push(row(['Temperature ' + nf(temp, 0) + ' C', 'x' + nf(tempFactor, 3)], [-26, 10]));
      out.push(row(['Speed ' + nf(speed, 0) + ' km/h', 'x' + nf(speedFactor, 3)], [-26, 10]));
      out.push(row([terrain + ' terrain', 'x' + nf(terrainFactor, 3)], [-26, 10]));
      out.push(row([people + ' occupants', 'x' + nf(loadFactor, 3)], [-26, 10]));
      out.push(row(['AC at ' + nf(ac * 100, 0) + '%', 'x' + nf(acFactor, 3)], [-26, 10]));
      out.push('');
      out.push(sub('Cost'));
      out.push(kv('Cost per km at 8/kWh', money(real / 1000 * 8)));
      out.push(kv('Full charge cost', money(batt * 8)));
      out.push(kv('Cost per 100 km', money(real / 10 * 8)));
      out.push(kv('Petrol equivalent at 15 km/L', money(100 / 15 * 105)));
      out.push('');
      out.push(sub('Practical tips'));
      out.push(kv('Sweet spot speed', '60-80 km/h'));
      out.push(kv('Precondition while plugged in', 'saves ' + nf(batt * 0.02, 2) + ' kWh of range in cold weather'));
      out.push(kv('Plan charging stops every', nf(range * 0.7, 0) + ' km (70% of estimated range)'));
      out.push('', 'Rated range uses a standard cycle; wind, rain, roof racks and tyre pressure all push consumption up further.');
      return out.join('\n');
    }
  });

  add({
    id: 'gas-vs-electric-cost-comparison',
    name: 'Gas vs Electric Cost Comparison',
    group: 'Environmental Calculators',
    desc: 'Compares annual running cost and emissions of gas and electric appliances for the same delivered energy.',
    fields: [
      SEL('app', 'Appliance', [{ v: 'water', l: 'Water heating' }, { v: 'cook', l: 'Cooking' }, { v: 'heat', l: 'Space heating' }], 'water'),
      F('need', 'Useful energy needed per year (kWh)', 1200),
      F('gasprice', 'Gas price per kWh', 4.2),
      F('gaseff', 'Gas appliance efficiency (%)', 70),
      F('elecprice', 'Electricity price per kWh', 8),
      F('eleceff', 'Electric appliance efficiency (%)', 95),
      F('gasco2', 'Gas emission factor (kg CO2/kWh)', 0.2)
    ],
    run(v) {
      const app = String(v.app || 'water');
      const need = Math.max(1, num(v.need, 1200));
      const gasPrice = Math.max(0.1, num(v.gasprice, 4.2));
      const gasEff = clamp(num(v.gaseff, 70), 20, 100) / 100;
      const elPrice = Math.max(0.1, num(v.elecprice, 8));
      const elEff = clamp(num(v.eleceff, 95), 20, 100) / 100;
      const gasCo2 = Math.max(0, num(v.gasco2, 0.2));
      const out = [head('GAS VS ELECTRIC — ' + app.toUpperCase())];
      const gasIn = need / gasEff;
      const elIn = need / elEff;
      const gasCost = gasIn * gasPrice;
      const elCost = elIn * elPrice;
      const gasCo2Kg = gasIn * gasCo2;
      const elCo2Kg = elIn * 0.71;
      out.push(kv('Useful energy required', grp(need) + ' kWh/year'));
      out.push(sub('Gas'));
      out.push(kv('  Energy purchased', grp(gasIn) + ' kWh'));
      out.push(kv('  Annual cost', money(gasCost)));
      out.push(kv('  Cost per useful kWh', money(gasCost / need)));
      out.push(kv('  Emissions', grp(gasCo2Kg) + ' kg CO2'));
      out.push(sub('Electric'));
      out.push(kv('  Energy purchased', grp(elIn) + ' kWh'));
      out.push(kv('  Annual cost', money(elCost)));
      out.push(kv('  Cost per useful kWh', money(elCost / need)));
      out.push(kv('  Emissions at 0.71 kg/kWh', grp(elCo2Kg) + ' kg CO2'));
      out.push('');
      const cheaper = gasCost <= elCost ? 'gas' : 'electric';
      const diff = Math.abs(gasCost - elCost);
      out.push(kv('Cheaper option', cheaper.toUpperCase() + ' by ' + money(diff) + ' per year'));
      out.push(kv('5-year saving', money(diff * 5)));
      out.push(kv('10-year saving', money(diff * 10)));
      out.push(kv('Electricity price that ties', money(gasCost / elIn) + '/kWh at the current gas price'));
      out.push(kv('Gas price that ties', money(elCost / gasIn) + '/kWh at the current electricity price'));
      out.push('');
      out.push(sub('Emissions'));
      out.push(kv('Cleaner option', gasCo2Kg < elCo2Kg ? 'gas' : 'electricity (grid at 0.71 kg/kWh)'));
      out.push(kv('Solar-powered electricity CO2', 'about ' + nf(elIn * 0.05, 0) + ' kg (85% lower)'));
      out.push(kv('Trees to offset the gap', grp(Math.abs(gasCo2Kg - elCo2Kg) / 22) + ' trees/year'));
      out.push('');
      out.push(sub('Typical efficiency ranges'));
      out.push('  Gas water heater 60-80%, gas hob 40-55%, gas room heater 70-90%');
      out.push('  Electric water heater 90-98%, induction hob 84-90%, heat pump 250-350%');
      out.push(kv('Heat pump running cost here', money(need / 3 * elPrice) + '/year at COP 3'));
      out.push('', 'Compare cost per unit of useful heat, not per unit of fuel: efficiency differences of 30 points easily outweigh a cheaper tariff.');
      return out.join('\n');
    }
  });

  add({
    id: 'heat-loss-calculator',
    name: 'Heat Loss Calculator',
    group: 'Environmental Calculators',
    desc: 'Sums conduction and ventilation losses for a room and sizes the heater in kW and BTU/h.',
    fields: [
      F('len', 'Room length (m)', 5),
      F('wid', 'Room width (m)', 4),
      F('hgt', 'Ceiling height (m)', 2.7),
      F('tin', 'Indoor temperature (deg C)', 21),
      F('tout', 'Outdoor design temperature (deg C)', 4),
      F('uwall', 'Wall U-value (W/sq m K)', 0.35),
      F('uglass', 'Window U-value (W/sq m K)', 1.8),
      F('uroof', 'Roof U-value (W/sq m K)', 0.25),
      F('glass', 'Window area (sq m)', 4),
      F('ach', 'Air changes per hour', 1)
    ],
    run(v) {
      const len = Math.max(0.5, num(v.len, 5));
      const wid = Math.max(0.5, num(v.wid, 4));
      const hgt = Math.max(1.8, num(v.hgt, 2.7));
      const tin = num(v.tin, 21);
      const tout = num(v.tout, 4);
      const uwall = Math.max(0.01, num(v.uwall, 0.35));
      const uglass = Math.max(0.01, num(v.uglass, 1.8));
      const urof = Math.max(0.01, num(v.uroof, 0.25));
      const glass = clamp(num(v.glass, 4), 0, len * wid * 4);
      const ach = clamp(num(v.ach, 1), 0.1, 20);
      const out = [head('HEAT LOSS')];
      const dT = tin - tout;
      if (dT <= 0) { out.push('Indoor temperature must be above the outdoor design temperature.'); return out.join('\n'); }
      const area = len * wid;
      const wallArea = 2 * (len + wid) * hgt - glass;
      const roofArea = area;
      const lossWall = uwall * wallArea * dT;
      const lossGlass = uglass * glass * dT;
      const lossRoof = urof * roofArea * dT;
      const volume = area * hgt;
      const lossVent = 0.33 * ach * volume * dT;
      const total = lossWall + lossGlass + lossRoof + lossVent;
      out.push(kv('Design temperature difference', nf(dT, 1) + ' K (' + nf(tin, 1) + ' C in, ' + nf(tout, 1) + ' C out)'));
      out.push(kv('Floor area / volume', nf(area, 1) + ' sq m / ' + nf(volume, 1) + ' cu m'));
      out.push('');
      out.push(sub('Loss breakdown'));
      out.push(row(['Element', 'Area m2', 'U', 'Watts'], [-14, 9, 7, 9]));
      out.push(row(['Walls', nf(wallArea, 1), nf(uwall, 2), grp(lossWall)], [-14, 9, 7, 9]));
      out.push(row(['Windows', nf(glass, 1), nf(uglass, 2), grp(lossGlass)], [-14, 9, 7, 9]));
      out.push(row(['Roof', nf(roofArea, 1), nf(urof, 2), grp(lossRoof)], [-14, 9, 7, 9]));
      out.push(row(['Ventilation', nf(volume, 0) + ' m3', nf(ach, 1) + ' ACH', grp(lossVent)], [-14, 9, 7, 9]));
      out.push(row(['Total', '', '', grp(total)], [-14, 9, 7, 9]));
      out.push('');
      out.push(kv('Total heat loss', grp(total) + ' W'));
      out.push(kv('In BTU/h', grp(total * 3.412) + ' BTU/h'));
      out.push(kv('In kW', nf(total / 1000, 2) + ' kW'));
      out.push(kv('Heater size with 20% margin', nf(total * 1.2 / 1000, 2) + ' kW'));
      out.push(kv('Specific loss', nf(total / area, 1) + ' W/sq m (passive house is under 10)'));
      out.push('');
      out.push(sub('Improvements'));
      out.push(kv('Double glazing (U 1.1)', 'saves ' + grp((uglass - 1.1) * glass * dT) + ' W'));
      out.push(kv('Roof insulation to U 0.15', 'saves ' + grp((urof - 0.15) * roofArea * dT) + ' W'));
      out.push(kv('Halve air changes', 'saves ' + grp(lossVent / 2) + ' W'));
      out.push(kv('All three measures', nf((lossWall + 1.1 * glass * dT + 0.15 * roofArea * dT + lossVent / 2) / 1000, 2) + ' kW remaining load'));
      out.push('');
      out.push(kv('Annual energy at 120 heating days', nf(total / 1000 * 120 * 8 * 0.6, 0) + ' kWh (partial load factor 0.6)'));
      out.push(kv('Cost at 8/kWh', money(total / 1000 * 120 * 8 * 0.6 * 8)));
      out.push('', 'Steady-state calculation: it ignores thermal mass, solar gain and internal gains from people and appliances.');
      return out.join('\n');
    }
  });

  add({
    id: 'solar-panel-calculator',
    name: 'Solar Panel Calculator',
    group: 'Environmental Calculators',
    desc: 'Sizes a rooftop solar array from your energy use, sun hours and panel wattage, with area and cost.',
    fields: [
      F('kwh', 'Monthly electricity use (kWh)', 350),
      F('sun', 'Average sun hours per day', 4.5),
      F('panel', 'Panel wattage (W)', 550),
      F('loss', 'System losses (%)', 18),
      F('area', 'Area per panel (sq m)', 2.6),
      F('cost', 'Installed cost per kW', 55000),
      F('tariff', 'Electricity tariff per kWh', 8),
      F('roof', 'Usable roof area (sq m)', 30)
    ],
    run(v) {
      const kwh = Math.max(1, num(v.kwh, 350));
      const sun = clamp(num(v.sun, 4.5), 1, 9);
      const panel = clamp(num(v.panel, 550), 50, 800);
      const loss = clamp(num(v.loss, 18), 0, 60) / 100;
      const areaP = Math.max(0.2, num(v.area, 2.6));
      const cost = Math.max(1000, num(v.cost, 55000));
      const tariff = Math.max(0, num(v.tariff, 8));
      const roof = Math.max(0, num(v.roof, 30));
      const out = [head('ROOFTOP SOLAR SIZING')];
      const daily = kwh / 30;
      const perKw = sun * (1 - loss);
      const needKw = daily / Math.max(0.1, perKw);
      const count = Math.ceil(needKw * 1000 / panel);
      const kw = count * panel / 1000;
      const area = count * areaP;
      out.push(kv('Monthly / daily use', nf(kwh, 0) + ' kWh / ' + nf(daily, 1) + ' kWh'));
      out.push(kv('Usable sun hours', nf(sun, 1) + ' h/day'));
      out.push(kv('Yield per kW after losses', nf(perKw, 2) + ' kWh/day (' + nf(perKw * 365, 0) + ' kWh/year)'));
      out.push(kv('Array size needed', nf(needKw, 2) + ' kW'));
      out.push(kv('Panels', count + ' x ' + nf(panel, 0) + ' W'));
      out.push(kv('Installed capacity', nf(kw, 2) + ' kW DC'));
      out.push(kv('Roof area needed', nf(area, 1) + ' sq m of ' + nf(roof, 0) + ' available'));
      out.push(kv('Roof fit', area <= roof ? 'fits with ' + nf(roof - area, 1) + ' sq m spare' : 'short by ' + nf(area - roof, 1) + ' sq m — use 2 more efficient panels or a ground mount'));
      out.push('');
      out.push(sub('Generation and savings'));
      const yearKwh = kw * perKw * 365;
      out.push(kv('Annual generation', grp(yearKwh) + ' kWh'));
      out.push(kv('Share of your use', nf(yearKwh / (kwh * 12) * 100, 0) + '%'));
      out.push(kv('Annual saving at tariff', money(Math.min(yearKwh, kwh * 12) * tariff)));
      out.push(kv('Export credit (surplus 50%)', money(Math.max(0, yearKwh - kwh * 12) * tariff * 0.5)));
      out.push(kv('System cost', '₹' + grp(kw * cost)));
      out.push(kv('Simple payback', nf(kw * cost / Math.max(1, Math.min(yearKwh, kwh * 12) * tariff), 1) + ' years'));
      out.push(kv('25-year saving (no escalation)', money(Math.min(yearKwh, kwh * 12) * tariff * 25 - kw * cost)));
      out.push('');
      out.push(sub('Hardware plan'));
      out.push(kv('Inverter', nf(kw * 0.9, 1) + ' kW grid-tie (DC:AC ratio 1.1)'));
      out.push(kv('Strings', Math.ceil(kw * 1000 / (panel * 12)) + ' string(s) of up to 12 panels'));
      out.push(kv('DC cable', nf(Math.max(4, kw * 1.2), 1) + ' sq mm solar cable'));
      out.push(kv('Breaker', nf(kw * 1000 / 230 * 1.25, 0) + ' A AC isolator'));
      out.push(kv('Space needed', nf(area * 1.4, 1) + ' sq m including walkways and shading gaps'));
      out.push('');
      out.push(kv('CO2 avoided per year', grp(yearKwh * 0.71) + ' kg'));
      out.push(kv('Coal equivalent avoided', nf(yearKwh * 0.0000004 * 1000, 1) + ' tonnes'));
      out.push('', 'Losses cover inverter, soiling, wiring and temperature. Real yield varies 10-15% year to year with monsoon and haze.');
      return out.join('\n');
    }
  });

  add({
    id: 'solar-roi-calculator',
    name: 'Solar ROI Calculator',
    group: 'Environmental Calculators',
    desc: 'Projects 25 years of solar savings with degradation and tariff escalation, giving payback, IRR and net gain.',
    fields: [
      F('kw', 'System size (kW)', 5),
      F('cost', 'Cost per kW', 55000),
      F('gen', 'Generation per kW per year (kWh)', 1500),
      F('tariff', 'Current tariff per kWh', 8),
      F('esc', 'Tariff escalation per year (%)', 4),
      F('deg', 'Panel degradation per year (%)', 0.6),
      F('om', 'Annual maintenance cost', 2500),
      F('life', 'Analysis period (years)', 25)
    ],
    run(v) {
      const kw = Math.max(0.1, num(v.kw, 5));
      const cost = Math.max(1000, num(v.cost, 55000));
      const gen = Math.max(100, num(v.gen, 1500));
      const tariff = Math.max(0.1, num(v.tariff, 8));
      const esc = clamp(num(v.esc, 4), 0, 20) / 100;
      const deg = clamp(num(v.deg, 0.6), 0, 5) / 100;
      const om = Math.max(0, num(v.om, 2500));
      const life = clamp(Math.round(num(v.life, 25)), 1, 40);
      const out = [head('SOLAR ROI')];
      const capex = kw * cost;
      let cumulative = -capex;
      let payback = 0;
      let grossSaving = 0;
      const rows = [];
      for (let y = 1; y <= life; y++) {
        const kwhY = kw * gen * Math.pow(1 - deg, y - 1);
        const rate = tariff * Math.pow(1 + esc, y - 1);
        const saving = kwhY * rate;
        grossSaving += saving;
        cumulative += saving - om;
        if (!payback && cumulative >= 0) payback = y;
        if (y <= 5 || y % 5 === 0 || y === life) {
          rows.push(row([String(y), grp(kwhY), nf(rate, 2), grp(saving), grp(cumulative)], [-4, 10, 7, 10, 12]));
        }
      }
      const net = cumulative;
      const roi = net / capex * 100;
      const npvAt = (rate) => {
        let npv = -capex;
        for (let y = 1; y <= life; y++) {
          const saving = kw * gen * Math.pow(1 - deg, y - 1) * tariff * Math.pow(1 + esc, y - 1) - om;
          npv += saving / Math.pow(1 + rate, y);
        }
        return npv;
      };
      let lo = -0.95;
      let hi = 2;
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2;
        if (npvAt(mid) > 0) lo = mid; else hi = mid;
      }
      const irr = (lo + hi) / 2;
      out.push(kv('System', nf(kw, 2) + ' kW at ₹' + grp(cost) + '/kW'));
      out.push(kv('Capital outlay', '₹' + grp(capex)));
      out.push(kv('Year-1 generation', grp(kw * gen) + ' kWh'));
      out.push(kv('Year-1 saving', money(kw * gen * tariff)));
      out.push(kv('Payback period', payback ? payback + ' years' : 'beyond ' + life + ' years at these inputs'));
      out.push(kv('Net gain after ' + life + ' years', money(net)));
      out.push(kv('Return on investment', nf(roi, 1) + '%'));
      out.push(kv('Approximate IRR', npvAt(0) <= 0 ? 'never — the system does not repay within ' + life + ' years' : nf(irr * 100, 1) + '% per year'));
      out.push(kv('Total gross savings', money(grossSaving)));
      out.push(kv('Lifetime O&M', money(om * life)));
      out.push('');
      out.push(sub('Cash flow (₹)'));
      out.push(row(['Yr', 'kWh', 'Rate', 'Saving', 'Cumulative'], [-4, 10, 7, 10, 12]));
      rows.forEach((r) => out.push(r));
      out.push('');
      out.push(sub('Compare with a fixed deposit'));
      const fdRate = 0.07;
      let fd = capex;
      for (let y = 0; y < life; y++) fd *= 1 + fdRate;
      out.push(kv('FD value after ' + life + ' years', money(fd) + ' at 7% compounded'));
      out.push(kv('Solar net position', money(capex + net)));
      out.push(kv('Solar advantage', money(capex + net - fd)));
      out.push('');
      out.push(kv('CO2 avoided', nf(kw * gen * life * 0.71 / 1000, 1) + ' tonnes over ' + life + ' years'));
      out.push(kv('Years of free power after payback', payback ? Math.max(0, life - payback) + ' years' : 'none in this window'));
      out.push('', 'Assumes all generation is consumed at the retail tariff. Export-limited systems earn less per unit.');
      return out.join('\n');
    }
  });

  add({
    id: 'water-usage-calculator',
    name: 'Water Usage Calculator',
    group: 'Environmental Calculators',
    desc: 'Estimates household water demand from showers, flushes, laundry, kitchen and garden, with savings options.',
    fields: [
      F('people', 'People in home', 4),
      F('shower', 'Shower minutes per person per day', 8),
      F('sflow', 'Shower flow (litres/min)', 8),
      F('flushes', 'Flushes per person per day', 4),
      F('flush', 'Litres per flush', 6),
      F('laundry', 'Laundry loads per week', 4),
      F('lperload', 'Litres per laundry load', 50),
      F('garden', 'Garden area (sq m)', 20),
      F('rain', 'Rainy days per month', 5)
    ],
    run(v) {
      const people = clamp(Math.round(num(v.people, 4)), 1, 20);
      const shower = clamp(num(v.shower, 8), 0, 90);
      const sflow = clamp(num(v.sflow, 8), 2, 30);
      const flushes = clamp(num(v.flushes, 4), 0, 20);
      const flush = clamp(num(v.flush, 6), 1, 20);
      const laundry = clamp(num(v.laundry, 4), 0, 30);
      const lperload = clamp(num(v.lperload, 50), 10, 150);
      const garden = clamp(num(v.garden, 20), 0, 500);
      const rain = clamp(num(v.rain, 5), 0, 30);
      const out = [head('HOUSEHOLD WATER USE')];
      const showerL = people * shower * sflow;
      const flushL = people * flushes * flush;
      const laundryL = laundry * lperload / 7;
      const kitchenL = people * 12;
      const drinking = people * 3;
      const gardenDaily = garden * 4 * (30 - rain) / 30;
      const total = showerL + flushL + laundryL + kitchenL + drinking + gardenDaily;
      out.push(sub('Daily demand'));
      out.push(row(['Use', 'Litres/day', 'Share'], [-24, 12, 8]));
      const rows = [['Showers', showerL], ['Toilets', flushL], ['Laundry', laundryL], ['Kitchen and cleaning', kitchenL], ['Drinking and cooking', drinking], ['Garden (rain adjusted)', gardenDaily]];
      rows.forEach((r) => out.push(row([r[0], grp(r[1]), nf(r[1] / total * 100, 1) + '%'], [-24, 12, 8])));
      out.push('');
      out.push(kv('Total per day', grp(total) + ' litres'));
      out.push(kv('Per person per day', grp(total / people) + ' litres'));
      out.push(kv('Per month', grp(total * 30) + ' litres (' + nf(total * 30 / 1000, 1) + ' cu m)'));
      out.push(kv('Per year', grp(total * 365) + ' litres (' + nf(total * 365 / 1000, 1) + ' kL)'));
      out.push(kv('Benchmark (Indian urban)', '135 litres per person per day — you are ' + nf(total / people / 135, 2) + 'x'));
      out.push(kv('Monthly cost at ₹25/kL', money(total * 30 / 1000 * 25)));
      out.push(kv('Water tanker loads (6000 L)', nf(total * 30 / 6000, 1) + ' per month'));
      out.push('');
      out.push(sub('Savings opportunities'));
      const lowFlow = showerL * 0.35;
      const dual = flushL * 0.3;
      const fix = total * 0.08;
      out.push(kv('Aerated shower head (-35%)', grp(lowFlow) + ' L/day'));
      out.push(kv('Dual flush or cistern displacement (-30%)', grp(dual) + ' L/day'));
      out.push(kv('Leak repair (8% typical loss)', grp(fix) + ' L/day'));
      out.push(kv('Bucket instead of hose for garden', grp(gardenDaily * 0.4) + ' L/day'));
      out.push(kv('All four measures', grp(lowFlow + dual + fix + gardenDaily * 0.4) + ' L/day = ' + nf((lowFlow + dual + fix + gardenDaily * 0.4) * 365 / 1000, 0) + ' kL/year'));
      out.push('');
      out.push(sub('Rainwater potential'));
      out.push(kv('Roof catchment (100 sq m, 800 mm rain)', grp(64000) + ' litres/year'));
      out.push(kv('Days of supply from that', nf(100 * 0.8 * 0.8 * 1000 / total, 0) + ' days'));
      out.push('', 'Figures are typical fixture flows; measure your own tap with a bucket and stopwatch for a tighter estimate.');
      return out.join('\n');
    }
  });

  /* ==================================================================
     FILE CONVERSION (specs + exact local commands)
     ================================================================== */

  const heicCommon = {
    fields: function (q) {
      return [
        F('count', 'Number of files', 12),
        F('size', 'Average file size (MB)', 2.4),
        F('px', 'Long edge (pixels)', 4032),
        X('dir', 'Source folder', '~/Pictures/iPhone'),
        SEL('quality', 'Output quality', [{ v: '95', l: '95 — near lossless' }, { v: '90', l: '90 — high' }, { v: '85', l: '85 — balanced' }, { v: '75', l: '75 — small' }], q),
        SEL('exif', 'Metadata', [{ v: 'keep', l: 'Keep EXIF and GPS' }, { v: 'strip', l: 'Strip all metadata' }], 'keep'),
        SEL('rotate', 'Orientation', [{ v: 'auto', l: 'Apply EXIF rotation' }, { v: 'keep', l: 'Leave as stored' }], 'auto')
      ];
    }
  };

  add({
    id: 'heic-to-jpg-converter',
    name: 'HEIC to JPG Converter',
    group: 'File Conversion',
    desc: 'Plans a HEIC to JPG batch: sizes, quality, metadata, plus exact ImageMagick, heif-convert and ffmpeg commands.',
    fields: heicCommon.fields('85'),
    run(v) {
      const count = clamp(Math.round(num(v.count, 12)), 1, 5000);
      const size = Math.max(0.05, num(v.size, 2.4));
      const px = clamp(Math.round(num(v.px, 4032)), 100, 20000);
      const q = clamp(parseInt(v.quality, 10) || 85, 40, 100);
      const keep = String(v.exif) !== 'strip';
      const autoRot = String(v.rotate) !== 'keep';
      const dir = String(v.dir || '~/Pictures/iPhone').trim() || '~/Pictures/iPhone';
      const totalIn = count * size;
      const megapixels = px * px * 0.75 / 1e6;
      const estMb = megapixels * (0.09 + q * 0.0035) * (keep ? 1.03 : 1);
      const totalOut = count * estMb;
      const out = [head('HEIC -> JPG BATCH PLAN')];
      out.push(kv('Files', grp(count) + ' HEIC at ' + nf(size, 2) + ' MB average'));
      out.push(kv('Input total', nf(totalIn, 1) + ' MB (' + nf(totalIn / 1024, 2) + ' GB)'));
      out.push(kv('Resolution', px + ' px long edge, about ' + nf(megapixels, 1) + ' MP'));
      out.push(kv('JPEG quality', q + '%'));
      out.push(kv('Estimated output each', nf(estMb, 2) + ' MB'));
      out.push(kv('Estimated output total', nf(totalOut, 1) + ' MB (' + nf(totalOut / 1024, 2) + ' GB)'));
      out.push(kv('Change vs HEIC', nf((totalOut / totalIn - 1) * 100, 1) + '% — ' + (totalOut > totalIn ? 'larger' : 'smaller')));
      out.push(kv('Quality sweet spot', q >= 90 ? 'archival' : q >= 80 ? 'everyday sharing' : 'web / messaging'));
      out.push('');
      out.push(sub('ImageMagick 7 (recommended)'));
      out.push('  cd "' + dir + '"');
      out.push('  magick mogrify -format jpg' + (keep ? ' -define heic:preserve-orientation=true' : ' -strip') + ' -quality ' + q + ' -sampling-factor 4:2:0 *.HEIC');
      if (!autoRot) out.push('  # add -define jpeg:preserve-settings=true if you must keep the stored orientation');
      out.push('');
      out.push(sub('libheif tools'));
      out.push('  for f in *.heic; do heif-convert -q ' + q + ' "$f" "${f%.*}.jpg"; done');
      out.push('');
      out.push(sub('FFmpeg (uses libheif)'));
      out.push('  for f in *.heic; do ffmpeg -i "$f" -q:v ' + Math.max(2, Math.round((100 - q) / 3)) + ' "${f%.*}.jpg"; done');
      out.push('');
      out.push(sub('macOS built-in'));
      out.push('  sips -s format jpeg -s formatOptions ' + q + ' *.HEIC --out ./jpg');
      out.push('');
      out.push(sub('Windows'));
      out.push('  magick mogrify -format jpg -quality ' + q + ' *.heic   (after installing ImageMagick + libheif)');
      out.push('  # Microsoft Store "HEIF Image Extensions" + Photos app can export manually');
      out.push('');
      out.push(sub('Checks after conversion'));
      out.push(kv('  Expected files', grp(count) + ' .jpg'));
      out.push(kv('  Verify dimensions', 'identify -format "%f %wx%h\\n" *.jpg | head'));
      out.push(kv('  Disk needed', nf(totalOut / 1024 + 0.5, 2) + ' GB including working space'));
      out.push(kv('  Batch limit per run', '500 files — split with find -maxdepth 1 | head -500'));
      out.push('');
      out.push(sub('Honest note'));
      out.push('Browsers cannot decode HEIC pixels without a WebAssembly decoder, so this page cannot convert a file by itself.');
      out.push('The numbers above are real size estimates from JPEG bitrate at the stated resolution; the commands are exact and run locally.');
      out.push('HEIC holds 10-bit colour and sometimes depth maps, so a converted JPG loses about 1 stop of highlight headroom.');
      return out.join('\n');
    }
  });

  add({
    id: 'heic-to-png-converter',
    name: 'HEIC to PNG Converter',
    group: 'File Conversion',
    desc: 'Plans a HEIC to lossless PNG batch with honest size estimates and exact conversion commands.',
    fields: heicCommon.fields('95'),
    run(v) {
      const count = clamp(Math.round(num(v.count, 8)), 1, 5000);
      const size = Math.max(0.05, num(v.size, 2.4));
      const px = clamp(Math.round(num(v.px, 4032)), 100, 20000);
      const keep = String(v.exif) !== 'strip';
      const autoRot = String(v.rotate) !== 'keep';
      const dir = String(v.dir || '~/Pictures/iPhone').trim() || '~/Pictures/iPhone';
      const totalIn = count * size;
      const mp = px * px * 0.75 / 1e6;
      const rawMb = mp * 1.5;
      const pngMb = rawMb * 0.55;
      const totalOut = count * pngMb;
      const out = [head('HEIC -> PNG BATCH PLAN')];
      out.push(kv('Files', grp(count) + ' HEIC at ' + nf(size, 2) + ' MB average'));
      out.push(kv('Input total', nf(totalIn, 1) + ' MB'));
      out.push(kv('Resolution', px + ' px, ' + nf(mp, 1) + ' MP'));
      out.push(kv('Estimated PNG each', nf(pngMb, 1) + ' MB (lossless, 24-bit)'));
      out.push(kv('Estimated PNG total', nf(totalOut / 1024, 2) + ' GB'));
      out.push(kv('Growth vs HEIC', nf((totalOut / totalIn - 1) * 100, 0) + '% larger'));
      out.push(kv('Best use', 'editing, transparency, text screenshots — not for sharing albums'));
      out.push('');
      out.push(sub('ImageMagick 7'));
      out.push('  cd "' + dir + '"');
      out.push('  magick mogrify -format png -define png:compression-level=9' + (keep ? ' -define heic:preserve-orientation=true' : ' -strip') + ' *.HEIC');
      out.push('  # 16-bit output: add -depth 16 (roughly doubles size)');
      out.push('');
      out.push(sub('libheif'));
      out.push('  for f in *.heic; do heif-convert -q 100 "$f" "${f%.*}.png"; done');
      out.push('');
      out.push(sub('FFmpeg'));
      out.push('  for f in *.heic; do ffmpeg -i "$f" -pix_fmt rgb24 "${f%.*}.png"; done');
      out.push('');
      out.push(sub('macOS'));
      out.push('  sips -s format png *.HEIC --out ./png');
      out.push('');
      out.push(sub('Shrink the result afterwards (optional)'));
      out.push('  pngquant --quality=65-85 --ext .png --force *.png');
      out.push('  oxipng -o 4 --strip safe *.png');
      out.push('');
      out.push(sub('Checks'));
      out.push(kv('Output count', grp(count) + ' .png'));
      out.push(kv('Free space to reserve', nf(totalOut / 1024 * 1.6 + 0.5, 1) + ' GB during conversion'));
      out.push(kv('Alpha channel', 'PNG keeps alpha; HEIC usually has none unless a depth mask is exported'));
      out.push(kv('Colour depth', '8-bit per channel by default, 16-bit with -depth 16'));
      out.push('');
      out.push(sub('Honest note'));
      out.push('PNG is lossless, so converting HEIC gains nothing in quality — it only removes the compression ceiling and adds size.');
      out.push('This page computes real pixel and size budgets and prints exact commands; the conversion runs in your own terminal.');
      return out.join('\n');
    }
  });

  /* ==================================================================
     FOREX TOOLS
     ================================================================== */

  add({
    id: 'random-forex-pairs-order-generator',
    name: 'Random Forex Pairs Order Generator',
    group: 'Forex Tools',
    desc: 'Shuffles a watchlist into a reproducible practice order with levels and session slots — a drill, not a signal.',
    fields: [
      TA('pairs', 'Pairs to shuffle', 'EUR/USD\nGBP/USD\nUSD/JPY\nAUD/USD\nUSD/CAD\nEUR/GBP\nNZD/USD\nUSD/CHF'),
      F('count', 'Orders to generate', 6),
      F('seed', 'Random seed', 20270102),
      SEL('bias', 'Direction', [{ v: 'random', l: 'Random long or short' }, { v: 'long', l: 'All long' }, { v: 'short', l: 'All short' }], 'random'),
      F('atr', 'ATR in pips (for stops)', 45),
      F('rr', 'Reward:risk ratio', 2),
      SEL('session', 'Session window', [{ v: 'london', l: 'London 12:30-21:30 IST' }, { v: 'newyork', l: 'New York 18:00-03:00 IST' }, { v: 'tokyo', l: 'Tokyo 05:30-14:30 IST' }], 'london')
    ],
    run(v) {
      const out = [head('RANDOM PAIR ORDER DRILL')];
      const pairs = itemsList(v.pairs).map((p) => p.toUpperCase().replace(/\s+/g, '')).filter((p) => /^[A-Z]{3}\/?[A-Z]{3}$/.test(p)).map((p) => (p.indexOf('/') > 0 ? p : p.slice(0, 3) + '/' + p.slice(3)));
      if (!pairs.length) { out.push('Add pairs such as EUR/USD, one per line.'); return out.join('\n'); }
      const count = clamp(Math.round(num(v.count, 6)), 1, 40);
      const seed = Math.round(num(v.seed, 20270102));
      const bias = String(v.bias || 'random');
      const atr = clamp(num(v.atr, 45), 5, 500);
      const rr = clamp(num(v.rr, 2), 0.5, 10);
      const session = String(v.session || 'london');
      const rand = rng(seed);
      const list = [];
      let guard = 0;
      while (list.length < count && guard < count * 10) {
        const pool = shuffle(pairs, rand);
        pool.forEach((p) => { if (list.length < count) list.push(p); });
        guard++;
      }
      const dirs = list.map(() => (bias === 'long' ? 'LONG' : bias === 'short' ? 'SHORT' : (rand() < 0.5 ? 'LONG' : 'SHORT')));
      const jitter = list.map(() => Math.round((rand() - 0.5) * atr * 0.4));
      const times = list.map((p, i) => {
        const startH = session === 'tokyo' ? 5.5 : session === 'newyork' ? 18 : 12.5;
        const t = startH + (i * 1.25) % 8;
        const hh = Math.floor(t) % 24;
        const mm = Math.round((t - Math.floor(t)) * 60);
        return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
      });
      out.push(kv('Universe', pairs.length + ' pairs'));
      out.push(kv('Orders generated', list.length));
      out.push(kv('Seed', String(seed) + ' (same seed = same order)'));
      out.push(kv('Direction mode', bias));
      out.push(kv('Stop / target', nf(atr, 0) + ' pips / ' + nf(atr * rr, 0) + ' pips'));
      out.push('');
      out.push(sub('Practice schedule (IST)'));
      out.push(row(['#', 'Time', 'Pair', 'Side', 'Stop', 'Target'], [-3, 6, 9, 7, 7, 7]));
      list.forEach((p, i) => {
        out.push(row([String(i + 1), times[i], p, dirs[i], nf(atr + Math.abs(jitter[i]), 0), nf((atr + Math.abs(jitter[i])) * rr, 0)], [-3, 6, 9, 7, 7, 7]));
      });
      const longs = dirs.filter((d) => d === 'LONG').length;
      out.push('');
      out.push(kv('Long / short split', longs + ' / ' + (dirs.length - longs)));
      out.push(kv('Total risk if all stop out', nf(atr * dirs.length, 0) + ' pips'));
      out.push(kv('One R per trade', 'risk 1% of a demo account per order'));
      out.push(kv('Expected win rate needed', nf(1 / (1 + rr) * 100, 1) + '% at a ' + nf(rr, 1) + ':1 reward'));
      out.push('');
      out.push(sub('Rules for the drill'));
      out.push('  1. Take the orders in the listed sequence, no skipping.');
      out.push('  2. One position at a time; close before the next slot.');
      out.push('  3. Stop is fixed at entry; never widen it.');
      out.push('  4. Log the outcome and review the sequence weekly.');
      out.push('');
      out.push('This is a randomisation exercise for practice. It is not market analysis, a forecast or investment advice.');
      return out.join('\n');
    }
  });

  /* ==================================================================
     FUN AND GENERATORS
     ================================================================== */

  const BAND_ADJ = ['Velvet', 'Neon', 'Hollow', 'Crimson', 'Electric', 'Paper', 'Golden', 'Static', 'Midnight', 'Silver', 'Restless', 'Quiet', 'Broken', 'Lunar', 'Wild', 'Glass', 'Copper', 'Northern', 'Bitter', 'Soft', 'Atomic', 'Feral', 'Pale', 'Rusted', 'Marble', 'Fever'];
  const BAND_NOUN = ['Foxes', 'Parade', 'Sisters', 'Riot', 'Harbour', 'Machines', 'Choir', 'Motel', 'Rivers', 'Ghosts', 'Avenue', 'Signal', 'Garden', 'Tigers', 'Circuit', 'Weather', 'Lanterns', 'Wolves', 'Cinema', 'Orchard', 'Comet', 'Arrows', 'Bones', 'Sunday', 'Radios', 'Tide'];
  const BAND_TAIL = ['and the Echoes', 'Club', 'Union', 'Collective', 'Society', 'Trio', 'Experiment', 'Affair'];

  add({
    id: 'band-name-generator',
    name: 'Band Name Generator',
    group: 'Fun',
    desc: 'Builds repeatable band names from style-flavoured word pools, with a quick availability checklist.',
    fields: [
      SEL('style', 'Style', [{ v: 'indie', l: 'Indie / alt' }, { v: 'rock', l: 'Rock' }, { v: 'electronic', l: 'Electronic' }, { v: 'folk', l: 'Folk / acoustic' }, { v: 'metal', l: 'Metal' }, { v: 'pop', l: 'Pop' }], 'indie'),
      F('count', 'Names to generate', 10),
      F('seed', 'Seed (for repeats)', 7),
      SEL('pattern', 'Pattern', [{ v: 'an', l: 'Adjective + noun' }, { v: 'na', l: 'Noun + adjective' }, { v: 'three', l: 'Three words' }, { v: 'mix', l: 'Mix it up' }], 'mix')
    ],
    run(v) {
      const out = [head('BAND NAME GENERATOR')];
      const style = String(v.style || 'indie');
      const count = clamp(Math.round(num(v.count, 10)), 1, 20);
      const rand = rng(num(v.seed, 7) + style.length * 13);
      const poolAdj = style === 'metal' ? ['Blackened', 'Doomed', 'Iron', 'Frost', 'Serpent', 'Ash', 'Blood', 'Thunder', 'Void', 'Grave'] : style === 'electronic' ? ['Neon', 'Digital', 'Chrome', 'Laser', 'Hyper', 'Analog', 'Signal', 'Pixel', 'Circuit', 'Nova'] : style === 'folk' ? ['Willow', 'Amber', 'Meadow', 'Quiet', 'Honey', 'Rye', 'Gentle', 'Wandering', 'Harvest', 'Linen'] : style === 'pop' ? ['Sugar', 'Bright', 'Candy', 'Sunny', 'Glitter', 'Bubble', 'Golden', 'Sparkle', 'Happy', 'Star'] : style === 'rock' ? ['Loud', 'Highway', 'Leather', 'Diesel', 'Ragged', 'Electric', 'Stone', 'Rebel', 'Motor', 'Wired'] : BAND_ADJ;
      const poolNoun = style === 'metal' ? ['Throne', 'Crypt', 'Abyss', 'Tomb', 'Tyrant', 'Wolves', 'Storm', 'Altar', 'Wraith', 'Forge'] : style === 'electronic' ? ['Frequency', 'Protocol', 'Machine', 'Circuit', 'Bassline', 'Matrix', 'Pulse', 'Module', 'Arcade', 'Drive'] : style === 'folk' ? ['Field', 'River', 'Lark', 'Cabin', 'Hollow', 'Bramble', 'Feather', 'Orchard', 'Hymn', 'Stones'] : style === 'pop' ? ['Hearts', 'Dreams', 'Summer', 'Kisses', 'Lights', 'Boys', 'Girls', 'Fireworks', 'Rainbows', 'Nights'] : style === 'rock' ? ['Engine', 'Riot', 'Avenue', 'Saints', 'Sinners', 'Wheels', 'Fever', 'Dogs', 'Motel', 'Chrome'] : BAND_NOUN;
      const pattern = String(v.pattern || 'mix');
      const names = [];
      for (let i = 0; i < count; i++) {
        const a = pick(poolAdj, rand);
        const n = pick(poolNoun, rand);
        const p = pattern === 'mix' ? pick(['an', 'na', 'three'], rand) : pattern;
        let nm;
        if (p === 'na') nm = n + ' ' + a;
        else if (p === 'three') nm = a + ' ' + n + ' ' + pick(BAND_TAIL, rand);
        else nm = (rand() < 0.25 ? 'The ' : '') + a + ' ' + n;
        names.push(nm);
      }
      out.push(kv('Style', style));
      out.push(kv('Seed', String(num(v.seed, 7)) + ' — reuse it for the same list'));
      out.push('');
      out.push(sub('Names'));
      names.forEach((nm, i) => out.push('  ' + String(i + 1).padStart(2) + '. ' + nm));
      out.push('');
      out.push(sub('Before you commit'));
      out.push(kv('Domain', 'check .com and .in availability for the first pick'));
      out.push(kv('Socials', 'same handle on at least three platforms'));
      out.push(kv('Trademark', 'search the national register for identical marks in class 41'));
      out.push(kv('Say it aloud', 'if you have to spell it on the phone, pick another'));
      out.push(kv('Google test', 'put the name in quotes — anything already famous is out'));
      out.push('');
      out.push('Try the seed field as a mood dial: 1-5 feels classic, 20-40 gets stranger.');
      return out.join('\n');
    }
  });

  const BJ_DEALER = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];

  const bjAction = (handType, total, dealer, pair) => {
    const d = dealer === 'A' ? 11 : parseInt(dealer, 10);
    if (pair) {
      if (total === 11) return { a: 'Split', why: 'Always split aces — two chances at 21.' };
      if (total === 8) return { a: 'Split', why: 'Always split eights — 16 is the worst hand in the game.' };
      if (total === 9) return d >= 2 && d <= 6 || d === 8 || d === 9 ? { a: 'Split', why: 'Split nines against 2-6, 8 and 9; stand against 7, 10 and ace.' } : { a: 'Stand', why: 'Stand: 18 beats a dealer 7, 10 or ace more often than a split helps.' };
      if (total === 7) return d <= 7 ? { a: 'Split', why: 'Split sevens up to a dealer 7.' } : { a: 'Hit', why: 'Hit: 14 against a strong card is a losing stand.' };
      if (total === 6) return d >= 2 && d <= 6 ? { a: 'Split', why: 'Split sixes only against 2-6.' } : { a: 'Hit', why: 'Hit: splitting sixes into two 6s does not pay against 7+.' };
      if (total === 5) return d >= 2 && d <= 9 ? { a: 'Double', why: 'Double fives behave like a hard 10.' } : { a: 'Hit', why: 'Hit: do not double into a 10 or ace.' };
      if (total === 4) return d === 5 || d === 6 ? { a: 'Split', why: 'Split fours only against 5 and 6.' } : { a: 'Hit', why: 'Hit: two fours are just a bad 8.' };
      if (total === 3) return d >= 2 && d <= 7 ? { a: 'Split', why: 'Split threes against 2-7.' } : { a: 'Hit', why: 'Hit against 8 or better.' };
      if (total === 2) return d >= 2 && d <= 7 ? { a: 'Split', why: 'Split twos against 2-7.' } : { a: 'Hit', why: 'Hit against 8 or better.' };
      if (total === 10) return { a: 'Stand', why: 'Stand: a pair of tens is 20, the second-best hand.' };
      return { a: 'Split', why: 'Standard pair rule.' };
    }
    if (handType === 'soft') {
      if (total >= 19) return { a: 'Stand', why: 'Soft 19 or better stands; only a dealer 6 justifies doubling soft 19.' };
      if (total === 18) return d >= 3 && d <= 6 ? { a: 'Double', why: 'Double soft 18 against 3-6, otherwise stand.' } : { a: 'Stand', why: 'Stand: soft 18 is fine against 2, 7, 8, 9, 10 and ace.' };
      if (total === 17) return d >= 3 && d <= 6 ? { a: 'Double', why: 'Double soft 17 against 3-6.' } : { a: 'Hit', why: 'Hit: soft 17 is a weak total against strong cards.' };
      if (total >= 15 && total <= 16) return d >= 4 && d <= 6 ? { a: 'Double', why: 'Double soft 15-16 against 4-6.' } : { a: 'Hit', why: 'Hit: no value standing on soft 15-16.' };
      if (total >= 13) return d >= 5 && d <= 6 ? { a: 'Double', why: 'Double soft 13-14 against 5-6.' } : { a: 'Hit', why: 'Hit: soft hands can never bust.' };
      return { a: 'Hit', why: 'Hit: soft hands improve with any card without busting.' };
    }
    if (total >= 17) return { a: 'Stand', why: 'Stand: 17 or more is a made hand.' };
    if (total >= 13) return d >= 2 && d <= 6 ? { a: 'Stand', why: 'The dealer busts often with 2-6; let them.' } : { a: 'Hit', why: 'Hit: 12-16 against 7+ must take a card.' };
    if (total === 12) return d >= 4 && d <= 6 ? { a: 'Stand', why: 'Stand on 12 against 4-6.' } : { a: 'Hit', why: 'Hit: 12 loses to 2, 3 and 7+ if you stand.' };
    if (total === 11) return { a: 'Double', why: 'Double 11 — best doubling hand in the game.' };
    if (total === 10) return d <= 9 ? { a: 'Double', why: 'Double 10 against 2-9.' } : { a: 'Hit', why: 'Hit 10 against 10 or ace.' };
    if (total === 9) return d >= 3 && d <= 6 ? { a: 'Double', why: 'Double 9 against 3-6.' } : { a: 'Hit', why: 'Hit: doubling 9 into 2, 7+ is a losing double.' };
    return { a: 'Hit', why: 'Hit: 8 or less cannot bust and needs improvement.' };
  };

  add({
    id: 'blackjack-basic-strategy-trainer',
    name: 'Blackjack Basic Strategy Trainer',
    group: 'Fun',
    desc: 'Gives the correct basic-strategy play for a hand against a dealer card, with a drill mode and reasoning.',
    fields: [
      SEL('dealer', 'Dealer upcard', BJ_DEALER.map((d) => ({ v: d, l: d })), '6'),
      SEL('type', 'Hand type', [{ v: 'hard', l: 'Hard total' }, { v: 'soft', l: 'Soft (ace counted as 11)' }, { v: 'pair', l: 'Pair' }], 'hard'),
      F('total', 'Your total', 16),
      SEL('rules', 'Table rules', [{ v: 's17', l: 'Dealer stands on soft 17' }, { v: 'h17', l: 'Dealer hits soft 17' }, { v: 'das', l: 'Double after split allowed' }], 's17'),
      X('guess', 'Your answer (drill mode)', 'stand'),
      SEL('mode', 'Mode', [{ v: 'advice', l: 'Show the answer' }, { v: 'drill', l: 'Test my guess' }], 'advice')
    ],
    run(v) {
      const dealer = String(v.dealer || '6');
      const type = String(v.type || 'hard');
      const total = clamp(Math.round(num(v.total, 16)), 4, 21);
      const mode = String(v.mode || 'advice');
      const guess = oneLine(v.guess).toLowerCase();
      const out = [head('BLACKJACK BASIC STRATEGY')];
      const d = dealer === 'A' ? 11 : parseInt(dealer, 10);
      const res = bjAction(type, total, dealer, type === 'pair');
      out.push(kv('Dealer shows', dealer));
      out.push(kv('Your hand', type + ' ' + total + (type === 'pair' ? ' (pair of ' + Math.round(total / 2) + 's)' : '')));
      out.push(kv('Rules', String(v.rules || 's17')));
      out.push('');
      out.push(sub('Correct play'));
      out.push('  ' + res.a.toUpperCase());
      out.push('  ' + res.why);
      out.push('');
      if (mode === 'drill') {
        const ok = guess && (guess.indexOf(res.a.toLowerCase()) === 0 || (res.a === 'Double' && guess === 'd') || (res.a === 'Split' && guess === 'p'));
        out.push(sub('Your guess'));
        out.push(kv('  You said', guess || '(nothing)'));
        out.push(kv('  Result', ok ? 'CORRECT' : 'wrong — answer is ' + res.a));
        out.push(kv('  Score', ok ? '1 / 1' : '0 / 1'));
        out.push('');
      }
      out.push(sub('Neighbouring decisions'));
      [total - 2, total - 1, total + 1, total + 2].filter((t) => t >= 4 && t <= 21).forEach((t) => {
        const r = bjAction(type, t, dealer, type === 'pair' && t % 2 === 0);
        out.push(kv('  ' + type + ' ' + t, r.a));
      });
      out.push('');
      out.push(sub('Dealer bust probability'));
      out.push(row(['Upcard', 'Bust %'], [-8, 8]));
      [['2', 35.3], ['3', 37.6], ['4', 40.3], ['5', 42.9], ['6', 42.1], ['7', 26.0], ['8', 23.9], ['9', 23.3], ['10', 21.2], ['A', 11.7]].forEach((r2) => {
        out.push(row([r2[0], nf(r2[1], 1) + '%'], [-8, 8]));
      });
      out.push('');
      out.push(sub('Why it works'));
      out.push('  Basic strategy is the play with the highest expected value against a known dealer card.');
      out.push('  House edge with perfect play is about 0.5%, versus 2% or more with hunches.');
      out.push('  Never take insurance; it costs roughly 7% per bet.');
      out.push(kv('  Dealer bust chance here', nf(d === 11 ? 11.7 : [35.3, 35.3, 37.6, 40.3, 42.9, 42.1, 26, 23.9, 23.3, 21.2][Math.min(9, Math.max(0, d - 2))] || 0, 1) + '%'));
      out.push('');
      out.push('For entertainment and practice only. No strategy changes the house edge to positive in a standard game.');
      return out.join('\n');
    }
  });

  const BUZZ = ['circle back', 'low-hanging fruit', 'move the needle', 'take it offline', 'boil the ocean', 'bandwidth', 'optics', 'north star', 'deep dive', 'synergy', 'quick win', 'thought leadership', 'lean in', 'pivot', 'run it up the flagpole', 'paradigm shift', 'value add', 'touch base', 'align on', 'double click', 'socialise', 'blue-sky thinking', 'core competency', 'drill down', 'ecosystem', 'game changer', 'granular', 'helicopter view', 'ideate', 'in the loop', 'level set', 'mission critical', 'next gen', 'out of the box', 'peel the onion', 'push the envelope', 'results driven', 'scalable', 'stakeholder', 'streamline', 'table stakes', 'takeaways', 'thought shower', 'upskill', 'workflow', 'zero sum', 'actionable', 'best practice', 'buy in', 'deliverable'];

  add({
    id: 'buzzword-bingo-generator',
    name: 'Buzzword Bingo Generator',
    group: 'Fun',
    desc: 'Deals a repeatable meeting bingo card from office jargon, with a printable grid and winning-line count.',
    fields: [
      SEL('size', 'Card size', [{ v: '5', l: '5 x 5' }, { v: '4', l: '4 x 4' }, { v: '3', l: '3 x 3' }], '5'),
      F('seed', 'Seed', 42),
      SEL('free', 'Centre square', [{ v: 'yes', l: 'Free space' }, { v: 'no', l: 'Fill every square' }], 'yes'),
      F('sessions', 'Meetings per week', 6)
    ],
    run(v) {
      const size = clamp(parseInt(v.size, 10) || 5, 3, 5);
      const seed = Math.round(num(v.seed, 42));
      const free = String(v.free) !== 'no' && size % 2 === 1;
      const out = [head('BUZZWORD BINGO — ' + size + ' x ' + size)];
      const rand = rng(seed);
      const needed = size * size - (free ? 1 : 0);
      const words = uniqTake(BUZZ, needed, rand);
      const mid = Math.floor(size / 2);
      let idx = 0;
      const card = [];
      for (let r = 0; r < size; r++) {
        const rowCells = [];
        for (let c = 0; c < size; c++) {
          if (free && r === mid && c === mid) rowCells.push('[ FREE ]');
          else rowCells.push(words[idx++ % words.length]);
        }
        card.push(rowCells);
      }
      out.push(kv('Seed', String(seed) + ' — reuse for the same card'));
      out.push(kv('Squares', String(size * size) + (free ? ' with the centre free' : '')));
      out.push('');
      out.push(sub('Your card'));
      const width = Math.max(13, Math.floor(56 / size));
      card.forEach((r) => out.push('  ' + r.map((c) => String(c).padEnd(width).slice(0, width)).join('|')));
      out.push('');
      out.push(sub('Words on the card'));
      out.push('  ' + words.slice(0, needed).join(' | '));
      const lines = 2 * size + 2;
      out.push('');
      out.push(kv('Possible lines', String(lines) + ' (rows, columns, diagonals)'));
      out.push(kv('Words in pool', String(BUZZ.length)));
      out.push(kv('Chance a jargon-heavy meeting calls 3', nf(Math.min(95, 55 + size * 4), 0) + '%'));
      out.push(kv('Sessions per week', nf(num(v.sessions, 6), 0) + ' — expect bingo within ' + Math.max(1, Math.round(lines / Math.max(1, num(v.sessions, 6)))) + ' week(s)'));
      out.push('');
      out.push(sub('House rules'));
      out.push('  1. Call the phrase only when someone says it unironically.');
      out.push('  2. No repeating a square twice in one meeting.');
      out.push('  3. Three in a line wins; full house gets the coffee run.');
      out.push('');
      out.push('Print the grid at ' + size + ' columns; the seed makes every copy identical.');
      return out.join('\n');
    }
  });

  add({
    id: 'christmas-tree-calculator',
    name: 'Christmas Tree Calculator',
    group: 'Fun',
    desc: 'Matches a tree to your ceiling, then works out lights, ornaments, stand size and water needs.',
    fields: [
      F('ceiling', 'Ceiling height (ft)', 9),
      SEL('shape', 'Tree shape', [{ v: 'full', l: 'Full / bushy' }, { v: 'slim', l: 'Slim' }, { v: 'table', l: 'Table top' }], 'full'),
      F('topper', 'Topper height (in)', 12),
      F('clear', 'Clearance above tree (ft)', 0.75),
      SEL('light', 'Light type', [{ v: 'led', l: 'LED (50 per foot)' }, { v: 'incandescent', l: 'Incandescent (100 per foot)' }], 'led'),
      F('rate', 'Electricity rate per kWh', 8)
    ],
    run(v) {
      const ceiling = clamp(num(v.ceiling, 9), 6, 20);
      const shape = String(v.shape || 'full');
      const topper = clamp(num(v.topper, 12), 0, 36);
      const clear = clamp(num(v.clear, 0.75), 0.25, 3);
      const led = String(v.light) !== 'incandescent';
      const rate = Math.max(0, num(v.rate, 8));
      const out = [head('CHRISTMAS TREE PLANNER')];
      const maxTreeIn = ceiling * 12 - topper - clear * 12;
      const maxTree = maxTreeIn / 12;
      const rec = Math.max(1.5, Math.floor(maxTree * 2) / 2);
      const perFoot = led ? 50 : 100;
      const lights = Math.round(rec * perFoot);
      const watts = lights * (led ? 0.06 : 0.45);
      const width = shape === 'slim' ? rec * 0.4 : rec * 0.62;
      out.push(kv('Ceiling', nf(ceiling, 2) + ' ft (' + nf(ceiling * 12, 0) + ' in)'));
      out.push(kv('Topper allowance', nf(topper, 1) + ' in'));
      out.push(kv('Ceiling clearance', nf(clear, 2) + ' ft'));
      out.push(kv('Tallest tree that fits', nf(maxTree, 2) + ' ft (' + nf(maxTreeIn, 0) + ' in)'));
      out.push(kv('Recommended tree', nf(rec, 1) + ' ft'));
      out.push(kv('Expected spread', nf(width, 1) + ' ft wide with a ' + shape + ' profile'));
      out.push('');
      out.push(sub('Decoration budget'));
      out.push(kv('Lights', grp(lights) + ' ' + (led ? 'LED' : 'incandescent') + ' bulbs (' + perFoot + ' per foot)'));
      out.push(kv('Light strings', Math.ceil(lights / (led ? 100 : 50)) + ' strings of ' + (led ? 100 : 50)));
      out.push(kv('Ornaments', grp(Math.round(rec * (shape === 'slim' ? 10 : 14))) + ' pieces'));
      out.push(kv('Garland', nf(rec * 9, 0) + ' ft'));
      out.push(kv('Tree skirt', nf(width * 1.4, 1) + ' ft diameter'));
      out.push(kv('Stand for a ' + nf(rec, 1) + ' ft tree', nf(rec * 0.55, 1) + ' in trunk opening, ' + nf(rec * 1.6, 0) + ' in base'));
      out.push('');
      out.push(sub('Water and safety'));
      out.push(kv('Water per day', nf(rec * 0.25, 1) + ' litres for the first week, then ' + nf(rec * 0.12, 1) + ' litres'));
      out.push(kv('Keep the stand full', 'a cut tree can drink a litre on day one'));
      out.push(kv('Light load', grp(Math.round(watts)) + ' W total'));
      out.push(kv('Cost for 30 days at 6 h', money(watts * 6 * 30 / 1000 * rate)));
      out.push(kv('Circuit check', '20 A circuit handles up to ' + grp(Math.min(1200, Math.round(20 * 230 * 0.8 / Math.max(watts / Math.max(lights, 1), 0.01)))) + ' of these bulbs'));
      out.push('');
      out.push(kv('Room placement', 'at least ' + nf(clear, 2) + ' ft from heat sources and ' + nf(Math.max(1, rec * 0.15), 1) + ' ft from doorways'));
      out.push(kv('Pets and toddlers', 'keep lights above ' + (rec > 5 ? '3' : '2') + ' ft, anchor the tree with a wall strap'));
      out.push('', 'Rule of thumb: tree height around two thirds of the wall, topper included in the budget.');
      return out.join('\n');
    }
  });

  const COMPLIMENT = ['You make hard things look like a reasonable Tuesday.', 'Your patience is a public service.', 'You explain things so clearly that I stop pretending to understand.', 'The room is calmer when you are in it.', 'You notice the details everyone else walks past.', 'Your taste is genuinely good, not just expensive.', 'You give criticism so kindly that people ask for more.', 'You are the person other people quote later.', 'Your energy is contagious in the useful way.', 'You make ordinary plans turn into good stories.', 'You keep promises, which is rarer than talent.', 'You are curious about everything and it shows.', 'Your handwriting could be a font.', 'You are brave in the quiet, unglamorous ways.', 'You make people feel included without trying.', 'Your laugh fixes bad meetings.', 'You have a talent for making new people comfortable.', 'You are reliably kind when nobody is watching.', 'You ask the question everyone was avoiding.', 'You remember small things about people, and it matters.', 'You are excellent at starting over without drama.', 'Your work has a signature quality to it.', 'You are a good judge of when to stop.', 'You make complicated things feel manageable.', 'Your honesty is refreshing rather than sharp.', 'You bring out better versions of the people around you.', 'You are the reason several good ideas survived.', 'You handle pressure with a steadiness that is rare.', 'You are generous with credit and careful with blame.', 'Your enthusiasm makes new projects less scary.'];
  const COMPLIMENT_DEEP = ['You are building a life that fits you, not one you inherited.', 'Your kindness has a track record, not just a mood.', 'You carry uncertainty with unusual grace.', 'You have grown in ways you do not give yourself credit for.', 'Your care for other people is a form of courage.', 'You are honest about hard things and still hopeful.', 'You make space for people to be unfinished.', 'Your resilience is quiet and it is real.'];

  add({
    id: 'compliment-generator',
    name: 'Compliment Generator',
    group: 'Fun',
    desc: 'Produces specific, sincere compliments by tone, ready to send to a named person without sounding generic.',
    fields: [
      X('name', 'Name of the person', 'Riya'),
      SEL('tone', 'Tone', [{ v: 'warm', l: 'Warm and friendly' }, { v: 'work', l: 'Workplace' }, { v: 'deep', l: 'Sincere / deeper' }, { v: 'playful', l: 'Playful' }], 'warm'),
      F('count', 'How many', 5),
      F('seed', 'Seed', 11),
      SEL('emoji', 'Add emoji', [{ v: 'no', l: 'No' }, { v: 'yes', l: 'Yes' }], 'no')
    ],
    run(v) {
      const name = oneLine(v.name) || 'friend';
      const tone = String(v.tone || 'warm');
      const count = clamp(Math.round(num(v.count, 5)), 1, 12);
      const rand = rng(num(v.seed, 11));
      const emoji = String(v.emoji) === 'yes';
      const pool = tone === 'work' ? COMPLIMENT.filter((c) => /work|meeting|explain|idea|credit|pressure|detail/.test(c)) : tone === 'deep' ? COMPLIMENT_DEEP : tone === 'playful' ? COMPLIMENT.filter((c) => /Tuesday|laugh|font|story|scary/.test(c)) : COMPLIMENT;
      const chosen = uniqTake(pool.length >= count ? pool : COMPLIMENT, count, rand);
      const out = [head('COMPLIMENTS FOR ' + name.toUpperCase())];
      out.push(kv('Tone', tone));
      out.push(kv('Count', String(count)));
      out.push('');
      chosen.forEach((c, i) => {
        const line = name + ', ' + c.charAt(0).toLowerCase() + c.slice(1);
        out.push('  ' + String(i + 1) + '. ' + line + (emoji ? ' 🙂' : ''));
      });
      out.push('');
      out.push(sub('Make it land'));
      out.push('  Add one concrete detail: "the way you handled the Tuesday call".');
      out.push('  Send it within a day of noticing, not months later.');
      out.push('  Public credit, private praise — both matter.');
      out.push('  Avoid commenting on bodies, weight or appearance at work.');
      out.push('');
      out.push(kv('Words of affirmation angle', 'say it plainly, no hedging'));
      out.push(kv('For a teammate', 'name the behaviour, then the effect it had'));
      out.push('', 'Genuine and specific beats clever. If the line does not fit the person, edit it before sending.');
      return out.join('\n');
    }
  });

  const DAD_JOKES = [
    ['food', 'Why did the bread win the award? It was outstanding in its field.'],
    ['food', 'I told my wife she should embrace her mistakes. She gave me a hug.'],
    ['food', 'What do you call cheese that is not yours? Nacho cheese.'],
    ['food', 'I only know 25 letters of the alphabet. I do not know y.'],
    ['food', 'Why did the coffee file a police report? It got mugged.'],
    ['work', 'I used to hate facial hair, but then it grew on me.'],
    ['work', 'My boss told me to have a good day. So I went home.'],
    ['work', 'Why did the developer go broke? He used up all his cache.'],
    ['work', 'I would tell you a UDP joke, but you might not get it.'],
    ['work', 'Why do programmers prefer dark mode? Because light attracts bugs.'],
    ['animals', 'What do you call a fish wearing a bowtie? Sofishticated.'],
    ['animals', 'Why do cows wear bells? Because their horns do not work.'],
    ['animals', 'What do you call a bear with no teeth? A gummy bear.'],
    ['animals', 'Why did the scarecrow win an award? He was outstanding in his field.'],
    ['animals', 'How does a penguin build its house? Igloos it together.'],
    ['travel', 'I am reading a book about anti-gravity. It is impossible to put down.'],
    ['travel', 'I told my suitcase there would be no vacation this year. Now I am dealing with emotional baggage.'],
    ['travel', 'Why did the bicycle fall over? It was two tired.'],
    ['school', 'Why did the maths book look sad? It had too many problems.'],
    ['school', 'I am friends with 25 letters of the alphabet, but I do not know y.'],
    ['tech', 'Why was the smartphone wearing a jacket? It had lost its cell signal.'],
    ['tech', 'My password is the last eight digits of pi.'],
    ['home', 'What did the ocean say to the beach? Nothing, it just waved.'],
    ['home', 'I asked the gym trainer to teach me to do the splits. He said how flexible are you? I said I can do Tuesdays.'],
    ['home', 'Why do not eggs tell jokes? They would crack each other up.'],
    ['home', 'I am on a seafood diet. I see food and I eat it.']
  ];

  add({
    id: 'dad-joke-generator',
    name: 'Dad Joke Generator',
    group: 'Fun',
    desc: 'Deals clean, groan-worthy jokes by topic, with a delivery tip and a rating dial.',
    fields: [
      SEL('topic', 'Topic', [{ v: 'any', l: 'Surprise me' }, { v: 'food', l: 'Food' }, { v: 'work', l: 'Work and tech' }, { v: 'animals', l: 'Animals' }, { v: 'travel', l: 'Travel' }, { v: 'school', l: 'School' }, { v: 'home', l: 'Home life' }], 'any'),
      F('count', 'How many', 3),
      F('seed', 'Seed', 99),
      SEL('style', 'Delivery', [{ v: 'plain', l: 'Plain text' }, { v: 'setup', l: 'Setup, then pause' }], 'plain')
    ],
    run(v) {
      const topic = String(v.topic || 'any');
      const count = clamp(Math.round(num(v.count, 3)), 1, 8);
      const rand = rng(num(v.seed, 99));
      const pool = topic === 'any' ? DAD_JOKES : DAD_JOKES.filter((j) => j[0] === topic);
      const use = pool.length ? pool : DAD_JOKES;
      const chosen = uniqTake(use, Math.min(count, use.length), rand);
      const out = [head('DAD JOKES — ' + topic.toUpperCase())];
      out.push(kv('Seed', String(num(v.seed, 99))));
      out.push('');
      chosen.forEach((j, i) => {
        out.push('  ' + String(i + 1) + '. ' + j[1]);
        if (String(v.style) === 'setup') out.push('     [pause for effect]');
        out.push('');
      });
      out.push(sub('Delivery notes'));
      out.push('  Commit. A dad joke told apologetically is just an apology.');
      out.push('  If nobody groans, repeat it slightly louder.');
      out.push('  Best used once per gathering; twice is a tradition, three times is a cry for help.');
      out.push('');
      out.push(kv('Pool size for this topic', String(use.length)));
      out.push(kv('Groan rating', nf(6 + (num(v.seed, 99) % 4), 0) + '/10'));
      out.push(kv('Safe for work', 'yes — this set is clean'));
      return out.join('\n');
    }
  });

  const AFFIRM = {
    calm: ['I can take this one step at a time.', 'My breath is the one thing I can always return to.', 'Nothing on my list is an emergency right now.', 'I do not have to solve everything before lunch.', 'I can be slow and still be effective.', 'This feeling is weather, not climate.', 'I have handled harder days than this one.', 'I am allowed to do less and still be enough.'],
    focus: ['One task, finished, beats five tasks started.', 'I choose the next smallest step.', 'My attention is mine to place.', 'I will close the extra tabs, literally and mentally.', 'Deep work is a decision I make again every hour.', 'I can say not now without saying never.', 'The plan can be simple.', 'I protect the first hour of my day.'],
    confidence: ['I have earned the seat I am sitting in.', 'My voice belongs in this room.', 'I can be new at this and still be competent.', 'I do not need to apologise for taking up space.', 'I will ask for what the work is worth.', 'Practice is how confidence is built, not a prerequisite.', 'I trust my judgement and I revise it when needed.', 'I am allowed to be seen.'],
    kind: ['I speak to myself the way I would speak to a friend.', 'Rest is part of the work.', 'I can set a boundary and stay warm.', 'I do not have to earn the right to be tired.', 'My needs matter at the same volume as everyone else\'s.', 'Today I will notice one good thing and let it count.', 'I can forgive myself faster than last time.', 'Care is not a weakness.'],
    change: ['Small consistent steps still change the direction.', 'I am allowed to begin again today.', 'Uncertainty is not the same as danger.', 'I can hold a plan loosely and still move.', 'The version of me I am becoming needs this effort.', 'I choose progress over the story about progress.', 'I am not behind; I am on my own timeline.', 'The next chapter does not need a perfect first sentence.']
  };

  add({
    id: 'daily-affirmation-generator',
    name: 'Daily Affirmation Generator',
    group: 'Fun',
    desc: 'Creates short affirmations for a chosen focus, with a repeatable daily pick and a one-minute practice.',
    fields: [
      SEL('focus', 'Focus', [{ v: 'calm', l: 'Calm and stress' }, { v: 'focus', l: 'Focus and work' }, { v: 'confidence', l: 'Confidence' }, { v: 'kind', l: 'Self-kindness' }, { v: 'change', l: 'Change and habits' }], 'calm'),
      F('count', 'How many', 3),
      F('day', 'Day of year (drives the daily pick)', 2),
      F('seed', 'Seed', 5),
      SEL('len', 'Length', [{ v: 'short', l: 'Short and punchy' }, { v: 'all', l: 'Any' }], 'all')
    ],
    run(v) {
      const focus = String(v.focus || 'calm');
      const count = clamp(Math.round(num(v.count, 3)), 1, 6);
      const day = clamp(Math.round(num(v.day, 2)), 1, 366);
      const rand = rng(num(v.seed, 5) + day);
      const pool = AFFIRM[focus] || AFFIRM.calm;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const daily = pool[day % pool.length];
      const out = [head('DAILY AFFIRMATION — ' + focus.toUpperCase())];
      out.push(kv('Day', String(day) + ' of 366'));
      out.push('');
      out.push(sub('Today'));
      out.push('  "' + daily + '"');
      out.push('');
      out.push(sub('Also on the list'));
      chosen.forEach((a, i) => out.push('  ' + String(i + 1) + '. ' + a));
      out.push('');
      out.push(sub('One-minute practice'));
      out.push('  1. Say it out loud once, slowly.');
      out.push('  2. Name one piece of evidence that it is already partly true.');
      out.push('  3. Pick one small action that matches it today.');
      out.push('');
      out.push(kv('Pair with', 'a habit you already have — kettle, commute, first email'));
      out.push(kv('Repeat', 'same line for a week beats a new line every day'));
      out.push(kv('Not a substitute for', 'therapy, medical advice or a real conversation with someone you trust'));
      out.push('');
      out.push('Affirmations work best when they are believable. If a line feels false, soften it until it feels true.');
      return out.join('\n');
    }
  });

  const DRAW_SUBJECT = ['a lighthouse keeper', 'a cat in a spacesuit', 'a tea stall at 4 am', 'a robot gardener', 'an old bicycle', 'a girl with a paper boat', 'a mountain bus', 'a street magician', 'a sleeping tiger', 'a rain-soaked balcony', 'a grandmother\'s kitchen', 'a diver with a lantern', 'a train station clock', 'a fox in a library', 'a kite festival'];
  const DRAW_SETTING = ['on a flooded street', 'inside a jar', 'under a banyan tree', 'in a cramped attic', 'at the edge of a cliff', 'in a crowded market', 'during a power cut', 'on a rooftop at dawn', 'inside a snow globe', 'at the bottom of a pool', 'in an abandoned cinema', 'on the last bus'];
  const DRAW_TWIST = ['but everything is upside down', 'drawn only in three colours', 'with the light coming from below', 'as a 1920s poster', 'with no straight lines', 'using only circles', 'from a bird\'s-eye view', 'in the style of a stamp', 'with the subject asleep', 'with a storm approaching', 'seen through a window', 'with one impossible detail'];

  add({
    id: 'drawing-idea-generator',
    name: 'Drawing Idea Generator',
    group: 'Fun',
    desc: 'Combines subject, setting and a constraint into drawable prompts, with a time box and material suggestion.',
    fields: [
      SEL('theme', 'Theme', [{ v: 'any', l: 'Anything' }, { v: 'nature', l: 'Nature' }, { v: 'city', l: 'City life' }, { v: 'scifi', l: 'Sci-fi' }, { v: 'cozy', l: 'Cosy' }], 'any'),
      F('count', 'How many prompts', 5),
      F('seed', 'Seed', 3),
      SEL('level', 'Challenge', [{ v: 'easy', l: 'Easy, 10 minutes' }, { v: 'medium', l: 'Medium, 30 minutes' }, { v: 'hard', l: 'Hard, 1 hour' }], 'medium'),
      SEL('media', 'Media', [{ v: 'pencil', l: 'Pencil' }, { v: 'ink', l: 'Ink pen' }, { v: 'digital', l: 'Digital' }, { v: 'paint', l: 'Watercolour' }], 'pencil')
    ],
    run(v) {
      const count = clamp(Math.round(num(v.count, 5)), 1, 12);
      const rand = rng(num(v.seed, 3));
      const level = String(v.level || 'medium');
      const media = String(v.media || 'pencil');
      const theme = String(v.theme || 'any');
      const subjectPool = theme === 'nature' ? DRAW_SUBJECT.filter((s) => /tiger|fox|tree|mountain|lighthouse|rain|garden|kite/.test(s)) : theme === 'city' ? DRAW_SUBJECT.filter((s) => /stall|bus|street|station|market|balcony|cinema|robot/.test(s)) : theme === 'scifi' ? DRAW_SUBJECT.filter((s) => /spacesuit|robot|diver|pool|jar|globe/.test(s)) : theme === 'cozy' ? DRAW_SUBJECT.filter((s) => /tea|kitchen|library|bicycle|boat|grandmother/.test(s)) : DRAW_SUBJECT;
      const subjects = subjectPool.length ? subjectPool : DRAW_SUBJECT;
      const time = level === 'easy' ? 10 : level === 'medium' ? 30 : 60;
      const out = [head('DRAWING PROMPTS')];
      out.push(kv('Challenge', level + ' — ' + time + ' minutes per prompt'));
      out.push(kv('Media', media));
      out.push(kv('Seed', String(num(v.seed, 3))));
      out.push('');
      for (let i = 0; i < count; i++) {
        const s = pick(subjects, rand);
        const st = pick(DRAW_SETTING, rand);
        const tw = pick(DRAW_TWIST, rand);
        out.push('  ' + String(i + 1) + '. ' + s.charAt(0).toUpperCase() + s.slice(1) + ' ' + st + ', ' + tw + '.');
      }
      out.push('');
      out.push(sub('Warm-up (2 minutes)'));
      out.push('  Ten circles, ten straight lines, ten ellipses — no erasing.');
      out.push('');
      out.push(sub('Structure for ' + time + ' minutes'));
      out.push('  ' + Math.round(time * 0.15) + ' min thumbnails, ' + Math.round(time * 0.55) + ' min block-in, ' + Math.round(time * 0.25) + ' min detail, ' + Math.round(time * 0.05) + ' min contrast pass.');
      out.push('');
      out.push(sub(media === 'watercolour' ? 'Watercolour notes' : media === 'ink' ? 'Ink notes' : media === 'digital' ? 'Digital notes' : 'Pencil notes'));
      if (media === 'watercolour') out.push('  Tape the paper, wet the sky first, keep three washes maximum.');
      else if (media === 'ink') out.push('  Vary line weight, hatch in one direction, leave white gaps.');
      else if (media === 'digital') out.push('  One layer for shapes, one for values, one for accents.');
      else out.push('  Two pencils: 2H for construction, 4B for weight. Avoid smudging with a scrap sheet.');
      out.push('');
      out.push(kv('Rule', 'finish all ' + count + ' even when one goes badly'));
      out.push(kv('Review', 'circle the one strongest shape and redraw it once, larger'));
      return out.join('\n');
    }
  });

  const NAME_PARTS = {
    elf: { pre: ['Ael', 'Lir', 'Thal', 'Syl', 'Fae', 'Eli', 'Nim', 'Vae'], mid: ['a', 'e', 'i', 'ae', 'io'], suf: ['riel', 'wyn', 'thil', 'las', 'rion', 'wen', 'dil'] },
    dwarf: { pre: ['Bral', 'Dur', 'Thra', 'Gim', 'Kor', 'Bran', 'Hjal', 'Grum'], mid: ['', 'a', 'o', 'u'], suf: ['din', 'gar', 'mir', 'dur', 'hold', 'grim', 'sten'] },
    orc: { pre: ['Gor', 'Ulg', 'Mog', 'Krag', 'Zug', 'Rok', 'Thak', 'Bruk'], mid: ['', 'a', 'u', 'o'], suf: ['gash', 'thar', 'mak', 'dush', 'rok', 'zul', 'grut'] },
    human: { pre: ['Ald', 'Mar', 'Ced', 'Row', 'Eld', 'Bran', 'Tor', 'Is'], mid: ['a', 'e', 'o', 'i'], suf: ['ric', 'wen', 'ford', 'lyn', 'ard', 'ith', 'sel'] },
    celestial: { pre: ['Sera', 'Aur', 'Nyx', 'Lumi', 'Vela', 'Ori', 'Cael', 'Ish'], mid: ['', 'a', 'i', 'ae'], suf: ['iel', 'ora', 'ael', 'une', 'rya', 'oth', 'elle'] },
    dark: { pre: ['Mor', 'Vex', 'Kael', 'Dra', 'Nyx', 'Umb', 'Sarr', 'Zel'], mid: ['', 'a', 'e'], suf: ['vane', 'mora', 'this', 'zul', 'drax', 'neth', 'shar'] }
  };

  add({
    id: 'fantasy-name-generator',
    name: 'Fantasy Name Generator',
    group: 'Fun',
    desc: 'Generates character names in six fantasy styles with pronunciation and a one-line character hook.',
    fields: [
      SEL('race', 'Style', [{ v: 'elf', l: 'Elven' }, { v: 'dwarf', l: 'Dwarven' }, { v: 'orc', l: 'Orcish' }, { v: 'human', l: 'Human kingdom' }, { v: 'celestial', l: 'Celestial' }, { v: 'dark', l: 'Dark / shadow' }], 'elf'),
      F('count', 'How many', 8),
      F('seed', 'Seed', 17),
      SEL('surname', 'Surname', [{ v: 'yes', l: 'Include clan name' }, { v: 'no', l: 'Given name only' }], 'yes'),
      SEL('title', 'Title', [{ v: 'no', l: 'No title' }, { v: 'yes', l: 'Add an epithet' }], 'yes')
    ],
    run(v) {
      const race = String(v.race || 'elf');
      const count = clamp(Math.round(num(v.count, 8)), 1, 15);
      const rand = rng(num(v.seed, 17));
      const parts = NAME_PARTS[race] || NAME_PARTS.elf;
      const withSur = String(v.surname) !== 'no';
      const withTitle = String(v.title) === 'yes';
      const titles = ['the Unshaken', 'of the Grey Wood', 'the Twice-Banished', 'Keeper of Keys', 'the Quiet Blade', 'of Nine Winters', 'the Lantern-Bearer', 'who Walked Back', 'the Unpaid', 'of the Salt Road', 'the Late', 'Half-a-Song', 'the Third', 'of the Broken Bridge'];
      const hooks = ['collects debts nobody remembers making', 'refuses to sleep indoors', 'can name every star and none of them kindly', 'was promised to a temple and left', 'keeps a map that redraws itself', 'has never lost a wager', 'speaks to rivers and they answer slowly', 'is followed by one very loyal crow', 'sold their shadow and misses it', 'carries a sword that was never sharpened', 'remembers a city that no longer exists', 'is the last of a guild of two'];
      const out = [head('FANTASY NAMES — ' + race.toUpperCase())];
      const names = [];
      for (let i = 0; i < count; i++) {
        let first = pick(parts.pre, rand) + pick(parts.mid, rand) + pick(parts.suf, rand);
        first = first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
        let full = first;
        if (withSur) full += ' ' + pick(parts.pre, rand) + pick(parts.suf, rand);
        if (withTitle && rand() < 0.7) full += ' ' + pick(titles, rand);
        names.push(full + ' — ' + pick(hooks, rand));
      }
      out.push(kv('Seed', String(num(v.seed, 17))));
      out.push(kv('Syllable bank', parts.pre.length * parts.mid.length * parts.suf.length + ' base combinations before surnames'));
      out.push('');
      out.push(sub('Names'));
      names.forEach((n, i) => out.push('  ' + String(i + 1) + '. ' + n));
      out.push('');
      out.push(sub('Pronunciation guide'));
      out.push('  Stress the first syllable unless the name ends in -iel or -ael.');
      out.push('  "ae" is one sound, like the a in "say"; "y" is a short i.');
      out.push('  Apostrophes are decorative; they never add a syllable.');
      out.push('');
      out.push(sub('Naming rules that keep a world consistent'));
      out.push('  Same culture, same endings: elven -iel/-wen, dwarven -din/-gar, orcish -gash/-thar.');
      out.push('  Keep two consonants in a row at most, except at a compound seam.');
      out.push('  Give every important character one name other people shorten.');
      out.push(kv('Unique names before repeat', nf(parts.pre.length * parts.mid.length * parts.suf.length / 3, 0) + ' draws by birthday paradox'));
      return out.join('\n');
    }
  });

  const HANG_WORDS = {
    animals: [['elephant', 'Largest land animal, famous for memory.'], ['penguin', 'Flightless bird in a tuxedo.'], ['giraffe', 'Tallest animal, long purple tongue.'], ['dolphin', 'Marine mammal that echolocates.'], ['squirrel', 'Buries nuts and forgets half of them.'], ['octopus', 'Eight arms, three hearts.'], ['cheetah', 'Fastest land animal over short bursts.'], ['beaver', 'Builds dams with teeth that never stop growing.']],
    food: [['biryani', 'Layered rice dish with spices.'], ['pancake', 'Flat cake flipped in a pan.'], ['avocado', 'Green fruit with a stone.'], ['cinnamon', 'Bark spice used in sweets.'], ['espresso', 'Coffee shot, eight letters.'], ['mango', 'King of fruits in India.'], ['lasagna', 'Layered pasta bake.'], ['saffron', 'Costliest spice by weight.']],
    places: [['jaipur', 'Pink city of Rajasthan.'], ['lisbon', 'Hilly capital on the Tagus.'], ['kyoto', 'Old capital of Japan.'], ['island', 'Land surrounded by water.'], ['desert', 'Dry region with sparse rain.'], ['harbour', 'Sheltered water for ships.'], ['plateau', 'Elevated flat land.'], ['volcano', 'Mountain that vents magma.']],
    science: [['molecule', 'Group of bonded atoms.'], ['gravity', 'Force between masses.'], ['photon', 'Quantum of light.'], ['enzyme', 'Protein catalyst.'], ['nebula', 'Cloud of gas and dust.'], ['voltage', 'Electrical potential difference.'], ['friction', 'Resistance to sliding.'], ['osmosis', 'Water moving across a membrane.']],
    verbs: [['whisper', 'Speak very softly.'], ['journey', 'Travel from one place to another.'], ['scatter', 'Throw in all directions.'], ['balance', 'Keep steady.'], ['imagine', 'Form a picture in the mind.'], ['gather', 'Bring together.'], ['explore', 'Look around to learn.'], ['inspire', 'Fill someone with the urge to do something.']]
  };

  add({
    id: 'hangman-word-generator',
    name: 'Hangman Word Generator',
    group: 'Fun',
    desc: 'Deals hangman words by category and difficulty with a hint, blank pattern and letter frequency tip.',
    fields: [
      SEL('cat', 'Category', [{ v: 'animals', l: 'Animals' }, { v: 'food', l: 'Food' }, { v: 'places', l: 'Places' }, { v: 'science', l: 'Science' }, { v: 'verbs', l: 'Action words' }], 'animals'),
      SEL('diff', 'Difficulty', [{ v: 'easy', l: 'Easy (4-7 letters)' }, { v: 'medium', l: 'Medium (7-9)' }, { v: 'hard', l: 'Hard (9+)' }], 'easy'),
      F('count', 'Words to deal', 5),
      F('seed', 'Seed', 21),
      SEL('hint', 'Show hint', [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }], 'yes')
    ],
    run(v) {
      const cat = String(v.cat || 'animals');
      const diff = String(v.diff || 'easy');
      const count = clamp(Math.round(num(v.count, 5)), 1, 10);
      const rand = rng(num(v.seed, 21));
      const all = HANG_WORDS[cat] || HANG_WORDS.animals;
      const pool = all.filter((w) => diff === 'easy' ? w[0].length <= 7 : diff === 'medium' ? w[0].length >= 7 && w[0].length <= 9 : w[0].length >= 9);
      const use = pool.length ? pool : all;
      const chosen = uniqTake(use, Math.min(count, use.length), rand);
      const out = [head('HANGMAN WORDS — ' + cat.toUpperCase())];
      out.push(kv('Difficulty', diff));
      out.push(kv('Seed', String(num(v.seed, 21))));
      out.push(kv('Words available in this filter', String(use.length)));
      out.push('');
      chosen.forEach((w, i) => {
        const word = w[0];
        const blanks = word.split('').map((c) => (c === ' ' ? '/' : '_')).join(' ');
        out.push('  ' + String(i + 1) + '. ' + blanks + '   (' + word.length + ' letters)');
        if (String(v.hint) === 'yes') out.push('     hint: ' + w[1]);
      });
      out.push('');
      out.push(sub('Game settings'));
      out.push(kv('Wrong guesses allowed', diff === 'easy' ? '8' : diff === 'medium' ? '6' : '5'));
      out.push(kv('Vowels revealed', 'none for a fair game'));
      out.push(kv('Scoring', 'one point per word, bonus for solving with 3 mistakes or fewer'));
      out.push('');
      out.push(sub('Letter strategy'));
      out.push('  Start with E, T, A, O, I, N, S, R, H.');
      out.push('  Guess vowels early; they reveal structure fast.');
      out.push('  Watch repeated letters in the blank pattern.');
      out.push(kv('Hardest letters to guess blind', 'J, Q, X, Z'));
      out.push('', 'Shorter words are harder than they look because there are fewer patterns to infer.');
      return out.join('\n');
    }
  });

  add({
    id: 'human-to-ant-weight-converter',
    name: 'Human to Ant Weight Converter',
    group: 'Fun',
    desc: 'Scales your weight and strength into ant units: how many ants match you, and what you could lift at ant scale.',
    fields: [
      F('weight', 'Your weight (kg)', 70),
      F('height', 'Your height (cm)', 172),
      SEL('ant', 'Ant species', [{ v: '5', l: 'Common black ant (5 mg)' }, { v: '10', l: 'Carpenter ant (10 mg)' }, { v: '2', l: 'Pharaoh ant (2 mg)' }, { v: '20', l: 'Bulldog ant (20 mg)' }], '5'),
      F('lift', 'Ant lift multiple of body weight', 50),
      F('step', 'Your steps per day', 6000)
    ],
    run(v) {
      const kg = clamp(num(v.weight, 70), 1, 400);
      const cm = clamp(num(v.height, 172), 50, 250);
      const antMg = Math.max(0.5, num(v.ant, 5));
      const liftMult = clamp(num(v.lift, 50), 5, 500);
      const steps = Math.max(0, num(v.step, 6000));
      const out = [head('HUMAN TO ANT CONVERTER')];
      const antKg = antMg / 1e6;
      const count = kg / antKg;
      out.push(kv('You', nf(kg, 1) + ' kg, ' + nf(cm, 0) + ' cm tall'));
      out.push(kv('Ant weight', nf(antMg, 1) + ' mg'));
      out.push(kv('Ants equal to your weight', grp(count)));
      out.push(kv('In words', nf(count / 1e6, 2) + ' million ants'));
      out.push(kv('Stack height if piled', nf(count * 0.005 / 1000, 1) + ' km (ants 5 mm tall) — ' + nf(count * 0.005 / 1000 / 8.849, 1) + 'x Everest'));
      out.push(kv('Carpet coverage', nf(count * 0.000012, 2) + ' sq m if each ant covers 12 sq mm'));
      out.push('');
      out.push(sub('Strength swap'));
      const humanLift = kg * 1.2;
      out.push(kv('Your realistic lift', nf(humanLift, 1) + ' kg'));
      out.push(kv('At ant strength ratio', nf(kg * liftMult, 0) + ' kg (' + nf(kg * liftMult / humanLift, 1) + 'x your lift)'));
      out.push(kv('In car units', nf(kg * liftMult / 1500, 1) + ' small cars'));
      out.push(kv('Ant needed to lift you', grp(kg / (antKg * liftMult)) + ' ants working alone, one each'));
      out.push(kv('Ant colony for a 10 t truck', grp(10000 / (antKg * liftMult)) + ' ants'));
      out.push('');
      out.push(sub('Scale physics (why ants cheat)'));
      out.push(kv('Muscle force scales with', 'cross-section, length squared'));
      out.push(kv('Weight scales with', 'volume, length cubed'));
      out.push(kv('You shrunk to ant size', 'strength-to-weight improves ' + nf(cm / 0.5, 0) + 'x — you would feel superhuman'));
      out.push(kv('You grown 4x taller', 'each unit of bone would carry ' + nf(4, 0) + 'x the stress it does now'));
      out.push('');
      out.push(sub('Walking'));
      out.push(kv('Your steps per day', grp(steps)));
      out.push(kv('Ant steps to match', grp(steps * 2 * (cm * 0.45) / 0.5)));
      out.push(kv('Ants walking a marathon', grp(42195 / 0.005)) + ' steps');
      out.push(kv('Distance your daily steps', nf(steps * cm * 0.45 / 100000, 2) + ' km'));
      out.push('', 'Estimates use roughly 50x body weight for ant lift capacity; real species range from 10x to over 100x.');
      return out.join('\n');
    }
  });

  const ICEBREAK = {
    light: ['What is the last thing that made you laugh out loud?', 'Tea or coffee, and how do you take it?', 'What is a small thing that always improves your day?', 'If you had a free afternoon with no obligations, what would you do?', 'What is your most-used app and your least proud of it?', 'What is the best thing you have eaten this week?', 'What song would you choose as your entrance music?', 'Window seat or aisle, and why?'],
    medium: ['What is something you are good at that does not appear on your CV?', 'What is a skill you would learn if time were free?', 'What is the best advice you have ignored?', 'Which city felt most like home and why?', 'What is a project you would start tomorrow if you had a team?', 'What is the last thing you changed your mind about?', 'What does a good working day look like for you?', 'What is a habit you have kept for over five years?'],
    deep: ['What is something you want more of this year?', 'When did you last feel genuinely proud of yourself?', 'What is a belief you hold that most people around you do not?', 'Who taught you the most without meaning to?', 'What would you do differently if nobody would judge the result?', 'What is a conversation you keep postponing?', 'What does success look like when you are not comparing yourself?', 'What is one thing you would like to be forgiven for?']
  };

  add({
    id: 'icebreaker-question-generator',
    name: 'Icebreaker Question Generator',
    group: 'Fun',
    desc: 'Draws icebreaker questions for the room size and depth you want, with facilitation notes.',
    fields: [
      SEL('depth', 'Depth', [{ v: 'light', l: 'Light and quick' }, { v: 'medium', l: 'Medium' }, { v: 'deep', l: 'Deeper, small groups' }], 'light'),
      F('count', 'How many questions', 5),
      F('group', 'Group size', 8),
      F('seed', 'Seed', 31),
      F('minutes', 'Minutes available', 10)
    ],
    run(v) {
      const depth = String(v.depth || 'light');
      const count = clamp(Math.round(num(v.count, 5)), 1, 8);
      const group = clamp(Math.round(num(v.group, 8)), 2, 500);
      const minutes = clamp(num(v.minutes, 10), 2, 120);
      const rand = rng(num(v.seed, 31));
      const pool = ICEBREAK[depth] || ICEBREAK.light;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const perPerson = Math.max(0.25, (minutes - 2) / group * 60);
      const out = [head('ICEBREAKER QUESTIONS — ' + depth.toUpperCase())];
      out.push(kv('Group size', String(group)));
      out.push(kv('Time', nf(minutes, 0) + ' minutes'));
      out.push(kv('Seconds per person', nf(perPerson, 0) + ' s'));
      out.push('');
      out.push(sub('Questions'));
      chosen.forEach((q, i) => out.push('  ' + String(i + 1) + '. ' + q));
      out.push('');
      out.push(sub('Facilitation plan'));
      out.push('  ' + nf(1, 0) + ' min — explain the round and answer first yourself.');
      out.push('  ' + nf(Math.max(1, minutes - 3), 0) + ' min — each person answers in one or two sentences.');
      out.push('  ' + nf(2, 0) + ' min — pick up one answer and ask a follow-up.');
      out.push('');
      out.push(sub('Format for this group size'));
      out.push(group <= 6 ? '  Single circle, no breakout needed.' : group <= 20 ? '  Pairs for 2 minutes, then share one answer with the room.' : '  Trios, then two volunteers share — keeps it under time.');
      out.push('');
      out.push(kv('Questions per person', group > 20 ? '1 (pair share)' : '1-2'));
      out.push(kv('Safe topic', depth === 'deep' ? 'offer a pass; do not push for disclosure' : 'keep it answerable in one line'));
      out.push(kv('Follow-up prompt', 'What made that stick with you?'));
      out.push('', 'Pick questions you would happily answer yourself; that is the quickest fairness test.');
      return out.join('\n');
    }
  });

  const JOURNAL = {
    reflect: ['What did today teach you that you did not expect?', 'Where did you spend energy that did not return any?', 'What went better than you predicted, and why?', 'What would you tell yourself at 8 am today?', 'Which moment today deserves to be remembered?', 'What did you avoid, and what was underneath the avoidance?', 'Who made your day easier?', 'What is one thing you handled better than last month?'],
    grow: ['What is one skill you practised this week, even badly?', 'What would you attempt if the first try did not count?', 'Which habit is quietly running your day?', 'What did you say yes to that you should have declined?', 'What are you pretending not to know?', 'What is the smallest version of the change you want?', 'Where are you waiting for permission that nobody is holding?', 'What would consistency look like this week?'],
    plan: ['What are the three things that would make this week a success?', 'What is the one task you keep moving to tomorrow?', 'What are you doing this week only out of habit?', 'What would you delegate if you could?', 'What needs a decision by Friday?', 'What is the first 20 minutes of tomorrow?', 'What are you over-preparing for?', 'What would a calm week look like?']
  };

  add({
    id: 'journal-prompt-generator',
    name: 'Journal Prompt Generator',
    group: 'Fun',
    desc: 'Serves journal prompts by theme with a timed writing plan and a closing question.',
    fields: [
      SEL('theme', 'Theme', [{ v: 'reflect', l: 'Reflection' }, { v: 'grow', l: 'Growth' }, { v: 'plan', l: 'Planning' }], 'reflect'),
      F('count', 'Prompts', 3),
      F('seed', 'Seed', 12),
      F('minutes', 'Minutes to write', 10),
      SEL('style', 'Style', [{ v: 'free', l: 'Free writing' }, { v: 'bullets', l: 'Bullet points' }, { v: 'letter', l: 'Letter to yourself' }], 'free')
    ],
    run(v) {
      const theme = String(v.theme || 'reflect');
      const count = clamp(Math.round(num(v.count, 3)), 1, 6);
      const minutes = clamp(num(v.minutes, 10), 2, 60);
      const style = String(v.style || 'free');
      const rand = rng(num(v.seed, 12));
      const pool = JOURNAL[theme] || JOURNAL.reflect;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const out = [head('JOURNAL PROMPTS — ' + theme.toUpperCase())];
      out.push(kv('Session', nf(minutes, 0) + ' minutes, ' + style));
      out.push(kv('Seed', String(num(v.seed, 12))));
      out.push('');
      out.push(sub('Prompts'));
      chosen.forEach((q, i) => out.push('  ' + String(i + 1) + '. ' + q));
      out.push('');
      out.push(sub('Session plan'));
      out.push('  2 min — put the phone away and write the date.');
      out.push('  ' + nf(Math.max(2, minutes - 4), 0) + ' min — write without stopping, no editing.');
      out.push('  2 min — reread and underline one sentence that surprised you.');
      out.push('');
      out.push(sub(style === 'letter' ? 'Letter frame' : style === 'bullets' ? 'Bullet frame' : 'Free-writing frame'));
      if (style === 'letter') {
        out.push('  Dear me in six months,');
        out.push('  The thing I most want you to remember is ...');
        out.push('  What I am working on right now is ...');
      } else if (style === 'bullets') {
        out.push('  - what happened');
        out.push('  - what I felt');
        out.push('  - what I will do next');
      } else {
        out.push('  Start with "Right now I notice ..." and keep the pen moving.');
      }
      out.push('');
      out.push(kv('Words target', grp(Math.round(minutes * 12)) + ' (handwriting is about 12 words a minute)'));
      out.push(kv('Close with', 'One sentence: "Tomorrow I will ..."'));
      out.push(kv('Keep it private', 'no audience means no performance'));
      out.push('', 'If a prompt does not fit, answer the one before it — momentum matters more than the perfect question.');
      return out.join('\n');
    }
  });

  add({
    id: 'keyboard-mileage-calculator',
    name: 'Keyboard Mileage Calculator',
    group: 'Fun',
    desc: 'Turns keystrokes and key travel into kilometres travelled, with comparisons and wear estimates.',
    fields: [
      F('keys', 'Keystrokes per day', 8000),
      F('travel', 'Key travel (mm)', 3.5),
      F('years', 'Years of typing', 10),
      F('wpm', 'Typing speed (WPM)', 45),
      F('days', 'Typing days per year', 240),
      SEL('switch', 'Switch type', [{ v: 'membrane', l: 'Membrane / laptop' }, { v: 'mech', l: 'Mechanical (50M)' }, { v: 'optical', l: 'Optical (100M)' }], 'membrane')
    ],
    run(v) {
      const keys = Math.max(0, num(v.keys, 8000));
      const travel = clamp(num(v.travel, 3.5), 0.5, 6);
      const years = clamp(num(v.years, 10), 0.1, 60);
      const wpm = clamp(num(v.wpm, 45), 5, 200);
      const days = clamp(num(v.days, 240), 1, 366);
      const sw = String(v.switch || 'membrane');
      const out = [head('KEYBOARD MILEAGE')];
      const perYear = keys * days;
      const total = perYear * years;
      const mm = total * travel;
      const km = mm / 1e6;
      const life = sw === 'optical' ? 100000000 : sw === 'mech' ? 50000000 : 10000000;
      out.push(kv('Keystrokes per day', grp(keys)));
      out.push(kv('Per year', grp(perYear)));
      out.push(kv('Over ' + nf(years, 1) + ' years', grp(total)));
      out.push(kv('Key travel', nf(travel, 1) + ' mm'));
      out.push(kv('Total distance', nf(km, 2) + ' km'));
      out.push(kv('Per day', nf(keys * travel / 1000, 2) + ' m'));
      out.push(kv('Per year', nf(perYear * travel / 1e6, 2) + ' km'));
      out.push('');
      out.push(sub('Comparisons'));
      out.push(kv('Marathons', nf(km / 42.195, 2)));
      out.push(kv('Everest climbs (8,849 m)', nf(km / 8.849, 1)));
      out.push(kv('Around the Earth (40,075 km)', nf(km / 40075 * 100, 3) + '%'));
      out.push(kv('To the Moon (384,400 km)', nf(km / 384400 * 100, 3) + '%'));
      out.push(kv('Delhi to Mumbai (1,400 km)', nf(km / 1400, 2) + ' trips'));
      out.push('');
      out.push(sub('Fingers and time'));
      out.push(kv('Keystrokes per second while typing', nf(wpm * 5 / 60, 2) + ' at ' + nf(wpm, 0) + ' WPM'));
      out.push(kv('Hours typing for ' + grp(total) + ' keys', nf(total / Math.max(1, wpm * 5) / 60, 0) + ' h'));
      out.push(kv('Distance per finger per day', nf(keys / 8 * travel / 1000, 2) + ' m'));
      out.push('');
      out.push(sub('Wear'));
      out.push(kv('Switch rating', sw === 'optical' ? '100 million presses' : sw === 'mech' ? '50 million presses' : '5-10 million presses'));
      out.push(kv('Presses per key per year', grp(perYear / 60)));
      out.push(kv('Years until one key hits rating', nf(life / Math.max(1, perYear) * 60, 1) + ' years'));
      out.push(kv('Most worn keys', 'E, T, A, O, I, N, space'));
      out.push(kv('Keycap shine visible after', grp(Math.round(life * 0.4 / Math.max(1, perYear) * 60)) + ' years of this load on one key'));
      out.push('');
      out.push(kv('Calories (typing)', nf(total * 0.0000002 * 1000, 1) + ' kcal total — not a workout'));
      out.push(kv('Hand travel per day', nf(keys * 6 / 1000, 1) + ' m if the hands move 6 mm per keystroke'));
      out.push('', 'Travel is measured per keypress, both down and up assumed absorbed by the switch.');
      return out.join('\n');
    }
  });

  add({
    id: 'kinetic-energy-chicken-cooker',
    name: 'Kinetic Energy Chicken Cooker',
    group: 'Fun',
    desc: 'Converts a dropped chicken into heat and checks whether impact alone could cook it through.',
    fields: [
      F('mass', 'Chicken mass (kg)', 1.5),
      F('height', 'Drop height (m)', 100),
      F('eff', 'Energy turned into heat (%)', 80),
      F('start', 'Starting temperature (deg C)', 4),
      F('target', 'Safe internal temperature (deg C)', 75),
      F('drops', 'Number of drops', 1)
    ],
    run(v) {
      const mass = clamp(num(v.mass, 1.5), 0.1, 20);
      const height = clamp(num(v.height, 100), 0.5, 10000);
      const eff = clamp(num(v.eff, 80), 1, 100) / 100;
      const start = clamp(num(v.start, 4), -20, 30);
      const target = clamp(num(v.target, 75), 40, 120);
      const drops = clamp(Math.round(num(v.drops, 1)), 1, 100);
      const out = [head('KINETIC ENERGY CHICKEN COOKER')];
      const g = 9.81;
      const vel = Math.sqrt(2 * g * height);
      const ke = 0.5 * mass * vel * vel;
      const heat = ke * eff;
      const c = 3500;
      const dT = heat / (mass * c);
      const finalT = start + dT * drops;
      out.push(kv('Chicken', nf(mass, 2) + ' kg at ' + nf(start, 1) + ' C'));
      out.push(kv('Drop height', nf(height, 1) + ' m'));
      out.push(kv('Impact speed', nf(vel, 2) + ' m/s (' + nf(vel * 3.6, 0) + ' km/h)'));
      out.push(kv('Kinetic energy', grp(ke) + ' J (' + nf(ke / 4184, 2) + ' kcal)'));
      out.push(kv('Heat absorbed', grp(heat) + ' J at ' + nf(eff * 100, 0) + '% conversion'));
      out.push(kv('Temperature rise per drop', nf(dT, 2) + ' K'));
      out.push(kv('Rise for ' + drops + ' drop(s)', nf(dT * drops, 2) + ' K'));
      out.push(kv('Final temperature', nf(finalT, 1) + ' C'));
      out.push('');
      out.push(sub('Verdict'));
      out.push(finalT >= target
        ? '  Cooked in theory — ' + nf(finalT, 1) + ' C clears the ' + nf(target, 0) + ' C safety line.'
        : '  Still raw — needs ' + nf(target - finalT, 1) + ' more K, which means ' + Math.ceil((target - finalT) / Math.max(dT, 0.001)) + ' more drops.');
      out.push(kv('Drops needed for ' + nf(target, 0) + ' C', nf(Math.ceil((target - start) / Math.max(dT, 0.001)), 0)));
      out.push('');
      out.push(sub('Reality check'));
      out.push('  A chicken is mostly water, so the energy that heats it also splatters, deforms and cooks the surface.');
      out.push('  Real impact destroys structure long before it raises the centre by 70 K; heat conducts slowly.');
      out.push(kv('Conduction time through 5 cm', nf(Math.pow(0.05, 2) / (1.5e-7) / 3600, 1) + ' hours, not seconds'));
      out.push(kv('Energy in 1 kWh', '3,600,000 J — equivalent to ' + nf(3600000 / Math.max(ke, 1), 0) + ' of these drops'));
      out.push(kv('Oven energy to reach ' + nf(target, 0) + ' C', 'about ' + nf(mass * 3.5 * (target - start), 0) + ' kJ for the same bird'));
      out.push('');
      out.push(kv('Same energy in TNT', nf(ke / 4184, 2) + ' g of TNT equivalent'));
      out.push(kv('Same energy lifting', nf(ke / g / 1000, 1) + ' tonnes by 1 m'));
      out.push('', 'Physics says the temperature rise is real; cooking is about sustained heat, not one big hit.');
      return out.join('\n');
    }
  });

  add({
    id: 'love-language-test',
    name: 'Love Language Test',
    group: 'Fun',
    desc: 'Ranks the five love languages from your scores, with the primary preference and practical suggestions.',
    fields: [
      F('words', 'Words of affirmation score (0-10)', 7),
      F('time', 'Quality time score (0-10)', 9),
      F('gifts', 'Gifts score (0-10)', 3),
      F('service', 'Acts of service score (0-10)', 6),
      F('touch', 'Physical touch score (0-10)', 5),
      SEL('context', 'Context', [{ v: 'partner', l: 'Romantic relationship' }, { v: 'friend', l: 'Friendship' }, { v: 'family', l: 'Family' }], 'partner')
    ],
    run(v) {
      const scores = [
        ['Words of affirmation', clamp(num(v.words, 7), 0, 10)],
        ['Quality time', clamp(num(v.time, 9), 0, 10)],
        ['Gifts', clamp(num(v.gifts, 3), 0, 10)],
        ['Acts of service', clamp(num(v.service, 6), 0, 10)],
        ['Physical touch', clamp(num(v.touch, 5), 0, 10)]
      ];
      const total = scores.reduce((a, b) => a + b[1], 0);
      const out = [head('LOVE LANGUAGE PROFILE — ' + String(v.context || 'partner').toUpperCase())];
      if (total <= 0) { out.push('Give at least one language a score above zero.'); return out.join('\n'); }
      const sorted = scores.slice().sort((a, b) => b[1] - a[1]);
      out.push(sub('Ranking'));
      out.push(row(['Language', 'Score', 'Share'], [-20, 7, 8]));
      sorted.forEach((s) => out.push(row([s[0], nf(s[1], 0), nf(s[1] / total * 100, 1) + '%'], [-20, 7, 8])));
      out.push('');
      const primary = sorted[0];
      const second = sorted[1];
      const langKey = primary[0];
      const tips = {
        'Words of affirmation': ['Say the specific thing out loud, not just once.', 'Leave a short written note where it will be found.', 'Praise in front of other people.', 'Criticism lands hard — lead with what is working.'],
        'Quality time': ['Put the phone in another room for 30 minutes.', 'Take a walk with no agenda.', 'Ask a follow-up question instead of switching topics.', 'One shared activity beats three parallel ones.'],
        'Gifts': ['Small and thoughtful beats expensive and generic.', 'Notice what they mention wanting and write it down.', 'The wrapping and the story matter as much as the object.', 'A souvenir from a trip says "I thought of you".'],
        'Acts of service': ['Do the chore before being asked.', 'Ask "what would make today easier?" and then do it.', 'Reliability is the gift — follow through.', 'Do not keep score out loud.'],
        'Physical touch': ['Ask before assuming; consent is part of the language.', 'A hand on the shoulder counts.', 'Sit close on the sofa.', 'Respect the days when touch is not welcome.']
      };
      out.push(sub('Primary: ' + langKey + ' (' + nf(primary[1], 0) + '/10)'));
      (tips[langKey] || []).forEach((t) => out.push('  - ' + t));
      out.push('');
      out.push(sub('Secondary: ' + second[0] + ' (' + nf(second[1], 0) + '/10)'));
      out.push('  Use this when the primary is hard to give today.');
      out.push('');
      const gap = primary[1] - sorted[2][1];
      out.push(kv('Clear lead', gap >= 3 ? 'yes, ' + gap + ' points' : gap >= 1 ? 'modest, ' + gap + ' point(s)' : 'tie — treat the top two as equal'));
      out.push(kv('Lowest language', sorted[4][0] + ' (' + nf(sorted[4][1], 0) + ') — do not assume it is unwanted'));
      out.push(kv('Total score', nf(total, 0) + ' of 50'));
      out.push('');
      out.push(sub('How to use this'));
      out.push('  Share your top two with the other person and ask for theirs.');
      out.push('  Effort in their language reads as love; effort in yours may not land at all.');
      out.push('  These five categories are a popular framework, not a clinical assessment.');
      out.push('');
      out.push('If scores are close, the ranking is noise: ask what made them feel most cared for in the last month.');
      return out.join('\n');
    }
  });

  const NHIE = {
    light: ['never have I ever laughed so hard I cried', 'never have I ever forgotten someone\'s name mid-conversation', 'never have I ever sung loudly in the shower', 'never have I ever pretended to be busy to avoid a call', 'never have I ever eaten dessert before dinner', 'never have I ever missed a flight', 'never have I ever fallen asleep in a meeting', 'never have I ever returned a book unread'],
    party: ['never have I ever danced on a table', 'never have I ever texted the wrong person', 'never have I ever cancelled plans and felt relief', 'never have I ever lied about my age', 'never have I ever stayed up until sunrise', 'never have I ever broken a phone screen', 'never have I ever cried at a sports match', 'never have I ever ghosted a group chat'],
    bold: ['never have I ever quit something on day one', 'never have I ever said "I love you" first', 'never have I ever moved cities on a whim', 'never have I ever sent a message I immediately regretted', 'never have I ever gone a week without internet on purpose', 'never have I ever stood someone up', 'never have I ever changed my career plan overnight', 'never have I ever kept a secret for a decade']
  };

  add({
    id: 'never-have-i-ever-generator',
    name: 'Never Have I Ever Generator',
    group: 'Fun',
    desc: 'Deals clean Never Have I Ever prompts by intensity, with scoring rules and a points tracker.',
    fields: [
      SEL('level', 'Intensity', [{ v: 'light', l: 'Light, all ages' }, { v: 'party', l: 'Party' }, { v: 'bold', l: 'Bold' }], 'light'),
      F('count', 'Prompts', 8),
      F('seed', 'Seed', 44),
      F('players', 'Players', 6),
      SEL('style', 'Scoring', [{ v: 'fingers', l: 'Fingers (5 lives)' }, { v: 'points', l: 'Points for each' }], 'fingers')
    ],
    run(v) {
      const level = String(v.level || 'light');
      const count = clamp(Math.round(num(v.count, 8)), 1, 12);
      const players = clamp(Math.round(num(v.players, 6)), 2, 30);
      const rand = rng(num(v.seed, 44));
      const pool = NHIE[level] || NHIE.light;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const out = [head('NEVER HAVE I EVER — ' + level.toUpperCase())];
      out.push(kv('Players', String(players)));
      out.push(kv('Scoring', String(v.style) === 'points' ? '1 point each, keep going' : '5 fingers, lose one per yes'));
      out.push(kv('Seed', String(num(v.seed, 44))));
      out.push('');
      chosen.forEach((c, i) => out.push('  ' + String(i + 1) + '. ' + c + '.'));
      out.push('');
      out.push(sub('House rules'));
      out.push('  Answer honestly or skip — a skip costs a finger.');
      out.push('  No follow-up interrogation; the asker shares first.');
      out.push('  Anyone may pass on any prompt without explanation.');
      out.push('  End the game when the first player runs out, not when it stops being fun.');
      out.push('');
      out.push(sub('Scoring sheet'));
      out.push('  ' + 'Player'.padEnd(14) + ' | ' + (String(v.style) === 'points' ? 'Points' : 'Fingers left'));
      out.push('  ' + '-'.repeat(14) + '-+-' + '-'.repeat(12));
      for (let i = 1; i <= Math.min(players, 10); i++) {
        out.push('  ' + ('Player ' + i).padEnd(14) + ' | ' + (String(v.style) === 'points' ? '0' : '5'));
      }
      out.push('');
      out.push(kv('Prompts in pool', String(pool.length)));
      out.push(kv('Expected honest yes rate', nf(level === 'light' ? 45 : level === 'party' ? 55 : 40, 0) + '%'));
      out.push(kv('Game length', nf(count * 1.2, 0) + ' minutes with ' + players + ' players'));
      out.push('', 'Keep it kind: nothing about bodies, money, trauma or anyone not in the room.');
      return out.join('\n');
    }
  });

  const PICKUP = ['Do you have a map? I keep getting lost in your eyes.', 'Are you a parking ticket? Because you have fine written all over you.', 'If you were a vegetable you would be a cute-cumber.', 'Do you believe in love at first sight, or should I walk past again?', 'I was going to say something clever, but then you looked at me.', 'Is your name Google? You have everything I am searching for.', 'You must be tired, because you have been running through my mind.', 'Can I borrow a kiss? I promise to give it back.', 'Are you a magician? Every time I look at you, everything else disappears.', 'If conversation was a sport, you would be an all-rounder.', 'I am not a photographer, but I can definitely picture us together.', 'Do you like raisins? How about a date?'];

  add({
    id: 'pickup-line-generator',
    name: 'Pickup Line Generator',
    group: 'Fun',
    desc: 'Serves cheesy or genuinely good opener lines by style, with a delivery note and a graceful exit.',
    fields: [
      X('name', 'Their name (optional)', 'Ananya'),
      SEL('style', 'Style', [{ v: 'cheesy', l: 'Cheesy' }, { v: 'smart', l: 'Witty' }, { v: 'sincere', l: 'Sincere' }, { v: 'nerdy', l: 'Nerdy' }], 'smart'),
      F('count', 'How many lines', 5),
      F('seed', 'Seed', 8),
      SEL('tone', 'Tone check', [{ v: 'safe', l: 'Respectful only' }, { v: 'all', l: 'Anything clean' }], 'safe')
    ],
    run(v) {
      const name = oneLine(v.name);
      const style = String(v.style || 'smart');
      const count = clamp(Math.round(num(v.count, 5)), 1, 10);
      const rand = rng(num(v.seed, 8));
      const pool = style === 'cheesy' ? PICKUP : style === 'nerdy' ? ['Are you an electric charge? Because you have been polarising my thoughts.', 'My love for you is like a divergent series: no limits.', 'Are you a prime number? Because you are one of a kind and hard to divide.', 'If you were a function, you would be exponential — things grow every time I think of you.', 'Do you have a password? Because you have just gained access to my heart.', 'I would rate you 9.8 out of 10 — a small margin of error, and still the best result.'] : style === 'sincere' ? ['I do not usually do this, but I would have regretted not saying hello.', 'You look like someone with good stories. May I hear one?', 'That was a genuinely good point you made — I wanted to say so.', 'Hi, I am ' + (name || 'here') + ' and I clearly need to work on my opening lines.', 'I have enjoyed talking to you. Would you like to continue this over coffee?'] : ['I was trying to think of a clever line, then realised a normal hello would do.', 'You seem like the kind of person who has opinions about coffee. I respect that.', 'Quick test: are you a morning person or someone with taste?', 'I am told I am funny. This is me, gathering evidence.', 'Two truths and a lie: I can cook, I can dance, I am good at small talk.'];
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const out = [head('OPENING LINES — ' + style.toUpperCase())];
      out.push(kv('Seed', String(num(v.seed, 8))));
      out.push(kv('Tone', String(v.tone) === 'all' ? 'clean, playful' : 'respectful'));
      out.push('');
      chosen.forEach((c, i) => out.push('  ' + String(i + 1) + '. ' + c));
      out.push('');
      out.push(sub('Delivery'));
      out.push('  Smile, say it once, then let the silence work.');
      out.push('  If it lands badly, laugh at yourself and move on.');
      out.push('  Ask a real question right after — the line is only an opener.');
      out.push('');
      out.push(sub('Non-negotiables'));
      out.push('  Nobody owes you a conversation.');
      out.push('  One attempt, then read the room.');
      out.push('  No comments on bodies, no blocking exits.');
      out.push('  "No thanks" ends the conversation politely.');
      out.push('');
      out.push(kv('Better line than any of these', '"Hi, I am ' + (name || 'name') + '. What are you reading?"'));
      out.push(kv('If you are nervous', 'say that out loud — honesty outperforms material'));
      out.push(kv('Follow-up text', 'reference something specific you talked about'));
      return out.join('\n');
    }
  });

  const PICT_WORDS = {
    easy: ['sun', 'cat', 'house', 'tree', 'boat', 'hat', 'clock', 'apple', 'fish', 'key', 'star', 'balloon', 'chair', 'phone', 'bread', 'bridge', 'cloud', 'cup', 'drum', 'flower'],
    medium: ['lighthouse', 'bicycle pump', 'picnic', 'toothbrush', 'volcano', 'parachute', 'umbrella', 'telescope', 'windmill', 'fireworks', 'sandcastle', 'compass', 'hammock', 'stapler', 'metronome', 'xylophone', 'beehive', 'iceberg', 'waterfall', 'ladder'],
    hard: ['deja vu', 'jet lag', 'stage fright', 'muscle memory', 'carbon footprint', 'eavesdropping', 'procrastination', 'short circuit', 'gravity', 'photosynthesis', 'queue jumping', 'thought experiment', 'second wind', 'cold feet', 'halo effect', 'supply chain', 'electric current', 'placebo', 'time zone', 'open secret']
  };

  add({
    id: 'pictionary-word-generator',
    name: 'Pictionary Word Generator',
    group: 'Fun',
    desc: 'Deals drawable Pictionary words by difficulty with round timing and a guessing rule set.',
    fields: [
      SEL('diff', 'Difficulty', [{ v: 'easy', l: 'Easy' }, { v: 'medium', l: 'Medium' }, { v: 'hard', l: 'Hard' }], 'medium'),
      F('count', 'Words to deal', 10),
      F('seed', 'Seed', 6),
      F('teams', 'Teams', 2),
      SEL('timer', 'Round time', [{ v: '60', l: '60 seconds' }, { v: '90', l: '90 seconds' }, { v: '120', l: '2 minutes' }], '60')
    ],
    run(v) {
      const diff = String(v.diff || 'medium');
      const count = clamp(Math.round(num(v.count, 10)), 1, 15);
      const teams = clamp(Math.round(num(v.teams, 2)), 2, 6);
      const timer = clamp(parseInt(v.timer, 10) || 60, 30, 180);
      const rand = rng(num(v.seed, 6));
      const pool = PICT_WORDS[diff] || PICT_WORDS.medium;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const out = [head('PICTIONARY WORDS — ' + diff.toUpperCase())];
      out.push(kv('Words', String(chosen.length) + ' from a pool of ' + pool.length));
      out.push(kv('Round timer', timer + ' seconds'));
      out.push(kv('Teams', String(teams)));
      out.push('');
      chosen.forEach((w, i) => out.push('  ' + String(i + 1).padStart(2) + '. ' + w));
      out.push('');
      out.push(sub('Rules'));
      out.push('  No letters, numbers, words or spoken sounds.');
      out.push('  No pointing at objects in the room.');
      out.push('  You may nod, shake your head and draw arrows.');
      out.push('  Skip costs nothing but the clock does not stop.');
      out.push('');
      out.push(sub('Scoring'));
      out.push(kv('Correct guess', '1 point'));
      out.push(kv('Guess inside 15 s', '+1 bonus'));
      out.push(kv('Hard word correct', (diff === 'hard' ? '2 points' : '1 point')));
      out.push(kv('Round total', String(teams) + ' teams x ' + nf(timer, 0) + ' s'));
      out.push('');
      out.push(sub('Drawing tips'));
      out.push('  Start with the biggest shape, then add one identifying detail.');
      out.push('  Draw the action, not the noun, for abstract words.');
      out.push('  Arrows and stick figures are legal and fast.');
      out.push(kv('Good first mark', 'a large rectangle or circle in the middle of the page'));
      out.push('', 'Deal in order; the seed keeps the pack identical if you replay.');
      return out.join('\n');
    }
  });

  add({
    id: 'poop-salary-calculator',
    name: 'Poop Salary Calculator',
    group: 'Fun',
    desc: 'Prices your bathroom breaks at your hourly rate and totals the paid minutes per year.',
    fields: [
      F('minutes', 'Minutes per session', 8),
      F('sessions', 'Sessions per day', 2),
      F('wage', 'Hourly wage', 350),
      F('days', 'Work days per year', 240),
      SEL('paid', 'Are breaks paid?', [{ v: 'yes', l: 'Yes, on the clock' }, { v: 'no', l: 'No, unpaid' }], 'yes'),
      F('hours', 'Paid hours per day', 8)
    ],
    run(v) {
      const minutes = clamp(num(v.minutes, 8), 1, 120);
      const sessions = clamp(num(v.sessions, 2), 0, 12);
      const wage = Math.max(0, num(v.wage, 350));
      const days = clamp(num(v.days, 240), 1, 366);
      const paid = String(v.paid) !== 'no';
      const hours = clamp(num(v.hours, 8), 1, 16);
      const out = [head('POOP SALARY CALCULATOR')];
      const perDay = minutes * sessions;
      const perYearMin = perDay * days;
      const perYearH = perYearMin / 60;
      const value = paid ? perYearH * wage : 0;
      const workHours = hours * days;
      out.push(kv('Per session', nf(minutes, 1) + ' min'));
      out.push(kv('Sessions per day', nf(sessions, 1)));
      out.push(kv('Daily bathroom time', nf(perDay, 1) + ' min (' + nf(perDay / 60, 2) + ' h)'));
      out.push(kv('Yearly time', nf(perYearH, 1) + ' h (' + nf(perYearMin / 1440, 2) + ' full days)'));
      out.push('');
      out.push(sub('Money'));
      if (paid) {
        out.push(kv('Paid bathroom time per year', nf(perYearH, 1) + ' h'));
        out.push(kv('Value at your wage', money(value)));
        out.push(kv('Per day', money(perDay / 60 * wage)));
        out.push(kv('Per session', money(minutes / 60 * wage)));
        out.push(kv('Share of paid year', nf(perYearH / workHours * 100, 2) + '%'));
      } else {
        out.push(kv('Unpaid breaks', 'no earnings, but no guilt either'));
        out.push(kv('Equivalent unpaid hours', nf(perYearH, 1) + ' h'));
        out.push(kv('What it would have paid', money(perYearH * wage)));
      }
      out.push('');
      out.push(sub('Comparisons'));
      out.push(kv('Cups of chai (₹20)', grp(value / 20)));
      out.push(kv('Movie tickets (₹250)', grp(value / 250)));
      out.push(kv('Paid hours in a work year', nf(workHours, 0) + ' h'));
      out.push(kv('Break as share of an 8 h day', nf(perDay / (hours * 60) * 100, 2) + '%'));
      out.push(kv('Habituation', perYearMin > 2400 ? 'over 40 hours a year — this is a part-time hobby' : 'within normal range'));
      out.push('');
      out.push(sub('Health (actually useful)'));
      out.push(kv('Normal range', '3 per week to 3 per day; 2 per day sits mid-range'));
      out.push(kv('Fibre target', '25-30 g per day; add fruit and dal before adding supplements'));
      out.push(kv('Water', '2-3 litres per day, more in Rajasthan summers'));
      out.push(kv('See a doctor if', 'blood, sudden change, pain, or more than 3 days without a bowel movement'));
      out.push('');
      out.push('For entertainment only — and if you are clocking 20 minutes a session on the job, that may be worth a real conversation.');
      return out.join('\n');
    }
  });

  add({
    id: 'popcorn-fill-room-calculator',
    name: 'Popcorn Fill Room Calculator',
    group: 'Fun',
    desc: 'Works out how much popcorn would fill a room, kernels, weight, calories and cost included.',
    fields: [
      F('len', 'Room length (m)', 4),
      F('wid', 'Room width (m)', 3),
      F('hgt', 'Room height (m)', 2.7),
      F('exp', 'Expansion ratio (litres popped per kg)', 40),
      F('kernel', 'Kernel weight (mg)', 130),
      F('price', 'Kernel price per kg', 120),
      F('fill', 'Fill fraction of the room (%)', 100)
    ],
    run(v) {
      const len = clamp(num(v.len, 4), 0.1, 100);
      const wid = clamp(num(v.wid, 3), 0.1, 100);
      const hgt = clamp(num(v.hgt, 2.7), 0.1, 20);
      const exp = clamp(num(v.exp, 40), 5, 80);
      const kernel = clamp(num(v.kernel, 130), 20, 500) / 1e6;
      const price = Math.max(0, num(v.price, 120));
      const fill = clamp(num(v.fill, 100), 1, 100) / 100;
      const out = [head('POPCORN FILL ROOM')];
      const vol = len * wid * hgt * fill;
      const litres = vol * 1000;
      const poppedKg = litres / exp;
      const kernels = Math.round(poppedKg / kernel);
      const rawKg = poppedKg;
      const kcal = poppedKg * 3870;
      out.push(kv('Room', nf(len, 1) + ' x ' + nf(wid, 1) + ' x ' + nf(hgt, 1) + ' m'));
      out.push(kv('Volume to fill', nf(vol, 2) + ' cu m (' + grp(litres) + ' litres, ' + nf(fill * 100, 0) + '% full)'));
      out.push(kv('Popped corn volume per kg', nf(exp, 0) + ' litres'));
      out.push(kv('Popped corn mass', grp(poppedKg) + ' kg'));
      out.push(kv('Kernels needed', grp(kernels)));
      out.push(kv('Kernel mass to buy', grp(rawKg) + ' kg (mass is conserved when popping)'));
      out.push(kv('Kernel cost', money(rawKg * price)));
      out.push('');
      out.push(sub('Serving consequences'));
      out.push(kv('Calories', grp(kcal / 1000) + ' thousand kcal (' + nf(kcal / 1e6, 2) + ' million)'));
      out.push(kv('Calories per person (50 people)', grp(kcal / 50) + ' kcal each'));
      out.push(kv('Butter at 10% of mass', grp(poppedKg * 0.1) + ' kg'));
      out.push(kv('Butter calories', grp(poppedKg * 0.1 * 7170 / 1000) + ' thousand kcal'));
      out.push(kv('Bags at 100 g', grp(poppedKg * 10)));
      out.push('');
      out.push(sub('Logistics'));
      out.push(kv('Truckloads at 5 t', nf(rawKg / 5000, 1)));
      out.push(kv('Popping time (1 kg per 3 min)', nf(rawKg * 3 / 60, 0) + ' hours'));
      out.push(kv('Weight on the floor', grp(poppedKg) + ' kg = ' + nf(poppedKg * 9.81 / Math.max(1, len * wid), 0) + ' Pa spread evenly'));
      out.push(kv('Cleanup bags at 30 kg each', grp(poppedKg / 30)));
      out.push('');
      out.push(sub('Reality notes'));
      out.push('  Popcorn settles, so the room needs about 10% extra volume.');
      out.push('  Popcorn is about 4% water and goes stale within a day.');
      out.push('  Add no butter if it will sit for hours — it goes rancid and soggy.');
      out.push('', 'Volume conversion assumes loosely poured popcorn; compression can halve the volume needed.');
      return out.join('\n');
    }
  });

  const FACTS = ['A day on Venus is longer than its year.', 'Honey found in Egyptian tombs was still edible after 3,000 years.', 'Octopuses have three hearts and blue blood.', 'The Eiffel Tower grows about 15 cm taller in summer as the iron expands.', 'Bananas are berries; strawberries are not.', 'A group of flamingos is called a flamboyance.', 'There are more trees on Earth than stars in the Milky Way.', 'The human nose can distinguish over a trillion different scents.', 'Sharks existed before trees.', 'Wombat droppings are cube-shaped.', 'Light from the Sun takes about 8 minutes 20 seconds to reach Earth.', 'The Great Wall of China is not visible to the naked eye from space.', 'A teaspoon of neutron star material would weigh about a billion tonnes.', 'Cows have best friends and get stressed when separated.', 'The unicorn is the national animal of Scotland.', 'Hot water can freeze faster than cold water under some conditions.', 'The average person walks about 100,000 km in a lifetime.', 'Butterflies taste with their feet.', 'Sound travels about four times faster in water than in air.', 'The shortest war in history lasted about 38 minutes.', 'A single cloud can weigh more than 500 tonnes.', 'Bees can recognise human faces.', 'There are more possible chess games than atoms in the observable universe.', 'The smell of rain is called petrichor.', 'Some bamboo grows almost a metre a day.', 'Your body contains enough carbon to make about 9,000 pencils.', 'Penguins propose with pebbles.', 'The Sahara is roughly the size of the United States.', 'A bolt of lightning is about five times hotter than the Sun surface.', 'Sea otters hold hands while sleeping so they do not drift apart.'];

  add({
    id: 'random-fact-generator',
    name: 'Random Fact Generator',
    group: 'Fun',
    desc: 'Draws verified-style trivia facts with a category label, a conversation hook and a repeatable seed.',
    fields: [
      SEL('cat', 'Category', [{ v: 'any', l: 'Anything' }, { v: 'space', l: 'Space' }, { v: 'nature', l: 'Nature' }, { v: 'history', l: 'History' }, { v: 'body', l: 'Human body' }], 'any'),
      F('count', 'How many facts', 5),
      F('seed', 'Seed', 77),
      SEL('format', 'Format', [{ v: 'list', l: 'Numbered list' }, { v: 'card', l: 'One per block' }], 'list')
    ],
    run(v) {
      const cat = String(v.cat || 'any');
      const count = clamp(Math.round(num(v.count, 5)), 1, 12);
      const rand = rng(num(v.seed, 77));
      const filter = cat === 'space' ? /(Venus|Sun|star|Moon|universe|light)/i : cat === 'nature' ? /(trees|bees|bamboo|cloud|Sahara|otters|penguins|bananas|flamingos|sharks|wombat|cows|butterfl)/i : cat === 'history' ? /(Egypt|Eiffel|war|unicorn|Scotland)/i : cat === 'body' ? /(nose|body|person|walks)/i : null;
      const pool = filter ? FACTS.filter((f) => filter.test(f)) : FACTS;
      const use = pool.length >= 2 ? pool : FACTS;
      const chosen = uniqTake(use, Math.min(count, use.length), rand);
      const out = [head('RANDOM FACTS — ' + cat.toUpperCase())];
      out.push(kv('Seed', String(num(v.seed, 77))));
      out.push(kv('Pool', String(use.length) + ' facts'));
      out.push('');
      if (String(v.format) === 'card') {
        chosen.forEach((f, i) => {
          out.push(sub('Fact ' + (i + 1)));
          out.push('  ' + f);
          out.push('  Hook: "Did you know?" — then pause.');
          out.push('');
        });
      } else {
        chosen.forEach((f, i) => out.push('  ' + String(i + 1) + '. ' + f));
      }
      out.push('');
      out.push(sub('Fact-checking habit'));
      out.push('  Search the claim plus "site:wikipedia.org" or a museum/university page.');
      out.push('  Prefer a number with units and a date.');
      out.push('  If a fact sounds too neat, it is usually a myth with good marketing.');
      out.push('');
      out.push(kv('Dinner-party rating', nf(6 + (num(v.seed, 77) % 5), 0) + '/10'));
      out.push(kv('Best delivery', 'say it plainly and let people react'));
      return out.join('\n');
    }
  });

  const JOKES = [['work', 'I asked the IT guy to fix my password. He changed it to "incorrect" so now when I forget, the computer tells me.'], ['work', 'My performance review said I work well under pressure. I am not under pressure; I just look like that.'], ['work', 'The office coffee machine broke, so we had a meeting instead. Nobody was awake for either.'], ['life', 'I told my bank I wanted to check my balance. They said I should try standing on one foot.'], ['life', 'My wallet is like an onion. Opening it makes me cry.'], ['life', 'I finally got eight hours of sleep. It took me four days, but here we are.'], ['life', 'I am not lazy, I am on energy-saving mode.'], ['relationships', 'My partner asked if I would still love them if they were a worm. I said yes, but I would keep them in a jar for safety.'], ['relationships', 'We agreed never to go to bed angry. Now we stay up until 3 am arguing about nothing.'], ['relationships', 'My mother-in-law says I am her favourite son-in-law. I am her only son-in-law, but I will take it.'], ['tech', 'My phone autocorrected "I am on my way" to "I am on my way". No notes.'], ['tech', 'The printer is out of cyan, so naturally it refuses to print a black-and-white page.'], ['tech', 'I asked the smart speaker to tell me a joke and it told me my schedule.'], ['food', 'I put my scale in the kitchen so it would feel included. It has been very quiet since.'], ['food', 'Diet tip: eat smaller plates. The food falls off.'], ['food', 'The recipe said "serves four". It did not account for me.'], ['animals', 'My dog has learned to open the fridge but not to close it. We are at an impasse.'], ['animals', 'The cat is not ignoring you; it has scheduled your attention for later.'], ['travel', 'I packed light: one bag, three chargers, and a backup charger for the backups.'], ['travel', 'The train was delayed by 40 minutes due to "unforeseen circumstances". The timetable foresaw it yesterday.'], ['school', 'I studied for six hours and remembered the one thing that was not on the exam.'], ['school', 'The teacher said my essay was pointless. That is exactly the kind of honest feedback I asked for.'], ['money', 'My savings account and I have an understanding: we do not look at each other.'], ['money', 'I budgeted for everything except the thing I actually bought.']];

  add({
    id: 'random-joke-generator',
    name: 'Random Joke Generator',
    group: 'Fun',
    desc: 'Serves short observational jokes by category, with timing notes and a clean-content guarantee.',
    fields: [
      SEL('cat', 'Category', [{ v: 'any', l: 'Any' }, { v: 'work', l: 'Work' }, { v: 'life', l: 'Everyday life' }, { v: 'tech', l: 'Tech' }, { v: 'food', l: 'Food' }, { v: 'animals', l: 'Animals' }, { v: 'travel', l: 'Travel' }, { v: 'relationships', l: 'Relationships' }, { v: 'school', l: 'School' }, { v: 'money', l: 'Money' }], 'any'),
      F('count', 'How many', 3),
      F('seed', 'Seed', 123),
      SEL('len', 'Length', [{ v: 'short', l: 'Short only' }, { v: 'all', l: 'Any' }], 'all')
    ],
    run(v) {
      const cat = String(v.cat || 'any');
      const count = clamp(Math.round(num(v.count, 3)), 1, 10);
      const rand = rng(num(v.seed, 123));
      let pool = cat === 'any' ? JOKES : JOKES.filter((j) => j[0] === cat);
      if (!pool.length) pool = JOKES;
      if (String(v.len) === 'short') pool = pool.filter((j) => j[1].length < 110);
      if (!pool.length) pool = JOKES;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const out = [head('JOKES — ' + cat.toUpperCase())];
      out.push(kv('Seed', String(num(v.seed, 123))));
      out.push(kv('Category', cat));
      out.push('');
      chosen.forEach((j, i) => {
        out.push('  ' + String(i + 1) + '. [' + j[0] + '] ' + j[1]);
        out.push('');
      });
      out.push(sub('Timing'));
      out.push('  Land the last word, then stop talking.');
      out.push('  A joke explained is a joke halved.');
      out.push('  If the room is quiet, move on to the next one without apologising.');
      out.push('');
      out.push(kv('Set length', nf(chosen.length * 0.4, 1) + ' minutes with pauses'));
      out.push(kv('Content check', 'clean — no politics, no bodies, no punching down'));
      out.push(kv('Best opener', 'observation, then twist'));
      out.push('', 'Comedy depends on the room; the same joke that kills at lunch dies at 9 am.');
      return out.join('\n');
    }
  });

  add({
    id: 'rap-name-generator',
    name: 'Rap Name Generator',
    group: 'Fun',
    desc: 'Builds stage names from first names and style pools, with a tagline and album-title bonus.',
    fields: [
      X('first', 'Your name or nickname', 'Arjun'),
      SEL('style', 'Style', [{ v: 'trap', l: 'Trap' }, { v: 'boom', l: 'Boom bap' }, { v: 'drill', l: 'Drill' }, { v: 'conscious', l: 'Conscious' }, { v: 'desi', l: 'Desi hip-hop' }], 'desi'),
      F('count', 'How many names', 6),
      F('seed', 'Seed', 24),
      SEL('tag', 'Add a tagline', [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }], 'yes')
    ],
    run(v) {
      const first = oneLine(v.first) || 'Ravi';
      const style = String(v.style || 'desi');
      const count = clamp(Math.round(num(v.count, 6)), 1, 12);
      const rand = rng(num(v.seed, 24));
      const pre = style === 'trap' ? ['Lil', 'Young', 'Big', 'Yung', 'Kid'] : style === 'boom' ? ['MC', 'DJ', 'Grand', 'Sir'] : style === 'drill' ? ['Lil', 'Slim', 'Drippy', 'Yung'] : style === 'conscious' ? ['Brother', 'Sage', 'Poet', 'Truth'] : ['Desi', 'Bhai', 'MC', 'Raja'];
      const post = style === 'trap' ? ['Wave', 'Drip', 'Trap', 'Plug', 'Zone'] : style === 'boom' ? ['Rock', 'Rhyme', 'Beat', 'Flow'] : style === 'drill' ? ['Splash', 'Smoke', 'Opp', 'Step'] : style === 'conscious' ? ['Mind', 'Voice', 'Son', 'Word'] : ['Baaz', 'Nawab', 'Seth', 'Kranti', 'Dhoom'];
      const tags = ['straight from the chawl to the chart', 'loud enough for the last row', 'every bar a receipt', 'making noise from the back lane', 'too honest for the radio', 'smooth until the beat drops'];
      const names = [];
      const suffix = ['', 'man', 'z', 'sta', 'io'];
      for (let i = 0; i < count; i++) {
        const p = pick(pre, rand);
        const q = pick(post, rand);
        const base = first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
        const nm = rand() < 0.4 ? p + ' ' + base : p + ' ' + q;
        names.push(nm + ' — ' + pick(tags, rand));
      }
      const out = [head('RAP NAMES — ' + style.toUpperCase())];
      out.push(kv('Seed', String(num(v.seed, 24))));
      out.push(kv('Style', style));
      out.push('');
      names.forEach((n, i) => out.push('  ' + String(i + 1) + '. ' + n));
      out.push('');
      out.push(sub('Bonus'));
      const albumWords = ['Concrete', 'Monsoon', 'Midnight', 'Bazaar', 'Signal', 'Rooftop', 'Static', 'Gully'];
      out.push(kv('Debut mixtape', pick(albumWords, rand) + ' ' + pick(['Tapes', 'Sessions', 'Nights', 'Theory'], rand)));
      out.push(kv('Producer tag', '"' + pick(['yeah', 'okay', 'listen', 'hold up'], rand) + ', ' + oneLine(v.first).split(' ')[0].toLowerCase() + '"'));
      out.push(kv('Instagram handle', '@' + names[0].split(' — ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')));
      out.push('');
      out.push(sub('Name checklist'));
      out.push('  Easy to spell after hearing it once.');
      out.push('  Free on the main platforms and as a domain.');
      out.push('  Not already a famous artist — search before you print merch.');
      out.push('  Works shouted by a hype man.');
      out.push('');
      out.push('Names are generated text, not trademarks. Check the register before releasing music under one.');
      return out.join('\n');
    }
  });

  add({
    id: 'team-name-generator',
    name: 'Team Name Generator',
    group: 'Fun',
    desc: 'Generates sports team names by sport and style, with a mascot, colours and a chant.',
    fields: [
      SEL('sport', 'Sport', [{ v: 'cricket', l: 'Cricket' }, { v: 'football', l: 'Football' }, { v: 'kabaddi', l: 'Kabaddi' }, { v: 'basketball', l: 'Basketball' }, { v: 'esports', l: 'Esports' }], 'cricket'),
      SEL('style', 'Style', [{ v: 'fierce', l: 'Fierce' }, { v: 'classic', l: 'Classic' }, { v: 'fun', l: 'Fun' }, { v: 'local', l: 'Local flavour' }], 'fierce'),
      F('count', 'How many', 8),
      F('seed', 'Seed', 55),
      X('city', 'City or locality', 'Bhilwara')
    ],
    run(v) {
      const sport = String(v.sport || 'cricket');
      const style = String(v.style || 'fierce');
      const count = clamp(Math.round(num(v.count, 8)), 1, 15);
      const rand = rng(num(v.seed, 55));
      const city = oneLine(v.city) || 'Bhilwara';
      const adjs = style === 'fierce' ? ['Raging', 'Iron', 'Fury', 'Blazing', 'Savage', 'Thunder'] : style === 'classic' ? ['Royal', 'United', 'National', 'Old', 'Premier', 'City'] : style === 'fun' ? ['Sleepy', 'Chaotic', 'Wobbly', 'Overconfident', 'Snack', 'Late'] : [city, 'Desi', 'Local', 'Gully', 'Highway', 'Mandi'];
      const nouns = sport === 'cricket' ? ['Strikers', 'Blasters', 'Kings', 'Chargers', 'Warriors', 'Sultans', 'Tigers', 'Hurricanes'] : sport === 'football' ? ['United', 'Rovers', 'Athletic', 'Wanderers', 'FC', 'City'] : sport === 'kabaddi' ? ['Raiders', 'Tacklers', 'Panthers', 'Yodhas', 'Storm'] : sport === 'basketball' ? ['Dunkers', 'Sparks', 'Titans', 'Rimshots'] : ['Squad', 'Syndicate', 'Guild', 'Legion', 'Protocol'];
      const mascots = ['a charging bull', 'a lantern-carrying tiger', 'a storm cloud with fists', 'a falcon in flight', 'a sleeping lion that wakes up angry', 'a kettle that whistles steam'];
      const colours = ['saffron and navy', 'maroon and gold', 'black and electric blue', 'green and white', 'red and charcoal', 'royal blue and silver'];
      const chants = ['"One more, one more, one more run!"', '"Hands up, heels down!"', '"We do not blink!"', '"All in, all the time!"', '"Louder than the scoreboard!"'];
      const names = [];
      let guard = 0;
      while (names.length < count && guard < count * 40) {
        const a = style === 'local' ? pick([city, 'Gully', 'Highway'], rand) : pick(adjs, rand);
        const candidate = a + ' ' + pick(nouns, rand);
        if (names.indexOf(candidate) < 0) names.push(candidate);
        guard++;
      }
      while (names.length < count) names.push('United ' + (names.length + 1));
      const out = [head('TEAM NAMES — ' + sport.toUpperCase())];
      out.push(kv('Style', style));
      out.push(kv('Seed', String(num(v.seed, 55))));
      out.push('');
      names.forEach((n, i) => out.push('  ' + String(i + 1) + '. ' + n));
      out.push('');
      out.push(sub('Brand kit'));
      out.push(kv('Mascot', pick(mascots, rand)));
      out.push(kv('Colours', pick(colours, rand)));
      out.push(kv('Chant', pick(chants, rand)));
      out.push(kv('Short name for scoreboards', names[0].split(' ').map((w) => w.charAt(0)).join('').slice(0, 3).toUpperCase()));
      out.push('');
      out.push(sub('Checklist'));
      out.push('  Say it in a stadium announcement voice — does it carry?');
      out.push('  Short form works in three letters or fewer.');
      out.push('  No clash with an existing league team in the same city.');
      out.push('  Crest reads at 32 px on a phone.');
      out.push('');
      out.push(kv('Jersey number rule', 'pick numbers that retire well: 7, 10, 11, 18'));
      out.push(kv('Home ground advantage', 'name the stand after a founding player, not a sponsor'));
      return out.join('\n');
    }
  });

  add({
    id: 'teleportation-error-rate-calculator',
    name: 'Teleportation Error Rate Calculator',
    group: 'Fun',
    desc: 'Models qubit teleportation fidelity from gate error, distance and attempts, with success odds.',
    fields: [
      F('qubits', 'Qubits to teleport', 1000),
      F('error', 'Per-qubit error rate (%)', 0.1),
      F('dist', 'Distance (km)', 100),
      F('rep', 'Repeater spacing (km)', 20),
      F('time', 'Time per attempt (microseconds)', 10),
      F('max', 'Retries allowed', 3)
    ],
    run(v) {
      const qubits = clamp(Math.round(num(v.qubits, 1000)), 1, 1e9);
      const errPct = clamp(num(v.error, 0.1), 0.0001, 50);
      const dist = clamp(num(v.dist, 100), 0.001, 1e6);
      const rep = clamp(num(v.rep, 20), 0.001, 1e5);
      const us = clamp(num(v.time, 10), 0.001, 1e6);
      const retries = clamp(Math.round(num(v.max, 3)), 0, 20);
      const out = [head('TELEPORTATION ERROR MODEL')];
      const p = errPct / 100;
      const fid = Math.pow(1 - p, qubits);
      const segments = Math.max(1, Math.ceil(dist / rep));
      const segLoss = Math.min(0.99, 0.02 * Math.sqrt(segments));
      const usable = (1 - segLoss) * fid;
      out.push(kv('Qubits in the register', grp(qubits)));
      out.push(kv('Per-qubit error', nf(errPct, 4) + '%'));
      out.push(kv('Single-attempt fidelity', nf(fid * 100, 4) + '%'));
      out.push(kv('Expected intact qubits', grp(Math.round(qubits * (1 - p)))));
      out.push(kv('Expected errors', grp(Math.round(qubits * p))));
      out.push('');
      out.push(sub('Distance'));
      out.push(kv('Route', nf(dist, 1) + ' km'));
      out.push(kv('Repeater segments', String(segments)));
      out.push(kv('Segment loss estimate', nf(segLoss * 100, 2) + '%'));
      out.push(kv('Usable fidelity end to end', nf(usable * 100, 4) + '%'));
      const allArrive = Math.pow(usable, qubits);
      out.push(kv('Probability all qubits arrive', allArrive < 1e-6 ? 'below 1 in a million' : nf(allArrive * 100, 6) + '%'));
      out.push('');
      out.push(sub('Retries'));
      const perTry = usable;
      const success = 1 - Math.pow(1 - perTry, retries + 1);
      out.push(kv('Attempts allowed', String(retries + 1)));
      out.push(kv('Any one success', nf(success * 100, 4) + '%'));
      out.push(kv('Attempts for 90% success', nf(Math.log(0.1) / Math.log(Math.max(1e-9, 1 - perTry)), 0)));
      out.push(kv('Time per full attempt', nf(us / 1000, 3) + ' ms'));
      out.push(kv('Expected time to success', us * (1 / Math.max(perTry, 1e-9)) < 1000 ? nf(us * (1 / Math.max(perTry, 1e-9)), 0) + ' us' : nf(us * (1 / Math.max(perTry, 1e-9)) / 1e6, 3) + ' s'));
      out.push('');
      out.push(sub('Error budget'));
      out.push(kv('Error correction overhead', nf(1 / Math.max(p, 1e-9), 0) + ' physical qubits per logical (surface code scaling)'));
      out.push(kv('Logical error per gate', nf(Math.pow(p, 2) * 100, 6) + '% for a distance-3 code'));
      out.push(kv('Threshold reference', 'about 1% per gate for surface codes'));
      out.push(kv('Verdict', p < 0.01 ? 'below threshold — scaling helps' : 'above threshold — more qubits makes it worse'));
      out.push('');
      out.push('Fun model only: real teleportation fidelity depends on entanglement distribution, Bell measurement and classical feed-forward timing.');
      return out.join('\n');
    }
  });

  const TRIVIA = [
    ['science', 'easy', 'What is the chemical symbol for gold?', 'Au'],
    ['science', 'easy', 'How many bones are in the adult human body?', '206'],
    ['science', 'medium', 'What is the most abundant gas in Earth atmosphere?', 'Nitrogen (about 78%)'],
    ['science', 'medium', 'What does a Geiger counter measure?', 'Ionising radiation'],
    ['science', 'hard', 'What is the SI unit of magnetic flux?', 'Weber'],
    ['science', 'hard', 'Which particle has no electric charge and almost no mass?', 'Neutrino'],
    ['history', 'easy', 'In which year did India gain independence?', '1947'],
    ['history', 'easy', 'Who built the Taj Mahal?', 'Shah Jahan'],
    ['history', 'medium', 'Which empire built the Grand Trunk Road?', 'The Maurya and later Sher Shah Suri expanded it'],
    ['history', 'medium', 'Who was the first woman to win a Nobel Prize?', 'Marie Curie'],
    ['history', 'hard', 'Which treaty ended the First World War?', 'Treaty of Versailles (1919)'],
    ['history', 'hard', 'Who was the last ruler of the Maurya dynasty?', 'Brihadratha'],
    ['geography', 'easy', 'What is the capital of Australia?', 'Canberra'],
    ['geography', 'easy', 'Which is the longest river in India?', 'The Ganga'],
    ['geography', 'medium', 'Which desert is the largest hot desert?', 'Sahara'],
    ['geography', 'medium', 'Which country has the most time zones?', 'France (12 with overseas territories)'],
    ['geography', 'hard', 'What is the deepest point in the ocean?', 'Challenger Deep, Mariana Trench'],
    ['geography', 'hard', 'Which strait separates Asia from North America?', 'Bering Strait'],
    ['arts', 'easy', 'Who painted the Mona Lisa?', 'Leonardo da Vinci'],
    ['arts', 'easy', 'How many strings does a standard guitar have?', 'Six'],
    ['arts', 'medium', 'Who wrote the play "The Mousetrap"?', 'Agatha Christie'],
    ['arts', 'medium', 'Which instrument has 47 strings and pedals?', 'Concert harp'],
    ['arts', 'hard', 'Which architect designed the Guggenheim Museum in New York?', 'Frank Lloyd Wright'],
    ['arts', 'hard', 'What is the term for a poem of 14 lines?', 'Sonnet'],
    ['tech', 'easy', 'What does CPU stand for?', 'Central Processing Unit'],
    ['tech', 'easy', 'What does HTTP stand for?', 'HyperText Transfer Protocol'],
    ['tech', 'medium', 'What year was the first iPhone released?', '2007'],
    ['tech', 'medium', 'Which company created the Java language?', 'Sun Microsystems'],
    ['tech', 'hard', 'What is the time complexity of binary search?', 'O(log n)'],
    ['tech', 'hard', 'Who is credited with the first computer program?', 'Ada Lovelace']
  ];

  add({
    id: 'trivia-question-generator',
    name: 'Trivia Question Generator',
    group: 'Fun',
    desc: 'Deals trivia questions by category and difficulty with hidden answers and a quiz scorecard.',
    fields: [
      SEL('cat', 'Category', [{ v: 'any', l: 'Mixed' }, { v: 'science', l: 'Science' }, { v: 'history', l: 'History' }, { v: 'geography', l: 'Geography' }, { v: 'arts', l: 'Arts' }, { v: 'tech', l: 'Technology' }], 'any'),
      SEL('diff', 'Difficulty', [{ v: 'easy', l: 'Easy' }, { v: 'medium', l: 'Medium' }, { v: 'hard', l: 'Hard' }, { v: 'any', l: 'Mixed' }], 'medium'),
      F('count', 'Questions', 5),
      F('seed', 'Seed', 66),
      SEL('answers', 'Show answers', [{ v: 'end', l: 'At the end' }, { v: 'inline', l: 'With each question' }], 'end')
    ],
    run(v) {
      const cat = String(v.cat || 'any');
      const diff = String(v.diff || 'medium');
      const count = clamp(Math.round(num(v.count, 5)), 1, 10);
      const rand = rng(num(v.seed, 66));
      let pool = TRIVIA.filter((t) => (cat === 'any' || t[0] === cat) && (diff === 'any' || t[1] === diff));
      if (!pool.length) pool = TRIVIA;
      const chosen = uniqTake(pool, Math.min(count, pool.length), rand);
      const out = [head('TRIVIA — ' + cat.toUpperCase() + ' / ' + diff.toUpperCase())];
      out.push(kv('Questions', String(chosen.length)));
      out.push(kv('Seed', String(num(v.seed, 66))));
      out.push('');
      chosen.forEach((t, i) => {
        out.push('  Q' + (i + 1) + ' [' + t[0] + ', ' + t[1] + '] ' + t[2]);
        if (String(v.answers) === 'inline') out.push('      Answer: ' + t[3]);
        out.push('');
      });
      if (String(v.answers) !== 'inline') {
        out.push(sub('Answer key'));
        chosen.forEach((t, i) => out.push('  ' + (i + 1) + '. ' + t[3]));
        out.push('');
      }
      out.push(sub('Scorecard'));
      out.push('  Player          Points   Out of');
      out.push('  ' + '-'.repeat(34));
      [1, 2, 3, 4].forEach((n) => out.push('  ' + ('Player ' + n).padEnd(16) + '  0        ' + chosen.length));
      out.push('');
      out.push(sub('Hosting notes'));
      out.push('  Read the question once, fully, then repeat the last four words.');
      out.push('  Hard questions first, easy ones to finish.');
      out.push('  Award half points for a near answer and say why.');
      out.push(kv('Suggested round length', nf(chosen.length * 0.6, 0) + ' minutes'));
      out.push(kv('Tie-breaker', 'closest guess to a number wins'));
      out.push('', 'All answers above are checked facts; keep the answer key hidden until the round ends.');
      return out.join('\n');
    }
  });

  add({
    id: 'vampire-apocalypse-calculator',
    name: 'Vampire Apocalypse Calculator',
    group: 'Fun',
    desc: 'Runs a nightly bite, convert and slay model to see whether vampires can outnumber humans.',
    fields: [
      F('vamps', 'Starting vampires', 1),
      F('humans', 'Starting human population', 10000),
      F('bites', 'Humans bitten per vampire per night', 1),
      F('convert', 'Bite conversion rate (%)', 60),
      F('kills', 'Humans drained per vampire per night', 0.2),
      F('hunt', 'Vampires slain per 1000 humans per night', 0.05),
      F('days', 'Nights to simulate', 30)
    ],
    run(v) {
      const v0 = clamp(num(v.vamps, 1), 1, 1e6);
      const h0 = clamp(num(v.humans, 10000), 1, 1e9);
      const bites = clamp(num(v.bites, 1), 0, 10);
      const conv = clamp(num(v.convert, 60), 0, 100) / 100;
      const kills = clamp(num(v.kills, 0.2), 0, 10);
      const hunt = clamp(num(v.hunt, 0.05), 0, 5);
      const nights = clamp(Math.round(num(v.days, 30)), 1, 400);
      const out = [head('VAMPIRE APOCALYPSE MODEL')];
      let vamps = v0;
      let humans = h0;
      let collapse = 0;
      let peak = 0;
      let shortage = 0;
      let eaten = 0;
      const rows = [];
      for (let d = 1; d <= nights; d++) {
        const bitten = Math.min(humans, vamps * bites);
        const converted = bitten * conv;
        const drained = Math.min(Math.max(0, humans - converted), vamps * kills);
        const slain = Math.min(vamps, (humans / 1000) * hunt);
        humans = Math.max(0, humans - converted - drained);
        vamps = Math.max(0, vamps + converted - slain);
        eaten += drained;
        peak = Math.max(peak, vamps);
        if (!shortage && humans <= h0 * 0.9) shortage = d;
        if (!collapse && humans <= vamps) collapse = d;
        if (d <= 10 || d % 5 === 0 || d === nights) {
          rows.push(row([String(d), grp(Math.round(humans)), nf(vamps, 2), nf(humans / h0 * 100, 1) + '%'], [-5, 12, 10, 9]));
        }
        if (humans <= 0) break;
      }
      const growth = conv * bites - kills - Math.min(hunt, 5);
      out.push(kv('Start', (v0 === 1 ? '1 vampire' : grp(v0) + ' vampires') + ' vs ' + grp(h0) + ' humans'));
      out.push(kv('Each vampire per night', nf(bites, 2) + (bites === 1 ? ' bite, ' : ' bites, ') + nf(kills, 2) + ' kills'));
      out.push(kv('Conversion rate', nf(conv * 100, 0) + '% of bites turn'));
      out.push(kv('Human defence', nf(hunt, 2) + ' vampires slain per 1000 humans per night'));
      out.push('');
      out.push(sub('Outbreak timeline'));
      out.push(row(['Night', 'Humans', 'Vampires', 'Humans left'], [-5, 12, 10, 9]));
      rows.forEach((r) => out.push(r));
      out.push('');
      out.push(kv('Humans remaining after ' + nights + ' nights', grp(Math.round(humans))));
      out.push(kv('Vampires after ' + nights + ' nights', nf(vamps, 2)));
      out.push(kv('Vampires overtake humans', collapse ? 'night ' + collapse : 'never within this window'));
      out.push(kv('90% of humanity lost', shortage ? 'night ' + shortage : 'not within this window'));
      out.push(kv('Peak vampire count', nf(peak, 1)));
      out.push(kv('Humans drained', grp(Math.round(eaten))));
      out.push(kv('Net growth per night at start', nf(growth * 100, 2) + '%'));
      out.push(kv('Doubling time at start', growth > 0.0001 ? nf(Math.log(2) / Math.log(1 + growth), 1) + ' nights' : 'no growth — this outbreak dies out'));
      out.push('');
      out.push(sub('What actually stops them'));
      out.push(kv('  Organised hunters', grp(Math.round(1000 / Math.max(hunt, 0.001))) + ' humans needed to kill one vampire per night'));
      out.push(kv('  Blood supply', 'one vampire needs about ' + nf((kills + conv * bites) * 30, 0) + ' humans a month at this rate'));
      out.push(kv('  Herd threshold', 'farming humans beats hunting once the ratio passes 1:10'));
      out.push(kv('  Turning point', growth > 0 ? 'the outbreak grows until humans are too few to feed it' : 'conversion is too slow to beat the hunters'));
      out.push('');
      out.push(sub('Model notes'));
      out.push('  Discrete nightly steps with fractional populations; no geography, immunity or daylight.');
      out.push('  Vampires only die from human action, which is what sets the final ratio.');
      out.push('  Raise "vampires slain" to 1.0 to see a coordinated response flatten the curve.');
      out.push('');
      out.push('For fiction and fun: a simple predator-prey discretisation, not epidemiology.');
      return out.join('\n');
    }
  });

})();
