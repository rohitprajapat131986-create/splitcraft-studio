// SplitCraft Studio — Batch 13 Construction/DIY, Electronics & Cooking/Home Tools (70 original browser-side tools)
(function () {
  'use strict';
  if (!Array.isArray(window.B13_TOOLS)) return;

  const add = (id, group, cat, name, desc, fields, run) =>
    window.B13_TOOLS.push({ id, group, cat, name, desc, fields, run });

  // ── Construction & DIY (30) ────────────────────────────────────────────────
  add('b13d-conc-vol', 'DIY & Construction', 'math', 'Concrete Volume & Bags', 'Cubic yards/meters + 50kg bag estimate.',
    [{ k: 'l', l: 'Length (ft)', def: 20 }, { k: 'w', l: 'Width (ft)', def: 10 }, { k: 'd', l: 'Thickness (in)', def: 4 }],
    (v, H) => {
      const cuft = H.num(v.l) * H.num(v.w) * (H.num(v.d) / 12);
      const cum = cuft * 0.0283168;
      return `Volume: ${H.fmt(cuft, 2)} ft³ (${H.fmt(cum, 3)} m³)\n50kg Cement Bags (approx 1:2:4): ${Math.ceil(cum * 6.5)} bags`;
    });

  add('b13d-brick', 'DIY & Construction', 'math', 'Brick Wall Count Estimator', 'Standard bricks needed with wastage.',
    [{ k: 'l', l: 'Wall Length (ft)', def: 15 }, { k: 'h', l: 'Wall Height (ft)', def: 10 }, { k: 't', l: 'Thickness', type: 'select', opts: [{v:'4.5',l:'4.5 in (Single)'},{v:'9',l:'9 in (Double)'}], def: '9' }],
    (v, H) => {
      const area = H.num(v.l) * H.num(v.h);
      const perSqft = v.t === '9' ? 10 : 5;
      const base = area * perSqft;
      return `Base Bricks: ${Math.ceil(base)}\nWith 5% Wastage: ${Math.ceil(base * 1.05)} bricks`;
    });

  add('b13d-paint', 'DIY & Construction', 'math', 'Room Paint Coverage', 'Liters of paint for 4 walls and coats.',
    [{ k: 'l', l: 'Length (ft)', def: 14 }, { k: 'w', l: 'Width (ft)', def: 12 }, { k: 'h', l: 'Height (ft)', def: 10 }, { k: 'c', l: 'Coats', def: 2 }],
    (v, H) => {
      const wallArea = 2 * (H.num(v.l) + H.num(v.w)) * H.num(v.h);
      const liters = (wallArea * H.num(v.c, 2)) / 110;
      return `Wall Area: ${H.fmt(wallArea, 0)} sq ft\nPaint Needed (~110 sq ft/L): ${H.fmt(liters, 1)} L`;
    });

  add('b13d-tile', 'DIY & Construction', 'math', 'Floor Tile Count & Boxes', 'Tiles needed with 10% cutting waste.',
    [{ k: 'rl', l: 'Room Length (ft)', def: 16 }, { k: 'rw', l: 'Room Width (ft)', def: 12 }, { k: 'tl', l: 'Tile Length (in)', def: 24 }, { k: 'tw', l: 'Tile Width (in)', def: 24 }],
    (v, H) => {
      const rSqft = H.num(v.rl) * H.num(v.rw);
      const tSqft = H.safeDiv(H.num(v.tl) * H.num(v.tw), 144, 1);
      const count = Math.ceil(H.safeDiv(rSqft, tSqft) * 1.1);
      return `Room Area: ${H.fmt(rSqft, 1)} sq ft\nTiles (incl. 10% waste): ${count}`;
    });

  add('b13d-wood-bf', 'DIY & Construction', 'math', 'Lumber Board Feet', 'Calculate board feet (T×W×L / 144).',
    [{ k: 't', l: 'Thickness (in)', def: 2 }, { k: 'w', l: 'Width (in)', def: 6 }, { k: 'l', l: 'Length (ft)', def: 8 }, { k: 'q', l: 'Pieces', def: 10 }],
    (v, H) => {
      const bf = (H.num(v.t) * H.num(v.w) * H.num(v.l) / 12) * H.num(v.q, 1);
      return `Total Board Feet: ${H.fmt(bf, 2)} bd ft`;
    });

  add('b13d-roof-pitch', 'DIY & Construction', 'math', 'Roof Pitch & Angle', 'Convert rise/run to degrees and slope %.',
    [{ k: 'rise', l: 'Rise (in)', def: 6 }, { k: 'run', l: 'Run (in)', def: 12 }],
    (v, H) => {
      const deg = Math.atan(H.safeDiv(H.num(v.rise), H.num(v.run, 12))) * 180 / Math.PI;
      const pct = H.safeDiv(H.num(v.rise), H.num(v.run, 12)) * 100;
      return `Angle: ${H.fmt(deg, 2)}°\nSlope: ${H.fmt(pct, 1)}%\nRatio: ${v.rise}:${v.run}`;
    });

  add('b13d-rafter', 'DIY & Construction', 'math', 'Rafter Length Calculator', 'Hypotenuse length for sloped roof.',
    [{ k: 'span', l: 'Horizontal Run (ft)', def: 12 }, { k: 'rise', l: 'Vertical Rise (ft)', def: 5 }],
    (v, H) => `Rafter Length: ${H.fmt(Math.hypot(H.num(v.span), H.num(v.rise)), 2)} ft`);

  add('b13d-mulch', 'DIY & Construction', 'math', 'Mulch / Soil Cubic Yards', 'Garden bed volume for depth in inches.',
    [{ k: 'l', l: 'Length (ft)', def: 20 }, { k: 'w', l: 'Width (ft)', def: 4 }, { k: 'd', l: 'Depth (in)', def: 3 }],
    (v, H) => {
      const cuft = H.num(v.l) * H.num(v.w) * (H.num(v.d) / 12);
      return `Volume: ${H.fmt(cuft, 1)} ft³ (${H.fmt(cuft / 27, 2)} yd³)`;
    });

  add('b13d-carpet', 'DIY & Construction', 'math', 'Carpet Area & Cost', 'Square feet/yards + total material cost.',
    [{ k: 'l', l: 'Length (ft)', def: 15 }, { k: 'w', l: 'Width (ft)', def: 12 }, { k: 'rate', l: 'Cost per sq ft', def: 65 }],
    (v, H) => {
      const a = H.num(v.l) * H.num(v.w);
      return `Area: ${H.fmt(a, 1)} sq ft (${H.fmt(a / 9, 2)} sq yd)\nCost: ${H.fmt(a * H.num(v.rate), 2)}`;
    });

  add('b13d-rebar', 'DIY & Construction', 'math', 'Rebar Weight Calculator', 'Steel bar weight (D²/162 kg per meter).',
    [{ k: 'd', l: 'Bar Diameter (mm)', def: 12 }, { k: 'len', l: 'Total Length (m)', def: 12 }],
    (v, H) => {
      const kgm = (H.num(v.d) ** 2) / 162.2;
      return `Unit Weight: ${H.fmt(kgm, 3)} kg/m\nTotal Weight: ${H.fmt(kgm * H.num(v.len), 2)} kg`;
    });

  add('b13d-sand', 'DIY & Construction', 'math', 'Sand & Aggregate Weight', 'Volume to metric tons estimate.',
    [{ k: 'cum', l: 'Volume (m³)', def: 5 }, { k: 'dens', l: 'Density (kg/m³)', def: 1600 }],
    (v, H) => {
      const kg = H.num(v.cum) * H.num(v.dens);
      return `Weight: ${H.fmt(kg, 0)} kg (${H.fmt(kg / 1000, 2)} tonnes)`;
    });

  add('b13d-plaster', 'DIY & Construction', 'math', 'Wall Plaster Mortar Estimator', 'Cement + sand estimate for wall plaster.',
    [{ k: 'a', l: 'Wall Area (sq ft)', def: 500 }, { k: 'th', l: 'Thickness (mm)', def: 12 }],
    (v, H) => {
      const wet = (H.num(v.a) * 0.092903) * (H.num(v.th) / 1000);
      const dry = wet * 1.33;
      const bags = dry * (1 / 5) / 0.035;
      return `Wet Volume: ${H.fmt(wet, 3)} m³\nCement (1:4 mix): ${Math.ceil(bags)} bags (50kg)`;
    });

  add('b13d-ac-ton', 'DIY & Construction', 'math', 'AC Tonnage / BTU Sizing', 'Estimate air conditioner size for room.',
    [{ k: 'l', l: 'Room Length (ft)', def: 14 }, { k: 'w', l: 'Room Width (ft)', def: 12 }],
    (v, H) => {
      const sqft = H.num(v.l) * H.num(v.w);
      const btu = sqft * 25;
      const tons = sqft / 120;
      return `Room Area: ${sqft} sq ft\nSuggested: ${H.fmt(tons, 2)} Ton (~${H.fmt(btu, 0)} BTU/hr)`;
    });

  add('b13d-water-tank', 'DIY & Construction', 'math', 'Rectangular Water Tank Capacity', 'Liters & US gallons capacity.',
    [{ k: 'l', l: 'Length (ft)', def: 6 }, { k: 'w', l: 'Width (ft)', def: 4 }, { k: 'h', l: 'Depth (ft)', def: 4 }],
    (v, H) => {
      const cuft = H.num(v.l) * H.num(v.w) * H.num(v.h);
      const L = cuft * 28.3168;
      return `Capacity: ${H.fmt(L, 0)} Liters\nUS Gallons: ${H.fmt(L * 0.264172, 1)} gal`;
    });

  add('b13d-cyl-tank', 'DIY & Construction', 'math', 'Cylindrical Tank Capacity', 'Drum or overhead water tank liters.',
    [{ k: 'd', l: 'Diameter (ft)', def: 4 }, { k: 'h', l: 'Height (ft)', def: 5 }],
    (v, H) => {
      const r = H.num(v.d) / 2;
      const cuft = Math.PI * r * r * H.num(v.h);
      return `Capacity: ${H.fmt(cuft * 28.3168, 0)} Liters`;
    });

  add('b13d-paver', 'DIY & Construction', 'math', 'Patio Paver Block Count', 'Pavers needed for driveway or patio.',
    [{ k: 'a', l: 'Area (sq ft)', def: 200 }, { k: 'pa', l: 'Single Paver Area (sq in)', def: 32 }],
    (v, H) => `Pavers (+10% waste): ${Math.ceil(H.safeDiv(H.num(v.a) * 144, H.num(v.pa, 32)) * 1.1)} blocks`);

  add('b13d-plywood', 'DIY & Construction', 'math', 'Plywood Sheets (8×4 ft)', 'Number of standard 8×4 sheets needed.',
    [{ k: 'a', l: 'Surface Area (sq ft)', def: 180 }],
    (v, H) => `Sheets needed (32 sq ft each): ${Math.ceil(H.num(v.a) / 32)}`);

  add('b13d-curtain', 'DIY & Construction', 'math', 'Curtain Fabric Width Estimator', 'Fabric width for 2× fullness pleats.',
    [{ k: 'w', l: 'Window Width (in)', def: 60 }, { k: 'h', l: 'Drop Height (in)', def: 84 }, { k: 'ful', l: 'Fullness Factor', def: 2 }],
    (v, H) => `Total Fabric Width: ${H.fmt(H.num(v.w) * H.num(v.ful, 2), 1)} in\nDrop + Hem (+8 in): ${H.fmt(H.num(v.h) + 8, 1)} in`);

  add('b13d-excav', 'DIY & Construction', 'math', 'Excavation Soil Volume (Swell)', 'Loose soil volume with bulking factor.',
    [{ k: 'l', l: 'Length (m)', def: 10 }, { k: 'w', l: 'Width (m)', def: 4 }, { k: 'd', l: 'Depth (m)', def: 1.5 }, { k: 'sw', l: 'Swell %', def: 25 }],
    (v, H) => {
      const bank = H.num(v.l) * H.num(v.w) * H.num(v.d);
      return `Bank Volume: ${H.fmt(bank, 2)} m³\nLoose Volume: ${H.fmt(bank * (1 + H.num(v.sw) / 100), 2)} m³`;
    });

  add('b13d-pipe-vol', 'DIY & Construction', 'math', 'Pipe Internal Water Volume', 'Liters of water held inside a pipe.',
    [{ k: 'id', l: 'Inner Diameter (mm)', def: 25 }, { k: 'len', l: 'Length (m)', def: 50 }],
    (v, H) => {
      const r = H.num(v.id) / 2000;
      const L = Math.PI * r * r * H.num(v.len) * 1000;
      return `Pipe Volume: ${H.fmt(L, 2)} Liters`;
    });

  add('b13d-screw', 'DIY & Construction', 'math', 'Deck / Drywall Screw Count', 'Rough screw count by board area.',
    [{ k: 'a', l: 'Area (sq ft)', def: 300 }, { k: 'rate', l: 'Screws per sq ft', def: 1.5 }],
    (v, H) => `Estimated Screws (+10% extra): ${Math.ceil(H.num(v.a) * H.num(v.rate) * 1.1)}`);

  add('b13d-slope-pct', 'DIY & Construction', 'math', 'Drainage Pipe Slope Drop', 'Total drop across a pipe run.',
    [{ k: 'len', l: 'Run Length (ft)', def: 40 }, { k: 'pct', l: 'Slope (%)', def: 2 }],
    (v, H) => {
      const dropFt = H.num(v.len) * (H.num(v.pct) / 100);
      return `Drop: ${H.fmt(dropFt * 12, 2)} in (${H.fmt(dropFt * 304.8, 1)} mm)`;
    });

  add('b13d-board-cut', 'DIY & Construction', 'math', 'Equal Shelf Spacing Calculator', 'Even vertical gap between shelves.',
    [{ k: 'h', l: 'Total Inner Height (cm)', def: 180 }, { k: 'n', l: 'Number of Shelves', def: 4 }, { k: 'th', l: 'Shelf Thickness (cm)', def: 2 }],
    (v, H) => {
      const n = Math.max(1, Math.round(H.num(v.n, 4)));
      const gap = (H.num(v.h) - n * H.num(v.th)) / (n + 1);
      return `Even Gap Between Shelves: ${H.fmt(gap, 2)} cm`;
    });

  add('b13d-diag-sq', 'DIY & Construction', 'math', 'Square Diagonal Check (3-4-5)', 'Check if a frame/room corner is 90°.',
    [{ k: 'a', l: 'Side A', def: 10 }, { k: 'b', l: 'Side B', def: 12 }],
    (v, H) => `True 90° Diagonal: ${H.fmt(Math.hypot(H.num(v.a), H.num(v.b)), 3)}`);

  add('b13d-gable-area', 'DIY & Construction', 'math', 'Gable End Wall Area', 'Triangular gable wall area.',
    [{ k: 'w', l: 'Base Width (ft)', def: 24 }, { k: 'h', l: 'Peak Height (ft)', def: 8 }],
    (v, H) => `Gable Area: ${H.fmt(0.5 * H.num(v.w) * H.num(v.h), 1)} sq ft`);

  add('b13d-window-u', 'DIY & Construction', 'math', 'Wall Heat Loss (U × A × ΔT)', 'Conduction heat loss in Watts.',
    [{ k: 'u', l: 'U-Value (W/m²·K)', def: 1.8 }, { k: 'a', l: 'Area (m²)', def: 4 }, { k: 'dt', l: 'Temp Diff ΔT (°C)', def: 15 }],
    (v, H) => `Heat Loss: ${H.fmt(H.num(v.u) * H.num(v.a) * H.num(v.dt), 1)} W`);

  add('b13d-led-room', 'DIY & Construction', 'math', 'Room Lighting Lumens Needed', 'Total lumens from room area & lux target.',
    [{ k: 'a', l: 'Room Area (m²)', def: 16 }, { k: 'lux', l: 'Target Lux (150-500)', def: 300 }],
    (v, H) => {
      const lm = H.num(v.a) * H.num(v.lux);
      return `Total Lumens: ${H.fmt(lm, 0)} lm\nApprox LED Watts (100 lm/W): ${H.fmt(lm / 100, 1)} W`;
    });

  add('b13d-solar-roof', 'DIY & Construction', 'math', 'Rooftop Solar Panel Count', 'Panels and kW fit for roof area.',
    [{ k: 'a', l: 'Usable Roof Area (sq ft)', def: 300 }, { k: 'w', l: 'Panel Wattage (W)', def: 550 }],
    (v, H) => {
      const count = Math.floor(H.num(v.a) / 28);
      return `Approx Panels (~28 sq ft ea): ${count}\nSystem Size: ${H.fmt(count * H.num(v.w) / 1000, 2)} kW`;
    });

  add('b13d-fan-cfm', 'DIY & Construction', 'math', 'Exhaust Fan CFM Sizing', 'Required airflow for room ACH.',
    [{ k: 'vol', l: 'Room Volume (ft³)', def: 1200 }, { k: 'ach', l: 'Air Changes / Hour', def: 6 }],
    (v, H) => `Required Airflow: ${H.fmt(H.num(v.vol) * H.num(v.ach) / 60, 1)} CFM`);

  add('b13d-cost-sqft', 'DIY & Construction', 'math', 'Construction Cost per sq ft', 'Quick total build estimate.',
    [{ k: 'a', l: 'Built-up Area (sq ft)', def: 1200 }, { k: 'r', l: 'Rate per sq ft', def: 1800 }],
    (v, H) => `Estimated Total: ${H.fmt(H.num(v.a) * H.num(v.r), 0)}`);

  // ── Electronics & Solar (25) ───────────────────────────────────────────────
  add('b13d-ohm', 'Electronics', 'physics', 'Ohm’s Law (V = I × R)', 'Find voltage, power from I & R.',
    [{ k: 'i', l: 'Current I (A)', def: 0.5 }, { k: 'r', l: 'Resistance R (Ω)', def: 220 }],
    (v, H) => {
      const V = H.num(v.i) * H.num(v.r);
      return `Voltage: ${H.fmt(V, 3)} V\nPower: ${H.fmt(V * H.num(v.i), 3)} W`;
    });

  add('b13d-led-res', 'Electronics', 'physics', 'LED Series Resistor Finder', 'Safe resistor & wattage for LED.',
    [{ k: 'vs', l: 'Supply Voltage (V)', def: 5 }, { k: 'vf', l: 'LED Forward V (V)', def: 2.0 }, { k: 'ma', l: 'LED Current (mA)', def: 20 }],
    (v, H) => {
      const I = H.num(v.ma) / 1000;
      const R = H.safeDiv(H.num(v.vs) - H.num(v.vf), I);
      const P = (H.num(v.vs) - H.num(v.vf)) * I;
      return `Resistor: ${H.fmt(R, 1)} Ω\nPower Dissipated: ${H.fmt(P * 1000, 1)} mW`;
    });

  add('b13d-vdiv', 'Electronics', 'physics', 'Voltage Divider Calculator', 'Vout = Vin × R2 / (R1 + R2).',
    [{ k: 'vin', l: 'Vin (V)', def: 12 }, { k: 'r1', l: 'R1 (Ω)', def: 10000 }, { k: 'r2', l: 'R2 (Ω)', def: 4700 }],
    (v, H) => `Vout = ${H.fmt(H.safeDiv(H.num(v.vin) * H.num(v.r2), H.num(v.r1) + H.num(v.r2)), 4)} V`);

  add('b13d-rpar', 'Electronics', 'physics', 'Parallel Resistor (2 Resistors)', 'Req = (R1×R2) / (R1+R2).',
    [{ k: 'r1', l: 'R1 (Ω)', def: 100 }, { k: 'r2', l: 'R2 (Ω)', def: 220 }],
    (v, H) => `R_eq = ${H.fmt(H.safeDiv(H.num(v.r1) * H.num(v.r2), H.num(v.r1) + H.num(v.r2)), 3)} Ω`);

  add('b13d-rc-fc', 'Electronics', 'physics', 'RC Filter Cutoff Frequency', 'fc = 1 / (2πRC).',
    [{ k: 'r', l: 'Resistance (Ω)', def: 1000 }, { k: 'c', l: 'Capacitance (µF)', def: 1 }],
    (v, H) => {
      const fc = H.safeDiv(1, 2 * Math.PI * H.num(v.r) * (H.num(v.c) * 1e-6));
      return `Cutoff fc = ${H.fmt(fc, 2)} Hz\nTime Constant τ = ${H.fmt(H.num(v.r) * H.num(v.c) * 1e-3, 3)} ms`;
    });

  add('b13d-555-ast', 'Electronics', 'physics', '555 Timer Astable Frequency', 'Frequency & duty cycle for NE555.',
    [{ k: 'r1', l: 'R1 (Ω)', def: 10000 }, { k: 'r2', l: 'R2 (Ω)', def: 47000 }, { k: 'c', l: 'C (µF)', def: 1 }],
    (v, H) => {
      const C = H.num(v.c) * 1e-6;
      const denom = (H.num(v.r1) + 2 * H.num(v.r2)) * C;
      const f = H.safeDiv(1.44, denom);
      const duty = H.safeDiv(H.num(v.r1) + H.num(v.r2), H.num(v.r1) + 2 * H.num(v.r2)) * 100;
      return `Freq: ${H.fmt(f, 2)} Hz\nDuty Cycle: ${H.fmt(duty, 1)}%`;
    });

  add('b13d-batt-life', 'Electronics', 'physics', 'Battery Runtime Estimator', 'Runtime from mAh and load mA.',
    [{ k: 'mah', l: 'Battery Capacity (mAh)', def: 5000 }, { k: 'ma', l: 'Load Draw (mA)', def: 250 }, { k: 'eff', l: 'Efficiency %', def: 85 }],
    (v, H) => `Runtime: ${H.fmt(H.safeDiv(H.num(v.mah) * (H.num(v.eff) / 100), H.num(v.ma)), 2)} hours`);

  add('b13d-batt-wh', 'Electronics', 'physics', 'Battery mAh ↔ Wh Converter', 'Watt-hours = (mAh × V) / 1000.',
    [{ k: 'mah', l: 'Capacity (mAh)', def: 10000 }, { k: 'v', l: 'Voltage (V)', def: 3.7 }],
    (v, H) => `Energy = ${H.fmt(H.num(v.mah) * H.num(v.v) / 1000, 2)} Wh`);

  add('b13d-charge-t', 'Electronics', 'physics', 'Battery Charge Time', 'Approx full charge hours.',
    [{ k: 'ah', l: 'Battery (Ah)', def: 100 }, { k: 'a', l: 'Charger Current (A)', def: 10 }],
    (v, H) => `Charge Time (~1.2× loss): ${H.fmt(H.safeDiv(H.num(v.ah), H.num(v.a)) * 1.2, 1)} hours`);

  add('b13d-solar-day', 'Electronics', 'physics', 'Solar Daily Generation (kWh)', 'Estimate daily solar output.',
    [{ k: 'kw', l: 'System Size (kW)', def: 3 }, { k: 'psh', l: 'Peak Sun Hours/day', def: 5 }, { k: 'eff', l: 'System Efficiency %', def: 80 }],
    (v, H) => {
      const kwh = H.num(v.kw) * H.num(v.psh) * (H.num(v.eff) / 100);
      return `Daily: ${H.fmt(kwh, 2)} kWh\nMonthly (30d): ${H.fmt(kwh * 30, 1)} kWh`;
    });

  add('b13d-inv-load', 'Electronics', 'physics', 'Inverter Battery Backup Hours', 'Backup time for 12V inverter battery.',
    [{ k: 'ah', l: 'Battery Ah', def: 150 }, { k: 'v', l: 'Battery Bank V', def: 12 }, { k: 'w', l: 'Load (Watts)', def: 300 }],
    (v, H) => `Backup (~80% DoD & eff): ${H.fmt(H.safeDiv(H.num(v.ah) * H.num(v.v) * 0.8, H.num(v.w)), 2)} hours`);

  add('b13d-elec-bill', 'Electronics', 'physics', 'Appliance Electricity Cost', 'Monthly kWh & bill estimate.',
    [{ k: 'w', l: 'Power (Watts)', def: 1500 }, { k: 'hrs', l: 'Hours per Day', def: 4 }, { k: 'rate', l: 'Tariff (₹ / kWh)', def: 8 }],
    (v, H) => {
      const day = (H.num(v.w) * H.num(v.hrs)) / 1000;
      const mon = day * 30;
      return `Daily: ${H.fmt(day, 2)} kWh\nMonthly: ${H.fmt(mon, 1)} kWh\nMonthly Cost: ₹${H.fmt(mon * H.num(v.rate), 2)}`;
    });

  add('b13d-vdrop', 'Electronics', 'physics', 'DC Cable Voltage Drop', 'Check copper cable drop for 2-wire run.',
    [{ k: 'i', l: 'Current (A)', def: 10 }, { k: 'len', l: 'One-way Length (m)', def: 10 }, { k: 'a', l: 'Wire Area (mm²)', def: 2.5 }],
    (v, H) => {
      const R = 0.0172 * (2 * H.num(v.len)) / Math.max(0.1, H.num(v.a));
      return `Voltage Drop: ${H.fmt(H.num(v.i) * R, 3)} V\nLoop Resistance: ${H.fmt(R, 4)} Ω`;
    });

  add('b13d-watts-amps', 'Electronics', 'physics', 'Watts ↔ Amps (AC/DC)', 'Current from watts, volts & power factor.',
    [{ k: 'w', l: 'Power (W)', def: 1000 }, { k: 'v', l: 'Voltage (V)', def: 230 }, { k: 'pf', l: 'Power Factor', def: 0.9 }],
    (v, H) => `Current: ${H.fmt(H.safeDiv(H.num(v.w), H.num(v.v) * H.num(v.pf, 1)), 2)} A`);

  add('b13d-kva-kw', 'Electronics', 'physics', 'kVA ↔ kW Converter', 'Real power from apparent power.',
    [{ k: 'kva', l: 'kVA', def: 10 }, { k: 'pf', l: 'Power Factor', def: 0.8 }],
    (v, H) => `Real Power: ${H.fmt(H.num(v.kva) * H.num(v.pf), 2)} kW`);

  add('b13d-db-gain', 'Electronics', 'physics', 'Power Ratio to Decibels (dB)', 'dB = 10 log10(P2/P1).',
    [{ k: 'p1', l: 'Input Power P1', def: 1 }, { k: 'p2', l: 'Output Power P2', def: 10 }],
    (v, H) => `Gain: ${H.fmt(10 * Math.log10(Math.max(1e-20, H.safeDiv(H.num(v.p2), H.num(v.p1)))), 2)} dB`);

  add('b13d-cap-energy', 'Electronics', 'physics', 'Capacitor Stored Energy', 'E = ½ C V².',
    [{ k: 'c', l: 'Capacitance (µF)', def: 1000 }, { k: 'v', l: 'Voltage (V)', def: 16 }],
    (v, H) => `Energy: ${H.fmt(0.5 * (H.num(v.c) * 1e-6) * H.num(v.v) ** 2, 4)} J`);

  add('b13d-lc-res', 'Electronics', 'physics', 'LC Resonant Frequency', 'f0 = 1 / (2π√LC).',
    [{ k: 'l', l: 'Inductance (µH)', def: 100 }, { k: 'c', l: 'Capacitance (pF)', def: 100 }],
    (v, H) => {
      const f = H.safeDiv(1, 2 * Math.PI * Math.sqrt(Math.max(1e-30, H.num(v.l) * 1e-6 * H.num(v.c) * 1e-12)));
      return `Resonant f0 = ${H.fmt(f / 1e6, 3)} MHz`;
    });

  add('b13d-xc', 'Electronics', 'physics', 'Capacitive Reactance (Xc)', 'Xc = 1 / (2πfC).',
    [{ k: 'f', l: 'Frequency (Hz)', def: 50 }, { k: 'c', l: 'Capacitance (µF)', def: 10 }],
    (v, H) => `Xc = ${H.fmt(H.safeDiv(1, 2 * Math.PI * H.num(v.f) * H.num(v.c) * 1e-6), 2)} Ω`);

  add('b13d-xl', 'Electronics', 'physics', 'Inductive Reactance (Xl)', 'Xl = 2πfL.',
    [{ k: 'f', l: 'Frequency (Hz)', def: 50 }, { k: 'l', l: 'Inductance (mH)', def: 100 }],
    (v, H) => `Xl = ${H.fmt(2 * Math.PI * H.num(v.f) * H.num(v.l) * 1e-3, 2)} Ω`);

  add('b13d-adc-res', 'Electronics', 'physics', 'ADC Step Size & Voltage', 'Bit resolution step voltage (e.g. 10/12-bit).',
    [{ k: 'bits', l: 'ADC Bits', def: 10 }, { k: 'vref', l: 'Vref (V)', def: 5 }],
    (v, H) => {
      const levels = Math.pow(2, H.clamp(Math.round(H.num(v.bits, 10)), 1, 24));
      return `Levels: ${levels}\nStep Size: ${H.fmt((H.num(v.vref) / levels) * 1000, 3)} mV`;
    });

  add('b13d-pwm-avg', 'Electronics', 'physics', 'PWM Average Voltage', 'Effective DC voltage from duty cycle.',
    [{ k: 'v', l: 'Peak Voltage (V)', def: 5 }, { k: 'd', l: 'Duty Cycle (%)', def: 35 }],
    (v, H) => `Average Voltage: ${H.fmt(H.num(v.v) * H.clamp(H.num(v.d), 0, 100) / 100, 3)} V`);

  add('b13d-pcb-res', 'Electronics', 'physics', 'Copper Trace Resistance', 'Approx DC resistance of 1 oz PCB trace.',
    [{ k: 'len', l: 'Trace Length (mm)', def: 50 }, { k: 'w', l: 'Trace Width (mm)', def: 0.5 }],
    (v, H) => {
      const thickMm = 0.035; // 1 oz copper
      const R = 0.0172 * (H.num(v.len) / 1000) / Math.max(1e-6, H.num(v.w) * thickMm);
      return `Approx Resistance (1 oz Cu): ${H.fmt(R * 1000, 2)} mΩ`;
    });

  add('b13d-heat-sink', 'Electronics', 'physics', 'Heatsink Thermal Req (°C/W)', 'Max heatsink thermal resistance.',
    [{ k: 'tj', l: 'Max Tj (°C)', def: 125 }, { k: 'ta', l: 'Ambient Ta (°C)', def: 35 }, { k: 'p', l: 'Power (W)', def: 10 }],
    (v, H) => `Max Total θja: ${H.fmt(H.safeDiv(H.num(v.tj) - H.num(v.ta), H.num(v.p)), 2)} °C/W`);

  add('b13d-usb-chg', 'Electronics', 'physics', 'USB Cable Charging Power', 'Wattage from charger volts & amps.',
    [{ k: 'v', l: 'Voltage (V)', def: 9 }, { k: 'a', l: 'Current (A)', def: 3 }],
    (v, H) => `Power: ${H.fmt(H.num(v.v) * H.num(v.a), 1)} W`);

  // ── Cooking & Home (15) ────────────────────────────────────────────────────
  add('b13d-ck-scale', 'Cooking & Home', 'math', 'Recipe Servings Scaler', 'Scale ingredient amount for new servings.',
    [{ k: 'amt', l: 'Original Amount', def: 250 }, { k: 'orig', l: 'Original Servings', def: 4 }, { k: 'want', l: 'Target Servings', def: 10 }],
    (v, H) => `New Amount: ${H.fmt(H.safeDiv(H.num(v.amt) * H.num(v.want), H.num(v.orig)), 2)}`);

  add('b13d-ck-bakers', 'Cooking & Home', 'math', 'Baker’s Percentage (Dough)', 'Find water, salt, yeast from flour weight.',
    [{ k: 'fl', l: 'Flour (g)', def: 500 }, { k: 'hyd', l: 'Hydration (%)', def: 65 }, { k: 'salt', l: 'Salt (%)', def: 2 }, { k: 'yst', l: 'Yeast (%)', def: 1 }],
    (v, H) => {
      const f = H.num(v.fl);
      return `Water: ${H.fmt(f * H.num(v.hyd) / 100, 1)} g\nSalt: ${H.fmt(f * H.num(v.salt) / 100, 1)} g\nYeast: ${H.fmt(f * H.num(v.yst) / 100, 1)} g\nTotal Dough: ${H.fmt(f * (1 + (H.num(v.hyd) + H.num(v.salt) + H.num(v.yst)) / 100), 1)} g`;
    });

  add('b13d-ck-coffee', 'Cooking & Home', 'math', 'Coffee Brew Ratio Calculator', 'Coffee grounds grams for target water.',
    [{ k: 'w', l: 'Water (mL)', def: 250 }, { k: 'r', l: 'Ratio (1 : X)', def: 16 }],
    (v, H) => `Coffee Needed: ${H.fmt(H.safeDiv(H.num(v.w), H.num(v.r, 16)), 1)} g`);

  add('b13d-ck-oven', 'Cooking & Home', 'math', 'Oven Temp (°C ↔ °F + Gas Mark)', 'Convert Celsius baking temp to Fahrenheit.',
    [{ k: 'c', l: 'Celsius (°C)', def: 180 }],
    (v, H) => {
      const f = H.num(v.c) * 9 / 5 + 32;
      const gm = Math.max(1, Math.round((H.num(v.c) - 135) / 14) + 1);
      return `Fahrenheit: ${H.fmt(f, 0)} °F\nApprox Gas Mark: ${gm}`;
    });

  add('b13d-ck-airfry', 'Cooking & Home', 'math', 'Oven → Air Fryer Converter', 'Lower temp by ~20°C and cut time 20%.',
    [{ k: 'c', l: 'Oven Temp (°C)', def: 200 }, { k: 'min', l: 'Oven Time (min)', def: 25 }],
    (v, H) => `Air Fryer Temp: ${H.fmt(H.num(v.c) - 20, 0)} °C\nAir Fryer Time: ${H.fmt(H.num(v.min) * 0.8, 0)} min`);

  add('b13d-ck-rice', 'Cooking & Home', 'math', 'Rice to Water Ratio', 'Water needed for dry rice weight/cups.',
    [{ k: 'cups', l: 'Dry Rice (cups)', def: 2 }, { k: 'type', l: 'Rice Type', type: 'select', opts: [{v:'1.5',l:'Basmati (1:1.5)'},{v:'2',l:'White Long (1:2)'},{v:'2.5',l:'Brown (1:2.5)'}], def: '1.5' }],
    (v, H) => `Water Needed: ${H.fmt(H.num(v.cups) * H.num(v.type, 1.5), 2)} cups\nApprox Cooked Yield: ${H.fmt(H.num(v.cups) * 3, 1)} cups`);

  add('b13d-ck-pizza', 'Cooking & Home', 'math', 'Pizza Area Value Comparator', 'Compare price per sq inch of two pizzas.',
    [{ k: 'd1', l: 'Pizza 1 Dia (in)', def: 10 }, { k: 'p1', l: 'Pizza 1 Price', def: 299 }, { k: 'd2', l: 'Pizza 2 Dia (in)', def: 14 }, { k: 'p2', l: 'Pizza 2 Price', def: 499 }],
    (v, H) => {
      const a1 = Math.PI * (H.num(v.d1) / 2) ** 2, a2 = Math.PI * (H.num(v.d2) / 2) ** 2;
      const c1 = H.safeDiv(H.num(v.p1), a1), c2 = H.safeDiv(H.num(v.p2), a2);
      return `Pizza 1: ${H.fmt(a1, 1)} in² (${H.fmt(c1, 2)}/in²)\nPizza 2: ${H.fmt(a2, 1)} in² (${H.fmt(c2, 2)}/in²)\nBest Value: ${c1 < c2 ? 'Pizza 1' : 'Pizza 2'}`;
    });

  add('b13d-ck-pan', 'Cooking & Home', 'math', 'Cake Pan Size Converter', 'Scale batter from round pan A to pan B.',
    [{ k: 'd1', l: 'Recipe Pan Dia (in)', def: 8 }, { k: 'd2', l: 'Your Pan Dia (in)', def: 10 }],
    (v, H) => `Multiplier: ${H.fmt(H.safeDiv(H.num(v.d2) ** 2, H.num(v.d1) ** 2), 2)}× batter`);

  add('b13d-ck-party', 'Cooking & Home', 'math', 'Party Drinks & Snacks Planner', 'Rough quantities for guest count.',
    [{ k: 'g', l: 'Guests', def: 20 }, { k: 'h', l: 'Hours', def: 3 }],
    (v, H) => `Soft Drinks: ${Math.ceil(H.num(v.g) * H.num(v.h) * 0.25)} L\nWater: ${Math.ceil(H.num(v.g) * 0.5)} L\nSnacks: ${H.fmt(H.num(v.g) * 0.15, 1)} kg`);

  add('b13d-ck-salt', 'Cooking & Home', 'math', 'Brine Salt Concentration', 'Salt grams for water weight & %. ',
    [{ k: 'ml', l: 'Water (mL)', def: 1000 }, { k: 'pct', l: 'Brine %', def: 5 }],
    (v, H) => `Salt Needed: ${H.fmt(H.num(v.ml) * H.num(v.pct) / 100, 1)} g`);

  add('b13d-ck-fuel', 'Cooking & Home', 'math', 'Road Trip Fuel Cost Splitter', 'Total fuel cost and per-person split.',
    [{ k: 'km', l: 'Distance (km)', def: 450 }, { k: 'mil', l: 'Mileage (km/L)', def: 18 }, { k: 'pr', l: 'Fuel Price (/L)', def: 105 }, { k: 'p', l: 'People', def: 4 }],
    (v, H) => {
      const L = H.safeDiv(H.num(v.km), H.num(v.mil, 18));
      const cost = L * H.num(v.pr);
      return `Fuel Needed: ${H.fmt(L, 1)} L\nTotal Cost: ₹${H.fmt(cost, 0)}\nPer Person: ₹${H.fmt(H.safeDiv(cost, H.num(v.p, 1)), 0)}`;
    });

  add('b13d-ck-unitprice', 'Cooking & Home', 'math', 'Grocery Unit Price Comparator', 'Compare cost per 100g of two packs.',
    [{ k: 'w1', l: 'Pack 1 (g)', def: 250 }, { k: 'p1', l: 'Pack 1 Price', def: 120 }, { k: 'w2', l: 'Pack 2 (g)', def: 500 }, { k: 'p2', l: 'Pack 2 Price', def: 215 }],
    (v, H) => {
      const c1 = H.safeDiv(H.num(v.p1) * 100, H.num(v.w1));
      const c2 = H.safeDiv(H.num(v.p2) * 100, H.num(v.w2));
      return `Pack 1: ${H.fmt(c1, 2)} / 100g\nPack 2: ${H.fmt(c2, 2)} / 100g\nCheaper: ${c1 < c2 ? 'Pack 1' : 'Pack 2'}`;
    });

  add('b13d-ck-laundry', 'Cooking & Home', 'math', 'Laundry Load Cost', 'Est. electricity + water cost per wash.',
    [{ k: 'kwh', l: 'Energy/Wash (kWh)', def: 0.9 }, { k: 'rate', l: 'Electricity Rate (/kWh)', def: 8 }, { k: 'det', l: 'Detergent/Wash', def: 12 }],
    (v, H) => `Cost per Wash: ₹${H.fmt(H.num(v.kwh) * H.num(v.rate) + H.num(v.det), 2)}\n30 Washes: ₹${H.fmt((H.num(v.kwh) * H.num(v.rate) + H.num(v.det)) * 30, 0)}`);

  add('b13d-ck-tip', 'Cooking & Home', 'math', 'Restaurant Bill & Tip Split', 'Tip, total bill & per-person share.',
    [{ k: 'bill', l: 'Bill Amount', def: 2400 }, { k: 'tip', l: 'Tip (%)', def: 10 }, { k: 'n', l: 'People', def: 4 }],
    (v, H) => {
      const t = H.num(v.bill) * (H.num(v.tip) / 100);
      const tot = H.num(v.bill) + t;
      return `Tip: ₹${H.fmt(t, 2)}\nTotal: ₹${H.fmt(tot, 2)}\nEach: ₹${H.fmt(H.safeDiv(tot, H.num(v.n, 1)), 2)}`;
    });

  add('b13d-ck-lpg', 'Cooking & Home', 'math', 'Cooking Gas Cylinder Days', 'Estimate how many days a 14.2kg cylinder lasts.',
    [{ k: 'g', l: 'Daily Usage (g/day)', def: 320 }, { k: 'kg', l: 'Cylinder Size (kg)', def: 14.2 }],
    (v, H) => `Estimated Duration: ${H.fmt(H.safeDiv(H.num(v.kg) * 1000, H.num(v.g, 320)), 1)} days`);
})();
