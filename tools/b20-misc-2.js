/* SplitCraft Studio tools - batch 20, miscellaneous part 2.
   Construction & DIY, cooking, crafts and electronics calculators.
   Registers pure client-side tools on window.B20_TOOLS through window.B20_ADD. */
(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  const pad = (s, w) => {
    const t = String(s);
    return t.length >= w ? t : t + ' '.repeat(w - t.length);
  };
  const padL = (s, w) => {
    const t = String(s);
    return t.length >= w ? t : ' '.repeat(w - t.length) + t;
  };
  const usd = (n, d = 2) => {
    const x = Number.isFinite(n) ? n : 0;
    const body = Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    return (x < 0 ? '-$' : '$') + body;
  };
  const fixed = (n, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : (0).toFixed(d));
  const table = (headers, rows, widths) => {
    const out = [
      headers.map((h, i) => pad(h, widths[i])).join('  '),
      widths.map((w) => '-'.repeat(w)).join('  '),
    ];
    rows.forEach((r) => out.push(r.map((c, i) => pad(String(c), widths[i])).join('  ')));
    return out.join('\n');
  };
  const pick = (map, key, fbKey) => (Object.prototype.hasOwnProperty.call(map, key) ? map[key] : map[fbKey]);
  const OPT = {
    rebar_calculator__size: [{ v: '3', l: '#3 (3/8 in)' }, { v: '4', l: '#4 (1/2 in)' }, { v: '5', l: '#5 (5/8 in)' }, { v: '6', l: '#6 (3/4 in)' }, { v: '7', l: '#7 (7/8 in)' }, { v: '8', l: '#8 (1 in)' }],
    tap_drill_size_chart__thread: [{ v: 'M3x0.5', l: 'M3x0.5' }, { v: 'M4x0.7', l: 'M4x0.7' }, { v: 'M5x0.8', l: 'M5x0.8' }, { v: 'M6x1.0', l: 'M6x1.0' }, { v: 'M8x1.25', l: 'M8x1.25' }, { v: 'M10x1.5', l: 'M10x1.5' }, { v: 'M12x1.75', l: 'M12x1.75' }, { v: '8-32', l: '#8-32' }, { v: '10-24', l: '#10-24' }, { v: '1/4-20', l: '1/4-20' }, { v: '5/16-18', l: '5/16-18' }, { v: '3/8-16', l: '3/8-16' }, { v: '1/2-13', l: '1/2-13' }],
    tap_drill_size_chart__material: [{ v: 'steel', l: 'steel' }, { v: 'aluminum', l: 'aluminium' }, { v: 'stainless', l: 'stainless' }, { v: 'castiron', l: 'cast iron' }],
    air_fryer_converter__food: [{ v: 'vegetables', l: 'vegetables' }, { v: 'chicken', l: 'chicken' }, { v: 'fish', l: 'fish' }, { v: 'fries', l: 'fries' }, { v: 'baked', l: 'baked goods' }, { v: 'toast', l: 'toast' }],
    cheese_board_calculator__appetite: [{ v: 'light', l: 'light (appetiser only)' }, { v: 'medium', l: 'medium' }, { v: 'hearty', l: 'hearty (meal replacement)' }],
    chocolate_fountain_calculator__tier: [{ v: 'small', l: 'small (3 tiers)' }, { v: 'medium', l: 'medium (4 tiers)' }, { v: 'large', l: 'large (5 tiers)' }],
    cooking_unit_converter__from: [{ v: 'tsp', l: 'tsp' }, { v: 'tbsp', l: 'tbsp' }, { v: 'floz', l: 'fl oz' }, { v: 'cup', l: 'cup' }, { v: 'pint', l: 'pint' }, { v: 'quart', l: 'quart' }, { v: 'gallon', l: 'gallon' }, { v: 'ml', l: 'ml' }, { v: 'litre', l: 'litre' }],
    cooking_unit_converter__to: [{ v: 'tsp', l: 'tsp' }, { v: 'tbsp', l: 'tbsp' }, { v: 'floz', l: 'fl oz' }, { v: 'cup', l: 'cup' }, { v: 'pint', l: 'pint' }, { v: 'quart', l: 'quart' }, { v: 'gallon', l: 'gallon' }, { v: 'ml', l: 'ml' }, { v: 'litre', l: 'litre' }],
    cups_to_grams_converter__ing: [{ v: 'flour', l: 'all-purpose flour' }, { v: 'breadflour', l: 'bread flour' }, { v: 'sugar', l: 'granulated sugar' }, { v: 'brownsugar', l: 'brown sugar' }, { v: 'butter', l: 'butter' }, { v: 'water', l: 'water' }, { v: 'milk', l: 'milk' }, { v: 'cocoa', l: 'cocoa powder' }, { v: 'oats', l: 'rolled oats' }, { v: 'honey', l: 'honey' }, { v: 'rice', l: 'rice' }, { v: 'almond', l: 'ground almonds' }],
    fermentation_time_calculator__type: [{ v: 'sourdough', l: 'sourdough bulk' }, { v: 'pizzadough', l: 'pizza dough' }, { v: 'yogurt', l: 'yogurt' }, { v: 'kimchi', l: 'kimchi' }, { v: 'sauerkraut', l: 'sauerkraut' }, { v: 'kombucha', l: 'kombucha' }, { v: 'pickles', l: 'lacto pickles' }],
    fresh_to_dried_herb_converter__herb: [{ v: 'thyme', l: 'thyme' }, { v: 'rosemary', l: 'rosemary' }, { v: 'oregano', l: 'oregano' }, { v: 'basil', l: 'basil' }, { v: 'parsley', l: 'parsley' }, { v: 'cilantro', l: 'cilantro' }, { v: 'dill', l: 'dill' }, { v: 'sage', l: 'sage' }, { v: 'bay', l: 'bay leaf' }, { v: 'mint', l: 'mint' }],
    marinade_time_calculator__protein: [{ v: 'chicken', l: 'chicken breast' }, { v: 'steak', l: 'beef steak' }, { v: 'pork', l: 'pork chop' }, { v: 'fish', l: 'fish fillet' }, { v: 'shrimp', l: 'shrimp' }, { v: 'tofu', l: 'tofu' }, { v: 'lamb', l: 'lamb' }],
    marinade_time_calculator__acid: [{ v: 'low', l: 'low (yogurt, wine)' }, { v: 'medium', l: 'medium (lemon, vinegar)' }, { v: 'high', l: 'high (citrus juice, pineapple)' }],
    meat_smoking_calculator__meat: [{ v: 'brisket', l: 'beef brisket' }, { v: 'porkbutt', l: 'pork butt' }, { v: 'ribs', l: 'pork ribs' }, { v: 'chicken', l: 'whole chicken' }, { v: 'turkey', l: 'turkey' }, { v: 'salmon', l: 'salmon' }, { v: 'lamb', l: 'lamb shoulder' }],
    meat_smoking_calculator__wrap: [{ v: 'yes', l: 'yes (Texas crutch)' }, { v: 'no', l: 'no (bare)' }],
    pizza_dough_calculator__ferment: [{ v: '4h-room', l: '4 h room temperature' }, { v: '24h-cold', l: '24 h cold ferment' }, { v: '48h-cold', l: '48 h cold ferment' }],
    sous_vide_calculator__protein: [{ v: 'chicken', l: 'chicken breast' }, { v: 'steak', l: 'beef steak' }, { v: 'pork', l: 'pork chop' }, { v: 'salmon', l: 'salmon' }, { v: 'shrimp', l: 'shrimp' }, { v: 'egg', l: 'egg' }, { v: 'lamb', l: 'lamb' }, { v: 'vegetables', l: 'vegetables' }],
    sous_vide_calculator__doneness: [{ v: 'rare', l: 'rare' }, { v: 'medium', l: 'medium' }, { v: 'well', l: 'well done' }],
    spaghetti_portion_calculator__style: [{ v: 'tomato', l: 'tomato' }, { v: 'bolognese', l: 'bolognese' }, { v: 'aglio', l: 'garlic and oil' }, { v: 'pesto', l: 'pesto' }, { v: 'carbonara', l: 'carbonara' }],
    spaghetti_portion_calculator__main: [{ v: 'main', l: 'main course' }, { v: 'side', l: 'side dish' }],
    taco_bar_calculator__meat: [{ v: 'beef', l: 'ground beef' }, { v: 'chicken', l: 'chicken' }, { v: 'pork', l: 'carnitas pork' }, { v: 'shrimp', l: 'shrimp' }, { v: 'veg', l: 'black bean veg' }],
    turkey_cooking_time_calculator__stuffed: [{ v: 'no', l: 'unstuffed' }, { v: 'yes', l: 'stuffed' }],
    turkey_cooking_time_calculator__method: [{ v: 'oven', l: 'oven 325 F' }, { v: 'convection', l: 'convection 325 F' }, { v: 'bag', l: 'oven bag' }],
    wine_pairing_suggester__dish: [{ v: 'steak', l: 'steak' }, { v: 'lamb', l: 'lamb' }, { v: 'salmon', l: 'salmon' }, { v: 'whitefish', l: 'white fish' }, { v: 'pasta-tomato', l: 'tomato pasta' }, { v: 'chicken', l: 'roast chicken' }, { v: 'spicy', l: 'spicy Thai' }, { v: 'sushi', l: 'sushi' }, { v: 'cheese', l: 'cheese board' }, { v: 'chocolate', l: 'chocolate dessert' }, { v: 'salad', l: 'green salad' }, { v: 'pizza', l: 'pizza' }],
    yeast_conversion_calculator__from: [{ v: 'instant', l: 'instant yeast' }, { v: 'active', l: 'active dry yeast' }, { v: 'fresh', l: 'fresh cake yeast' }, { v: 'starter', l: 'sourdough starter' }],
    yeast_conversion_calculator__to: [{ v: 'instant', l: 'instant yeast' }, { v: 'active', l: 'active dry yeast' }, { v: 'fresh', l: 'fresh cake yeast' }],
    crochet_hook_size_converter__unit: [{ v: 'mm', l: 'metric mm' }, { v: 'us', l: 'US letter/number' }, { v: 'uk', l: 'UK number' }],
    cross_stitch_size_calculator__over: [{ v: '1', l: '1 (Aida block)' }, { v: '2', l: '2 (linen over 2)' }],
    embroidery_thread_length_calculator__type: [{ v: 'cross', l: 'cross stitch' }, { v: 'satin', l: 'satin stitch' }, { v: 'back', l: 'backstitch' }, { v: 'chain', l: 'chain stitch' }, { v: 'french', l: 'french knot' }],
    fabric_calculator_sewing_quilting__project: [{ v: 'quilt', l: 'quilt top' }, { v: 'backing', l: 'quilt backing' }, { v: 'curtains', l: 'curtains' }, { v: 'tote', l: 'tote bag' }, { v: 'garment', l: 'simple garment' }],
    knitting_needle_size_converter__unit: [{ v: 'mm', l: 'metric mm' }, { v: 'us', l: 'US number' }, { v: 'uk', l: 'UK number' }, { v: 'jp', l: 'Japanese number' }],
    minecraft_circle_generator__style: [{ v: 'filled', l: 'filled circle' }, { v: 'ring', l: 'hollow ring' }, { v: 'thick', l: 'thick ring' }],
    origami_paper_size_calculator__model: [{ v: 'crane', l: 'crane' }, { v: 'box', l: 'masu box' }, { v: 'flower', l: 'flower' }, { v: 'birdbase', l: 'bird base' }, { v: 'modular', l: 'modular unit' }, { v: 'envelope', l: 'envelope' }],
    candle_wax_fragrance_oil_calculator__wax: [{ v: 'soy', l: 'soy (464)' }, { v: 'paraffin', l: 'paraffin' }, { v: 'coconut', l: 'coconut soy' }, { v: 'beeswax', l: 'beeswax' }, { v: 'blend', l: 'soy-paraffin blend' }],
    candle_wax_fragrance_oil_calculator__wick: [{ v: 'cd', l: 'CD' }, { v: 'eco', l: 'ECO' }, { v: 'lx', l: 'LX' }, { v: 'wood', l: 'wood' }],
    resin_casting_volume_calculator__shape: [{ v: 'rect', l: 'rectangle' }, { v: 'round', l: 'round / cylinder' }],
    resin_casting_volume_calculator__ratio: [{ v: '1:1', l: '1:1 by volume' }, { v: '2:1', l: '2:1 by volume' }, { v: '3:1', l: '3:1 by volume' }],
    soap_making_lye_calculator_sap__lye: [{ v: 'naoh', l: 'NaOH (bar soap)' }, { v: 'koh', l: 'KOH (liquid soap)' }],
    o_555_timer_calculator__mode: [{ v: 'astable', l: 'astable (oscillator)' }, { v: 'monostable', l: 'monostable (one shot)' }],
    antenna_length_calculator__type: [{ v: 'dipole', l: 'half-wave dipole' }, { v: 'quarter', l: 'quarter-wave vertical' }, { v: 'fiveeighth', l: '5/8 wave vertical' }, { v: 'loop', l: 'full-wave loop' }, { v: 'groundplane', l: 'ground plane' }],
  };


  /* ---------------------------------------------------------------- construction */

  const INSUL_R = {
    attic: [30, 38, 38, 49, 49, 49, 49, 49],
    wall: [13, 13, 20, 20, 20, 20, 21, 21],
    floor: [13, 13, 19, 19, 30, 30, 38, 38],
  };
  const INSUL_MAT = {
    fiberglass: { k: 3.2, rate: 0.030, label: 'fiberglass batt', packSqFt: 88, packUnit: 'packages' },
    cellulose: { k: 3.7, rate: 0.036, label: 'blown cellulose', packSqFt: 40, packUnit: 'bags' },
    mineral: { k: 3.8, rate: 0.052, label: 'mineral wool', packSqFt: 60, packUnit: 'packs' },
    openfoam: { k: 3.6, rate: 0.065, label: 'open-cell spray foam', packSqFt: 0, packUnit: 'sets' },
    closedfoam: { k: 6.5, rate: 0.130, label: 'closed-cell spray foam', packSqFt: 0, packUnit: 'sets' },
    xps: { k: 5.0, rate: 0.085, label: 'XPS rigid board', packSqFt: 32, packUnit: '4x8 boards' },
  };

  add({
    id: 'insulation-calculator',
    name: 'Insulation Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Target R-value by climate zone and building component, with thickness, pack count and cost.',
    fields: [
      { k: 'area', l: 'Area to insulate (sq ft)', t: 'number', v: '1200' },
      { k: 'zone', l: 'Climate zone (1-8)', t: 'select', v: '4', o: ['1', '2', '3', '4', '5', '6', '7', '8'], opts: ['1', '2', '3', '4', '5', '6', '7', '8'] },
      { k: 'component', l: 'Building component', t: 'select', v: 'attic', o: ['attic', 'wall', 'floor'], opts: ['attic', 'wall', 'floor'] },
      { k: 'material', l: 'Insulation material', t: 'select', v: 'fiberglass', o: ['fiberglass', 'cellulose', 'mineral', 'openfoam', 'closedfoam', 'xps'], opts: ['fiberglass', 'cellulose', 'mineral', 'openfoam', 'closedfoam', 'xps'] },
      { k: 'cavity', l: 'Cavity depth available (in)', t: 'number', v: '9.5' },
      { k: 'waste', l: 'Waste allowance (%)', t: 'number', v: '10' },
    ],
    run(v) {
      const area = num(v.area);
      if (!(area > 0)) return 'Enter the area to insulate in square feet, for example 1200.';
      const zone = clamp(Math.round(num(v.zone, 4)), 1, 8);
      const comp = INSUL_R[v.component] ? v.component : 'attic';
      const matKey = INSUL_MAT[v.material] ? v.material : 'fiberglass';
      const mat = INSUL_MAT[matKey];
      const target = INSUL_R[comp][zone - 1];
      const thickness = target / mat.k;
      const waste = clamp(num(v.waste, 10), 0, 50);
      const buyArea = area * (1 + waste / 100);
      const cost = buyArea * target * mat.rate;
      const cavity = num(v.cavity, 9.5);
      const cavityR = cavity * mat.k;
      const packs = mat.packSqFt > 0 ? Math.ceil(buyArea / mat.packSqFt) : Math.ceil(buyArea / 200);
      const rows = [
        ['Area with waste', fmt(buyArea, 0) + ' sq ft'],
        ['Target R-value', 'R-' + fmt(target, 0)],
        ['Required thickness', fmt(thickness, 1) + ' in at ' + fmt(mat.k, 2) + ' R/in'],
        ['Cavity R at ' + fmt(cavity, 1) + ' in', 'R-' + fmt(cavityR, 1)],
        ['Material cost', usd(cost) + '  (@ ' + usd(mat.rate, 3) + '/sq ft per R)'],
        ['Order estimate', packs + ' ' + mat.packUnit],
      ];
      const notes = [];
      if (cavityR >= target) notes.push('A single ' + fmt(cavity, 1) + ' in cavity filled with ' + mat.label + ' reaches the target.');
      else {
        const extra = (target - cavityR) / mat.k;
        notes.push('The cavity alone reaches only R-' + fmt(cavityR, 1) + '; add ' + fmt(extra, 1) + ' in more (' + (matKey === 'cellulose' || matKey === 'fiberglass' ? 'blown-in or a second layer' : 'continuous layer') + ') to hit R-' + fmt(target, 0) + '.');
      }
      if (comp === 'attic' && zone >= 5) notes.push('Zone 5+ attics need an air-sealed lid before adding loose fill; air leaks waste more heat than the last R-10.');
      if (comp === 'wall' && zone >= 3) notes.push('Exterior walls in zones 3 and up usually combine cavity fill with continuous sheathing to cut thermal bridging.');
      if (matKey === 'closedfoam' || matKey === 'openfoam') notes.push('Spray foam is priced as a contractor-installed assembly here; a 200 sq ft two-part set covers roughly that area at 1 in.');
      return [
        'INSULATION PLAN',
        'Component: ' + comp + '   Climate zone: ' + zone + '   Material: ' + mat.label,
        '',
        ...rows.map((r) => r[0] + ': ' + r[1]),
        '',
        'Depth check:',
        notes.map((n) => '  - ' + n).join('\n'),
        '',
        'R-values follow IECC 2021 prescriptive targets for the chosen component; local codes may differ. Figures are a planning estimate, not a bid.',
      ].join('\n');
    },
  });

  add({
    id: 'lumber-calculator',
    name: 'Lumber Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Board feet, linear feet, waste allowance and cost for any stack of lumber.',
    fields: [
      { k: 'thick', l: 'Thickness (in)', t: 'number', v: '1.5' },
      { k: 'width', l: 'Width (in)', t: 'number', v: '3.5' },
      { k: 'length', l: 'Length (ft)', t: 'number', v: '8' },
      { k: 'qty', l: 'Quantity (pieces)', t: 'number', v: '20' },
      { k: 'price', l: 'Price per board foot ($)', t: 'number', v: '0.95' },
      { k: 'waste', l: 'Waste allowance (%)', t: 'number', v: '10' },
    ],
    run(v) {
      const t = num(v.thick);
      const w = num(v.width);
      const L = num(v.length);
      const qty = Math.floor(num(v.qty, 1));
      if (!(t > 0) || !(w > 0) || !(L > 0) || qty < 1) return 'Enter positive thickness, width and length, and a quantity of at least 1 piece.';
      const bfEach = t * w * L / 12;
      const bf = bfEach * qty;
      const waste = clamp(num(v.waste, 10), 0, 50);
      const bfBuy = Math.ceil(bf * (1 + waste / 100) * 10) / 10;
      const price = num(v.price, 0);
      const cost = bfBuy * price;
      const label = (() => {
        const nm = { '0.75x1.5': '1x2', '0.75x2.5': '1x3', '0.75x3.5': '1x4', '0.75x5.5': '1x6', '1.5x1.5': '2x2', '1.5x3.5': '2x4', '1.5x5.5': '2x6', '1.5x7.25': '2x8', '1.5x9.25': '2x10', '1.5x11.25': '2x12', '3.5x3.5': '4x4', '3.5x5.5': '4x6' };
        const key = String(Number(t)).replace(/0+$/, '').replace(/\.$/, '') + 'x' + String(Number(w)).replace(/0+$/, '').replace(/\.$/, '');
        return nm[key] || 'custom section';
      })();
      return [
        'LUMBER SUMMARY',
        'Section: ' + fmt(t, 2) + ' in x ' + fmt(w, 2) + ' in x ' + fmt(L, 1) + ' ft  (' + label + ' nominal)',
        'Pieces: ' + qty,
        '',
        'Board feet each:   ' + fmt(bfEach, 3) + ' bf',
        'Board feet total:  ' + fmt(bf, 2) + ' bf',
        'With ' + fmt(waste, 0) + '% waste:     ' + fmt(bfBuy, 2) + ' bf',
        'Linear feet:       ' + fmt(L * qty, 1) + ' ft',
        'Face area:         ' + fmt(w * L * qty / 144, 2) + ' sq ft',
        'Volume:            ' + fmt(bf * 0.00235974, 3) + ' cu m (' + fmt(bf, 1) + ' bf)',
        '',
        'Cost at ' + usd(price, 2) + '/bf: ' + usd(cost) + ' for ' + fmt(bfBuy, 1) + ' bf bought',
        'Cost per piece:       ' + usd(bfEach * price) + '   per linear ft: ' + usd(bfEach * price / L, 2),
        '',
        'A board foot is 144 cubic inches: thickness x width x length in feet divided by 12. Nominal 2x4 measures 1.5 x 3.5 in, so its true board footage is about 25% lower than the nominal figures suggest.',
      ].join('\n');
    },
  });

  add({
    id: 'miter-angle-calculator',
    name: 'Miter Angle Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Saw miter and bevel settings for flat trim or compound crown molding corners.',
    fields: [
      { k: 'corner', l: 'Wall corner angle (deg)', t: 'number', v: '90' },
      { k: 'spring', l: 'Crown spring angle (deg)', t: 'number', v: '38' },
      { k: 'profile', l: 'Molding profile', t: 'select', v: 'crown', o: ['crown', 'flat', 'baseboard'], opts: ['crown', 'flat', 'baseboard'] },
      { k: 'sides', l: 'Polygon sides (flat trim only)', t: 'number', v: '4' },
    ],
    run(v) {
      const corner = num(v.corner, 90);
      if (!(corner > 0) || corner >= 180) return 'Enter a corner angle between 1 and 179 degrees (90 is a square corner).';
      const spring = clamp(num(v.spring, 38), 1, 89);
      const profile = v.profile || 'crown';
      const sides = clamp(Math.round(num(v.sides, 4)), 3, 24);
      const halfCorner = corner / 2;
      const rad = Math.PI / 180;
      const miterFlat = halfCorner;
      const crownMiter = Math.atan(Math.sin(spring * rad) * Math.tan(halfCorner * rad)) / rad;
      const crownBevel = Math.asin(Math.cos(spring * rad) * Math.cos(halfCorner * rad)) / rad;
      const poly = ((sides - 2) * 180) / sides;
      const polyMiter = poly / 2;
      const lines = ['MITER SETTINGS', 'Corner angle: ' + fmt(corner, 1) + ' deg   Profile: ' + profile];
      if (profile === 'crown') {
        lines.push(
          '',
          'Compound cut for crown on a ' + fmt(corner, 1) + ' deg corner, ' + fmt(spring, 0) + ' deg spring:',
          '  Miter (saw table): ' + fmt(crownMiter, 2) + ' deg',
          '  Bevel (blade tilt): ' + fmt(crownBevel, 2) + ' deg',
          '  Complementary miter: ' + fmt(90 - crownMiter, 2) + ' deg',
          '',
          'Nested (crown held in position against the fence):',
          '  Miter: ' + fmt(halfCorner, 2) + ' deg   Blade: 90 deg (vertical)',
          '',
          'Cut the pair as mirror images: swing the table left for one leg, right for its mate. A 38 deg spring on a square corner gives the familiar 31.6 deg miter and 33.9 deg bevel from the standard tables.'
        );
        if (Math.abs(corner - 90) > 0.5) lines.push('', 'For outside corners the same numbers apply but the parts are cut on the opposite side of the blade; always test on scrap.');
      } else {
        lines.push(
          '',
          'Simple miter on a ' + fmt(corner, 1) + ' deg corner:',
          '  Miter: ' + fmt(miterFlat, 2) + ' deg',
          '  Complementary: ' + fmt(90 - miterFlat, 2) + ' deg',
          '  Bevel: 0 deg (blade square)',
          '',
          'Regular polygon (' + sides + ' sides, ' + fmt(poly, 1) + ' deg interior):',
          '  Miter per end: ' + fmt(polyMiter, 2) + ' deg',
          '  Set the miter saw to ' + fmt(polyMiter, 2) + ' deg and cut alternating ends for a continuous band.'
        );
        if (profile === 'baseboard') lines.push('', 'Baseboard sits flat, so the miter is simply half the corner. Coping the inside corners hides small gaps from out-of-square walls.');
      }
      lines.push('', 'Check the wall with a protractor or two scrap blocks first: most room corners are 88-92 deg, not a true 90, and a 1 deg error shows as a visible gap over a long run.');
      return lines.join('\n');
    },
  });

  add({
    id: 'mulch-soil-gravel-calculator',
    name: 'Mulch, Soil & Gravel Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Cubic yards, cubic feet, bags, tons and cost for bulk mulch, soil or gravel.',
    fields: [
      { k: 'area', l: 'Bed area (sq ft)', t: 'number', v: '300' },
      { k: 'depth', l: 'Depth (in)', t: 'number', v: '3' },
      { k: 'material', l: 'Material', t: 'select', v: 'mulch', o: ['mulch', 'bark', 'topsoil', 'compost', 'gravel', 'sand', 'riverrock'], opts: ['mulch', 'bark', 'topsoil', 'compost', 'gravel', 'sand', 'riverrock'] },
      { k: 'bag', l: 'Bag size (cu ft)', t: 'number', v: '2' },
      { k: 'price', l: 'Bulk price per cu yd ($)', t: 'number', v: '38' },
    ],
    run(v) {
      const area = num(v.area);
      const depth = num(v.depth);
      if (!(area > 0)) return 'Enter the bed area in square feet, for example 300.';
      if (!(depth > 0)) return 'Enter a spread depth in inches (2-4 in is typical for mulch, 1-2 in for top dressing).';
      const MAT = {
        mulch: { lbs: 800, bag: 2, label: 'shredded hardwood mulch' },
        bark: { lbs: 750, bag: 2, label: 'bark chips' },
        topsoil: { lbs: 2200, bag: 1, label: 'screened topsoil' },
        compost: { lbs: 1600, bag: 1, label: 'compost' },
        gravel: { lbs: 2800, bag: 0.5, label: 'crushed gravel (3/4 in)' },
        sand: { lbs: 2700, bag: 0.5, label: 'builder sand' },
        riverrock: { lbs: 2900, bag: 0.5, label: 'river rock' },
      };
      const key = MAT[v.material] ? v.material : 'mulch';
      const m = MAT[key];
      const cuFt = area * depth / 12;
      const cuYd = cuFt / 27;
      const tons = cuYd * m.lbs / 2000;
      const bagCuFt = num(v.bag) > 0 ? num(v.bag) : m.bag;
      const bags = Math.ceil((cuFt * 1.05) / bagCuFt);
      const price = num(v.price, 0);
      const cost = cuYd * price;
      const pickup = Math.ceil(cuYd * 1.05 / 1.5);
      return [
        'MATERIAL VOLUME',
        'Material: ' + m.label,
        'Area: ' + fmt(area, 0) + ' sq ft at ' + fmt(depth, 2) + ' in deep',
        '',
        'Volume:      ' + fmt(cuYd, 2) + ' cubic yards',
        '             ' + fmt(cuFt, 1) + ' cubic feet',
        'Weight:      about ' + fmt(tons, 2) + ' US tons (' + fmt(tons * 0.907185, 2) + ' tonnes)',
        'Bags:        ' + bags + ' bags of ' + fmt(bagCuFt, 1) + ' cu ft (with 5% spare)',
        'Bulk cost:   ' + usd(cost) + ' at ' + usd(price, 0) + '/cu yd',
        'Bag cost eq: ' + (bags > 0 ? usd(bags * (bagCuFt * 2.2)) + ' at a typical $2.20 per 2 cu ft' : 'n/a'),
        '',
        'Hauling: about ' + pickup + ' pickup-truck loads at 1.5 cu yd per full-size bed.',
        '',
        'Depth guide: mulch 2-3 in (keep 1 in clear of trunks), topsoil for new beds 6-8 in, gravel over a driveway base 4 in, decorative rock 2-3 in. Compaction and settling typically lose 5-15%, so buy at the top of the range.',
      ].join('\n');
    },
  });

  const ftin = (inches) => {
    const x = Number.isFinite(inches) ? inches : 0;
    const sign = x < 0 ? '-' : '';
    const abs = Math.abs(x);
    const ft = Math.floor(abs / 12);
    const inch = abs - ft * 12;
    let whole = Math.floor(inch);
    let num16 = Math.round((inch - whole) * 16);
    if (num16 === 16) { whole += 1; num16 = 0; }
    let den = 16;
    while (num16 > 0 && num16 % 2 === 0) { num16 /= 2; den /= 2; }
    const f = num16 > 0 ? ' ' + num16 + '/' + den : '';
    return sign + ft + "' " + whole + f + '"';
  };

  add({
    id: 'paint-calculator',
    name: 'Paint Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Wall and ceiling area, gallons per coat, primer and cost for a room.',
    fields: [
      { k: 'len', l: 'Room length (ft)', t: 'number', v: '12' },
      { k: 'wid', l: 'Room width (ft)', t: 'number', v: '14' },
      { k: 'hgt', l: 'Wall height (ft)', t: 'number', v: '9' },
      { k: 'coats', l: 'Coats', t: 'number', v: '2' },
      { k: 'doors', l: 'Doors (count)', t: 'number', v: '1' },
      { k: 'windows', l: 'Windows (count)', t: 'number', v: '2' },
      { k: 'ceiling', l: 'Paint the ceiling?', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'coverage', l: 'Coverage (sq ft per gallon)', t: 'number', v: '350' },
      { k: 'price', l: 'Price per gallon ($)', t: 'number', v: '42' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const H = num(v.hgt);
      if (!(L > 0) || !(W > 0) || !(H > 0)) return 'Enter room length, width and wall height in feet, for example 12 x 14 x 9.';
      const coats = clamp(Math.round(num(v.coats, 2)), 1, 4);
      const doors = clamp(Math.round(num(v.doors, 1)), 0, 20);
      const windows = clamp(Math.round(num(v.windows, 2)), 0, 30);
      const paintCeil = v.ceiling === 'yes';
      const coverage = num(v.coverage, 350) > 0 ? num(v.coverage, 350) : 350;
      const price = num(v.price, 0);
      const perimeter = 2 * (L + W);
      const gross = perimeter * H;
      const openings = doors * 21 + windows * 15;
      const wall = Math.max(0, gross - openings);
      const ceiling = paintCeil ? L * W : 0;
      const area = wall + ceiling;
      const paintArea = area * coats;
      const gallons = Math.max(1, Math.ceil(paintArea / coverage));
      const primer = Math.ceil(area / coverage);
      const trim = perimeter + doors * 17 + windows * 12;
      return [
        'PAINT ESTIMATE',
        'Room: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft, ' + fmt(H, 1) + ' ft walls',
        'Perimeter: ' + fmt(perimeter, 1) + ' ft   Floor: ' + fmt(L * W, 0) + ' sq ft   Volume: ' + fmt(L * W * H, 0) + ' cu ft',
        '',
        'Gross wall area:  ' + fmt(gross, 0) + ' sq ft',
        'Openings:         -' + fmt(Math.min(openings, gross), 0) + ' sq ft (' + doors + ' doors, ' + windows + ' windows)',
        'Net walls:        ' + fmt(wall, 0) + ' sq ft',
        paintCeil ? 'Ceiling:          ' + fmt(ceiling, 0) + ' sq ft' : 'Ceiling:          not painted',
        'Total surface:    ' + fmt(area, 0) + ' sq ft',
        '',
        'Paint area (' + coats + ' coats): ' + fmt(paintArea, 0) + ' sq ft',
        'Paint needed: ' + gallons + ' gallon' + (gallons === 1 ? '' : 's') + '  (at ' + fmt(coverage, 0) + ' sq ft/gal)',
        'Primer (1 coat): ' + primer + ' gallon' + (primer === 1 ? '' : 's'),
        'Trim / cut-in: ' + fmt(trim, 0) + ' linear ft -> about ' + Math.max(1, Math.ceil(trim / 350)) + ' quart' + (Math.ceil(trim / 350) === 1 ? '' : 's'),
        '',
        'Cost at ' + usd(price, 0) + '/gal: ' + usd(gallons * price) + ' (paint only)',
        '',
        'Notes:',
        '  - Fresh drywall or a large colour change usually needs a tinted primer coat; count it separately.',
        '  - Textured or porous surfaces can soak 20-30% more; buy one extra quart rather than a gallon.',
        '  - One gallon covers roughly 350 sq ft on smooth primed walls; a 5-gallon pail is cheaper per gallon above 4 gallons.',
      ].join('\n');
    },
  });

  add({
    id: 'paver-calculator',
    name: 'Paver Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Paver count, base gravel, bedding sand, edge restraint and cost for a patio.',
    fields: [
      { k: 'len', l: 'Patio length (ft)', t: 'number', v: '16' },
      { k: 'wid', l: 'Patio width (ft)', t: 'number', v: '12' },
      { k: 'pw', l: 'Paver width (in)', t: 'number', v: '6' },
      { k: 'pl', l: 'Paver length (in)', t: 'number', v: '9' },
      { k: 'pthk', l: 'Paver thickness (in)', t: 'number', v: '2.375' },
      { k: 'base', l: 'Compacted base depth (in)', t: 'number', v: '4' },
      { k: 'sand', l: 'Bedding sand depth (in)', t: 'number', v: '1' },
      { k: 'waste', l: 'Cutting waste (%)', t: 'number', v: '10' },
      { k: 'price', l: 'Paver price per sq ft ($)', t: 'number', v: '3.50' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const pw = num(v.pw);
      const pl = num(v.pl);
      if (!(L > 0) || !(W > 0)) return 'Enter the patio length and width in feet, for example 16 x 12.';
      if (!(pw > 0) || !(pl > 0)) return 'Enter the paver face dimensions in inches, for example 6 x 9.';
      const area = L * W;
      const waste = clamp(num(v.waste, 10), 0, 40);
      const paverArea = (pw * pl) / 144;
      const perSqFt = 1 / paverArea;
      const count = Math.ceil(area * perSqFt * (1 + waste / 100));
      const baseD = Math.max(0, num(v.base, 4));
      const sandD = Math.max(0, num(v.sand, 1));
      const baseYd = area * baseD / 12 / 27;
      const sandYd = area * sandD / 12 / 27;
      const price = num(v.price, 0);
      const perimeter = 2 * (L + W);
      const estDays = Math.max(1, Math.ceil(area / 120));
      return [
        'PAVER PATIO PLAN',
        'Area: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft = ' + fmt(area, 0) + ' sq ft',
        'Paver: ' + fmt(pw, 1) + ' x ' + fmt(pl, 1) + ' in (' + fmt(paverArea, 3) + ' sq ft each, ' + fmt(perSqFt, 2) + ' per sq ft)',
        '',
        'Pavers needed: ' + count + ' pieces (' + fmt(area * perSqFt, 0) + ' plus ' + fmt(waste, 0) + '% cuts)',
        'Weight: about ' + fmt(count * pw * pl * Math.max(0.5, num(v.pthk, 2.375)) * 0.0839, 0) + ' lb (' + fmt(count * pw * pl * Math.max(0.5, num(v.pthk, 2.375)) * 0.0839 / 2000, 1) + ' tons) of paver to move',
        '',
        'Base gravel (' + fmt(baseD, 1) + ' in compacted): ' + fmt(baseYd, 2) + ' cu yd  (order ' + fmt(baseYd * 1.15, 1) + ' cu yd loose)',
        'Bedding sand (' + fmt(sandD, 0) + ' in): ' + fmt(sandYd, 2) + ' cu yd',
        'Edge restraint: ' + fmt(perimeter, 0) + ' linear ft',
        'Polymeric sand: ' + Math.max(1, Math.ceil(area / 80)) + ' bags (50 lb, 1 in joints)',
        '',
        'Paver cost: ' + usd(area * price) + ' at ' + usd(price, 2) + '/sq ft',
        'Gravel + sand: about ' + usd(baseYd * 45 + sandYd * 60, 0),
        '',
        'Sequence: excavate 6-7 in, compact subgrade, place geotextile, add base in 2 in lifts and compact each, screed sand, lay pavers, cut edges, compact, then sweep polymeric sand into joints and mist.',
        'Plan for ' + estDays + ' working day' + (estDays === 1 ? '' : 's') + ' for one person at roughly 120 sq ft per day including cutting.',
      ].join('\n');
    },
  });

  add({
    id: 'picture-hanging-height-calculator',
    name: 'Picture Hanging Height Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Hook and nail heights for wall art at eye level, with hardware offsets.',
    fields: [
      { k: 'artH', l: 'Artwork height (in)', t: 'number', v: '24' },
      { k: 'artW', l: 'Artwork width (in)', t: 'number', v: '36' },
      { k: 'center', l: 'Centre height above floor (in)', t: 'number', v: '57' },
      { k: 'offset', l: 'Top of frame to hanging point (in)', t: 'number', v: '4' },
      { k: 'method', l: 'Hanging method', t: 'select', v: 'wire', o: ['wire', 'd-ring', 'sawtooth', 'french-cleat'], opts: ['wire', 'd-ring', 'sawtooth', 'french-cleat'] },
      { k: 'weight', l: 'Artwork weight (lb)', t: 'number', v: '12' },
    ],
    run(v) {
      const h = clamp(num(v.artH), 0, 240);
      const w = clamp(num(v.artW), 0, 240);
      if (!(h > 0) || !(w > 0)) return 'Enter the artwork height and width in inches, for example 24 x 36.';
      const center = clamp(num(v.center, 57), 12, 120);
      const offset = clamp(num(v.offset, 4), 0, h);
      const weight = clamp(num(v.weight, 12), 0, 500);
      const top = center + h / 2;
      const bottom = center - h / 2;
      const hook = top - offset;
      const methods = {
        wire: { name: 'picture wire', cap: 30, note: 'Two D-rings plus wire; keep the wire angle under 90 deg and add a second hook for frames over 20 lb.' },
        'd-ring': { name: 'D-rings on screws', cap: 50, note: 'Most secure for medium frames: two screws set ' + fmt(w * 0.4, 1) + ' in apart, level with each other.' },
        sawtooth: { name: 'sawtooth hanger', cap: 10, note: 'Only for small light frames; the single nail must hit a stud or a self-drilling anchor.' },
        'french-cleat': { name: 'French cleat', cap: 200, note: 'Best for heavy or wide pieces: cleat screwed into studs, mates centred on the frame.' },
      };
      const m = methods[v.method] || methods.wire;
      const studs = [];
      for (let x = 16; x < w && studs.length < 40; x += 16) studs.push(x);
      return [
        'HANGING PLAN',
        'Artwork: ' + fmt(w, 1) + ' x ' + fmt(h, 1) + ' in, ' + fmt(weight, 1) + ' lb',
        'Visual centre: ' + fmt(center, 1) + ' in above the floor (' + ftin(center) + ')',
        '',
        'Top edge of frame:    ' + ftin(top),
        'Hook / nail height:   ' + ftin(hook) + '  (' + fmt(hook, 1) + ' in above floor)',
        'Bottom edge of frame: ' + ftin(bottom),
        'Frame width spans:    ' + ftin(w),
        '',
        'Method: ' + m.name,
        '  - ' + m.note,
        '  - Rating guide: ' + m.cap + ' lb per pair of fasteners; your load is ' + fmt(weight, 1) + ' lb' + (weight > m.cap ? ' -- move up to a cleat or two stud-mounted hooks.' : ' -- within range.'),
        '',
        'Layout tips:',
        '  - 57 in is the gallery standard; above a sofa use the sofa back + 6-10 in instead.',
        '  - A group of pictures reads as one unit: lay them out on the floor, find the group centre, then hang around ' + ftin(center) + '.',
        '  - Studs in an interior wall are usually 16 in on centre' + (studs.length ? '; candidate lines inside this frame: ' + studs.map((x) => fmt(x, 0)).join(', ') + ' in from the left edge' : '') + '.',
      ].join('\n');
    },
  });

  add({
    id: 'pipe-flow-calculator',
    name: 'Pipe Flow Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Flow rate, velocity and Hazen-Williams head loss for a pipe size.',
    fields: [
      { k: 'dia', l: 'Inside diameter (in)', t: 'number', v: '2' },
      { k: 'vel', l: 'Flow velocity (ft/s)', t: 'number', v: '5' },
      { k: 'len', l: 'Pipe run length (ft)', t: 'number', v: '100' },
      { k: 'c', l: 'Hazen-Williams C', t: 'number', v: '130' },
      { k: 'sg', l: 'Liquid specific gravity', t: 'number', v: '1' },
    ],
    run(v) {
      const d = num(v.dia);
      const vel = num(v.vel);
      if (!(d > 0)) return 'Enter the pipe inside diameter in inches (1.5 in copper is about 1.61 in ID).';
      if (!(vel > 0)) return 'Enter a design velocity in feet per second; 2-5 ft/s suits most building water lines.';
      const areaIn2 = Math.PI * d * d / 4;
      const areaFt2 = areaIn2 / 144;
      const cfs = areaFt2 * vel;
      const gpm = cfs * 448.831;
      const lps = gpm * 0.0630902;
      const m3h = lps * 3.6;
      const length = Math.max(0, num(v.len, 100));
      const C = clamp(num(v.c, 130), 60, 160);
      const sg = num(v.sg, 1) > 0 ? num(v.sg, 1) : 1;
      const hf100 = 0.2083 * Math.pow(100 / C, 1.852) * Math.pow(gpm, 1.852) / Math.pow(d, 4.8655);
      const hf = hf100 * length / 100;
      const psi = hf * 0.4335 * sg;
      const regime = vel < 1 ? 'laminar / slow' : vel < 2 ? 'quiet' : vel <= 5 ? 'normal design range' : vel <= 8 ? 'high - watch erosion in soft copper' : 'too fast - noise and erosion';
      return [
        'PIPE FLOW RESULTS',
        'Inside diameter: ' + fmt(d, 3) + ' in   Area: ' + fmt(areaIn2, 3) + ' sq in (' + fmt(areaFt2, 4) + ' sq ft)',
        'Velocity: ' + fmt(vel, 2) + ' ft/s  (' + fmt(vel * 0.3048, 2) + ' m/s) -- ' + regime,
        '',
        'Flow rate:',
        '  ' + fmt(gpm, 1) + ' gpm',
        '  ' + fmt(lps, 2) + ' L/s',
        '  ' + fmt(m3h, 2) + ' cu m/hr',
        '  ' + fmt(cfs, 3) + ' cu ft/s',
        '  ' + fmt(gpm * 1.440, 1) + ' MGD (million gallons per day)',
        '',
        'Friction loss (Hazen-Williams, C=' + fmt(C, 0) + '):',
        '  ' + fmt(hf100, 2) + ' ft of head per 100 ft',
        '  ' + fmt(hf, 2) + ' ft of head over ' + fmt(length, 0) + ' ft',
        '  ' + fmt(psi, 2) + ' psi pressure drop',
        '',
        'Rules of thumb:',
        '  - Keep domestic supply lines between 2 and 5 ft/s; above 8 ft/s the pipe erodes and whistles.',
        '  - Each 90 deg elbow adds roughly 5-10 equivalent feet, a full-open gate valve about 1 ft.',
        '  - Flow scales with diameter squared: doubling the bore carries about four times as much at the same velocity.',
      ].join('\n');
    },
  });

  add({
    id: 'pipe-weight-calculator',
    name: 'Pipe Weight Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Empty, water-filled and per-foot weight of pipe from OD, wall thickness and metal.',
    fields: [
      { k: 'od', l: 'Outside diameter (in)', t: 'number', v: '2.375' },
      { k: 'wall', l: 'Wall thickness (in)', t: 'number', v: '0.154' },
      { k: 'len', l: 'Length (ft)', t: 'number', v: '20' },
      { k: 'qty', l: 'Number of lengths', t: 'number', v: '4' },
      { k: 'mat', l: 'Material', t: 'select', v: 'carbon', o: ['carbon', 'stainless', 'aluminum', 'copper', 'brass', 'pvc', 'castiron'], opts: ['carbon', 'stainless', 'aluminum', 'copper', 'brass', 'pvc', 'castiron'] },
    ],
    run(v) {
      const od = num(v.od);
      const wall = num(v.wall);
      if (!(od > 0)) return 'Enter the pipe outside diameter in inches, for example 2.375 for 2 in pipe.';
      if (!(wall > 0) || wall * 2 >= od) return 'Wall thickness must be positive and less than half the outside diameter.';
      const MAT = { carbon: 0.2836, stainless: 0.289, aluminum: 0.098, copper: 0.323, brass: 0.306, pvc: 0.051, castiron: 0.260 };
      const key = Object.prototype.hasOwnProperty.call(MAT, v.mat) ? v.mat : 'carbon';
      const dens = MAT[key];
      const len = num(v.len, 20);
      const qty = Math.max(1, Math.round(num(v.qty, 1)));
      if (!(len > 0)) return 'Enter the length of each piece in feet, for example 20.';
      const id = od - 2 * wall;
      const metalArea = Math.PI / 4 * (od * od - id * id);
      const perFt = metalArea * 12 * dens;
      const piece = perFt * len;
      const total = piece * qty;
      const waterPerFt = Math.PI / 4 * id * id * 12 * 0.036127;
      const internalVol = Math.PI / 4 * id * id * len * 12 / 231;
      return [
        'PIPE WEIGHT',
        'OD ' + fmt(od, 3) + ' in x ' + fmt(wall, 3) + ' in wall -> ID ' + fmt(id, 3) + ' in',
        'Material: ' + key + ' (' + fmt(dens, 4) + ' lb/cu in)',
        '',
        'Metal cross-section: ' + fmt(metalArea, 4) + ' sq in',
        'Weight per foot:     ' + fmt(perFt, 3) + ' lb/ft (' + fmt(perFt * 1.48816, 2) + ' kg/m)',
        'Weight per length:   ' + fmt(piece, 2) + ' lb per ' + fmt(len, 1) + ' ft piece',
        'Total (' + qty + ' pieces):     ' + fmt(total, 1) + ' lb  (' + fmt(total * 0.453592, 1) + ' kg)',
        '',
        'Filled with water:',
        '  Water per foot: ' + fmt(waterPerFt, 3) + ' lb/ft',
        '  Water per piece: ' + fmt(waterPerFt * len, 1) + ' lb (' + fmt(internalVol, 2) + ' US gal)',
        '  Filled total: ' + fmt(total + waterPerFt * len * qty, 0) + ' lb',
        '',
        'Schedule 40 nominal 2 in pipe matches the 2.375 in OD / 0.154 in wall defaults. Use the actual mill certificate value when weight matters for rigging or freight.',
        'Cut and thread allowance: add about 1 lb per threaded end for couplings and fittings.',
      ].join('\n');
    },
  });

  add({
    id: 'pond-volume-liner-calculator',
    name: 'Pond Volume & Liner Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Pond gallons, liner and underlayment size, pump size and stocking guide.',
    fields: [
      { k: 'len', l: 'Pond length (ft)', t: 'number', v: '10' },
      { k: 'wid', l: 'Pond width (ft)', t: 'number', v: '7' },
      { k: 'depth', l: 'Maximum depth (ft)', t: 'number', v: '2.5' },
      { k: 'shape', l: 'Pond shape', t: 'select', v: 'kidney', o: ['rectangle', 'kidney', 'irregular'], opts: ['rectangle', 'kidney', 'irregular'] },
      { k: 'overlap', l: 'Liner overlap each side (ft)', t: 'number', v: '1' },
      { k: 'turnover', l: 'Pump turnover (hours)', t: 'number', v: '2' },
      { k: 'falls', l: 'Waterfall width (in, 0 = none)', t: 'number', v: '0' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const D = num(v.depth);
      if (!(L > 0) || !(W > 0) || !(D > 0)) return 'Enter pond length, width and maximum depth in feet, for example 10 x 7 x 2.5.';
      const factors = { rectangle: 1, kidney: 0.78, irregular: 0.85 };
      const shape = Object.prototype.hasOwnProperty.call(factors, v.shape) ? v.shape : 'kidney';
      const f = factors[shape];
      const overlap = Math.max(0, num(v.overlap, 1));
      const surface = L * W;
      const gallons = surface * D * 7.48 * f;
      const litres = gallons * 3.78541;
      const linerL = L + 2 * D + 2 * overlap;
      const linerW = W + 2 * D + 2 * overlap;
      const linerSqFt = linerL * linerW;
      const turnover = Math.max(0.5, num(v.turnover, 2));
      const falls = Math.max(0, num(v.falls, 0));
      const baseGph = gallons / turnover;
      const pumpGph = baseGph + falls * 100;
      const depthOK = D >= 2;
      const koi = Math.floor(gallons / 250);
      const goldfish = Math.floor(gallons / 40);
      return [
        'POND PLAN',
        'Footprint: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft, ' + fmt(D, 1) + ' ft deep (' + shape + ', volume factor ' + fmt(f, 2) + ')',
        'Surface area: ' + fmt(surface, 0) + ' sq ft',
        '',
        'Volume: ' + fmt(gallons, 0) + ' US gallons  (' + fmt(litres, 0) + ' litres, ' + fmt(gallons / 748, 2) + ' cu yd of soil to remove)',
        'Weight: ' + fmt(gallons * 8.34, 0) + ' lb of water (' + fmt(gallons * 8.34 / 2000, 1) + ' tons) - never site on a deck or roof.',
        '',
        'EPDM liner: ' + fmt(linerL, 1) + ' ft x ' + fmt(linerW, 1) + ' ft = ' + fmt(linerSqFt, 0) + ' sq ft',
        '  Liner is depth + ' + fmt(overlap, 1) + ' ft overlap on every side; order the next standard roll size up (10, 15 or 20 ft widths).',
        '  Underlayment: ' + fmt(linerSqFt * 1.1, 0) + ' sq ft (10% overlap).',
        '',
        'Pump: ' + fmt(pumpGph, 0) + ' gph for a ' + fmt(turnover, 1) + '-hour turnover' + (falls > 0 ? ' plus ' + fmt(falls * 100, 0) + ' gph for the ' + fmt(falls, 0) + ' in waterfall' : ''),
        '  At 5 ft of head, choose a pump rated at least ' + fmt(pumpGph * 1.25, 0) + ' gph at that head.',
        'Fill time from a garden hose (5 gpm): ' + fmt(gallons / 300, 1) + ' hours.',
        '',
        'Stocking guide:',
        '  Koi: up to ' + koi + ' adult fish (250 gal each)',
        '  Goldfish: up to ' + goldfish + ' (40 gal each)',
        '  General rule: 1 in of fish per 10 gal while the filter matures.',
        depthOK ? 'Depth is adequate for year-round holding in most temperate climates.' : 'Under 2 ft, the pond is a seasonal feature in cold climates; fish need 2.5-3 ft to overwinter.',
        '',
        'Liner square footage must cover the shelves too. If you build planted shelves, measure the shelf perimeter and add twice the shelf width to the length and width before ordering.',
      ].join('\n');
    },
  });

  add({
    id: 'pool-salt-calculator',
    name: 'Pool Salt Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Pounds and bags of pool salt to reach a target ppm, with cost.',
    fields: [
      { k: 'gal', l: 'Pool volume (US gallons)', t: 'number', v: '15000' },
      { k: 'now', l: 'Current salt (ppm)', t: 'number', v: '2400' },
      { k: 'target', l: 'Target salt (ppm)', t: 'number', v: '3200' },
      { k: 'bag', l: 'Bag size (lb)', t: 'number', v: '40' },
      { k: 'price', l: 'Price per bag ($)', t: 'number', v: '12' },
    ],
    run(v) {
      const gal = num(v.gal);
      if (!(gal > 0)) return 'Enter the pool volume in gallons (length x width x average depth x 7.5 for a rectangle).';
      const now = Math.max(0, num(v.now, 0));
      const target = Math.max(0, num(v.target, 3200));
      const bag = num(v.bag, 40) > 0 ? num(v.bag, 40) : 40;
      const price = num(v.price, 0);
      if (target <= now) {
        return [
          'POOL SALT',
          'Current ' + fmt(now, 0) + ' ppm is already at or above the ' + fmt(target, 0) + ' ppm target.',
          'No salt to add. To lower it, partially drain and refill: replacing ' + fmt(clamp((now - target) / Math.max(now, 1) * 100, 0, 100), 0) + '% of the water brings it to target.',
          'Re-test after 24 hours of circulation before adjusting again.',
        ].join('\n');
      }
      const delta = target - now;
      const lb = gal * delta / 120000;
      const bags = Math.ceil(lb / bag);
      const ppmPerBag = bag * 120000 / gal;
      const cost = bags * price;
      return [
        'POOL SALT',
        'Volume: ' + fmt(gal, 0) + ' gal   Current: ' + fmt(now, 0) + ' ppm   Target: ' + fmt(target, 0) + ' ppm',
        'Deficit: ' + fmt(delta, 0) + ' ppm',
        '',
        'Salt to add: ' + fmt(lb, 1) + ' lb  (' + fmt(lb * 0.453592, 1) + ' kg)',
        'Bags of ' + fmt(bag, 0) + ' lb: ' + bags,
        'Each bag raises the pool by about ' + fmt(ppmPerBag, 0) + ' ppm.',
        'Cost: ' + usd(cost, 2) + ' at ' + usd(price, 2) + '/bag',
        '',
        'How to add:',
        '  - Run the pump, pour salt into the shallow end, and brush until dissolved (4-6 hours).',
        '  - Do not backwash for 24 hours and do not add salt through the skimmer.',
        '  - Ideal range is 2700-3400 ppm; the chlorinator needs about 3000 ppm to generate reliably.',
        '  - Add at most 80% of the calculated amount first, retest, then top up - test strips read +/- 200 ppm.',
        '',
        '1 lb of salt in 1000 gallons raises the level by 120 ppm, which is the basis of this calculation.',
      ].join('\n');
    },
  });

  add({
    id: 'rebar-calculator',
    name: 'Rebar Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Bar counts, lap-adjusted length, weight and cost for a slab grid.',
    fields: [
      { k: 'len', l: 'Slab length (ft)', t: 'number', v: '20' },
      { k: 'wid', l: 'Slab width (ft)', t: 'number', v: '12' },
      { k: 'spacing', l: 'Bar spacing (in OC)', t: 'number', v: '12' },
      { k: 'size', l: 'Bar size', t: 'select', v: '4', o: OPT.rebar_calculator__size, opts: OPT.rebar_calculator__size },
      { k: 'stock', l: 'Stock length (ft)', t: 'number', v: '20' },
      { k: 'price', l: 'Price per stock bar ($)', t: 'number', v: '9.50' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const spacing = num(v.spacing, 12);
      if (!(L > 0) || !(W > 0)) return 'Enter the slab length and width in feet, for example 20 x 12.';
      if (!(spacing > 0)) return 'Enter a bar spacing in inches, for example 12.';
      const sizes = { 3: 0.376, 4: 0.668, 5: 1.043, 6: 1.502, 7: 2.044, 8: 2.67 };
      const size = Object.prototype.hasOwnProperty.call(sizes, v.size) ? v.size : '4';
      const lbPerFt = sizes[size];
      const stock = num(v.stock, 20) > 0 ? num(v.stock, 20) : 20;
      const price = num(v.price, 0);
      const barsAlongW = Math.ceil(W * 12 / spacing) + 1;
      const barsAlongL = Math.ceil(L * 12 / spacing) + 1;
      const lengthW = barsAlongW * L;
      const lengthL = barsAlongL * W;
      const lap = 1.1;
      const totalFt = (lengthW + lengthL) * lap;
      const pieces = Math.ceil(totalFt / stock);
      const weight = totalFt * lbPerFt;
      const chairs = (Math.ceil(L / 4) + 1) * (Math.ceil(W / 4) + 1);
      const area = L * W;
      return [
        'REBAR SCHEDULE',
        'Slab: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft = ' + fmt(area, 0) + ' sq ft',
        'Grid: #' + size + ' bars at ' + fmt(spacing, 0) + ' in on centre, both directions',
        '',
        'Bars across the width: ' + barsAlongW + ' x ' + fmt(L, 1) + ' ft = ' + fmt(lengthW, 0) + ' ft',
        'Bars along the length: ' + barsAlongL + ' x ' + fmt(W, 1) + ' ft = ' + fmt(lengthL, 0) + ' ft',
        'With 10% lap allowance: ' + fmt(totalFt, 0) + ' ft total',
        'Stock bars (' + fmt(stock, 0) + ' ft): ' + pieces + ' pieces',
        'Weight: ' + fmt(weight, 0) + ' lb  (' + fmt(weight / 2000, 2) + ' tons, ' + fmt(lbPerFt, 3) + ' lb/ft)',
        'Bar chairs at a 4 ft grid: about ' + chairs,
        '',
        'Cost: ' + usd(pieces * price) + ' at ' + usd(price, 2) + ' per ' + fmt(stock, 0) + ' ft bar',
        '',
        'Placement notes:',
        '  - Keep 3 in of cover over earth, 1.5-2 in where the slab is exposed.',
        '  - Lap splices run 40 bar diameters (20 in for #4), and lap only in low-stress areas.',
        '  - Add two #4 bars in every re-entrant corner and around openings; they are not counted above.',
        '  - Wire at every second intersection is enough for a residential slab on grade.',
      ].join('\n');
    },
  });

  add({
    id: 'retaining-wall-calculator',
    name: 'Retaining Wall Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Block counts, cap units, base gravel and drainage for a block retaining wall.',
    fields: [
      { k: 'len', l: 'Wall length (ft)', t: 'number', v: '20' },
      { k: 'hgt', l: 'Wall height (ft)', t: 'number', v: '3' },
      { k: 'bw', l: 'Block width (in)', t: 'number', v: '16' },
      { k: 'bh', l: 'Block height (in)', t: 'number', v: '8' },
      { k: 'base', l: 'Base trench depth (in)', t: 'number', v: '6' },
      { k: 'price', l: 'Price per block ($)', t: 'number', v: '3.20' },
    ],
    run(v) {
      const L = num(v.len);
      const H = num(v.hgt);
      const bw = num(v.bw, 16);
      const bh = num(v.bh, 8);
      if (!(L > 0) || !(H > 0)) return 'Enter the wall length and height in feet, for example 20 x 3.';
      if (!(bw > 0) || !(bh > 0)) return 'Enter the block face dimensions in inches, for example 16 wide x 8 high.';
      const baseD = Math.max(0, num(v.base, 6));
      const price = num(v.price, 0);
      const courses = Math.ceil(H * 12 / bh);
      const perCourse = Math.ceil(L * 12 / bw);
      const blocks = courses * perCourse;
      const caps = Math.ceil(L * 12 / bw);
      const faceArea = L * H;
      const baseCuYd = L * (baseD / 12) * 1.5 / 27;
      const drainCuYd = L * H * 1.0 / 27;
      const geogrid = H > 3 ? Math.ceil(L / 50) : 0;
      const weight = blocks * 33;
      return [
        'RETAINING WALL PLAN',
        'Wall: ' + fmt(L, 1) + ' ft long x ' + fmt(H, 1) + ' ft high = ' + fmt(faceArea, 0) + ' sq ft of face',
        'Block: ' + fmt(bw, 0) + ' x ' + fmt(bh, 0) + ' in face',
        '',
        'Courses: ' + courses + '   Blocks per course: ' + perCourse,
        'Blocks: ' + blocks + ' (' + fmt(blocks * 1.05, 0) + ' with 5% breakage)',
        'Cap units: ' + caps,
        'Weight to move: about ' + fmt(weight / 2000, 1) + ' tons of block',
        '',
        'Excavation / materials:',
        '  Base trench (' + fmt(baseD, 0) + ' in deep, 18 in wide): ' + fmt(baseCuYd, 2) + ' cu yd of compacted gravel',
        '  Drainage gravel behind wall: ' + fmt(drainCuYd, 2) + ' cu yd',
        '  Perforated drain pipe: ' + fmt(L, 0) + ' ft plus a daylight outlet',
        '  Filter fabric: ' + fmt(L * H * 1.2, 0) + ' sq ft',
        geogrid > 0 ? '  Geogrid: ' + geogrid + ' roll(s) - walls over 3 ft need grid every second course, 4 ft into the retained soil' : '  Geogrid not normally needed under 3 ft with a proper base',
        '',
        'Block cost: ' + usd(blocks * price) + ' + caps ' + usd(caps * price * 1.6, 0) + ' at ' + usd(price, 2) + '/block',
        '',
        'Build notes:',
        '  - Bury the first course completely and set it level; every later course copies that line.',
        '  - Batter the wall back 1 in per foot of height.',
        '  - Backfill with free-draining gravel, never clay, and keep the drainage outlet clear.',
        '  - Walls above 4 ft (or supporting a surcharge) need an engineered design, not a rule of thumb.',
      ].join('\n');
    },
  });

  add({
    id: 'roof-pitch-calculator',
    name: 'Roof Pitch Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Convert rise and run to pitch, angle, slope percentage and roof multiplier.',
    fields: [
      { k: 'rise', l: 'Rise (in)', t: 'number', v: '6' },
      { k: 'run', l: 'Run (in)', t: 'number', v: '12' },
      { k: 'span', l: 'Building span (ft)', t: 'number', v: '24' },
    ],
    run(v) {
      const rise = num(v.rise);
      const run = num(v.run);
      if (!(rise > 0)) return 'Enter a positive rise in inches over the run (a 6/12 roof has 6 in of rise per 12 in of run).';
      if (!(run > 0)) return 'Enter the run in inches; 12 in is the standard unit for expressing pitch.';
      const slope = rise / run;
      const ang = Math.atan(slope) * 180 / Math.PI;
      const mult = Math.sqrt(1 + slope * slope);
      const span = num(v.span, 24);
      const rafterRun = span / 2;
      const rafter = rafterRun * mult;
      const riseFt = rafterRun * slope;
      const pitch = slope * 12;
      const grade = slope * 100;
      const ratio = (() => {
        const g = (a, b) => (b ? g(b, a % b) : a);
        const r = rise, u = run;
        const k = g(Math.round(r * 100), Math.round(u * 100));
        return (r * 100 / k) + ':' + (u * 100 / k);
      })();
      const category = ang < 9 ? 'low slope (flat or near-flat)' : ang < 20 ? 'shallow, common on sheds and porches' : ang < 35 ? 'standard residential pitch' : ang < 45 ? 'steep, snow-shedding' : 'very steep, costly to walk';
      return [
        'ROOF PITCH',
        'Rise ' + fmt(rise, 1) + ' in over ' + fmt(run, 1) + ' in run',
        '',
        'Pitch:      ' + fmt(pitch, 1) + ' in 12  (' + ratio + ')',
        'Angle:      ' + fmt(ang, 2) + ' degrees from horizontal',
        'Slope:      ' + fmt(grade, 1) + ' % grade (' + fmt(ang * 100 / 90, 0) + ' % of vertical)',
        'Multiplier: ' + fmt(mult, 4) + ' (rafter or surface length per unit of horizontal run)',
        'Hip/valley multiplier: ' + fmt(Math.sqrt(2 + slope * slope), 4),
        '',
        'For a ' + fmt(span, 1) + ' ft span:',
        '  Run per side: ' + fmt(rafterRun, 1) + ' ft   Rise: ' + fmt(riseFt, 1) + ' ft',
        '  Rafter length (no overhang): ' + fmt(rafter, 2) + ' ft',
        '  Roof area per 100 sq ft of footprint: ' + fmt(100 * mult, 0) + ' sq ft',
        '',
        'Character: ' + category + '.',
        '',
        'Field check: measure 12 in along the level, then the vertical distance to the roof line. Shingle minimum is typically 2/12 with underlayment; standing seam metal works down to 1/12; tiles usually need 4/12 or more.',
      ].join('\n');
    },
  });

  add({
    id: 'roofing-calculator',
    name: 'Roofing Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Roof area, squares, shingle bundles, underlayment, nails and cost.',
    fields: [
      { k: 'len', l: 'Building length (ft)', t: 'number', v: '40' },
      { k: 'wid', l: 'Building width (ft)', t: 'number', v: '28' },
      { k: 'rise', l: 'Roof rise (in per 12)', t: 'number', v: '6' },
      { k: 'ov', l: 'Overhang each side (in)', t: 'number', v: '18' },
      { k: 'waste', l: 'Waste (%)', t: 'number', v: '10' },
      { k: 'type', l: 'Shingle type', t: 'select', v: 'architectural', o: ['3-tab', 'architectural', 'luxury'], opts: ['3-tab', 'architectural', 'luxury'] },
      { k: 'price', l: 'Price per square ($)', t: 'number', v: '120' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      if (!(L > 0) || !(W > 0)) return 'Enter the building footprint length and width in feet, for example 40 x 28.';
      const rise = Math.max(0, num(v.rise, 6));
      const ov = Math.max(0, num(v.ov, 18)) / 12;
      const waste = clamp(num(v.waste, 10), 0, 30);
      const slope = rise / 12;
      const mult = Math.sqrt(1 + slope * slope);
      const footL = L + 2 * ov;
      const footW = W + 2 * ov;
      const footprint = footL * footW;
      const roofArea = footprint * mult;
      const squares = roofArea / 100;
      const squaresBuy = squares * (1 + waste / 100);
      const TYPES = { '3-tab': { bundles: 3, cover: 33.3, nails: 320 }, architectural: { bundles: 3, cover: 33.3, nails: 480 }, luxury: { bundles: 4, cover: 25, nails: 500 } };
      const key = TYPES[v.type] ? v.type : 'architectural';
      const t = TYPES[key];
      const bundles = Math.ceil(squaresBuy * t.bundles);
      const underlay = Math.ceil(roofArea * 1.1 / 400);
      const nails = Math.ceil(squaresBuy * t.nails);
      const ridge = Math.ceil(L * 1.05);
      const price = num(v.price, 0);
      return [
        'ROOFING TAKEOFF',
        'Footprint with overhang: ' + fmt(footL, 1) + ' x ' + fmt(footW, 1) + ' ft = ' + fmt(footprint, 0) + ' sq ft',
        'Pitch ' + fmt(rise, 0) + '/12 -> multiplier ' + fmt(mult, 4) + ', angle ' + fmt(Math.atan(slope) * 180 / Math.PI, 1) + ' deg',
        '',
        'Roof area: ' + fmt(roofArea, 0) + ' sq ft',
        'Squares: ' + fmt(squares, 1) + ' (with ' + fmt(waste, 0) + '% waste: ' + fmt(squaresBuy, 1) + ')',
        '',
        'Material (' + key + '):',
        '  Shingle bundles:  ' + bundles + ' (' + fmt(t.bundles, 0) + ' per square)',
        '  Underlayment:     ' + underlay + ' roll' + (underlay === 1 ? '' : 's') + ' of 400 sq ft',
        '  Roofing nails:    ' + nails.toLocaleString('en-US') + ' pieces (about ' + Math.ceil(nails / 1400) + ' boxes of 5 lb)',
        '  Ridge caps:       ' + ridge + ' linear ft (about ' + Math.max(1, Math.ceil(ridge / 25)) + ' bundle(s))',
        '  Starter strip:    ' + fmt(footL * 2 + footW * 2, 0) + ' linear ft of eaves and rakes',
        '',
        'Shingle cost: ' + usd(squaresBuy * price) + ' at ' + usd(price, 0) + ' per square (labour and tear-off excluded)',
        '',
        'Working notes:',
        '  - One square = 100 sq ft of finished roof; order whole squares and keep two spare bundles.',
        '  - Steep roofs above 8/12 need roof jacks and staging; add 15-20% labour.',
        '  - Plan a dumpster for one layer of tear-off: roughly ' + fmt(squares * 1.1, 0) + ' cubic yards of debris.',
        '  - Ice-and-water shield is worth adding along the eaves in snow country (first 3 ft).',
      ].join('\n');
    },
  });

  const RUG_ROOMS = ['living', 'dining', 'bedroom', 'entry', 'office'];

  add({
    id: 'rug-size-calculator',
    name: 'Rug Size Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Fit a standard rug size to a room and furniture layout with clearance checks.',
    fields: [
      { k: 'len', l: 'Room length (ft)', t: 'number', v: '16' },
      { k: 'wid', l: 'Room width (ft)', t: 'number', v: '12' },
      { k: 'room', l: 'Room type', t: 'select', v: 'living', o: ['living', 'dining', 'bedroom', 'entry', 'office'], opts: ['living', 'dining', 'bedroom', 'entry', 'office'] },
      { k: 'layout', l: 'Furniture layout', t: 'select', v: 'front-legs', o: ['all-legs', 'front-legs', 'floating'], opts: ['all-legs', 'front-legs', 'floating'] },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      if (!(L > 0) || !(W > 0)) return 'Enter the room length and width in feet, for example 16 x 12.';
      const long = Math.max(L, W);
      const short = Math.min(L, W);
      const layout = v.layout || 'front-legs';
      const roomType = RUG_ROOMS.indexOf(v.room) >= 0 ? v.room : 'living';
      const clearance = layout === 'all-legs' ? 1 : layout === 'front-legs' ? 2 : 2.5;
      const idealLong = Math.max(3, long - 2 * clearance);
      const idealShort = Math.max(2, short - 2 * clearance);
      const STD = [[5, 8], [6, 9], [8, 10], [9, 12], [10, 14], [12, 15], [2.5, 8], [2.5, 10], [3, 5]];
      const fits = STD.filter((s) => s[1] <= idealLong + 0.25 && s[0] <= idealShort + 0.25).sort((a, b) => b[0] * b[1] - a[0] * a[1]);
      const best = fits[0] || [4, 6];
      const rows = fits.slice(0, 4).map((s) => {
        const area = s[0] * s[1];
        return [fmt(s[0], 1) + " x " + fmt(s[1], 1) + " ft", fmt(area, 0) + ' sq ft', fmt(area / (long * short) * 100, 0) + '% of floor'];
      });
      const notes = {
        living: 'Front legs on the rug, back legs off, is the safest living-room rule; a 9x12 usually anchors a full seating group.',
        dining: 'Add 24 in of rug beyond every table edge so chairs stay on the rug when pushed back.',
        bedroom: 'A rug that runs 2 ft past each side of the bed makes getting out of bed comfortable; a runner at the foot is a cheaper option.',
        entry: 'Leave 12-18 in of bare floor at the door so the rug does not catch the swing.',
        office: 'The chair should roll entirely on the rug; add a hard mat under a rolling chair on carpet.',
      };
      return [
        'RUG SIZING',
        'Room: ' + fmt(long, 1) + ' x ' + fmt(short, 1) + ' ft (' + fmt(L * W, 0) + ' sq ft), ' + roomType + ' room',
        'Layout: ' + layout + ' -> aim for ' + fmt(clearance, 1) + ' ft of bare floor on each side',
        'Ideal coverage: up to ' + fmt(idealShort, 1) + ' x ' + fmt(idealLong, 1) + ' ft',
        '',
        'Standard sizes that fit:',
        rows.length ? table(['Size', 'Area', 'Coverage'], rows, [14, 10, 11]) : '  No standard size fits with that clearance; use a custom or 4 x 6 ft rug.',
        '',
        'Best standard fit: ' + fmt(best[0], 1) + ' x ' + fmt(best[1], 1) + ' ft' + (best[1] < idealLong - 1 ? ' (a custom ' + fmt(idealShort, 0) + ' x ' + fmt(idealLong, 0) + ' ft rug would fill the target)' : ''),
        '',
        'Layout advice:',
        '  - ' + notes[roomType],
        '  - Rug pile under 0.5 in lets doors clear; measure the door swing before buying a thick wool rug.',
        '  - Always use a pad: it doubles rug life and stops slipping on hard floors.',
        '  - A rug that covers ' + fmt(best[0] * best[1] / (long * short) * 100, 0) + '% of the floor usually reads as intentional; below 40% it looks like a bath mat in a big room.',
      ].join('\n');
    },
  });

  add({
    id: 'siding-calculator',
    name: 'Siding Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Wall area less openings, squares, courses, trim and cost for lap or panel siding.',
    fields: [
      { k: 'len', l: 'Wall length (ft)', t: 'number', v: '40' },
      { k: 'hgt', l: 'Wall height (ft)', t: 'number', v: '9' },
      { k: 'open', l: 'Openings to deduct (sq ft)', t: 'number', v: '60' },
      { k: 'exposure', l: 'Exposure per course (in)', t: 'number', v: '7' },
      { k: 'waste', l: 'Waste (%)', t: 'number', v: '10' },
      { k: 'price', l: 'Price per square ($)', t: 'number', v: '185' },
    ],
    run(v) {
      const L = num(v.len);
      const H = num(v.hgt);
      if (!(L > 0) || !(H > 0)) return 'Enter the wall length and height in feet, for example 40 x 9.';
      const open = Math.max(0, num(v.open, 0));
      const exposure = num(v.exposure, 7);
      if (!(exposure > 0)) return 'Enter the exposure per course in inches; 7 in suits a 8 in lap board with 1 in overlap.';
      const waste = clamp(num(v.waste, 10), 0, 30);
      const gross = L * H;
      const net = Math.max(0, gross - open);
      const squares = net / 100;
      const buy = squares * (1 + waste / 100);
      const courses = Math.ceil(H * 12 / exposure);
      const linear = courses * L;
      const price = num(v.price, 0);
      return [
        'SIDING TAKEOFF',
        'Wall: ' + fmt(L, 1) + ' x ' + fmt(H, 1) + ' ft = ' + fmt(gross, 0) + ' sq ft',
        'Minus openings: ' + fmt(open, 0) + ' sq ft -> ' + fmt(net, 0) + ' sq ft net',
        '',
        'Squares: ' + fmt(squares, 2) + '  (order ' + fmt(buy, 1) + ' squares with ' + fmt(waste, 0) + '% waste)',
        'Courses at ' + fmt(exposure, 1) + ' in exposure: ' + courses,
        'Linear feet of siding: ' + fmt(linear, 0) + ' ft',
        'Cost: ' + usd(buy * price) + ' at ' + usd(price, 0) + ' per square',
        '',
        'Trim and accessories:',
        '  Outside corners: ' + (Math.ceil(L / 20) + 1) + ' posts (10 ft lengths)',
        '  Starter strip: ' + fmt(L, 0) + ' ft',
        '  J-channel around openings: ' + fmt(Math.ceil(Math.sqrt(Math.max(open, 1)) * 4) + 20, 0) + ' ft',
        '  House wrap: ' + Math.ceil(net / 1000) + ' roll(s) of 1000 sq ft',
        '  Nails: ' + Math.ceil(net / 32) + ' lb of 1-1/2 in galvanised roofing nails',
        '',
        'A square covers 100 sq ft of wall. Order whole squares and keep one spare for future repairs; vinyl needs nailing loose in the centre of the slot so it can move with temperature.',
      ].join('\n');
    },
  });

  add({
    id: 'slope-and-grade-calculator',
    name: 'Slope and Grade Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Grade percent, angle, ratio and fall for drainage, ramps and driveways.',
    fields: [
      { k: 'rise', l: 'Vertical rise (in)', t: 'number', v: '6' },
      { k: 'run', l: 'Horizontal run (ft)', t: 'number', v: '25' },
      { k: 'use', l: 'Application', t: 'select', v: 'drainage', o: ['drainage', 'ramp', 'driveway', 'patio', 'walkway'], opts: ['drainage', 'ramp', 'driveway', 'patio', 'walkway'] },
    ],
    run(v) {
      const riseIn = num(v.rise);
      const runFt = num(v.run);
      if (!(runFt > 0)) return 'Enter the horizontal run in feet, for example 25.';
      const riseFt = riseIn / 12;
      const grade = riseFt / runFt * 100;
      const ang = Math.atan(riseFt / runFt) * 180 / Math.PI;
      const ratio = '1:' + fmt(Math.abs(runFt / (riseFt || 1e-9)), 1);
      const use = v.use || 'drainage';
      const limits = {
        drainage: { max: 2, min: 1, text: 'Sewer and site drainage: 1% minimum, 2% ideal, above 15% needs a drop structure.' },
        ramp: { max: 8.33, min: 5, text: 'ADA ramp: 8.33% (1:12) maximum, 5% preferred; landings every 30 ft of run.' },
        driveway: { max: 15, min: 1, text: 'Driveways: keep under 15% and flatten to 6% at the apron so cars do not scrape.' },
        patio: { max: 2, min: 1, text: 'Patios: 1-2% away from the house, never toward it.' },
        walkway: { max: 12, min: 1, text: 'Walks: 1-2% cross slope, steps above 12%.' },
      };
      const lim = limits[use] || limits.drainage;
      const status = grade > lim.max ? 'too steep for ' + use : grade < lim.min ? 'too flat for ' + use : 'within the usual range for ' + use;
      const fallPer10 = riseFt / runFt * 10 * 12;
      return [
        'SLOPE AND GRADE',
        'Rise ' + fmt(riseIn, 2) + ' in over a ' + fmt(runFt, 1) + ' ft run',
        '',
        'Grade:   ' + fmt(grade, 2) + ' %',
        'Angle:   ' + fmt(ang, 2) + ' degrees',
        'Ratio:   ' + ratio + ' (rise:run)',
        'Fall:    ' + fmt(fallPer10, 2) + ' in per 10 ft   (' + fmt(riseFt, 2) + ' ft total)',
        '',
        'Application: ' + use + ' -> ' + status,
        '  ' + lim.text,
        '',
        'Conversions:',
        '  1% grade = 1/8 in per ft = 0.57 deg',
        '  2% grade = 1/4 in per ft = 1.15 deg',
        '  8.33% grade = 1 in per ft = 4.76 deg',
        '',
        'Measure a long run in short steps and add the rise: a single string line over 25 ft sags enough to hide 1/4 in of error. Set drainage pipe with a laser or a level held on a straight edge, not by eye.',
      ].join('\n');
    },
  });

  add({
    id: 'sod-calculator',
    name: 'Sod Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Sod rolls, pallets, soil prep and cost for a lawn area.',
    fields: [
      { k: 'len', l: 'Lawn length (ft)', t: 'number', v: '40' },
      { k: 'wid', l: 'Lawn width (ft)', t: 'number', v: '30' },
      { k: 'roll', l: 'Roll coverage (sq ft)', t: 'number', v: '10' },
      { k: 'pallet', l: 'Pallet coverage (sq ft)', t: 'number', v: '450' },
      { k: 'waste', l: 'Cut waste (%)', t: 'number', v: '5' },
      { k: 'price', l: 'Price per sq ft ($)', t: 'number', v: '0.55' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      if (!(L > 0) || !(W > 0)) return 'Enter the lawn length and width in feet, for example 40 x 30.';
      const roll = num(v.roll, 10) > 0 ? num(v.roll, 10) : 10;
      const pallet = num(v.pallet, 450) > 0 ? num(v.pallet, 450) : 450;
      const waste = clamp(num(v.waste, 5), 0, 25);
      const area = L * W;
      const buy = area * (1 + waste / 100);
      const rolls = Math.ceil(buy / roll);
      const pallets = Math.ceil(buy / pallet);
      const price = num(v.price, 0);
      const soilYd = area * 1 / 12 / 27;
      const starterFert = area / 1000 * 4;
      return [
        'SOD ORDER',
        'Lawn: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft = ' + fmt(area, 0) + ' sq ft',
        'With ' + fmt(waste, 0) + '% cuts: ' + fmt(buy, 0) + ' sq ft',
        '',
        'Rolls (' + fmt(roll, 0) + ' sq ft): ' + rolls,
        'Pallets (' + fmt(pallet, 0) + ' sq ft): ' + pallets,
        'Sod cost: ' + usd(buy * price, 2) + ' at ' + usd(price, 2) + '/sq ft',
        '',
        'Prep materials:',
        '  Topsoil to raise grade 1 in: ' + fmt(soilYd, 1) + ' cu yd',
        '  Starter fertiliser: ' + fmt(starterFert, 1) + ' lb',
        '  Water: about ' + fmt(area * 0.15, 0) + ' gallons per day for the first two weeks (roughly 0.25 in of water daily)',
        '',
        'Install order:',
        '  1. Kill and remove the old turf, till 4-6 in, rake to a firm, level seedbed.',
        '  2. Keep a 1 in gap below walks and 2 in below siding.',
        '  3. Lay the first roll along a straight edge, butt seams tight, stagger joints like brickwork.',
        '  4. Roll with a half-full water roller, water to 1 in depth immediately, then twice daily for 10 days.',
        '',
        'Sod laid in summer heat needs to be down within 24 hours of delivery; plan the pallets to arrive after prep is finished.',
      ].join('\n');
    },
  });

  add({
    id: 'speeds-and-feeds-calculator',
    name: 'Speeds and Feeds Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Spindle RPM, chip load and feed rate for a cutter, material and operation.',
    fields: [
      { k: 'dia', l: 'Cutter diameter (in)', t: 'number', v: '0.25' },
      { k: 'mat', l: 'Workpiece material', t: 'select', v: 'aluminum', o: ['aluminum', 'brass', 'mildsteel', 'stainless', 'castiron', 'hardwood', 'softwood', 'acrylic', 'mdf'], opts: ['aluminum', 'brass', 'mildsteel', 'stainless', 'castiron', 'hardwood', 'softwood', 'acrylic', 'mdf'] },
      { k: 'op', l: 'Operation', t: 'select', v: 'slotting', o: ['slotting', 'side', 'facing', 'drilling'], opts: ['slotting', 'side', 'facing', 'drilling'] },
      { k: 'flutes', l: 'Flutes', t: 'number', v: '2' },
      { k: 'rigid', l: 'Machine rigidity', t: 'select', v: 'hobby', o: ['hobby', 'benchtop', 'industrial'], opts: ['hobby', 'benchtop', 'industrial'] },
    ],
    run(v) {
      const dia = num(v.dia);
      if (!(dia > 0)) return 'Enter the cutter diameter in inches, for example 0.25 for a 1/4 in end mill.';
      const MAT = {
        aluminum: { sfm: 400, chip: 0.0025, label: 'aluminium' },
        brass: { sfm: 300, chip: 0.0020, label: 'brass' },
        mildsteel: { sfm: 100, chip: 0.0015, label: 'mild steel' },
        stainless: { sfm: 60, chip: 0.0010, label: 'stainless steel' },
        castiron: { sfm: 80, chip: 0.0015, label: 'cast iron' },
        hardwood: { sfm: 600, chip: 0.0060, label: 'hardwood' },
        softwood: { sfm: 900, chip: 0.0080, label: 'softwood' },
        acrylic: { sfm: 800, chip: 0.0040, label: 'acrylic' },
        mdf: { sfm: 1000, chip: 0.0080, label: 'MDF' },
      };
      if (!MAT[v.mat]) return 'Choose a workpiece material from the list.';
      const m = MAT[v.mat];
      const op = ['slotting', 'side', 'facing', 'drilling'].indexOf(v.op) >= 0 ? v.op : 'slotting';
      const opFactor = op === 'slotting' ? 0.6 : op === 'side' ? 1 : op === 'facing' ? 1.3 : 0.5;
      const rig = v.rigid === 'industrial' ? 1.15 : v.rigid === 'benchtop' ? 0.85 : 0.65;
      const flutes = clamp(Math.round(num(v.flutes, 2)), 1, 6);
      const rpmRaw = m.sfm * 3.82 / dia;
      const rpmMax = v.mat === 'hardwood' || v.mat === 'softwood' || v.mat === 'mdf' ? 24000 : v.mat === 'acrylic' ? 18000 : 12000;
      const rpm = clamp(Math.round(rpmRaw * rig / 50) * 50, 200, rpmMax);
      const chip = m.chip * opFactor;
      const feed = rpm * flutes * chip;
      const plunge = Math.max(10, Math.round(feed * 0.3 / 5) * 5);
      const doc = op === 'slotting' ? 'full width, 1 x D depth per pass' : op === 'side' ? '0.5 x D radial, 1 x D axial' : '0.7 x D stepover, 0.1 in depth';
      return [
        'SPEEDS AND FEEDS',
        'Cutter: ' + fmt(dia, 3) + ' in, ' + flutes + ' flute(s), ' + m.label + ', ' + op + ' on a ' + (v.rigid || 'hobby') + ' machine',
        '',
        'Surface speed: ' + fmt(m.sfm, 0) + ' SFM (' + fmt(m.sfm * 0.3048, 0) + ' m/min)',
        'Spindle speed: ' + rpm.toLocaleString('en-US') + ' RPM' + (rpmRaw * rig > rpmMax ? '  (capped for this material)' : ''),
        'Chip load:     ' + fmt(chip, 4) + ' in/tooth',
        'Feed rate:     ' + fmt(feed, 1) + ' in/min  (' + fmt(feed * 25.4, 0) + ' mm/min)',
        'Plunge rate:   ' + fmt(plunge, 0) + ' in/min',
        '',
        'Depth of cut: ' + doc,
        '',
        'Starting point: run the first pass at 75% of these numbers and listen. Chatter means slow the feed or reduce depth; burning or a poor finish means speed up the feed or slow the spindle.',
        '',
        'RPM = SFM x 3.82 / diameter, feed = RPM x flutes x chip load. Machines that lose torque below 8,000 RPM (trim routers, small spindles) should take lighter radial cuts rather than slowing the spindle further.',
      ].join('\n');
    },
  });

  add({
    id: 'square-footage-calculator',
    name: 'Square Footage Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Area in sq ft, sq m and sq yd for rectangles, circles, triangles and trapezoids.',
    fields: [
      { k: 'shape', l: 'Shape', t: 'select', v: 'rectangle', o: ['rectangle', 'circle', 'triangle', 'trapezoid'], opts: ['rectangle', 'circle', 'triangle', 'trapezoid'] },
      { k: 'a', l: 'Length / diameter / base (ft)', t: 'number', v: '14' },
      { k: 'b', l: 'Width / height (ft)', t: 'number', v: '11' },
      { k: 'c', l: 'Top width, trapezoid only (ft)', t: 'number', v: '8' },
      { k: 'price', l: 'Price per sq ft ($)', t: 'number', v: '0' },
    ],
    run(v) {
      const a = num(v.a);
      const b = num(v.b);
      const c = num(v.c);
      const shape = v.shape || 'rectangle';
      if (!(a > 0)) return 'Enter the first dimension in feet (length, diameter or base), for example 14.';
      let area = 0;
      let perim = 0;
      let formula = '';
      let dims = '';
      if (shape === 'circle') {
        area = Math.PI * a * a / 4;
        perim = Math.PI * a;
        formula = 'pi/4 x diameter^2';
        dims = 'diameter ' + fmt(a, 2) + ' ft';
      } else if (shape === 'triangle') {
        if (!(b > 0)) return 'Enter the triangle height in feet.';
        area = a * b / 2;
        formula = 'base x height / 2';
        dims = 'base ' + fmt(a, 2) + ' ft, height ' + fmt(b, 2) + ' ft';
      } else if (shape === 'trapezoid') {
        if (!(b > 0) || !(c > 0)) return 'Enter both parallel sides and the height for a trapezoid.';
        area = (a + c) / 2 * b;
        formula = '(side1 + side2) / 2 x height';
        dims = 'parallel sides ' + fmt(a, 2) + ' and ' + fmt(c, 2) + ' ft, height ' + fmt(b, 2) + ' ft';
      } else {
        if (!(b > 0)) return 'Enter the rectangle width in feet.';
        area = a * b;
        perim = 2 * (a + b);
        formula = 'length x width';
        dims = fmt(a, 2) + ' x ' + fmt(b, 2) + ' ft';
      }
      const price = num(v.price, 0);
      return [
        'AREA RESULT',
        'Shape: ' + shape + '  (' + dims + ')',
        'Formula: ' + formula,
        '',
        'Area: ' + fmt(area, 2) + ' sq ft',
        '      ' + fmt(area / 9, 2) + ' sq yd',
        '      ' + fmt(area * 0.09290304, 2) + ' sq m',
        '      ' + fmt(area * 144, 0) + ' sq in',
        '      ' + fmt(area / 43560, 4) + ' acres',
        perim > 0 ? 'Perimeter: ' + fmt(perim, 2) + ' ft' : 'Perimeter: needs side lengths; measure around the edge for trim',
        price > 0 ? 'Cost at ' + usd(price, 2) + '/sq ft: ' + usd(area * price) : 'Enter a price per sq ft for a material cost.',
        '',
        'For an L-shaped room, split it into two rectangles, compute each area and add them. Add 5-10% for cuts when ordering flooring or tile.',
      ].join('\n');
    },
  });

  add({
    id: 'squareness-checker',
    name: 'Squareness Checker (3-4-5 Rule) 📐',
    group: 'Construction And DIY Calculators',
    desc: 'Check a corner against the 3-4-5 rule using width, height and measured diagonal.',
    fields: [
      { k: 'w', l: 'Side A (in)', t: 'number', v: '36' },
      { k: 'h', l: 'Side B (in)', t: 'number', v: '48' },
      { k: 'diag', l: 'Measured diagonal (in)', t: 'number', v: '60' },
      { k: 'span', l: 'Longest run you care about (ft)', t: 'number', v: '10' },
    ],
    run(v) {
      const w = num(v.w);
      const h = num(v.h);
      const d = num(v.diag);
      if (!(w > 0) || !(h > 0)) return 'Enter the two sides of the corner in inches, for example 36 and 48.';
      const expected = Math.sqrt(w * w + h * h);
      if (!(d > 0)) {
        return [
          'SQUARENESS CHECK',
          'Sides ' + fmt(w, 2) + ' x ' + fmt(h, 2) + ' in',
          'Required diagonal: ' + fmt(expected, 3) + ' in (' + ftin(expected) + ')',
          '',
          'Measure corner to corner and enter that reading to see the error.',
        ].join('\n');
      }
      const diff = d - expected;
      const angle = Math.acos(clamp((w * w + h * h - d * d) / (2 * w * h), -1, 1)) * 180 / Math.PI;
      const errRatio = Math.abs(diff) / expected;
      const span = num(v.span, 10);
      const drift = errRatio * span * 12;
      const verdict = Math.abs(diff) <= 0.1875 ? 'square (within 3/16 in)' : Math.abs(diff) <= 0.5 ? 'close, fine for framing but not for cabinets' : 'out of square, adjust the layout';
      const scale = w >= h ? '3-4-5 x ' + fmt(w / 3, 2) : '3-4-5 x ' + fmt(h / 4, 2);
      return [
        'SQUARENESS CHECK',
        'Sides ' + fmt(w, 2) + ' x ' + fmt(h, 2) + ' in, measured diagonal ' + fmt(d, 3) + ' in',
        'Expected diagonal: ' + fmt(expected, 3) + ' in (' + ftin(expected) + ')',
        '',
        'Difference: ' + (diff >= 0 ? '+' : '') + fmt(diff, 3) + ' in',
        'Corner angle: ' + fmt(angle, 2) + ' degrees (90 is square)',
        'Drift over a ' + fmt(span, 1) + ' ft layout: ' + fmt(drift, 2) + ' in',
        'Verdict: ' + verdict,
        '',
        'Using the 3-4-5 method at this size (' + scale + '): mark ' + fmt(w / 12, 2) + ' ft on one leg and ' + fmt(h / 12, 2) + ' ft on the other, then adjust until the diagonal reads ' + fmt(expected, 2) + ' in.',
        '',
        'Tips: measure from the same edge, keep the tape tight, and check both diagonals of a rectangle - equal diagonals mean true square corners. For a 10 ft wall a 1/4 in diagonal error throws the far end off by about ' + fmt(0.25 / expected * span * 12, 2) + ' in.',
      ].join('\n');
    },
  });

  add({
    id: 'stair-calculator',
    name: 'Stair Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Riser and tread count, total run, stringer length, angle and code checks.',
    fields: [
      { k: 'rise', l: 'Total rise, floor to floor (in)', t: 'number', v: '108' },
      { k: 'target', l: 'Preferred riser height (in)', t: 'number', v: '7.5' },
      { k: 'tread', l: 'Tread depth (in)', t: 'number', v: '10.5' },
      { k: 'width', l: 'Stair width (in)', t: 'number', v: '36' },
      { k: 'head', l: 'Available headroom (in)', t: 'number', v: '96' },
    ],
    run(v) {
      const total = num(v.rise);
      const tread = num(v.tread, 10.5);
      if (!(total > 0)) return 'Enter the total floor-to-floor rise in inches, for example 108 for a 9 ft ceiling.';
      if (!(tread >= 9)) return 'Enter a tread depth of at least 9 in; 10-11 in is comfortable.';
      const target = clamp(num(v.target, 7.5), 4, 7.75);
      let risers = Math.max(3, Math.round(total / target));
      let riser = total / risers;
      while (riser > 7.75 && risers < 25) { risers += 1; riser = total / risers; }
      const treads = risers - 1;
      const run = treads * tread;
      const stringer = Math.sqrt(run * run + total * total);
      const angle = Math.atan(total / run) * 180 / Math.PI;
      const comfort = 2 * riser + tread;
      const width = num(v.width, 36);
      const head = num(v.head, 96);
      const headroomOK = head > 80;
      return [
        'STAIR LAYOUT',
        'Total rise: ' + fmt(total, 2) + ' in (' + fmt(total / 12, 2) + ' ft)',
        '',
        'Risers: ' + risers + ' at ' + fmt(riser, 3) + ' in each',
        'Treads: ' + treads + ' at ' + fmt(tread, 2) + ' in deep',
        'Total run: ' + fmt(run, 1) + ' in (' + ftin(run) + ')',
        'Stringer length: ' + fmt(stringer, 1) + ' in (' + fmt(stringer / 12, 2) + ' ft) per side',
        'Stair angle: ' + fmt(angle, 1) + ' degrees',
        '',
        'Comfort check: 2R + T = ' + fmt(comfort, 2) + ' in (ideal 24-25 in) -> ' + (comfort >= 24 && comfort <= 25.5 ? 'comfortable' : comfort < 24 ? 'steep - add tread depth or lower the riser' : 'gentle - the tread is deep relative to the riser, still easy to climb'),
        'Width ' + fmt(width, 0) + ' in: ' + (width >= 36 ? 'meets the usual 36 in minimum' : 'below the 36 in minimum for a main stair'),
        'Headroom ' + fmt(head, 0) + ' in: ' + (headroomOK ? 'OK, 80 in minimum under the nosing line' : 'too low, needs at least 80 in'),
        '',
        'Build notes:',
        '  - Riser height must be identical everywhere; a 3/8 in variation is a trip hazard. Set the first riser after the finished floor thickness.',
        '  - Nosing overhang 3/4-1-1/4 in, and the nosing line must clear the tread below by the tread depth.',
        '  - Cut stringers from 2x12 stock: check that ' + fmt(stringer, 1) + ' in plus the notch depth stays under the board.',
        '  - Landing or floor thickness changes the top riser; frame the opening to ' + fmt(treads * tread + 6, 0) + ' in plus the nosing.',
      ].join('\n');
    },
  });

  add({
    id: 'steel-weight-calculator',
    name: 'Steel Weight Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Weight per foot and per piece for round, square, flat, tube, angle and plate stock.',
    fields: [
      { k: 'shape', l: 'Shape', t: 'select', v: 'flat', o: ['round', 'square', 'flat', 'tube', 'angle', 'plate'], opts: ['round', 'square', 'flat', 'tube', 'angle', 'plate'] },
      { k: 'a', l: 'Dimension A (in)', t: 'number', v: '2' },
      { k: 'b', l: 'Dimension B (in)', t: 'number', v: '0.25' },
      { k: 'len', l: 'Length (ft)', t: 'number', v: '20' },
      { k: 'qty', l: 'Pieces', t: 'number', v: '1' },
      { k: 'mat', l: 'Material', t: 'select', v: 'steel', o: ['steel', 'stainless', 'aluminum', 'brass', 'copper'], opts: ['steel', 'stainless', 'aluminum', 'brass', 'copper'] },
    ],
    run(v) {
      const a = num(v.a);
      const b = num(v.b);
      if (!(a > 0)) return 'Enter the primary dimension in inches, for example 2 for a 2 in wide flat bar.';
      const MAT = { steel: [0.2836, 'carbon steel'], stainless: [0.289, 'stainless steel'], aluminum: [0.098, 'aluminium'], brass: [0.306, 'brass'], copper: [0.323, 'copper'] };
      const mk = Object.prototype.hasOwnProperty.call(MAT, v.mat) ? v.mat : 'steel';
      const dens = MAT[mk][0];
      const shape = ['round', 'square', 'flat', 'tube', 'angle', 'plate'].indexOf(v.shape) >= 0 ? v.shape : 'flat';
      const len = num(v.len, 20);
      const qty = Math.max(1, Math.round(num(v.qty, 1)));
      if (!(len > 0)) return 'Enter the length of one piece in feet, for example 20.';
      let area = 0;
      let note = '';
      if (shape === 'round') {
        area = Math.PI / 4 * a * a;
        note = 'solid round bar, diameter ' + fmt(a, 3) + ' in';
      } else if (shape === 'square') {
        area = a * a;
        note = 'solid square bar, ' + fmt(a, 3) + ' in';
      } else if (shape === 'tube') {
        if (!(b > 0) || b * 2 >= a) return 'For tube, enter the wall thickness as B (positive and less than half of A).';
        const id = a - 2 * b;
        area = Math.PI / 4 * (a * a - id * id);
        note = 'round tube, OD ' + fmt(a, 3) + ' in, wall ' + fmt(b, 3) + ' in, ID ' + fmt(id, 3) + ' in';
      } else if (shape === 'angle') {
        if (!(b > 0)) return 'For angle, enter the leg thickness as B, for example 0.25.';
        area = b * (a + a - b);
        note = 'equal angle ' + fmt(a, 3) + ' x ' + fmt(a, 3) + ' x ' + fmt(b, 3) + ' in';
      } else {
        if (!(b > 0)) return 'Enter the thickness (plate) or width (flat) as B, for example 0.25.';
        area = a * b;
        note = (shape === 'plate' ? 'plate ' : 'flat bar ') + fmt(a, 3) + ' x ' + fmt(b, 3) + ' in';
      }
      const perFt = area * 12 * dens;
      const piece = perFt * len;
      const total = piece * qty;
      const kgm = perFt * 1.48816;
      return [
        'STEEL WEIGHT',
        note + ', ' + MAT[mk][1] + ' (' + fmt(dens, 4) + ' lb/cu in)',
        'Length ' + fmt(len, 2) + ' ft, ' + qty + ' piece(s)',
        '',
        'Cross-section: ' + fmt(area, 4) + ' sq in',
        'Weight per foot: ' + fmt(perFt, 3) + ' lb/ft  (' + fmt(kgm, 2) + ' kg/m)',
        'Weight per piece: ' + fmt(piece, 2) + ' lb  (' + fmt(piece * 0.453592, 2) + ' kg)',
        'Total weight: ' + fmt(total, 1) + ' lb  (' + fmt(total / 2000, 3) + ' tons)',
        '',
        'Common reference: 1 in x 1 in x 1 ft of carbon steel = ' + fmt(12 * 0.2836, 3) + ' lb; 1 sq ft of 1/4 in plate = ' + fmt(0.25 * 144 * 0.2836, 1) + ' lb.',
        'Add 3-5% for mill tolerance, and remember that lifting gear is rated for the load, not the nominal weight.',
      ].join('\n');
    },
  });

  add({
    id: 'stud-wall-framing-calculator',
    name: 'Stud Wall Framing Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Stud count, plate lengths, openings and sheathing for a framed wall.',
    fields: [
      { k: 'len', l: 'Wall length (ft)', t: 'number', v: '16' },
      { k: 'hgt', l: 'Wall height (ft)', t: 'number', v: '8' },
      { k: 'spacing', l: 'Stud spacing (in OC)', t: 'number', v: '16' },
      { k: 'openings', l: 'Openings (doors/windows)', t: 'number', v: '1' },
      { k: 'size', l: 'Lumber', t: 'select', v: '2x4', o: ['2x4', '2x6'], opts: ['2x4', '2x6'] },
      { k: 'waste', l: 'Waste (%)', t: 'number', v: '10' },
    ],
    run(v) {
      const L = num(v.len);
      const H = num(v.hgt, 8);
      const sp = num(v.spacing, 16);
      if (!(L > 0)) return 'Enter the wall length in feet, for example 16.';
      if (!(sp > 0)) return 'Enter the stud spacing in inches, typically 16 or 24.';
      const openings = clamp(Math.round(num(v.openings, 0)), 0, 12);
      const waste = clamp(num(v.waste, 10), 0, 25);
      const studs = Math.ceil(L * 12 / sp) + 1 + openings * 2 + 2;
      const plateFt = L * 3;
      const studFt = studs * H;
      const totalFt = (plateFt + studFt) * (1 + waste / 100);
      const sticks = Math.ceil(totalFt / 8);
      const sheathing = Math.ceil(L * H / 32);
      const size = v.size === '2x6' ? '2x6' : '2x4';
      const weight = size === '2x6' ? 2.0 : 1.28;
      return [
        'WALL FRAMING',
        'Wall: ' + fmt(L, 1) + ' x ' + fmt(H, 1) + ' ft, ' + fmt(sp, 0) + ' in on centre, ' + size,
        'Openings: ' + openings,
        '',
        'Studs: ' + studs + ' (layout + both ends + 2 per opening + 2 spares)',
        'Stud length: ' + fmt(H * 12 - 4.5, 1) + ' in (height minus three plate thicknesses)',
        'Plates: ' + fmt(plateFt, 0) + ' ft of ' + size + ' (single bottom, double top)',
        '',
        'Total lumber: ' + fmt(totalFt, 0) + ' ft with ' + fmt(waste, 0) + '% waste',
        '8 ft studs to buy: ' + sticks + '  (about ' + fmt(sticks * weight, 0) + ' lb)',
        'Sheathing (4x8 sheets): ' + sheathing,
        'Nails: about ' + Math.ceil(L * 4) + ' 16d for studs + ' + Math.ceil(L * 3) + ' 8d for sheathing',
        '',
        'Layout tips:',
        '  - Mark studs from one end so sheet edges land on centres: ' + Array.from({ length: Math.min(5, Math.ceil(L * 12 / sp)) }, (_, i) => fmt(i * sp, 0)).join(', ') + ' in ...',
        '  - Frame openings with a header sized by span and a jack stud each side; cripples above and below.',
        '  - A 24 in spacing needs thicker sheathing or a braced wall panel design; 16 in is the safe default.',
        '  - Keep studs 1/2 in short on a slab so the drywall does not bridge to a wet floor.',
      ].join('\n');
    },
  });

  add({
    id: 'tap-drill-size-chart',
    name: 'Tap Drill Size Chart',
    group: 'Construction And DIY Calculators',
    desc: 'Tap drill diameter, nearest bit and thread engagement for common threads.',
    fields: [
      { k: 'thread', l: 'Thread', t: 'select', v: 'M6x1.0', o: OPT.tap_drill_size_chart__thread, opts: OPT.tap_drill_size_chart__thread },
      { k: 'material', l: 'Material', t: 'select', v: 'steel', o: OPT.tap_drill_size_chart__material, opts: OPT.tap_drill_size_chart__material },
    ],
    run(v) {
      const TH = {
        'M3x0.5': { d: 3, pitch: 0.5, metric: true },
        'M4x0.7': { d: 4, pitch: 0.7, metric: true },
        'M5x0.8': { d: 5, pitch: 0.8, metric: true },
        'M6x1.0': { d: 6, pitch: 1.0, metric: true },
        'M8x1.25': { d: 8, pitch: 1.25, metric: true },
        'M10x1.5': { d: 10, pitch: 1.5, metric: true },
        'M12x1.75': { d: 12, pitch: 1.75, metric: true },
        '8-32': { d: 0.164, tpi: 32 },
        '10-24': { d: 0.190, tpi: 24 },
        '1/4-20': { d: 0.250, tpi: 20 },
        '5/16-18': { d: 0.3125, tpi: 18 },
        '3/8-16': { d: 0.375, tpi: 16 },
        '1/2-13': { d: 0.5, tpi: 13 },
      };
      const key = Object.prototype.hasOwnProperty.call(TH, v.thread) ? v.thread : 'M6x1.0';
      const t = TH[key];
      const metric = !!t.metric;
      const majorMM = metric ? t.d : t.d * 25.4;
      const drillMM = metric ? t.d - t.pitch : t.d * 25.4 - 25.4 / t.tpi;
      const mat = v.material || 'steel';
      const adj = mat === 'stainless' ? -0.1 : mat === 'aluminum' ? 0.1 : mat === 'castiron' ? -0.05 : 0;
      const recommended = drillMM + adj;
      const frac = Math.round(recommended / 25.4 * 64) / 64;
      const fracLabel = (() => {
        const den = 64;
        let nume = Math.round(recommended / 25.4 * den);
        let d = den;
        while (nume % 2 === 0 && d > 1) { nume /= 2; d /= 2; }
        return nume + '/' + d;
      })();
      const chart = [
        ['M3x0.5', '2.50 mm', '#40 (2.49)'],
        ['M4x0.7', '3.30 mm', '#30 (3.26)'],
        ['M5x0.8', '4.20 mm', '#19 (4.22)'],
        ['M6x1.0', '5.00 mm', '#7 (5.11)'],
        ['M8x1.25', '6.75 mm', '17/64 (6.75)'],
        ['M10x1.5', '8.50 mm', 'Q (8.61)'],
        ['M12x1.75', '10.25 mm', '13/32 (10.32)'],
        ['1/4-20', '5.10 mm', '#7 (5.11)'],
        ['5/16-18', '6.53 mm', 'F (6.53)'],
        ['3/8-16', '8.03 mm', '5/16 (7.94)'],
        ['1/2-13', '10.72 mm', '27/64 (10.72)'],
      ];
      return [
        'TAP DRILL SIZE',
        'Thread: ' + key + '   Material: ' + mat,
        '',
        'Major diameter: ' + fmt(majorMM, 3) + ' mm (' + fmt(majorMM / 25.4, 4) + ' in)',
        metric ? 'Pitch: ' + fmt(t.pitch, 2) + ' mm' : 'Threads per inch: ' + fmt(t.tpi, 0),
        '',
        'Tap drill (75% thread): ' + fmt(recommended, 2) + ' mm  =  ' + fmt(recommended / 25.4, 4) + ' in',
        'Nearest fractional bit: ' + fracLabel + ' in (' + fmt(frac * 25.4, 2) + ' mm)',
        'Nearest drill-like size: ' + (recommended > 6 ? 'letter' : 'number') + ' drills within 0.1 mm work fine in ductile metals.',
        '',
        'For deeper engagement use the next size smaller; for tough stainless use the next size larger to avoid breaking taps.',
        '',
        'COMMON CHART',
        table(['Thread', 'Drill (metric)', 'Inch equivalent'], chart, [10, 15, 18]),
        '',
        'Formula: metric tap drill = major diameter - pitch; inch tap drill = major diameter - 1/TPI. 75% thread engagement is the normal compromise between strength and tap breakage.',
      ].join('\n');
    },
  });

  add({
    id: 'tile-calculator',
    name: 'Tile Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Tile count, boxes, thinset and cost for a floor or wall area.',
    fields: [
      { k: 'len', l: 'Area length (ft)', t: 'number', v: '12' },
      { k: 'wid', l: 'Area width (ft)', t: 'number', v: '10' },
      { k: 'tw', l: 'Tile width (in)', t: 'number', v: '12' },
      { k: 'th', l: 'Tile height (in)', t: 'number', v: '24' },
      { k: 'waste', l: 'Waste (%)', t: 'number', v: '10' },
      { k: 'perBox', l: 'Tiles per box', t: 'number', v: '6' },
      { k: 'price', l: 'Price per sq ft ($)', t: 'number', v: '4.25' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const tw = num(v.tw);
      const th = num(v.th);
      if (!(L > 0) || !(W > 0)) return 'Enter the area length and width in feet, for example 12 x 10.';
      if (!(tw > 0) || !(th > 0)) return 'Enter the tile face dimensions in inches, for example 12 x 24.';
      const perBox = clamp(Math.round(num(v.perBox, 6)) || 6, 1, 1000);
      const waste = clamp(num(v.waste, 10), 0, 30);
      const area = L * W;
      const tileSqFt = tw * th / 144;
      const exact = area / tileSqFt;
      const count = Math.ceil(exact * (1 + waste / 100));
      const boxes = Math.ceil(count / perBox);
      const thinsetLb = area * 1.5;
      const groutLb = area * (tw + th) / (tw * th) * 0.25;
      const price = num(v.price, 0);
      return [
        'TILE TAKEOFF',
        'Area: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft = ' + fmt(area, 0) + ' sq ft',
        'Tile: ' + fmt(tw, 1) + ' x ' + fmt(th, 1) + ' in = ' + fmt(tileSqFt, 3) + ' sq ft each (' + fmt(1 / tileSqFt, 2) + ' per sq ft)',
        '',
        'Exact tile count: ' + fmt(exact, 1),
        'Order with ' + fmt(waste, 0) + '% waste: ' + count + ' tiles',
        'Boxes of ' + perBox + ': ' + boxes + ' (' + boxes * perBox + ' tiles)',
        '',
        'Materials:',
        '  Thinset: about ' + fmt(thinsetLb, 0) + ' lb (' + Math.max(1, Math.ceil(thinsetLb / 50)) + ' x 50 lb bags)',
        '  Grout: about ' + fmt(groutLb, 1) + ' lb for 1/8 in joints',
        '  Spacers: ' + Math.ceil(count * 2) + ' at 1/8 in',
        '',
        'Tile cost: ' + usd(area * price * (1 + waste / 100)) + ' at ' + usd(price, 2) + '/sq ft',
        '',
        'Notes:',
        '  - Keep 1-2 spare tiles from the same dye lot; matching later is almost impossible.',
        '  - Diagonal layouts add 15% rather than 10%, and small bathrooms with many cuts need 15%.',
        '  - Large format tile (over 15 in) needs a 1/2 in notch trowel and back-buttering.',
      ].join('\n');
    },
  });

  add({
    id: 'tile-grout-calculator',
    name: 'Tile Grout Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Grout pounds and bags from tile size, joint width, tile thickness and area.',
    fields: [
      { k: 'area', l: 'Tiled area (sq ft)', t: 'number', v: '120' },
      { k: 'tw', l: 'Tile width (in)', t: 'number', v: '12' },
      { k: 'th', l: 'Tile height (in)', t: 'number', v: '12' },
      { k: 'depth', l: 'Tile thickness (in)', t: 'number', v: '0.375' },
      { k: 'joint', l: 'Joint width (in)', t: 'number', v: '0.125' },
      { k: 'bag', l: 'Bag size (lb)', t: 'number', v: '10' },
    ],
    run(v) {
      const area = num(v.area);
      const tw = num(v.tw);
      const th = num(v.th);
      const depth = num(v.depth);
      const joint = num(v.joint);
      if (!(area > 0)) return 'Enter the tiled area in square feet, for example 120.';
      if (!(tw > 0) || !(th > 0)) return 'Enter the tile face dimensions in inches, for example 12 x 12.';
      if (!(depth > 0) || !(joint > 0)) return 'Enter the tile thickness and the joint width in inches, for example 0.375 and 0.125.';
      const bag = num(v.bag, 10) > 0 ? num(v.bag, 10) : 10;
      const volumePerSqFt = (tw + th) * joint * depth * 144 / (tw * th);
      const volume = volumePerSqFt * area;
      const lbs = volume * 0.058 * 1.1;
      const bags = Math.ceil(lbs / bag);
      const kg = lbs * 0.453592;
      return [
        'GROUT QUANTITY',
        'Area: ' + fmt(area, 0) + ' sq ft',
        'Tile: ' + fmt(tw, 2) + ' x ' + fmt(th, 2) + ' in, ' + fmt(depth * 1000 / 25.4, 2) + ' mm thick',
        'Joint: ' + fmt(joint * 1000 / 25.4, 2) + ' mm (' + fmt(joint, 3) + ' in)',
        '',
        'Grout volume: ' + fmt(volume, 1) + ' cu in  (' + fmt(volume * 0.0163871, 2) + ' litres)',
        'Grout weight: ' + fmt(lbs, 2) + ' lb  (' + fmt(kg, 2) + ' kg) including 10% waste',
        'Bags of ' + fmt(bag, 0) + ' lb: ' + bags,
        '',
        'Coverage at these dimensions: 1 kg covers about ' + fmt(area * 0.09290304 / Math.max(kg, 0.001), 2) + ' sq m, and one ' + fmt(bag, 0) + ' lb bag covers about ' + fmt(area / Math.max(bags, 1), 0) + ' sq ft.',
        '',
        'Mixing: add water to the powder, not the reverse, and slake for 10 minutes before a final stir. Epoxy grout covers about 25% less area per pound than cement grout and needs the joints completely dry.',
      ].join('\n');
    },
  });

  add({
    id: 'tv-mounting-height-calculator',
    name: 'TV Mounting Height Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Screen size, mounting height, viewing distance and tilt for a wall-mounted TV.',
    fields: [
      { k: 'diag', l: 'Screen diagonal (in)', t: 'number', v: '65' },
      { k: 'aspect', l: 'Aspect ratio', t: 'select', v: '16:9', o: ['16:9', '21:9', '4:3'], opts: ['16:9', '21:9', '4:3'] },
      { k: 'eye', l: 'Seated eye height (in)', t: 'number', v: '42' },
      { k: 'tilt', l: 'Mount tilt (deg)', t: 'number', v: '0' },
      { k: 'distance', l: 'Viewing distance (ft)', t: 'number', v: '9' },
    ],
    run(v) {
      const diag = num(v.diag);
      if (!(diag > 0)) return 'Enter the screen diagonal in inches, for example 65.';
      const ratios = { '16:9': [16, 9], '21:9': [21, 9], '4:3': [4, 3] };
      const ar = ratios[v.aspect] ? ratios[v.aspect] : ratios['16:9'];
      const k = Math.sqrt(ar[0] * ar[0] + ar[1] * ar[1]);
      const w = diag * ar[0] / k;
      const h = diag * ar[1] / k;
      const eye = num(v.eye, 42);
      const tilt = clamp(num(v.tilt, 0), 0, 30);
      const dist = num(v.distance, 9);
      const center = eye + tilt * 0.5;
      const top = center + h / 2;
      const bottom = center - h / 2;
      const idealMin = diag * 1.2 / 12;
      const idealMax = diag * 2.5 / 12;
      const thx = 40 * Math.PI / 180;
      const recDist = (w / 2) / Math.tan(thx / 2) / 12;
      const vesa = h * 0.55 < 8 ? '75x75 or 100x100' : diag < 43 ? '200x200' : diag < 56 ? '400x200' : diag < 75 ? '400x400' : '600x400';
      return [
        'TV MOUNTING PLAN',
        'Screen: ' + fmt(diag, 1) + ' in diagonal, ' + (v.aspect || '16:9') + ' -> ' + fmt(w, 1) + ' x ' + fmt(h, 1) + ' in',
        '',
        'Mount height (tilt ' + fmt(tilt, 0) + ' deg):',
        '  Screen centre: ' + ftin(center) + ' above the floor',
        '  Bottom edge:   ' + ftin(bottom),
        '  Top edge:      ' + ftin(top),
        '  Mount plate centre: ' + ftin(center) + '  (VESA pattern likely ' + vesa + ')',
        '',
        'Viewing geometry:',
        '  Seated eye height: ' + fmt(eye, 1) + ' in',
        '  Distance: ' + fmt(dist, 1) + ' ft -> screen subtends ' + fmt(2 * Math.atan((h / 2) / (dist * 12)) * 180 / Math.PI, 1) + ' deg vertical',
        '  Comfortable distance range: ' + fmt(idealMin, 1) + ' - ' + fmt(idealMax, 1) + ' ft (1.2-2.5x diagonal)',
        '  Reference distance for a 40 deg field of view: ' + fmt(recDist, 1) + ' ft',
        '',
        'Checks:',
        '  - ' + (dist >= idealMin && dist <= idealMax ? 'Your seating distance is in the comfortable band.' : 'Move the seating: outside 1.2-2.5x the diagonal the picture feels cramped or small.'),
        '  - ' + (bottom > 24 ? 'Bottom edge clears typical furniture.' : 'Bottom edge is low; check it clears the console and does not sit below seated eye level.'),
        '  - Tilt over 10 deg should be avoided: it distorts colour and forces a high mount. Aim for the centre at or just above eye height.',
        '  - Fix into studs or use toggle bolts rated for 4x the TV weight; the arm load is much higher than the TV alone.',
      ].join('\n');
    },
  });

  add({
    id: 'wallpaper-calculator',
    name: 'Wallpaper Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Rolls of wallpaper from room perimeter, wall height, roll size and pattern repeat.',
    fields: [
      { k: 'len', l: 'Room length (ft)', t: 'number', v: '12' },
      { k: 'wid', l: 'Room width (ft)', t: 'number', v: '10' },
      { k: 'hgt', l: 'Ceiling height (ft)', t: 'number', v: '8' },
      { k: 'rollW', l: 'Roll width (in)', t: 'number', v: '20.5' },
      { k: 'rollL', l: 'Roll length (ft)', t: 'number', v: '33' },
      { k: 'repeat', l: 'Pattern repeat (in)', t: 'number', v: '0' },
      { k: 'open', l: 'Openings to deduct (sq ft)', t: 'number', v: '40' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const H = num(v.hgt);
      const rollW = num(v.rollW);
      const rollL = num(v.rollL);
      if (!(L > 0) || !(W > 0) || !(H > 0)) return 'Enter room length, width and ceiling height in feet, for example 12 x 10 x 8.';
      if (!(rollW > 0) || !(rollL > 0)) return 'Enter the roll width in inches and roll length in feet, for example 20.5 and 33.';
      const repeat = Math.max(0, num(v.repeat, 0));
      const open = Math.max(0, num(v.open, 0));
      const perimeter = 2 * (L + W);
      const wallArea = perimeter * H - open;
      const stripsNeeded = Math.ceil(perimeter * 12 / rollW);
      const stripLen = H * 12 + repeat + 2;
      const stripsPerRoll = Math.max(1, Math.floor(rollL * 12 / stripLen));
      const rolls = Math.ceil(stripsNeeded / stripsPerRoll);
      const rollsWithSpare = rolls + 1;
      const adhesive = Math.ceil(wallArea / 60);
      return [
        'WALLPAPER ORDER',
        'Room: ' + fmt(L, 1) + ' x ' + fmt(W, 1) + ' ft, ' + fmt(H, 1) + ' ft ceiling',
        'Perimeter: ' + fmt(perimeter, 1) + ' ft   Wall area less openings: ' + fmt(wallArea, 0) + ' sq ft',
        '',
        'Strip length: ' + fmt(stripLen, 1) + ' in (' + fmt(H, 1) + ' ft + ' + fmt(repeat, 1) + ' in repeat + trim)',
        'Strips needed: ' + stripsNeeded + ' at ' + fmt(rollW, 1) + ' in wide',
        'Strips per roll: ' + stripsPerRoll,
        'Rolls: ' + rolls + '  (buy ' + rollsWithSpare + ' if the pattern must be centred or you have many corners)',
        '',
        'Coverage: ' + fmt(rolls * rollW * rollL / 12, 0) + ' sq ft against ' + fmt(wallArea, 0) + ' sq ft of wall',
        'Adhesive: about ' + adhesive + ' rolls of 60 sq ft paste (or 1 gallon covers ~200 sq ft)',
        '',
        'Hanging notes:',
        '  - ' + (repeat > 0 ? 'A ' + fmt(repeat, 1) + ' in straight repeat costs about ' + fmt((stripLen - H * 12) / stripLen * 100, 0) + '% extra paper.' : 'A random match wastes far less than a straight repeat; that saving is already included.'),
        '  - Book the strips (roll them face to face) before pasting so seams line up.',
        '  - Deduct openings only above 3 sq ft; small outlets are cut around.',
        '  - Keep one spare roll from the same batch for future repairs.',
      ].join('\n');
    },
  });

  add({
    id: 'water-heater-size-calculator',
    name: 'Water Heater Size Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Tank size or tankless capacity from household size, fixtures and temperature rise.',
    fields: [
      { k: 'people', l: 'People in the home', t: 'number', v: '4' },
      { k: 'baths', l: 'Bathrooms', t: 'number', v: '2' },
      { k: 'type', l: 'Heater type', t: 'select', v: 'tank', o: ['tank', 'tankless'], opts: ['tank', 'tankless'] },
      { k: 'inlet', l: 'Ground water temp (F)', t: 'number', v: '55' },
      { k: 'setpoint', l: 'Hot water setpoint (F)', t: 'number', v: '120' },
      { k: 'showers', l: 'Simultaneous showers', t: 'number', v: '2' },
    ],
    run(v) {
      const people = clamp(Math.round(num(v.people, 4)), 1, 12);
      const baths = clamp(Math.round(num(v.baths, 2)), 1, 8);
      const inlet = clamp(num(v.inlet, 55), 35, 80);
      const set = clamp(num(v.setpoint, 120), 100, 150);
      const showers = clamp(Math.round(num(v.showers, 1)), 1, 5);
      const rise = set - inlet;
      if (!(rise > 0)) return 'The setpoint must be above the incoming water temperature.';
      const tankTable = { 1: 30, 2: 40, 3: 50, 4: 66, 5: 80, 6: 80 };
      const tankSize = people <= 6 ? tankTable[people] : 100;
      const fhrNeeded = baths * 12 + people * 8;
      const flow = showers * 2.5;
      const btu = flow * 500 * rise;
      const kw = btu / 3412;
      const gasInput = btu / 0.8;
      const recovery = 41000 / (8.33 * rise);
      if (v.type === 'tankless') {
        return [
          'WATER HEATER SIZING (TANKLESS)',
          'Household: ' + people + ' people, ' + baths + ' baths, ' + showers + ' shower(s) at once',
          'Incoming ' + fmt(inlet, 0) + ' F -> setpoint ' + fmt(set, 0) + ' F = ' + fmt(rise, 0) + ' F rise',
          '',
          'Peak flow: ' + fmt(flow, 1) + ' gpm (' + showers + ' x 2.5 gpm showerheads)',
          'Energy needed: ' + btu.toLocaleString('en-US') + ' BTU/hr',
          '  Electric: about ' + fmt(kw, 1) + ' kW dedicated (often needs 2 x 40 A circuits or a 60 A feed)',
          '  Gas: ' + fmt(gasInput / 1000, 1) + ' k BTU/hr input at 80% efficiency',
          '',
          'Manufacturers rate tankless units at a 77 F rise, so you need one rated ' + fmt(flow * rise / 77, 1) + ' gpm at 77 F to deliver ' + fmt(flow, 1) + ' gpm here; in colder water the same unit delivers less.',
          '',
          'Tankless tips:',
          '  - Size for the coldest incoming water of the year, not the summer average.',
          '  - Keep the unit within the manufacturer\'s vent length; long vent runs de-rate output.',
          '  - A thermostatic shower valve lets you run a smaller unit comfortably.',
          '  - Electric tankless draws 100+ A: check the panel capacity before buying.',
        ].join('\n');
      }
      return [
        'WATER HEATER SIZING (TANK)',
        'Household: ' + people + ' people, ' + baths + ' baths',
        'Incoming ' + fmt(inlet, 0) + ' F -> setpoint ' + fmt(set, 0) + ' F = ' + fmt(rise, 0) + ' F rise',
        '',
        'Recommended tank: ' + tankSize + ' gallons',
        'First-hour rating needed: about ' + fhrNeeded + ' gal (bathrooms x 12 + people x 8)',
        'Peak draw for ' + showers + ' simultaneous showers: ' + fmt(flow, 1) + ' gpm',
        'Recovery with a 41,000 BTU/hr burner: ' + fmt(recovery, 1) + ' gal/hr at this rise',
        '',
        'Energy: ' + fmt(flow * 500 * rise / 1000, 0) + ' k BTU/hr for the shower draw alone.',
        '',
        'Sizing notes:',
        '  - Match the first-hour rating, not the tank volume, to the peak-hour demand.',
        '  - A 50 gal gas tank suits 2-3 people with 2 baths; 66-80 gal suits 4+ or a large tub.',
        '  - Keep the setpoint at 120 F for scald safety (140 F only with a mixing valve).',
        '  - Insulate the first 6 ft of hot and cold pipe and set the tank on a drain pan in a finished space.',
      ].join('\n');
    },
  });

  /* ------------------------------------------------------------------- cooking */

  add({
    id: 'air-fryer-converter',
    name: 'Air Fryer Converter',
    group: 'Cooking Tools',
    desc: 'Convert an oven temperature and time to air-fryer settings, with shake and check cues.',
    fields: [
      { k: 'temp', l: 'Oven temperature (F)', t: 'number', v: '400' },
      { k: 'time', l: 'Oven time (minutes)', t: 'number', v: '25' },
      { k: 'food', l: 'Food type', t: 'select', v: 'vegetables', o: OPT.air_fryer_converter__food, opts: OPT.air_fryer_converter__food },
      { k: 'qty', l: 'Portions (servings)', t: 'number', v: '2' },
    ],
    run(v) {
      const temp = num(v.temp);
      const time = num(v.time);
      if (!(temp >= 200) || !(time > 0)) return 'Enter an oven temperature of at least 200 F and a time above 0 minutes.';
      const drop = temp >= 375 ? 25 : temp >= 325 ? 20 : 10;
      const afTemp = Math.max(300, Math.round((temp - drop) / 5) * 5);
      const afTime = Math.max(1, Math.round(time * 0.8));
      const FOOD = {
        vegetables: 'Toss with 1 tbsp oil per 2 cups; shake the basket at the halfway point.',
        chicken: 'Pat dry, use a probe thermometer: 165 F for breasts, 175 F for thighs.',
        fish: 'Cook skin side down; check 3 minutes before the timer - fish dries out fast.',
        fries: 'Soak cut potatoes 20 minutes, dry well, and cook in a single layer for crispness.',
        'baked goods': 'Use the bake or roast setting, not air fry, and reduce the tin size to fit the basket.',
        toast: 'Watch closely; bread browns in 2-3 minutes at 350 F.',
      };
      const servings = clamp(Math.round(num(v.qty, 2)), 1, 12);
      return [
        'AIR FRYER SETTINGS',
        'Oven: ' + fmt(temp, 0) + ' F for ' + fmt(time, 0) + ' min',
        '',
        'Air fryer: ' + fmt(afTemp, 0) + ' F for ' + fmt(afTime, 0) + ' min',
        '  Temperature drop: ' + fmt(drop, 0) + ' F (the fan moves heat far faster than radiant oven heat)',
        '  Time reduction: 20%',
        '',
        'For ' + servings + ' serving(s):',
        '  - Preheat 3 minutes at ' + fmt(afTemp, 0) + ' F.',
        '  - Fill the basket no more than two-thirds full; cook in batches rather than crowd it.',
        '  - Shake or turn at ' + fmt(Math.round(afTime / 2), 0) + ' minutes, then check at ' + fmt(Math.max(1, afTime - 3), 0) + ' minutes.',
        '',
        'Food notes: ' + (FOOD[v.food] || FOOD.vegetables),
        '',
        'Air fryers run 10-40% hotter at the element than the setpoint, so the first batch in a new machine should be checked early. Add 1-2 minutes if you are cooking from frozen.',
      ].join('\n');
    },
  });

  add({
    id: 'baking-pan-size-converter',
    name: 'Baking Pan Size Converter',
    group: 'Cooking Tools',
    desc: 'Scale a recipe between pan sizes using area ratios, with time and depth advice.',
    fields: [
      { k: 'l1', l: 'Original pan length / diameter (in)', t: 'number', v: '8' },
      { k: 'w1', l: 'Original pan width (in, square = same)', t: 'number', v: '8' },
      { k: 'l2', l: 'New pan length / diameter (in)', t: 'number', v: '9' },
      { k: 'w2', l: 'New pan width (in)', t: 'number', v: '9' },
      { k: 'shape', l: 'Pan shape', t: 'select', v: 'square', o: ['square', 'round', 'rectangle'], opts: ['square', 'round', 'rectangle'] },
      { k: 'depth', l: 'Batter depth in original pan (in)', t: 'number', v: '1.5' },
    ],
    run(v) {
      const l1 = num(v.l1);
      const w1 = num(v.w1);
      const l2 = num(v.l2);
      const w2 = num(v.w2);
      if (!(l1 > 0) || !(w1 > 0) || !(l2 > 0) || !(w2 > 0)) return 'Enter both pan sizes in inches; for a round pan use the diameter for both fields.';
      const shape = v.shape || 'square';
      const a1 = shape === 'round' ? Math.PI * l1 * l1 / 4 : l1 * w1;
      const a2 = shape === 'round' ? Math.PI * l2 * l2 / 4 : l2 * w2;
      const ratio = a2 / a1;
      const depth = num(v.depth, 1.5);
      const newDepth = depth / ratio;
      const timePct = (ratio - 1) * -18;
      const batchFactor = ratio < 0.85 ? 'bake in batches, filling the pan two-thirds' : ratio > 1.15 ? 'the same batter will be shallower, so check early' : 'the batter depth is close enough to change nothing';
      return [
        'PAN CONVERSION',
        shape + ' pan ' + fmt(l1, 1) + ' x ' + fmt(w1, 1) + ' in -> ' + fmt(l2, 1) + ' x ' + fmt(w2, 1) + ' in',
        '',
        'Original area: ' + fmt(a1, 1) + ' sq in (' + fmt(a1 / 144, 3) + ' sq ft)',
        'New area:      ' + fmt(a2, 1) + ' sq in (' + fmt(a2 / 144, 3) + ' sq ft)',
        'Area ratio:    ' + fmt(ratio, 3) + '  ->  ' + (ratio > 1 ? 'a larger pan' : ratio < 1 ? 'a smaller pan' : 'an equal pan'),
        '',
        'Recipe: multiply every ingredient by ' + fmt(ratio, 2) + '.',
        '  Example: 200 g flour becomes ' + fmt(200 * ratio, 0) + ' g; 1 tsp baking powder becomes ' + fmt(ratio, 2) + ' tsp.',
        'Batter depth: ' + fmt(depth, 2) + ' in -> ' + fmt(newDepth, 2) + ' in',
        'Bake time: ' + (timePct >= 0 ? '+' : '') + fmt(timePct, 0) + '% (' + batchFactor + ')',
        '',
        'Guidance:',
        '  - Keep the same oven temperature; adjust time, not heat, for pan swaps within 2 in.',
        '  - Keep the batter at or below two-thirds of the pan rim; deeper batter needs a lower temperature and a foil collar.',
        '  - Round and square pans of the same width hold the same batter; a square browns more at the corners.',
        '  - Check with a skewer at the earliest predicted time, then every 3 minutes.',
      ].join('\n');
    },
  });

  add({
    id: 'brine-and-salinity-calculator',
    name: 'Brine and Salinity Calculator',
    group: 'Cooking Tools',
    desc: 'Salt, sugar and water for a wet brine at a chosen salinity, plus curing notes.',
    fields: [
      { k: 'water', l: 'Water (litres)', t: 'number', v: '4' },
      { k: 'pct', l: 'Salinity (% by weight)', t: 'number', v: '5' },
      { k: 'meat', l: 'Meat weight (kg)', t: 'number', v: '2' },
      { k: 'saltType', l: 'Salt type', t: 'select', v: 'kosher', o: ['kosher', 'table', 'sea', 'pickling'], opts: ['kosher', 'table', 'sea', 'pickling'] },
      { k: 'sugar', l: 'Sugar (% of water weight)', t: 'number', v: '2' },
    ],
    run(v) {
      const water = num(v.water);
      const pct = num(v.pct);
      if (!(water > 0)) return 'Enter the water volume in litres, for example 4.';
      if (!(pct > 0) || pct > 25) return 'Enter a salinity between 0.5 and 25 percent; 5-6% is a typical wet brine, 2% a light dry brine.';
      const meat = Math.max(0, num(v.meat, 0));
      const SALT = { kosher: [0.56, 'Diamond Crystal kosher'], table: [1.0, 'fine table salt'], sea: [0.85, 'fine sea salt'], pickling: [1.0, 'pickling salt'] };
      const st = SALT[v.saltType] ? SALT[v.saltType] : SALT.kosher;
      const density = st[0];
      const waterG = water * 1000;
      const saltG = waterG * pct / 100;
      const saltTbsp = saltG / (density * 18);
      const saltCups = saltTbsp / 16;
      const sugarPct = Math.max(0, num(v.sugar, 0));
      const sugarG = waterG * sugarPct / 100;
      const brineG = waterG + saltG + sugarG;
      const meatRatio = meat > 0 ? saltG / (meat * 1000) * 100 : 0;
      const time = pct >= 7 ? '2-4 hours' : pct >= 4.5 ? '4-8 hours' : pct >= 2.5 ? '8-12 hours' : '12-24 hours';
      return [
        'BRINE RECIPE',
        'Water: ' + fmt(water, 2) + ' L (' + fmt(waterG, 0) + ' g)   Salinity: ' + fmt(pct, 1) + ' % by weight',
        '',
        'Salt (' + st[1] + '): ' + fmt(saltG, 1) + ' g',
        '  about ' + fmt(saltTbsp, 1) + ' tbsp  (' + fmt(saltCups, 2) + ' cups)',
        sugarPct > 0 ? 'Sugar: ' + fmt(sugarG, 1) + ' g (' + fmt(sugarG / 200 * 16, 1) + ' tbsp)' : 'Sugar: none',
        'Total brine weight: ' + fmt(brineG / 1000, 2) + ' kg',
        meat > 0 ? 'Salt as % of meat weight: ' + fmt(meatRatio, 2) + ' %' : 'Add a meat weight to see the salt-to-meat ratio.',
        '',
        'Timing for the cut: ' + time + ' refrigerated.',
        '',
        'Method:',
        '  - Dissolve the salt in a third of the water first, then add the rest cold.',
        '  - Keep the meat fully submerged with a plate; brine in the fridge at or below 40 F (4 C).',
        '  - Rinse and pat dry before cooking; do not add more salt to the surface.',
        '  - Do not reuse brine. Discard it after one use.',
        '',
        'Dry brine instead: 1.0-1.5% of the meat weight in salt, rubbed on and rested uncovered 12-24 hours. It gives a drier surface and better browning than a wet brine.',
      ].join('\n');
    },
  });

  add({
    id: 'butter-to-oil-converter',
    name: 'Butter to Oil Converter',
    group: 'Cooking Tools',
    desc: 'Swap butter for oil in a recipe with weight, volume and texture guidance.',
    fields: [
      { k: 'amount', l: 'Amount of butter', t: 'number', v: '1' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'cup', o: ['cup', 'tbsp', 'tsp', 'gram', 'stick'], opts: ['cup', 'tbsp', 'tsp', 'gram', 'stick'] },
      { k: 'oil', l: 'Oil type', t: 'select', v: 'neutral', o: ['neutral', 'olive', 'coconut', 'avocado'], opts: ['neutral', 'olive', 'coconut', 'avocado'] },
    ],
    run(v) {
      const amount = num(v.amount);
      if (!(amount > 0)) return 'Enter the butter amount, for example 1 cup or 113 grams.';
      const unit = v.unit || 'cup';
      const gramsPer = { cup: 227, tbsp: 14.2, tsp: 4.73, gram: 1, stick: 113 };
      const grams = amount * (gramsPer[unit] || 227);
      const tbspButter = grams / 14.2;
      const mlButter = grams / 0.911;
      const oilMl = mlButter * 0.8;
      const oilTbsp = oilMl / 14.79;
      const oilG = oilMl * 0.918;
      const OILS = {
        neutral: 'neutral oil (canola, sunflower, vegetable) - use in cakes, muffins and sauteing',
        olive: 'olive oil - strong flavour, best in savoury baking and Mediterranean dishes',
        coconut: 'melted coconut oil - adds sweetness, works in cookies and quick breads',
        avocado: 'avocado oil - high smoke point, good for searing and roasting',
      };
      return [
        'BUTTER TO OIL',
        fmt(amount, 2) + ' ' + unit + ' of butter = ' + fmt(grams, 1) + ' g = ' + fmt(tbspButter, 1) + ' tbsp',
        '',
        'Use ' + fmt(oilMl, 0) + ' ml of oil  (' + fmt(oilTbsp, 1) + ' tbsp, ' + fmt(oilG, 0) + ' g)',
        'That is 80% of the butter volume: oil is 100% fat, butter is about 80% fat and 15-20% water.',
        '',
        'Oil: ' + (OILS[v.oil] || OILS.neutral),
        '',
        'Adjustments:',
        '  - Add 1-2 tbsp of liquid (milk or water) per cup of butter replaced, since you removed the water.',
        '  - Cookies spread more with oil; chill the dough 30 minutes before baking.',
        '  - Pie crust and laminated pastry cannot be converted - they rely on solid fat.',
        '  - For sauteing, 1 tbsp butter = 2 tsp oil; for greasing pans, use a little more oil than butter.',
      ].join('\n');
    },
  });

  add({
    id: 'cheese-board-calculator',
    name: 'Cheese Board Calculator',
    group: 'Cooking Tools',
    desc: 'Cheese, bread, fruit and wine quantities for a grazing board by guest count.',
    fields: [
      { k: 'guests', l: 'Guests', t: 'number', v: '10' },
      { k: 'hours', l: 'Event length (hours)', t: 'number', v: '2' },
      { k: 'appetite', l: 'Appetite', t: 'select', v: 'medium', o: OPT.cheese_board_calculator__appetite, opts: OPT.cheese_board_calculator__appetite },
      { k: 'varieties', l: 'Cheese varieties', t: 'number', v: '4' },
    ],
    run(v) {
      const guests = Math.max(1, Math.round(num(v.guests, 10)));
      const hours = Math.max(0.5, num(v.hours, 2));
      const ozPer = v.appetite === 'light' ? 2 : v.appetite === 'hearty' ? 5 : 3.5;
      const varieties = clamp(Math.round(num(v.varieties, 4)), 2, 8);
      const oz = guests * ozPer * (hours > 2 ? 1.15 : 1);
      const lb = oz / 16;
      const perVariety = oz / varieties;
      const bread = guests * 2;
      const crackers = guests * 6;
      const fruit = guests * 0.3;
      const nuts = guests * 0.15;
      const bottles = Math.ceil(guests / 5 * hours / 2);
      return [
        'CHEESE BOARD PLAN',
        guests + ' guests, ' + fmt(hours, 1) + ' hours, ' + (v.appetite || 'medium') + ' appetite',
        '',
        'Cheese: ' + fmt(oz, 0) + ' oz total (' + fmt(lb, 2) + ' lb, ' + fmt(oz / guests, 1) + ' oz per guest)',
        '  ' + varieties + ' varieties at about ' + fmt(perVariety, 1) + ' oz each',
        '  Suggested split: one soft (brie), one blue, one hard aged (cheddar, gouda), one fresh or goat',
        '',
        'Accompaniments:',
        '  Bread:     ' + Math.ceil(bread / 12) + ' baguettes (' + fmt(bread, 0) + ' slices)',
        '  Crackers:  ' + Math.ceil(crackers / 40) + ' box(es) (' + Math.ceil(crackers) + ' pieces)',
        '  Fruit:     ' + fmt(fruit, 1) + ' lb (' + fmt(fruit / guests * 16, 1) + ' oz per guest; grapes, figs, apple slices)',
        '  Nuts/olives: ' + fmt(nuts, 1) + ' lb',
        '  Honey/jam: ' + Math.ceil(guests / 12) + ' small jar(s)',
        '  Charcuterie: add ' + fmt(guests * 2, 0) + ' oz if serving as a meal',
        '',
        'Drinks: about ' + bottles + ' bottles of wine (5 glasses per bottle, 2 glasses per guest per 2 hours).',
        '',
        'Service timing: take cheese out 45-60 minutes before serving. Set the softest cheeses nearest the front, label anything unusual, and put out one knife per cheese so flavours stay separate.',
      ].join('\n');
    },
  });

  add({
    id: 'chocolate-fountain-calculator',
    name: 'Chocolate Fountain Calculator',
    group: 'Cooking Tools',
    desc: 'Chocolate quantity, thinning oil and dipping items for a chocolate fountain.',
    fields: [
      { k: 'guests', l: 'Guests', t: 'number', v: '30' },
      { k: 'hours', l: 'Serving hours', t: 'number', v: '2' },
      { k: 'tier', l: 'Fountain size', t: 'select', v: 'medium', o: OPT.chocolate_fountain_calculator__tier, opts: OPT.chocolate_fountain_calculator__tier },
      { k: 'dips', l: 'Dippers per guest', t: 'number', v: '6' },
    ],
    run(v) {
      const guests = Math.max(1, Math.round(num(v.guests, 20)));
      const hours = Math.max(0.25, num(v.hours, 2));
      const dips = clamp(Math.round(num(v.dips, 6)), 1, 20);
      const TIERS = { small: { minLb: 4, rate: 1.2, label: '3 tier' }, medium: { minLb: 7, rate: 2.0, label: '4 tier' }, large: { minLb: 10, rate: 3.0, label: '5 tier' } };
      const t = TIERS[v.tier] ? TIERS[v.tier] : TIERS.medium;
      const flowLb = t.rate * hours;
      const consumption = guests * dips * 0.35 / 16;
      const lb = Math.max(t.minLb, Math.ceil((consumption + flowLb * 0.5) * 2) / 2);
      const kg = lb * 0.453592;
      const oil = lb * 0.02;
      const ounces = guests * dips * 0.35;
      return [
        'CHOCOLATE FOUNTAIN PLAN',
        guests + ' guests, ' + fmt(hours, 1) + ' hours, ' + t.label + ' fountain',
        '',
        'Chocolate: ' + fmt(lb, 1) + ' lb  (' + fmt(kg, 2) + ' kg, about ' + fmt(lb * 16 / 10, 0) + ' x 10 oz bags)',
        '  Minimum to keep the pump flowing: ' + fmt(t.minLb, 0) + ' lb',
        '  Consumption estimate: ' + fmt(ounces, 0) + ' oz dipped (' + dips + ' dips per guest)',
        'Thinning oil: ' + fmt(oil * 453.592 / 14, 1) + ' tbsp (' + fmt(oil, 2) + ' lb, 2% of chocolate weight)',
        '',
        'Dippers: ' + Math.ceil(guests * dips * 1.15) + ' pieces in total',
        '  Strawberries ' + Math.ceil(guests * 1.5) + ', marshmallows ' + Math.ceil(guests * 2) + ', pretzels ' + Math.ceil(guests * 1.2) + ', biscuit sticks ' + Math.ceil(guests) + '.',
        '',
        'Setup:',
        '  - Use couverture or fountain-grade chocolate with 30-32% cocoa butter; chocolate chips need extra oil.',
        '  - Melt to 110-115 F, never above 120 F, and preheat the fountain 15 minutes.',
        '  - Keep the bowl at least one-third full; add warm chocolate in small amounts, not cold.',
        '  - Skewers, napkins and a drip tray: plan ' + Math.ceil(guests * dips * 1.2) + ' skewers.',
        '',
        'Indoors, keep the fountain out of draughts and away from heat lamps or the chocolate thickens and stops flowing.',
      ].join('\n');
    },
  });

  add({
    id: 'cooking-unit-converter',
    name: 'Cooking Unit Converter',
    group: 'Cooking Tools',
    desc: 'Convert between teaspoons, cups, millilitres, pints, quarts and gallons.',
    fields: [
      { k: 'value', l: 'Amount', t: 'number', v: '1.5' },
      { k: 'from', l: 'From unit', t: 'select', v: 'cup', o: OPT.cooking_unit_converter__from, opts: OPT.cooking_unit_converter__from },
      { k: 'to', l: 'To unit', t: 'select', v: 'ml', o: OPT.cooking_unit_converter__to, opts: OPT.cooking_unit_converter__to },
    ],
    run(v) {
      const value = num(v.value);
      if (!(value > 0)) return 'Enter an amount greater than 0, for example 1.5 cups.';
      const ML = { tsp: 4.92892, tbsp: 14.7868, floz: 29.5735, cup: 236.588, pint: 473.176, quart: 946.353, gallon: 3785.41, ml: 1, litre: 1000 };
      const from = Object.prototype.hasOwnProperty.call(ML, v.from) ? v.from : 'cup';
      const to = Object.prototype.hasOwnProperty.call(ML, v.to) ? v.to : 'ml';
      const ml = value * ML[from];
      const result = ml / ML[to];
      const NAMES = { tsp: 'teaspoons', tbsp: 'tablespoons', floz: 'fluid ounces', cup: 'cups', pint: 'pints', quart: 'quarts', gallon: 'gallons', ml: 'millilitres', litre: 'litres' };
      const all = Object.keys(ML).filter((k) => k !== to).map((k) => [NAMES[k], fmt(ml / ML[k], ml / ML[k] < 0.01 ? 4 : 3)]);
      return [
        'COOKING VOLUME',
        fmt(value, 3) + ' ' + from + ' = ' + fmt(result, 4) + ' ' + to,
        '',
        'In millilitres: ' + fmt(ml, 2) + ' ml  (' + fmt(ml / 1000, 4) + ' L)',
        'In US cups: ' + fmt(ml / 236.588, 3),
        'In fluid ounces: ' + fmt(ml / 29.5735, 3),
        '',
        'ALL UNITS',
        table(['Unit', 'Value'], all, [12, 14]),
        '',
        '1 cup = 16 tbsp = 48 tsp = 8 fl oz = 236.6 ml. A US cup, tablespoon and teaspoon are smaller than the Australian metric versions (250 ml, 20 ml, 5 ml), so use the ml column for those recipes.',
        'Volume to weight needs the ingredient density: 1 cup of flour is about 125 g, of sugar 200 g, of water 237 g.',
      ].join('\n');
    },
  });

  add({
    id: 'cups-to-grams-converter',
    name: 'Cups to Grams Converter',
    group: 'Cooking Tools',
    desc: 'Convert cups to grams and ounces for common baking ingredients.',
    fields: [
      { k: 'cups', l: 'Cups', t: 'number', v: '2' },
      { k: 'ing', l: 'Ingredient', t: 'select', v: 'flour', o: OPT.cups_to_grams_converter__ing, opts: OPT.cups_to_grams_converter__ing },
    ],
    run(v) {
      const cups = num(v.cups);
      if (!(cups > 0)) return 'Enter a number of cups greater than 0, for example 2.';
      const ING = {
        flour: [125, 'all-purpose flour, spooned and levelled'],
        breadflour: [127, 'bread flour'],
        sugar: [200, 'granulated sugar'],
        brownsugar: [220, 'packed brown sugar'],
        butter: [227, 'butter'],
        water: [237, 'water'],
        milk: [245, 'milk'],
        cocoa: [85, 'cocoa powder'],
        oats: [90, 'rolled oats'],
        honey: [340, 'honey'],
        rice: [185, 'uncooked rice'],
        almond: [96, 'ground almonds'],
      };
      const key = Object.prototype.hasOwnProperty.call(ING, v.ing) ? v.ing : 'flour';
      const per = ING[key][0];
      const grams = cups * per;
      return [
        'CUPS TO GRAMS',
        fmt(cups, 3) + ' cups of ' + ING[key][1],
        '',
        'Weight: ' + fmt(grams, 1) + ' g  (' + fmt(grams / 1000, 3) + ' kg)',
        'In ounces: ' + fmt(grams / 28.3495, 1) + ' oz',
        'In pounds: ' + fmt(grams / 453.592, 2) + ' lb',
        'Per cup: ' + fmt(per, 0) + ' g',
        '',
        'Other measures:',
        '  Tablespoons: ' + fmt(cups * 16, 1) + '   Teaspoons: ' + fmt(cups * 48, 0),
        '  Millilitres (volume): ' + fmt(cups * 236.588, 0) + ' ml',
        '',
        'Weighing beats scooping: a cup of flour varies from 110 to 160 g depending on how it is scooped. Fluff the flour, spoon it into the cup and level with a knife, or use a scale for anything precision-critical.',
      ].join('\n');
    },
  });

  add({
    id: 'fermentation-time-calculator',
    name: 'Fermentation Time Calculator',
    group: 'Cooking Tools',
    desc: 'Estimate fermentation hours from temperature, type and starter amount.',
    fields: [
      { k: 'type', l: 'Ferment', t: 'select', v: 'sourdough', o: OPT.fermentation_time_calculator__type, opts: OPT.fermentation_time_calculator__type },
      { k: 'temp', l: 'Room temperature (C)', t: 'number', v: '22' },
      { k: 'starter', l: 'Starter / inoculant (%)', t: 'number', v: '20' },
      { k: 'salt', l: 'Salt (%)', t: 'number', v: '2' },
    ],
    run(v) {
      const temp = num(v.temp);
      if (!(temp > 0) || temp > 45) return 'Enter a fermentation temperature between 4 and 45 C, for example 22.';
      const starter = clamp(num(v.starter, 20), 0.5, 100);
      const salt = clamp(num(v.salt, 2), 0, 10);
      const TYPES = {
        sourdough: { ref: 24, hours: 4.5, q10: 2.0, label: 'sourdough bulk ferment', ready: '50-70% rise, domed, jiggly' },
        pizzadough: { ref: 20, hours: 18, q10: 2.2, label: 'pizza dough (commercial yeast)', ready: 'doubled, relaxed and stretchy' },
        yogurt: { ref: 43, hours: 6, q10: 3.0, label: 'yogurt culture', ready: 'set firm when the pot is tilted' },
        kimchi: { ref: 18, hours: 48, q10: 2.0, label: 'kimchi', ready: 'bubbling, sour smell, pH 4.2-4.5' },
        sauerkraut: { ref: 18, hours: 336, q10: 2.0, label: 'sauerkraut', ready: 'pH below 4.6, tangy and crunchy' },
        kombucha: { ref: 24, hours: 168, q10: 2.0, label: 'kombucha first ferment', ready: 'pH 2.5-3.5, faint vinegar smell' },
        pickles: { ref: 20, hours: 120, q10: 2.0, label: 'lacto-fermented pickles', ready: 'cloudy brine, sour taste, pH below 4.6' },
      };
      if (!TYPES[v.type]) return 'Choose a ferment type from the list.';
      const t = TYPES[v.type];
      const tempFactor = Math.pow(t.q10, (t.ref - temp) / 10);
      const starterFactor = Math.pow(20 / starter, 0.6);
      const saltFactor = 1 + Math.max(0, salt - 2) * 0.12;
      const hours = clamp(t.hours * tempFactor * starterFactor * saltFactor, 0.5, 2000);
      const days = hours / 24;
      const rangeLo = hours * 0.8;
      const rangeHi = hours * 1.25;
      return [
        'FERMENTATION ESTIMATE',
        'Type: ' + t.label + '   Temperature: ' + fmt(temp, 1) + ' C   Starter: ' + fmt(starter, 1) + '%   Salt: ' + fmt(salt, 1) + '%',
        '',
        'Estimated time: ' + fmt(hours, 1) + ' hours  (' + fmt(days, 1) + ' days)',
        'Realistic window: ' + fmt(rangeLo, 1) + ' - ' + fmt(rangeHi, 1) + ' hours',
        '',
        'Readiness cue: ' + t.ready,
        '',
        'Factors at work:',
        '  - Temperature: every 10 C warmer roughly doubles the rate (Q10 = ' + fmt(t.q10, 1) + '); this batch runs at ' + fmt(tempFactor, 2) + 'x the reference speed.',
        '  - Starter amount: ' + fmt(starter, 1) + '% vs the 20% reference -> ' + fmt(starterFactor, 2) + 'x time.',
        '  - Salt: ' + fmt(salt, 1) + '% -> ' + fmt(saltFactor, 2) + 'x time; salt slows LAB and selects the right bacteria.',
        '',
        'Safety: keep salt at or above 2% for vegetable ferments, keep everything under the brine, and trust pH over the clock. Below 18 C most ferments stall; above 26 C they turn sour fast.',
      ].join('\n');
    },
  });

  add({
    id: 'fresh-to-dried-herb-converter',
    name: 'Fresh to Dried Herb Converter',
    group: 'Cooking Tools',
    desc: 'Swap fresh herbs for dried with the right ratio and timing advice.',
    fields: [
      { k: 'amount', l: 'Fresh herb amount', t: 'number', v: '3' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'tbsp', o: ['tbsp', 'tsp', 'cup', 'sprigs', 'grams'], opts: ['tbsp', 'tsp', 'cup', 'sprigs', 'grams'] },
      { k: 'herb', l: 'Herb', t: 'select', v: 'thyme', o: OPT.fresh_to_dried_herb_converter__herb, opts: OPT.fresh_to_dried_herb_converter__herb },
    ],
    run(v) {
      const amount = num(v.amount);
      if (!(amount > 0)) return 'Enter the fresh herb amount, for example 3 tablespoons of chopped thyme.';
      const HERBS = {
        thyme: [3, 'thyme', 'sturdy; holds up well dried'],
        rosemary: [3, 'rosemary', 'sturdy; chop dried needles fine'],
        oregano: [3, 'oregano', 'dries well, flavour actually concentrates'],
        basil: [4, 'basil', 'loses the most aroma when dried; use paste or fresh'],
        parsley: [4, 'parsley', 'mostly colour; add at the end'],
        cilantro: [4, 'coriander leaf', 'poor dried - use ground coriander seed instead'],
        dill: [3, 'dill', 'weed dries well; seed is stronger'],
        sage: [3, 'sage', 'strong dried, use half the usual reduction'],
        'bay leaf': [2, 'bay leaf', '1 fresh = 1 dried leaf'],
        mint: [4, 'mint', 'weak dried, adjust upward'],
      };
      const key = Object.prototype.hasOwnProperty.call(HERBS, v.herb) ? v.herb : 'thyme';
      const h = HERBS[key];
      const ratio = h[0];
      const gramsPer = { tbsp: 2.7, tsp: 0.9, cup: 43, sprigs: 1.5, grams: 1 };
      const unit = Object.prototype.hasOwnProperty.call(gramsPer, v.unit) ? v.unit : 'tbsp';
      const grams = amount * gramsPer[unit];
      const driedG = grams / ratio;
      const driedTbsp = driedG / 1.8;
      const driedTsp = driedG / 0.6;
      return [
        'FRESH TO DRIED',
        fmt(amount, 2) + ' ' + unit + ' fresh ' + h[1] + ' (~' + fmt(grams, 1) + ' g)',
        '',
        'Use ' + fmt(driedTbsp, 2) + ' tbsp dried  (' + fmt(driedTsp, 1) + ' tsp, about ' + fmt(driedG, 1) + ' g)',
        'Ratio: ' + ratio + ':1 fresh to dried by weight',
        '',
        'Notes: ' + h[2],
        '',
        'Cooking:',
        '  - Add dried herbs early so they hydrate and soften; add fresh at the end for aroma.',
        '  - Crush dried leaves between your palms before adding to release oils.',
        '  - Dried herbs fade after 12 months; sniff the jar, and replace if it smells like dust.',
        '  - In long braises, dried oregano, thyme and bay are better than fresh; for salads and garnishes use fresh only.',
      ].join('\n');
    },
  });

  add({
    id: 'marinade-time-calculator',
    name: 'Marinade Time Calculator',
    group: 'Cooking Tools',
    desc: 'Safe marinade times, salt and acid ratios for each protein and cut.',
    fields: [
      { k: 'protein', l: 'Protein', t: 'select', v: 'chicken', o: OPT.marinade_time_calculator__protein, opts: OPT.marinade_time_calculator__protein },
      { k: 'weight', l: 'Weight (lb)', t: 'number', v: '1.5' },
      { k: 'thick', l: 'Thickness (in)', t: 'number', v: '1' },
      { k: 'acid', l: 'Acid level', t: 'select', v: 'medium', o: OPT.marinade_time_calculator__acid, opts: OPT.marinade_time_calculator__acid },
    ],
    run(v) {
      const weight = num(v.weight);
      if (!(weight > 0)) return 'Enter the weight of the protein in pounds, for example 1.5.';
      const thick = Math.max(0.1, num(v.thick, 1));
      const P = {
        chicken: { min: 0.5, max: 6, label: 'chicken breast', temp: '165 F' },
        steak: { min: 1, max: 24, label: 'beef steak', temp: '130-145 F' },
        pork: { min: 1, max: 12, label: 'pork chop', temp: '145 F' },
        fish: { min: 0.25, max: 1, label: 'fish fillet', temp: '145 F' },
        shrimp: { min: 0.25, max: 0.5, label: 'shrimp', temp: '145 F opaque' },
        tofu: { min: 0.5, max: 24, label: 'tofu', temp: 'heated through' },
        lamb: { min: 2, max: 24, label: 'lamb', temp: '135-145 F' },
      };
      const key = Object.prototype.hasOwnProperty.call(P, v.protein) ? v.protein : 'chicken';
      const p = P[key];
      const acid = v.acid === 'high' ? 1.6 : v.acid === 'low' ? 0.6 : 1;
      const thickFactor = clamp(thick / 1, 0.4, 2.5);
      const lo = Math.max(0.25, p.min * thickFactor / acid);
      const hi = Math.max(lo + 0.25, p.max * thickFactor / acid);
      const saltPct = key === 'fish' || key === 'shrimp' ? 0.8 : 1.2;
      const saltG = weight * 453.592 * saltPct / 100;
      const oilTbsp = weight * 2;
      const acidTbsp = weight * (v.acid === 'high' ? 1.5 : v.acid === 'low' ? 1 : 2);
      return [
        'MARINADE PLAN',
        p.label + ', ' + fmt(weight, 2) + ' lb, ' + fmt(thick, 2) + ' in thick, ' + (v.acid || 'medium') + ' acid',
        '',
        'Marinate: ' + fmt(lo, 2) + ' to ' + fmt(hi, 2) + ' hours, refrigerated',
        '  Longer than the upper limit and the texture turns mushy, especially with citrus or pineapple.',
        '',
        'For this batch:',
        '  Salt:   ' + fmt(saltG, 1) + ' g (' + fmt(saltG / 5.69, 1) + ' tsp fine salt, ' + fmt(saltPct, 1) + '% of weight)',
        '  Oil:    ' + fmt(oilTbsp, 0) + ' tbsp (carries fat-soluble flavour and stops sticking)',
        '  Acid:   ' + fmt(acidTbsp, 1) + ' tbsp (lemon juice, vinegar or wine)',
        '  Aromatics: ' + fmt(Math.max(1, Math.round(weight * 2)), 0) + ' cloves garlic, ' + fmt(Math.max(1, Math.round(weight)), 0) + ' tsp dried herbs',
        '',
        'Method:',
        '  - Use a zip bag or shallow dish; keep it in the coldest part of the fridge, never on the counter.',
        '  - Pat dry before searing: wet surface means steam, not browning.',
        '  - Never reuse marinade that touched raw meat as a sauce unless you boil it for 3 minutes.',
        '  - Cook to ' + p.temp + ', then rest 5-10 minutes.',
      ].join('\n');
    },
  });

  add({
    id: 'meat-smoking-calculator',
    name: 'Meat Smoking Calculator',
    group: 'Cooking Tools',
    desc: 'Smoking time, target internal temperature, stall and wrap plan by cut and weight.',
    fields: [
      { k: 'meat', l: 'Cut', t: 'select', v: 'porkbutt', o: OPT.meat_smoking_calculator__meat, opts: OPT.meat_smoking_calculator__meat },
      { k: 'weight', l: 'Weight (lb)', t: 'number', v: '8' },
      { k: 'temp', l: 'Smoker temperature (F)', t: 'number', v: '225' },
      { k: 'wrap', l: 'Wrap at the stall?', t: 'select', v: 'yes', o: OPT.meat_smoking_calculator__wrap, opts: OPT.meat_smoking_calculator__wrap },
    ],
    run(v) {
      const weight = num(v.weight);
      if (!(weight > 0)) return 'Enter the weight of the cut in pounds, for example 8.';
      const temp = clamp(num(v.temp, 225), 180, 350);
      const CUTS = {
        brisket: { hrsPerLb: 1.5, target: 203, stall: 165, label: 'beef brisket', rest: 60 },
        porkbutt: { hrsPerLb: 1.75, target: 203, stall: 165, label: 'pork butt', rest: 60 },
        ribs: { hrsPerLb: 0.75, target: 200, stall: 165, label: 'pork ribs (per lb of rack)', rest: 20 },
        chicken: { hrsPerLb: 0.6, target: 165, stall: 0, label: 'whole chicken', rest: 15 },
        turkey: { hrsPerLb: 0.55, target: 165, stall: 0, label: 'turkey', rest: 30 },
        salmon: { hrsPerLb: 0.5, target: 135, stall: 0, label: 'salmon fillet', rest: 5 },
        lamb: { hrsPerLb: 1.6, target: 203, stall: 165, label: 'lamb shoulder', rest: 45 },
      };
      const key = Object.prototype.hasOwnProperty.call(CUTS, v.meat) ? v.meat : 'porkbutt';
      const c = CUTS[key];
      const tempFactor = Math.pow(225 / temp, 1.4);
      const hours = weight * c.hrsPerLb * tempFactor;
      const wrap = v.wrap === 'no' ? false : true;
      const wrapped = wrap && c.stall > 0 ? hours * 0.9 : hours;
      return [
        'SMOKING PLAN',
        c.label + ', ' + fmt(weight, 1) + ' lb, smoker at ' + fmt(temp, 0) + ' F',
        '',
        'Estimated cook: ' + fmt(hours, 1) + ' hours  (' + fmt(hours / weight, 2) + ' hr per lb)',
        wrap && c.stall > 0 ? '  With a wrap at ' + c.stall + ' F: about ' + fmt(wrapped, 1) + ' hours' : '  Cooking bare the whole way.',
        'Target internal: ' + fmt(c.target, 0) + ' F   Rest: ' + c.rest + ' minutes wrapped in a towel in a cooler.',
        '',
        'Timeline:',
        '  - Preheat and stabilise the smoker 30 minutes before the meat goes on.',
        '  - Spritz or mop every 45-60 minutes after the bark sets (about 3 hours in).',
        c.stall > 0 ? '  - Expect the stall near ' + c.stall + ' F: it can sit there for 1-3 hours. Wrap in butcher paper or foil to push through.' : '  - No significant stall for this cut; watch the internal temperature instead.',
        '  - Start checking ' + Math.max(1, Math.round(wrapped * 0.8)) + ' hours in; every smoker runs differently.',
        '',
        'Fuel: about ' + fmt(weight * 0.8, 1) + ' lb of charcoal or ' + fmt(weight * 0.5, 1) + ' splits for this length of cook.',
        '',
        'Rest matters: a brisket sliced straight off the smoker loses its juice. Hold at 150-160 F for an hour if serving later.',
      ].join('\n');
    },
  });

  add({
    id: 'pizza-dough-calculator',
    name: 'Pizza Dough Calculator',
    group: 'Cooking Tools',
    desc: 'Baker percentages to grams of flour, water, salt and yeast for any number of pizzas.',
    fields: [
      { k: 'count', l: 'Number of dough balls', t: 'number', v: '4' },
      { k: 'ball', l: 'Dough ball weight (g)', t: 'number', v: '250' },
      { k: 'hydration', l: 'Hydration (%)', t: 'number', v: '62' },
      { k: 'salt', l: 'Salt (%)', t: 'number', v: '2.5' },
      { k: 'yeast', l: 'Instant yeast (%)', t: 'number', v: '0.4' },
      { k: 'ferment', l: 'Fermentation', t: 'select', v: '24h-cold', o: OPT.pizza_dough_calculator__ferment, opts: OPT.pizza_dough_calculator__ferment },
    ],
    run(v) {
      const count = Math.max(1, Math.round(num(v.count, 4)));
      const ball = num(v.ball, 250);
      if (!(ball >= 120) || ball > 600) return 'Enter a dough ball weight between 120 and 600 g (250 g makes a 10-11 in pizza).';
      const hydration = clamp(num(v.hydration, 62), 45, 90);
      const salt = clamp(num(v.salt, 2.5), 0, 5);
      const yeast = clamp(num(v.yeast, 0.4), 0.05, 3);
      const ferment = v.ferment || '24h-cold';
      const total = count * ball;
      const pctSum = 100 + hydration + salt + yeast;
      const flour = total / pctSum * 100;
      const water = flour * hydration / 100;
      const saltG = flour * salt / 100;
      const yeastG = flour * yeast / 100;
      const adjYeast = ferment === '4h-room' ? 1 : ferment === '48h-cold' ? 0.5 : 0.75;
      const yeastAdj = yeastG * adjYeast;
      const schedule = ferment === '4h-room'
        ? ['Mix, knead 8-10 minutes, then bulk 2 hours with a fold at 45 and 90 minutes.', 'Ball, rest 1 hour covered, then stretch and bake.']
        : ferment === '48h-cold'
          ? ['Mix and knead, bulk 1 hour at room temperature, then ball and refrigerate 48 hours.', 'Take out 2-3 hours before baking so the balls come to room temperature.']
          : ['Mix and knead, bulk 2 hours at room temperature with two folds, then ball and refrigerate 24 hours.', 'Remove 2 hours before baking; bake at the highest oven temperature you can reach.'];
      return [
        'PIZZA DOUGH',
        count + ' balls x ' + fmt(ball, 0) + ' g = ' + fmt(total, 0) + ' g of dough',
        'Hydration ' + fmt(hydration, 1) + '%, salt ' + fmt(salt, 1) + '%, instant yeast ' + fmt(yeast, 2) + '%',
        '',
        'INGREDIENTS',
        '  Flour:         ' + fmt(flour, 0) + ' g  (100%)',
        '  Water:         ' + fmt(water, 0) + ' g  (' + fmt(hydration, 0) + '%)',
        '  Salt:          ' + fmt(saltG, 1) + ' g  (' + fmt(salt, 2) + '%)',
        '  Instant yeast: ' + fmt(yeastAdj, 2) + ' g  (' + fmt(yeastAdj / flour * 100, 3) + '% adjusted for the schedule)',
        '',
        'Per ball: ' + fmt(flour / count, 0) + ' g flour, ' + fmt(water / count, 0) + ' g water, ' + fmt(saltG / count, 1) + ' g salt, ' + fmt(yeastAdj / count, 2) + ' g yeast.',
        'Total dough check: ' + fmt(flour + water + saltG + yeastAdj, 0) + ' g.',
        '',
        'SCHEDULE (' + ferment + ')',
        schedule.map((s, i) => '  ' + (i + 1) + '. ' + s).join('\n'),
        '',
        'Bake at 500-550 F on a preheated stone or steel for 6-9 minutes. A 250 g ball stretches to about 10-11 in; 350 g gives a 13-14 in pizza.',
      ].join('\n');
    },
  });

  add({
    id: 'smoking-wood-pairing-guide',
    name: 'Smoking Wood Pairing Guide',
    group: 'Cooking Tools',
    desc: 'Pick woods and a mixing ratio for the meat, style and smoke intensity you want.',
    fields: [
      { k: 'meat', l: 'Meat or food', t: 'select', v: 'pork', o: ['beef', 'pork', 'chicken', 'turkey', 'fish', 'lamb', 'vegetables', 'cheese'], opts: ['beef', 'pork', 'chicken', 'turkey', 'fish', 'lamb', 'vegetables', 'cheese'] },
      { k: 'strength', l: 'Smoke intensity', t: 'select', v: 'medium', o: ['light', 'medium', 'heavy'], opts: ['light', 'medium', 'heavy'] },
      { k: 'woods', l: 'Woods you have', t: 'text', v: 'hickory, apple, cherry' },
      { k: 'hours', l: 'Cook length (hours)', t: 'number', v: '6' },
    ],
    run(v) {
      const hours = Math.max(0.25, num(v.hours, 4));
      const have = itemsList(v.woods).map((s) => s.toLowerCase());
      const PAIRS = {
        beef: [['oak', 'classic with brisket, steady and strong'], ['hickory', 'bold, works with short ribs'], ['pecan', 'nutty and milder than hickory'], ['cherry', 'colour and sweetness for burnt ends']],
        pork: [['hickory', 'the barbecue standard for butts and ribs'], ['apple', 'sweet, gentle, great with ribs'], ['cherry', 'deep mahogany colour'], ['pecan', 'nutty mid-weight smoke']],
        chicken: [['apple', 'light and fruity, does not overpower'], ['cherry', 'sweet with good colour'], ['pecan', 'mild and nutty'], ['maple', 'delicate sweetness']],
        turkey: [['apple', 'gentle, keeps the meat light'], ['cherry', 'sweet and colourful'], ['pecan', 'mild nutty backbone'], ['oak', 'use sparingly']],
        fish: [['alder', 'traditional for salmon'], ['apple', 'subtle sweetness'], ['cherry', 'light fruit note'], ['maple', 'delicate and sweet']],
        lamb: [['oak', 'pairs with the strong flavour'], ['hickory', 'bold, use less'], ['pecan', 'nutty and warm'], ['rosemary wood', 'herbal, if you can find it']],
        vegetables: [['apple', 'light and sweet'], ['cherry', 'good colour'], ['alder', 'very mild'], ['pecan', 'nutty']],
        cheese: [['apple', 'mild, 30-60 minutes only'], ['alder', 'delicate'], ['cherry', 'slight sweetness'], ['pecan', 'nutty crust']],
      };
      const list = PAIRS[v.meat] ? PAIRS[v.meat] : PAIRS.pork;
      const strength = v.strength || 'medium';
      const meat = Object.prototype.hasOwnProperty.call({ beef: 1, pork: 1, chicken: 1, turkey: 1, fish: 1, lamb: 1, vegetables: 1, cheese: 1 }, v.meat) ? v.meat : 'pork';
      const chips = hours <= 2 ? 'chips or chunks (chips for under 1 hour)' : 'chunks or split logs';
      const amount = hours <= 2 ? Math.max(1, Math.round(hours * 0.5)) + ' cups of chips, soaked 30 min' : Math.max(1, Math.round(hours / 2)) + ' fist-size chunks, added at the start';
      const ratio = strength === 'light' ? '70% mild wood + 30% strong wood' : strength === 'heavy' ? '50/50 strong and mild, added in two stages' : '60% mild + 40% strong';
      const matches = list.filter((p) => have.some((h) => h.indexOf(p[0].split(' ')[0]) >= 0));
      return [
        'SMOKING WOOD PAIRING',
        'Food: ' + meat + '   Intensity: ' + strength + '   Cook: ' + fmt(hours, 1) + ' hours',
        '',
        'Recommended woods:',
        list.map((p, i) => '  ' + (i + 1) + '. ' + pad(p[0], 12) + p[1]).join('\n'),
        '',
        'Your woods (' + (have.length ? have.join(', ') : 'none listed') + '): ' + (matches.length ? matches.map((m) => m[0]).join(', ') + ' work here.' : 'add one mild wood such as apple or cherry for balance.'),
        'Mix: ' + ratio,
        'Quantity: ' + amount + '; use ' + chips + '.',
        '',
        'Rules:',
        '  - Thin blue smoke is what you want; thick white smoke makes food bitter.',
        '  - Soak chips only for short cooks - wet wood cools the fire in a long cook.',
        '  - Never use softwoods (pine, fir) or treated lumber.',
        '  - Strong woods like mesquite and hickory suit beef; keep them away from fish and poultry.',
      ].join('\n');
    },
  });

  add({
    id: 'sourdough-calculator',
    name: 'Sourdough Calculator',
    group: 'Cooking Tools',
    desc: 'Flour, water, starter and salt weights plus a feeding and bulk schedule.',
    fields: [
      { k: 'flour', l: 'Total flour (g)', t: 'number', v: '500' },
      { k: 'hydration', l: 'Hydration (%)', t: 'number', v: '75' },
      { k: 'starter', l: 'Starter (% of flour)', t: 'number', v: '20' },
      { k: 'salt', l: 'Salt (%)', t: 'number', v: '2' },
      { k: 'temp', l: 'Dough temperature (C)', t: 'number', v: '24' },
    ],
    run(v) {
      const flour = num(v.flour);
      if (!(flour >= 50)) return 'Enter the total flour weight in grams, for example 500.';
      const hydration = clamp(num(v.hydration, 75), 50, 100);
      const starterPct = clamp(num(v.starter, 20), 5, 50);
      const saltPct = clamp(num(v.salt, 2), 0, 4);
      const temp = clamp(num(v.temp, 24), 10, 35);
      const water = flour * hydration / 100;
      const starterG = flour * starterPct / 100;
      const salt = flour * saltPct / 100;
      const starterFlour = starterG / 2;
      const starterWater = starterG / 2;
      const doughFlour = flour - starterFlour;
      const doughWater = water - starterWater;
      const total = flour + water + salt;
      const bulk = 4.5 * Math.pow(2, (24 - temp) / 10);
      const loaves = Math.max(1, Math.round(total / 900));
      return [
        'SOURDOUGH FORMULA',
        fmt(flour, 0) + ' g flour, ' + fmt(hydration, 0) + '% hydration, ' + fmt(starterPct, 0) + '% starter, ' + fmt(saltPct, 1) + '% salt',
        '',
        'INGREDIENTS (final dough)',
        '  Flour:   ' + fmt(flour, 0) + ' g',
        '  Water:   ' + fmt(water, 0) + ' g',
        '  Starter: ' + fmt(starterG, 0) + ' g (100% hydration: ' + fmt(starterFlour, 0) + ' g flour + ' + fmt(starterWater, 0) + ' g water)',
        '  Salt:    ' + fmt(salt, 1) + ' g',
        '  Total dough: ' + fmt(total, 0) + ' g -> ' + loaves + ' loaf/loaves of about ' + fmt(total / loaves, 0) + ' g',
        '',
        'MIX DIRECTLY',
        '  Add ' + fmt(doughFlour, 0) + ' g flour + ' + fmt(doughWater, 0) + ' g water + ' + fmt(starterG, 0) + ' g starter + ' + fmt(salt, 1) + ' g salt.',
        '',
        'SCHEDULE at ' + fmt(temp, 0) + ' C',
        '  1. Feed the starter 4-8 hours ahead so it peaks.',
        '  2. Mix, rest 30 minutes, then add salt with a splash of water.',
        '  3. Bulk ferment about ' + fmt(bulk, 1) + ' hours, with 4 sets of stretch and folds in the first 2 hours.',
        '  4. Shape, then cold retard 12-16 hours (optional but improves flavour).',
        '  5. Bake at 250 C (480 F) covered for 20 minutes, then uncovered 20-25 minutes at 230 C.',
        '',
        'Readiness: look for a 50-75% rise, a domed top and visible bubbles. Temperature is the biggest lever - every 10 C changes the bulk time by roughly half or double.',
      ].join('\n');
    },
  });

  add({
    id: 'sous-vide-calculator',
    name: 'Sous Vide Calculator',
    group: 'Cooking Tools',
    desc: 'Bath temperature and time by protein, thickness and doneness, with sear steps.',
    fields: [
      { k: 'protein', l: 'Protein', t: 'select', v: 'chicken', o: OPT.sous_vide_calculator__protein, opts: OPT.sous_vide_calculator__protein },
      { k: 'thick', l: 'Thickness (in)', t: 'number', v: '1' },
      { k: 'doneness', l: 'Doneness', t: 'select', v: 'medium', o: OPT.sous_vide_calculator__doneness, opts: OPT.sous_vide_calculator__doneness },
      { k: 'qty', l: 'Portions', t: 'number', v: '2' },
    ],
    run(v) {
      const thick = num(v.thick);
      if (!(thick > 0) || thick > 4) return 'Enter a thickness between 0.1 and 4 inches, for example 1.';
      const key = ['chicken', 'steak', 'pork', 'salmon', 'shrimp', 'egg', 'lamb', 'vegetables'].indexOf(v.protein) >= 0 ? v.protein : 'chicken';
      const done = ['rare', 'medium', 'well'].indexOf(v.doneness) >= 0 ? v.doneness : v.doneness === 'well done' ? 'well' : 'medium';
      const TABLE = {
        chicken: { rare: [145, 1.5], medium: [150, 1.5], well: [160, 1.5], label: 'chicken breast' },
        steak: { rare: [125, 1], medium: [135, 1.5], well: [145, 2.5], label: 'beef steak' },
        pork: { rare: [135, 1.5], medium: [140, 1.5], well: [150, 2], label: 'pork chop' },
        salmon: { rare: [115, 0.5], medium: [125, 0.75], well: [135, 1], label: 'salmon' },
        shrimp: { rare: [130, 0.25], medium: [135, 0.4], well: [140, 0.5], label: 'shrimp' },
        egg: { rare: [145, 0.75], medium: [150, 0.9], well: [160, 1], label: 'egg' },
        lamb: { rare: [130, 1.5], medium: [140, 2], well: [150, 3], label: 'lamb' },
        vegetables: { rare: [180, 0.75], medium: [185, 1], well: [190, 1.5], label: 'vegetables' },
      };
      const t = TABLE[key];
      const [temp, base] = t[done];
      const timeFactor = Math.pow(thick, 1.4);
      const hours = base * timeFactor;
      const portions = clamp(Math.round(num(v.qty, 2)), 1, 12);
      const bagSize = portions * 0.5;
      return [
        'SOUS VIDE PLAN',
        t.label + ', ' + fmt(thick, 2) + ' in thick, ' + done + ', ' + portions + ' portion(s)',
        '',
        'Bath: ' + fmt(temp, 1) + ' F  (' + fmt((temp - 32) * 5 / 9, 1) + ' C)',
        'Time: ' + fmt(hours, 2) + ' hours  (' + Math.round(hours * 60) + ' minutes), minimum for this thickness',
        '  Thicker pieces need disproportionately longer: time scales roughly with thickness to the 1.4 power.',
        '',
        'Steps:',
        '  1. Season, seal with ' + fmt(bagSize, 1) + ' L of bag space; use the water displacement method if not vacuum sealing.',
        '  2. Preheat the bath fully, then lower the bag so it is fully submerged.',
        '  3. Hold for the time above; up to 4x that time is safe for most proteins.',
        '  4. Chill in ice water 10 minutes for ' + (key === 'steak' ? 'a better sear crust' : 'food safety before searing') + '.',
        '  5. Sear in a very hot pan 45-60 seconds per side, or with a torch.',
        '',
        'Safety: hold above 130 F for proteins; below that, do not exceed 2 hours total. Poultry needs 145 F+ and pasteurisation time.',
      ].join('\n');
    },
  });

  add({
    id: 'spaghetti-portion-calculator',
    name: 'Spaghetti Portion Calculator',
    group: 'Cooking Tools',
    desc: 'Dry pasta, sauce and water quantities by serving count and appetite.',
    fields: [
      { k: 'servings', l: 'Servings', t: 'number', v: '4' },
      { k: 'appetite', l: 'Appetite', t: 'select', v: 'regular', o: ['light', 'regular', 'hearty'], opts: ['light', 'regular', 'hearty'] },
      { k: 'style', l: 'Sauce style', t: 'select', v: 'tomato', o: OPT.spaghetti_portion_calculator__style, opts: OPT.spaghetti_portion_calculator__style },
      { k: 'main', l: 'Main course or side?', t: 'select', v: 'main', o: OPT.spaghetti_portion_calculator__main, opts: OPT.spaghetti_portion_calculator__main },
    ],
    run(v) {
      const servings = Math.max(1, Math.round(num(v.servings, 4)));
      const per = v.appetite === 'light' ? 2 : v.appetite === 'hearty' ? 4 : 3;
      const factor = v.main === 'side' ? 0.6 : 1;
      const dryOz = servings * per * factor;
      const grams = dryOz * 28.35;
      const SAUCE = { tomato: 0.6, bolognese: 0.8, aglio: 0.25, pesto: 0.35, carbonara: 0.4 };
      const key = Object.prototype.hasOwnProperty.call(SAUCE, v.style) ? v.style : 'tomato';
      const sauceMl = grams * SAUCE[key];
      const water = Math.max(4, Math.ceil(grams / 100));
      const salt = water * 10;
      return [
        'PASTA PORTIONS',
        servings + ' ' + (v.main === 'side' ? 'side' : 'main') + ' serving(s), ' + (v.appetite || 'regular') + ' appetite, ' + key.replace('aglio', 'garlic and oil'),
        '',
        'Dry spaghetti: ' + fmt(dryOz, 1) + ' oz  (' + fmt(grams, 0) + ' g)',
        '  About ' + Math.ceil(dryOz / 2) + ' fistful' + (Math.ceil(dryOz / 2) === 1 ? '' : 's') + '; a 1 lb box serves ' + fmt(16 / per, 1) + ' at this appetite.',
        'Sauce: about ' + fmt(sauceMl, 0) + ' ml (' + fmt(sauceMl / 240, 1) + ' cups)',
        '',
        'Water: ' + water + ' L, salted with ' + fmt(salt, 0) + ' g salt (about ' + fmt(salt / 17, 1) + ' tbsp of fine salt).',
        'Cook 8-10 minutes in rolling water, then finish 1 minute in the sauce with a splash of pasta water.',
        '',
        'Reference: 2 oz (56 g) dry pasta per person is a traditional Italian primo; 3 oz is a US main course. Cooked weight roughly doubles.',
      ].join('\n');
    },
  });

  add({
    id: 'spice-substitution-finder',
    name: 'Spice Substitution Finder',
    group: 'Cooking Tools',
    desc: 'Best replacements for a missing spice, with amounts and flavour notes.',
    fields: [
      { k: 'spice', l: 'Missing spice', t: 'select', v: 'cumin', o: ['cumin', 'cinnamon', 'paprika', 'turmeric', 'coriander', 'oregano', 'thyme', 'chili powder', 'nutmeg', 'saffron', 'cardamom', 'ginger'], opts: ['cumin', 'cinnamon', 'paprika', 'turmeric', 'coriander', 'oregano', 'thyme', 'chili powder', 'nutmeg', 'saffron', 'cardamom', 'ginger'] },
      { k: 'amount', l: 'Amount needed', t: 'number', v: '1' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'tsp', o: ['tsp', 'tbsp'], opts: ['tsp', 'tbsp'] },
    ],
    run(v) {
      const amount = num(v.amount);
      if (!(amount > 0)) return 'Enter the amount of spice the recipe calls for, for example 1 teaspoon.';
      const unit = v.unit === 'tbsp' ? 'tbsp' : 'tsp';
      const SP = {
        cumin: [['ground coriander', 1, 'softer, lemony - good in soups'], ['chili powder', 1, 'adds heat and other spices'], ['caraway', 0.5, 'stronger, use half']],
        cinnamon: [['nutmeg', 0.5, 'sweeter, use half'], ['allspice', 0.5, 'similar warmth'], ['pumpkin pie spice', 1, 'already blended']],
        paprika: [['smoked paprika', 1, 'more smoke, less fruit'], ['ancho chili powder', 0.75, 'mild heat'], ['cayenne plus paprika', 0.25, 'if you only have hot powder']],
        turmeric: [['curry powder', 1.5, 'contains turmeric plus other spices'], ['saffron (pinch)', 0.1, 'colour only, very different flavour']],
        coriander: [['ground cumin', 0.75, 'earthier'], ['caraway', 0.5, 'sharper']],
        oregano: [['marjoram', 1, 'closest match'], ['thyme', 0.75, 'earthier'], ['basil', 1, 'sweeter']],
        thyme: [['oregano', 1, 'stronger, use a little less'], ['marjoram', 1, 'sweeter'], ['sage', 0.5, 'assertive']],
        'chili powder': [['paprika + cumin + cayenne', 1, 'mix 2 parts paprika, 1 cumin, pinch cayenne'], ['cayenne', 0.25, 'heat only']],
        nutmeg: [['cinnamon', 0.5, 'sweeter'], ['allspice', 1, 'rounder'], ['mace', 1, 'the actual source']],
        saffron: [['turmeric', 0.25, 'colour only'], ['annatto', 0.5, 'colour, mild flavour']],
        cardamom: [['cinnamon plus ginger', 1, 'approximates the warmth'], ['allspice', 0.5, 'simpler']],
        ginger: [['allspice', 0.5, 'warm but different'], ['cinnamon plus nutmeg', 1, 'baking substitute'], ['fresh ginger', 0.25, 'use 1/4 the volume, grated']],
      };
      const key = Object.prototype.hasOwnProperty.call(SP, v.spice) ? v.spice : 'cumin';
      const subs = SP[key];
      return [
        'SPICE SUBSTITUTE',
        'Missing: ' + fmt(amount, 2) + ' ' + unit + ' of ' + key,
        '',
        'SUBSTITUTES',
        subs.map((s, i) => '  ' + (i + 1) + '. ' + pad(s[0], 26) + fmt(amount * s[1], 2) + ' ' + unit + '  (' + s[2] + ')').join('\n'),
        '',
        'Best overall: ' + subs[0][0] + ' at ' + fmt(amount * subs[0][1], 2) + ' ' + unit + '.',
        '',
        'Notes:',
        '  - Add substitutes gradually and taste; dry spices bloom in fat and get stronger.',
        '  - Whole spices keep flavour far longer than ground: toast and grind just before use.',
        '  - Colour matters in saffron and turmeric dishes - a substitute will not look the same.',
      ].join('\n');
    },
  });

  add({
    id: 'taco-bar-calculator',
    name: 'Taco Bar Calculator',
    group: 'Cooking Tools',
    desc: 'Meat, tortillas and toppings quantities for a self-serve taco bar.',
    fields: [
      { k: 'guests', l: 'Guests', t: 'number', v: '12' },
      { k: 'tacos', l: 'Tacos per guest', t: 'number', v: '3' },
      { k: 'meat', l: 'Main filling', t: 'select', v: 'beef', o: OPT.taco_bar_calculator__meat, opts: OPT.taco_bar_calculator__meat },
      { k: 'appetite', l: 'Appetite', t: 'select', v: 'regular', o: ['light', 'regular', 'hearty'], opts: ['light', 'regular', 'hearty'] },
    ],
    run(v) {
      const guests = Math.max(1, Math.round(num(v.guests, 12)));
      const baseTacos = v.appetite === 'light' ? 2 : v.appetite === 'hearty' ? 4 : 3;
      const per = clamp(Math.round(num(v.tacos, baseTacos)) || baseTacos, 1, 8);
      const totalTacos = guests * per;
      const OZ = { beef: 3.2, chicken: 3.0, pork: 3.4, shrimp: 3.8, veg: 2.6 };
      const key = Object.prototype.hasOwnProperty.call(OZ, v.meat) ? v.meat : 'beef';
      const label = { beef: 'ground beef', chicken: 'chicken', pork: 'carnitas pork', shrimp: 'shrimp', veg: 'black bean veg' }[key];
      const oz = totalTacos * OZ[key];
      const lb = oz / 16;
      const tortillas = Math.ceil(totalTacos * 1.15);
      const cheese = totalTacos * 0.4;
      const lettuce = totalTacos * 0.3;
      const salsa = guests * 2.5;
      const onion = guests * 0.5;
      return [
        'TACO BAR PLAN',
        guests + ' guests x ' + per + ' tacos = ' + totalTacos + ' tacos (' + label + ')',
        '',
        'Filling: ' + fmt(lb, 1) + ' lb raw (' + fmt(oz / totalTacos, 1) + ' oz cooked per taco)',
        '  Cooking shrinkage: buy ' + fmt(lb * 1.15, 1) + ' lb for beef or pork to end up with the right amount.',
        '',
        'Tortillas: ' + tortillas + ' x 6 in (or ' + Math.ceil(tortillas / 2) + ' x 10 in if people fold bigger ones)',
        '  Plan ' + Math.ceil(tortillas / 12) + ' packages of 12; warm in a dry pan or wrapped in foil in a low oven.',
        '',
        'Toppings:',
        '  Shredded cheese:  ' + fmt(cheese / 16, 1) + ' lb (' + fmt(cheese, 0) + ' oz)',
        '  Shredded lettuce: ' + fmt(lettuce / 16, 1) + ' lb',
        '  Diced onion:      ' + fmt(onion / 16, 1) + ' lb',
        '  Salsa / pico:     ' + fmt(salsa / 16, 1) + ' lb (' + fmt(salsa / 8, 1) + ' cups)',
        '  Sour cream:       ' + fmt(guests * 1.5, 0) + ' oz',
        '  Lime wedges: ' + Math.ceil(guests / 2) + ' limes',
        '',
        'Sides: rice ' + fmt(tortillas * 0.15, 1) + ' cups dry, beans ' + fmt(lb * 0.5, 1) + ' lb dry or ' + Math.ceil(guests / 4) + ' cans.',
        'Drinks: ' + Math.ceil(guests * 2 / 6) + ' bottles or pitchers of agua fresca (6 servings each) plus ice.',
      ].join('\n');
    },
  });

  add({
    id: 'turkey-cooking-time-calculator',
    name: 'Turkey Cooking Time Calculator',
    group: 'Cooking Tools',
    desc: 'Roast time, thaw days, brine and resting plan from turkey weight.',
    fields: [
      { k: 'weight', l: 'Turkey weight (lb)', t: 'number', v: '14' },
      { k: 'stuffed', l: 'Stuffed?', t: 'select', v: 'no', o: OPT.turkey_cooking_time_calculator__stuffed, opts: OPT.turkey_cooking_time_calculator__stuffed },
      { k: 'method', l: 'Method', t: 'select', v: 'oven', o: OPT.turkey_cooking_time_calculator__method, opts: OPT.turkey_cooking_time_calculator__method },
      { k: 'serve', l: 'Serving time', t: 'text', v: '17:00' },
    ],
    run(v) {
      const weight = num(v.weight);
      if (!(weight >= 4) || weight > 30) return 'Enter a turkey weight between 4 and 30 lb, for example 14.';
      const stuffed = v.stuffed === 'yes';
      let rate = stuffed ? 15 : 13;
      if (v.method === 'convection') rate = stuffed ? 13 : 11;
      if (v.method === 'bag') rate = stuffed ? 14 : 12;
      const minutes = weight * rate;
      const lo = Math.round(minutes * 0.9);
      const hi = Math.round(minutes * 1.15);
      const thawDays = Math.ceil(weight / 4);
      const brineHours = Math.round(weight * 1);
      const restMin = 30;
      let serveTxt = '';
      const m = /^(\d{1,2}):(\d{2})$/.exec(String(v.serve || '').trim());
      if (m) {
        const total = (parseInt(m[1], 10) * 60 + parseInt(m[2], 10) - hi - restMin + 1440) % 1440;
        const clock = (mins) => (mins < 10 ? '0' : '') + mins;
        serveTxt = 'To serve at ' + clock(parseInt(m[1], 10)) + ':' + clock(parseInt(m[2], 10)) + ', start roasting by ' + clock(Math.floor(total / 60)) + ':' + clock(total % 60) + ' (allowing the long end of the range plus rest).';
      }
      return [
        'TURKEY TIMING',
        fmt(weight, 1) + ' lb, ' + (stuffed ? 'stuffed' : 'unstuffed') + ', ' + { oven: 'oven at 325 F', convection: 'convection at 325 F', bag: 'oven bag' }[v.method === 'convection' || v.method === 'bag' ? v.method : 'oven'],
        '',
        'Roast at 325 F for ' + lo + '-' + hi + ' minutes (' + fmt(lo / 60, 1) + '-' + fmt(hi / 60, 1) + ' hours).',
        '  Rate: ' + rate + ' minutes per lb; always verify with a thermometer.',
        '  Target: 165 F in the thigh and the thickest part of the breast.',
        '',
        'Prep timeline:',
        '  Thaw in the fridge: ' + thawDays + ' days (24 hours per 4-5 lb).',
        '  Wet brine: ' + brineHours + ' hours, then dry the skin overnight.',
        '  Rest after roasting: ' + restMin + ' minutes tented with foil.',
        serveTxt,
        '',
        'Quick-thaw rule: a cold-water bath (still in its wrapper, water changed every 30 minutes) takes about 30 minutes per pound. Never thaw on the counter.',
        '',
        'Aromatics: 1 onion, 1 lemon, a bunch of thyme and 2 cups of stock in the pan. Baste only if you open the oven anyway - every opening loses 25 F.',
      ].join('\n');
    },
  });

  add({
    id: 'wine-pairing-suggester',
    name: 'Wine Pairing Suggester',
    group: 'Cooking Tools',
    desc: 'Wine styles that suit a dish, with rationale and serving temperature.',
    fields: [
      { k: 'dish', l: 'Dish', t: 'select', v: 'steak', o: OPT.wine_pairing_suggester__dish, opts: OPT.wine_pairing_suggester__dish },
      { k: 'weight', l: 'Dish richness', t: 'select', v: 'rich', o: ['light', 'medium', 'rich'], opts: ['light', 'medium', 'rich'] },
      { k: 'budget', l: 'Budget per bottle ($)', t: 'number', v: '25' },
    ],
    run(v) {
      const budget = num(v.budget, 25);
      if (!(budget > 0)) return 'Enter a budget per bottle above 0, or leave the default to see price bands.';
      const PAIRS = {
        steak: [['Cabernet Sauvignon', 'tannin cuts through marbled fat', '65-68 F'], ['Malbec', 'plush fruit with grilled beef', '64-66 F'], ['Syrah', 'pepper and smoke with char', '64-66 F']],
        lamb: [['Rioja Reserva', 'tempranillo and oak suit roast lamb', '64-66 F'], ['Grenache blend', 'herbal red fruit with herbs', '62-65 F'], ['Bordeaux blend', 'structure for a rack of lamb', '64-66 F']],
        salmon: [['Pinot Noir', 'light red that will not overpower oily fish', '55-58 F'], ['Chardonnay', 'butter and oak match the richness', '50-54 F'], ['Rosé', 'fresh and safe with grilled salmon', '45-50 F']],
        whitefish: [['Sauvignon Blanc', 'acid and citrus lift delicate fish', '45-48 F'], ['Albariño', 'salty minerality for shellfish', '45-48 F'], ['Unoaked Chardonnay', 'texture without heavy oak', '48-52 F']],
        'pasta-tomato': [['Sangiovese', 'classic with tomato and herbs', '60-64 F'], ['Barbera', 'high acid, low tannin', '58-62 F'], ['Montepulciano', 'value red for pizza and pasta', '58-62 F']],
        chicken: [['Chardonnay', 'buttery roast chicken classic', '50-54 F'], ['Pinot Noir', 'versatile with herbs', '55-58 F'], ['Chenin Blanc', 'acid and honeyed weight', '48-52 F']],
        spicy: [['Riesling off-dry', 'sugar tames chilli heat', '45-48 F'], ['Gewürztraminer', 'aromatic, handles spice', '45-48 F'], ['Beaujolais', 'low tannin, chilled lightly', '55 F']],
        sushi: [['Champagne', 'bubbles and acid cleanse the palate', '45-48 F'], ['Junmai Ginjo sake', 'rice and umami match', '50-55 F'], ['Muscadet', 'crisp with raw fish', '45-48 F']],
        cheese: [['Port', 'classic with blue cheese', '60-64 F'], ['Chenin Blanc', 'sweet-sour balance with aged cheese', '48-52 F'], ['Champagne', 'works across a whole board', '45-48 F']],
        chocolate: [['Banyuls or Port', 'sweetness matches the dessert', '60-64 F'], ['Brachetto', 'light sparkling red with chocolate', '45-50 F'], ['Rum barrel Zinfandel', 'rich jam with dark chocolate', '62-66 F']],
        salad: [['Sauvignon Blanc', 'herbaceous match for greens', '45-48 F'], ['Dry Rosé', 'light enough not to fight vinegar', '45-50 F'], ['Grüner Veltliner', 'pepper note with vinaigrette', '45-48 F']],
        pizza: [['Chianti', 'acid and tannin with tomato', '58-62 F'], ['Lambrusco', 'fizzy and low tannin', '50-55 F'], ['Nero d\'Avola', 'value red for pizza night', '58-62 F']],
      };
      const key = Object.prototype.hasOwnProperty.call(PAIRS, v.dish) ? v.dish : 'steak';
      const list = PAIRS[key];
      const weight = v.weight || 'rich';
      const tier = budget < 15 ? 'everyday' : budget < 30 ? 'mid-range' : budget < 60 ? 'premium' : 'fine wine';
      return [
        'WINE PAIRING',
        'Dish: ' + key.replace('whitefish', 'white fish').replace('pasta-tomato', 'tomato pasta').replace('chicken', 'roast chicken') + ' (' + weight + ')   Budget: $' + fmt(budget, 0) + ' per bottle (' + tier + ' tier)',
        '',
        'RECOMMENDATIONS',
        list.map((p, i) => '  ' + (i + 1) + '. ' + pad(p[0], 20) + 'serve at ' + p[2] + '\n     ' + p[1]).join('\n'),
        '',
        'Pairing logic:',
        '  - Match weight: a ' + weight + ' dish needs a ' + weight + ' wine, otherwise one dominates.',
        '  - Acid cuts fat; tannin binds protein; sweetness tames heat; salt in food softens tannin.',
        '  - ' + (weight === 'rich' ? 'Rich dishes tolerate oak and higher alcohol.' : weight === 'light' ? 'Light dishes are overwhelmed by high-alcohol wines - pick 12% or under.' : 'Medium dishes are the most flexible; avoid extremes of oak or sugar.'),
        '',
        'Serving: reds 60-66 F (cooler than most rooms), whites 45-52 F, sparkling 45 F. Open reds 30-60 minutes before serving.',
      ].join('\n');
    },
  });

  add({
    id: 'yeast-conversion-calculator',
    name: 'Yeast Conversion Calculator',
    group: 'Cooking Tools',
    desc: 'Convert between fresh, active dry, instant and sourdough starter equivalents.',
    fields: [
      { k: 'amount', l: 'Amount', t: 'number', v: '7' },
      { k: 'from', l: 'From', t: 'select', v: 'instant', o: OPT.yeast_conversion_calculator__from, opts: OPT.yeast_conversion_calculator__from },
      { k: 'to', l: 'To', t: 'select', v: 'fresh', o: OPT.yeast_conversion_calculator__to, opts: OPT.yeast_conversion_calculator__to },
      { k: 'flour', l: 'Recipe flour weight (g)', t: 'number', v: '500' },
    ],
    run(v) {
      const amount = num(v.amount);
      if (!(amount > 0)) return 'Enter the yeast amount in grams, for example 7 g of instant yeast.';
      const from = ['instant', 'active', 'fresh', 'starter'].indexOf(v.from) >= 0 ? v.from : 'instant';
      const to = ['instant', 'active', 'fresh'].indexOf(v.to) >= 0 ? v.to : 'fresh';
      // grams of fresh yeast equivalent
      const fresh = from === 'fresh' ? amount : from === 'instant' ? amount * 3 : from === 'active' ? amount * 2.4 : amount * 0.12;
      const instant = fresh / 3;
      const active = fresh / 2.4;
      const starter = fresh / 0.12;
      const flour = Math.max(0, num(v.flour, 500));
      const pctOfFlour = flour > 0 ? instant / flour * 100 : 0;
      const chosen = to === 'fresh' ? fresh : to === 'instant' ? instant : active;
      return [
        'YEAST CONVERSION',
        fmt(amount, 2) + ' g of ' + { instant: 'instant yeast', active: 'active dry yeast', fresh: 'fresh cake yeast', starter: 'sourdough starter' }[from],
        '',
        'Equals:',
        '  Instant / bread machine yeast: ' + fmt(instant, 2) + ' g',
        '  Active dry yeast:              ' + fmt(active, 2) + ' g',
        '  Fresh (cake) yeast:            ' + fmt(fresh, 2) + ' g',
        '  100% sourdough starter:        ' + fmt(starter, 0) + ' g  (and remove ' + fmt(starter / 2, 0) + ' g flour + ' + fmt(starter / 2, 0) + ' g water from the recipe)',
        '',
        'Converted amount (' + to + '): ' + fmt(chosen, 2) + ' g',
        'In teaspoons: about ' + fmt(chosen / (to === 'fresh' ? 3.4 : 3.1), 2) + ' tsp (' + (to === 'fresh' ? 'cake yeast runs about 3.4 g per tsp' : 'instant and active dry both weigh about 3.1 g per tsp') + ').',
        flour > 0 ? 'That is ' + fmt(pctOfFlour, 2) + '% of ' + fmt(flour, 0) + ' g of flour; a straight dough uses 0.5-1%, less for long ferments.' : '',
        '',
        'Rules of thumb:',
        '  - Fresh to dry is 3:1 by weight; active dry is 25% weaker than instant.',
        '  - Active dry should be proofed in warm water (100-110 F) with a pinch of sugar; instant goes straight into the flour.',
        '  - Cold, retarded doughs with 0.2% instant yeast need 12-24 hours to rise.',
        '  - For a 12-hour poolish use 0.1% instant yeast of the flour weight.',
      ].filter((s) => s !== '').join('\n');
    },
  });

  /* -------------------------------------------------------------------- crafts */

  const FONT5x7 = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
    '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
    '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
    '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    "'": ['00100', '00100', '00000', '00000', '00000', '00000', '00000'],
  };

  add({
    id: 'beading-pattern-calculator',
    name: 'Beading Pattern Calculator',
    group: 'Craft Tools',
    desc: 'Repeats, bead counts and thread length for a bead-weaving pattern.',
    fields: [
      { k: 'wrist', l: 'Finished length (in)', t: 'number', v: '7' },
      { k: 'pattern', l: 'Bead widths per repeat (mm, comma separated)', t: 'text', v: '8, 6, 8, 6, 4' },
      { k: 'clasp', l: 'Clasp and finish allowance (in)', t: 'number', v: '0.75' },
      { k: 'quantities', l: 'Beads per pattern step', t: 'text', v: '1, 2, 1, 2, 1' },
      { k: 'thread', l: 'Thread diameter (mm)', t: 'number', v: '0.2' },
    ],
    run(v) {
      const len = num(v.wrist);
      if (!(len > 0)) return 'Enter the finished length in inches, for example 7 for a bracelet.';
      const widths = numList(v.pattern).filter((x) => x > 0 && x <= 60);
      if (!widths.length) return 'Enter the bead widths of one pattern repeat in millimetres, for example 8, 6, 8, 6.';
      const qtys = numList(v.quantities);
      const clasp = Math.max(0, num(v.clasp, 0.75));
      const thread = num(v.thread, 0.2);
      const usable = Math.max(0, len - clasp) * 25.4;
      const repeatMM = widths.reduce((s, w) => s + w, 0);
      const repeats = Math.floor(usable / repeatMM);
      const used = repeats * repeatMM;
      const tail = usable - used;
      const beadsPerRepeat = widths.length;
      const totalBeads = repeats * beadsPerRepeat;
      const threadLen = len * 3 + 18;
      const beadsPerWidth = widths.map((w, i) => {
        const q = qtys[i] !== undefined ? qtys[i] : 1;
        return [fmt(w, 1) + ' mm', String(Math.round(repeats * q)), String(Math.round(repeats * q * 1.1))];
      });
      return [
        'BEADING PLAN',
        'Finished length ' + fmt(len, 2) + ' in, clasp allowance ' + fmt(clasp, 2) + ' in',
        'Pattern repeat: ' + widths.map((w) => fmt(w, 1)).join(' + ') + ' = ' + fmt(repeatMM, 1) + ' mm (' + fmt(widths.length, 0) + ' beads)',
        '',
        'Repeats: ' + repeats + '  (' + fmt(used, 1) + ' mm used, ' + fmt(tail, 1) + ' mm left for a bead or a small gap)',
        'Beads in the main strand: ' + totalBeads,
        'Thread: ' + fmt(threadLen, 0) + ' in (' + fmt(threadLen * 2.54, 0) + ' cm) of ' + fmt(thread, 2) + ' mm thread, doubled if you weave on a loom',
        '',
        'BEAD COUNT BY SIZE (buy 10% extra)',
        table(['Bead', 'Need', 'Buy'], beadsPerWidth, [9, 7, 6]),
        '',
        'Notes:',
        '  - Add a bead to the count if the remaining ' + fmt(tail, 1) + ' mm can take a 4 mm spacer.',
        '  - 8 mm beads dominate the look: keep the small beads in pairs for a balanced repeat.',
        '  - Needle: a size 10-12 beading needle for 0.2 mm thread; pull thread through beeswax to stop fraying.',
        '  - Finish with a ladder stitch into the clasp, then weave back through 3 beads before knotting.',
      ].join('\n');
    },
  });

  add({
    id: 'crochet-hook-size-converter',
    name: 'Crochet Hook Size Converter',
    group: 'Craft Tools',
    desc: 'Convert crochet hook sizes between metric, US and UK numbering.',
    fields: [
      { k: 'size', l: 'Hook size', t: 'number', v: '4' },
      { k: 'unit', l: 'Known as', t: 'select', v: 'mm', o: OPT.crochet_hook_size_converter__unit, opts: OPT.crochet_hook_size_converter__unit },
    ],
    run(v) {
      const size = num(v.size);
      if (!(size > 0)) return 'Enter the hook size you know, for example 4 for a 4 mm hook.';
      const unit = v.unit || 'mm';
      const TABLE = [
        [1.5, '-', '14'], [1.75, '-', '13'], [2.0, '-', '12'], [2.25, 'B/1', '11'],
        [2.5, 'C/2', '10'], [2.75, 'C/2', '10'], [3.0, 'D/3', '9'], [3.25, 'D/3', '8'],
        [3.5, 'E/4', '7'], [3.75, 'F/5', '6'], [4.0, 'G/6', '5'], [4.5, '7', '4'],
        [5.0, 'H/8', '3'], [5.5, 'I/9', '2'], [6.0, 'J/10', '1'], [6.5, 'K/10.5', '0'],
        [7.0, '-', '00'], [8.0, 'L/11', '000'], [9.0, 'M/13', '000'], [10.0, 'N/P/15', '000'],
      ];
      let knownMM = size;
      if (unit === 'us') {
        const wanted = String(size);
        const row = TABLE.find((r) => r[1].split('/').indexOf(wanted) >= 0 || r[1] === wanted);
        knownMM = row ? row[0] : NaN;
      } else if (unit === 'uk') {
        const row = TABLE.find((r) => r[2] === String(size));
        knownMM = row ? row[0] : NaN;
      }
      if (!Number.isFinite(knownMM)) {
        return [
          'CROCHET HOOK SIZE',
          'No standard hook matches "' + String(v.size == null ? '' : v.size) + '" in that numbering.',
          'Try a metric value (2.0-10.0 mm) or a US letter (B to N) instead.',
        ].join('\n');
      }
      const nearest = TABLE.reduce((best, r) => (Math.abs(r[0] - knownMM) < Math.abs(best[0] - knownMM) ? r : best), TABLE[0]);
      const rows = TABLE.map((r) => [fmt(r[0], 2) + ' mm', r[1], r[2], Math.abs(r[0] - knownMM) < 0.01 ? '<==' : '']);
      return [
        'CROCHET HOOK SIZE',
        'Input: ' + fmt(size, 2) + ' (' + unit + ')',
        '',
        'Metric: ' + fmt(nearest[0], 2) + ' mm',
        'US:     ' + (nearest[1] === '-' ? 'no US equivalent' : nearest[1]),
        'UK:     ' + nearest[2],
        '',
        'CONVERSION TABLE',
        table(['Metric', 'US', 'UK', ''], rows, [8, 8, 4, 3]),
        '',
        'Hook size is a starting point, not a rule: always swatch. The same yarn at the same tension can need a hook one size different from the label, and UK numbers run opposite to US letters.',
      ].join('\n');
    },
  });

  add({
    id: 'cross-stitch-floss-calculator',
    name: 'Cross-Stitch Floss Calculator',
    group: 'Craft Tools',
    desc: 'Thread length and skeins of floss for a stitch count, fabric count and strand number.',
    fields: [
      { k: 'stitches', l: 'Stitch count', t: 'number', v: '2000' },
      { k: 'count', l: 'Fabric count (stitches per inch)', t: 'number', v: '14' },
      { k: 'strands', l: 'Strands used', t: 'number', v: '2' },
      { k: 'colours', l: 'Number of colours', t: 'number', v: '8' },
      { k: 'waste', l: 'Waste and tails (%)', t: 'number', v: '20' },
    ],
    run(v) {
      const stitches = num(v.stitches);
      const count = num(v.count);
      if (!(stitches > 0)) return 'Enter the total stitch count, for example 2000.';
      if (!(count > 0)) return 'Enter the fabric count in stitches per inch, for example 14 for 14-count Aida.';
      const strands = clamp(Math.round(num(v.strands, 2)), 1, 6);
      const colours = clamp(Math.round(num(v.colours, 8)), 1, 120);
      const waste = clamp(num(v.waste, 20), 0, 60);
      const stitchIn = 1 / count;
      const perStitchIn = stitchIn * 2.2 * strands;
      const totalIn = stitches * perStitchIn * (1 + waste / 100);
      const skeinIn = 8 * 39.3701;
      const skeins = Math.ceil(totalIn / skeinIn);
      const perColour = Math.ceil(skeins / colours);
      return [
        'FLOSS ESTIMATE',
        fmt(stitches, 0) + ' stitches on ' + fmt(count, 0) + '-count fabric, ' + strands + ' strand(s), ' + colours + ' colours',
        '',
        'Stitch size: ' + fmt(stitchIn * 25.4, 2) + ' mm (' + fmt(stitchIn, 3) + ' in)',
        'Thread per stitch: ' + fmt(perStitchIn, 3) + ' in (' + fmt(perStitchIn * 25.4, 1) + ' mm)',
        'Total thread: ' + fmt(totalIn / 12, 1) + ' ft  (' + fmt(totalIn / 39.3701, 2) + ' m) with ' + fmt(waste, 0) + '% waste',
        '',
        'Skeins (8 m / 8.7 yd each): ' + skeins,
        '  Average per colour: ' + perColour + ' skein(s); buy 2 for the dominant colour and 1 for accents.',
        '',
        'Notes:',
        '  - A 14-count fabric uses 2 strands for full coverage; 18-count usually needs 2, 22-count 1-2.',
        '  - Blended needles (railroading) and loop starts waste less thread than knots.',
        '  - Parking and working in blocks reduces thread waste well below the 20% allowance.',
        '  - Long stitches and backstitch use roughly 1.5x the thread of a cross stitch, so add 10% if the chart is heavy on outlines.',
      ].join('\n');
    },
  });

  add({
    id: 'cross-stitch-pattern-maker',
    name: 'Cross Stitch Pattern Maker',
    group: 'Craft Tools',
    desc: 'Turn a word into a stitch-by-stitch grid with dimensions and fabric size.',
    fields: [
      { k: 'text', l: 'Word or short phrase', t: 'text', v: 'HELLO' },
      { k: 'count', l: 'Fabric count', t: 'number', v: '14' },
      { k: 'spacing', l: 'Spaces between letters', t: 'number', v: '1' },
      { k: 'margin', l: 'Border rows', t: 'number', v: '1' },
    ],
    run(v) {
      const raw = String(v.text == null ? '' : v.text).toUpperCase().replace(/\s+/g, ' ').trim();
      const text = raw.slice(0, 14);
      if (!text) return 'Type a word or short phrase (up to 14 characters) to build a chart.';
      const count = clamp(Math.round(num(v.count, 14)), 5, 32);
      const spacing = clamp(Math.round(num(v.spacing, 1)), 0, 4);
      const margin = clamp(Math.round(num(v.margin, 1)), 0, 6);
      const glyphs = [];
      for (let i = 0; i < text.length; i += 1) {
        const ch = text.charAt(i);
        const g = FONT5x7[ch] || FONT5x7['?'];
        glyphs.push(g);
      }
      const width = text.length * 5 + Math.max(0, text.length - 1) * spacing;
      const rows = [];
      for (let m = 0; m < margin; m += 1) rows.push('.'.repeat(width + margin * 2));
      for (let r = 0; r < 7; r += 1) {
        let line = '.'.repeat(margin);
        for (let i = 0; i < glyphs.length; i += 1) {
          const g = glyphs[i];
          line += g[r].replace(/0/g, '.').replace(/1/g, '#');
          if (i < glyphs.length - 1) line += '.'.repeat(spacing);
        }
        line += '.'.repeat(margin);
        rows.push(line);
      }
      for (let m = 0; m < margin; m += 1) rows.push('.'.repeat(width + margin * 2));
      const height = rows.length;
      const stitched = rows.join('').split('').filter((c) => c === '#').length;
      const fabricW = width / count + 4;
      const fabricH = height / count + 4;
      const numbered = rows.map((line, i) => pad(String(i + 1), 2) + ' ' + line);
      return [
        'CROSS STITCH CHART',
        '"' + text + '"  ->  ' + width + ' x ' + height + ' stitches (' + stitched + ' stitched squares)',
        'Fabric: ' + fmt(count, 0) + '-count Aida, design area ' + fmt(width / count, 2) + ' x ' + fmt(height / count, 2) + ' in',
        'Cut size with a 2 in margin: ' + fmt(fabricW, 1) + ' x ' + fmt(fabricH, 1) + ' in',
        '',
        numbered.join('\n'),
        '',
        '# = one cross stitch, . = bare fabric. Letters are 5 stitches wide and 7 tall; add backstitch at half stitches for a smoother look.',
        'Centre the design: mark the fabric centre by folding in quarters, then count ' + Math.ceil(width / 2) + ' left and ' + Math.ceil(height / 2) + ' up from the middle.',
      ].join('\n');
    },
  });

  add({
    id: 'cross-stitch-size-calculator',
    name: 'Cross-Stitch Size Calculator',
    group: 'Craft Tools',
    desc: 'Finished design size and fabric cut size for a stitch count on any fabric count.',
    fields: [
      { k: 'w', l: 'Design width (stitches)', t: 'number', v: '120' },
      { k: 'h', l: 'Design height (stitches)', t: 'number', v: '90' },
      { k: 'count', l: 'Fabric count', t: 'number', v: '14' },
      { k: 'margin', l: 'Margin each side (in)', t: 'number', v: '3' },
      { k: 'over', l: 'Stitches over threads', t: 'select', v: '1', o: OPT.cross_stitch_size_calculator__over, opts: OPT.cross_stitch_size_calculator__over },
    ],
    run(v) {
      const w = num(v.w);
      const h = num(v.h);
      if (!(w > 0) || !(h > 0)) return 'Enter the design width and height in stitches, for example 120 x 90.';
      const count = num(v.count, 14);
      if (!(count > 0)) return 'Enter the fabric count in stitches per inch, for example 14.';
      const margin = Math.max(0, num(v.margin, 3));
      const over = v.over === '2' ? 2 : 1;
      const effCount = count / over;
      const designW = w / effCount;
      const designH = h / effCount;
      const cutW = designW + margin * 2;
      const cutH = designH + margin * 2;
      const alt = [11, 14, 16, 18, 25].map((c) => [String(c) + '-count', fmt(w / (c / over), 1) + ' x ' + fmt(h / (c / over), 1) + ' in']);
      return [
        'CROSS-STITCH SIZE',
        'Design: ' + fmt(w, 0) + ' x ' + fmt(h, 0) + ' stitches',
        'Fabric: ' + fmt(count, 0) + '-count' + (over === 2 ? ' worked over 2 threads' : ' Aida') + ' = ' + fmt(effCount, 1) + ' stitches per inch',
        '',
        'Design area: ' + fmt(designW, 2) + ' x ' + fmt(designH, 2) + ' in (' + fmt(designW * 2.54, 1) + ' x ' + fmt(designH * 2.54, 1) + ' cm)',
        'Cut fabric: ' + fmt(cutW, 1) + ' x ' + fmt(cutH, 1) + ' in with a ' + fmt(margin, 1) + ' in margin',
        'Fabric area: ' + fmt(cutW * cutH, 0) + ' sq in',
        '',
        'Same design on other counts:',
        table(['Fabric', 'Design size'], alt, [10, 18]),
        '',
        'Margin guidance: 2 in is the minimum for framing, 3 in is comfortable, and 4 in lets you use a hoop and still frame. Linen frays - overcast the edges before you start.',
      ].join('\n');
    },
  });

  add({
    id: 'embroidery-thread-length-calculator',
    name: 'Embroidery Thread Length Calculator',
    group: 'Craft Tools',
    desc: 'Thread and skein quantities from stitch count, stitch type and strands.',
    fields: [
      { k: 'stitches', l: 'Number of stitches', t: 'number', v: '1500' },
      { k: 'type', l: 'Stitch type', t: 'select', v: 'satin', o: OPT.embroidery_thread_length_calculator__type, opts: OPT.embroidery_thread_length_calculator__type },
      { k: 'length', l: 'Average stitch length (in)', t: 'number', v: '0.35' },
      { k: 'strands', l: 'Strands', t: 'number', v: '2' },
      { k: 'colors', l: 'Colours', t: 'number', v: '6' },
    ],
    run(v) {
      const stitches = num(v.stitches);
      if (!(stitches > 0)) return 'Enter the number of stitches in the design, for example 1500.';
      const length = num(v.length, 0.35);
      if (!(length > 0)) return 'Enter the average stitch length in inches, for example 0.35.';
      const strands = clamp(Math.round(num(v.strands, 2)), 1, 6);
      const colors = clamp(Math.round(num(v.colors, 6)), 1, 60);
      const TYPE = { cross: [4, 'cross stitch'], satin: [2, 'satin stitch'], back: [1.15, 'backstitch'], chain: [3.2, 'chain stitch'], french: [0.8, 'french knot'] };
      const t = TYPE[v.type] ? TYPE[v.type] : TYPE.satin;
      const perStitch = length * t[0] * strands;
      const totalIn = stitches * perStitch * 1.2;
      const skeins = Math.ceil(totalIn / 314.96);
      return [
        'EMBROIDERY THREAD',
        fmt(stitches, 0) + ' ' + t[1] + ' at ' + fmt(length, 2) + ' in, ' + strands + ' strand(s), ' + colors + ' colours',
        '',
        'Thread per stitch: ' + fmt(perStitch, 3) + ' in',
        'Total thread: ' + fmt(totalIn / 12, 1) + ' ft  (' + fmt(totalIn / 39.3701, 2) + ' m)' + ' with 20% for tails and starting',
        'Skeins (8 m): ' + skeins + '  ->  about ' + fmt(skeins / colors, 1) + ' per colour',
        '',
        'Practical notes:',
        '  - Work with strands 18 in or shorter; longer strands fray and pill.',
        '  - ' + (strands >= 3 ? 'Three or more strands need a larger needle (size 3-5) or the fabric puckers.' : 'Two strands is the all-purpose weight for most surface embroidery.'),
        '  - Satin stitch covers area but uses far more thread per square inch than outline stitches.',
        '  - Keep colour changes to a minimum: each change loses 4-6 in to the needle.',
        '  - One 8 m skein covers about ' + fmt(314.96 / perStitch, 0) + ' stitches at this rate; buy a spare of the dominant colour.',
      ].join('\n');
    },
  });

  add({
    id: 'fabric-calculator-sewing-quilting',
    name: 'Fabric Calculator',
    group: 'Craft Tools',
    desc: 'Yardage for quilt tops, backing, curtains and simple garments from finished sizes.',
    fields: [
      { k: 'project', l: 'Project', t: 'select', v: 'quilt', o: OPT.fabric_calculator_sewing_quilting__project, opts: OPT.fabric_calculator_sewing_quilting__project },
      { k: 'w', l: 'Finished width (in)', t: 'number', v: '60' },
      { k: 'h', l: 'Finished height (in)', t: 'number', v: '72' },
      { k: 'bolt', l: 'Fabric width (in)', t: 'number', v: '44' },
      { k: 'full', l: 'Curtain fullness (x)', t: 'number', v: '2' },
      { k: 'waste', l: 'Waste and shrinkage (%)', t: 'number', v: '15' },
    ],
    run(v) {
      const w = num(v.w);
      const h = num(v.h);
      if (!(w > 0) || !(h > 0)) return 'Enter the finished width and height in inches, for example 60 x 72.';
      const bolt = num(v.bolt, 44);
      if (!(bolt > 0)) return 'Enter the usable fabric width in inches, for example 44 for quilting cotton.';
      const full = Math.max(1, num(v.full, 2));
      const waste = clamp(num(v.waste, 15), 0, 40);
      const usable = bolt;
      const project = v.project || 'quilt';
      let yards = 0;
      let detail = [];
      if (project === 'curtains') {
        const panelWidth = w * full;
        const panels = Math.max(1, Math.ceil(panelWidth / usable));
        const panelLen = h + 10;
        yards = panels * panelLen / 36;
        detail = [
          'Panels: ' + panels + ' at ' + fmt(usable, 0) + ' in wide (fullness ' + fmt(full, 1) + 'x on ' + fmt(w, 0) + ' in of rod)',
          'Cut length per panel: ' + fmt(panelLen, 0) + ' in (finished ' + fmt(h, 0) + ' in + 8 in hem + 2 in header)',
          'Lining: same yardage if lined',
        ];
      } else if (project === 'backing') {
        const cutW = w + 8;
        const cutH = h + 8;
        const strips = Math.ceil(cutW / usable);
        yards = strips * cutH / 36;
        detail = [
          'Backing cut: ' + fmt(cutW, 0) + ' x ' + fmt(cutH, 0) + ' in (4 in overhang each side)',
          'Strips across the bolt: ' + strips + ' (piece with a 1/2 in seam)',
          'Binding: add about ' + fmt((2 * (w + h) + 12) / 36, 1) + ' yd of 2.5 in strips',
        ];
      } else if (project === 'tote' || project === 'garment') {
        const factor = project === 'tote' ? 1.6 : 2.1;
        yards = (w * h * factor) / (usable * 36);
        detail = [
          'Pieces: ' + (project === 'tote' ? '2 body, 2 lining, 2 handles' : 'front, back, 2 sleeves, facings'),
          'Layout allows ' + (project === 'tote' ? 'a 1.5x area allowance for handles and lining' : 'roughly twice the body area for sleeves and facings'),
        ];
      } else {
        const pieces = Math.max(1, Math.ceil(w / 10) * Math.ceil(h / 10));
        yards = (w * h) / (usable * 36);
        detail = [
          'Top area: ' + fmt(w * h / 144, 1) + ' sq ft; roughly ' + pieces + ' fat quarters, ' + Math.ceil(w * h / 36) + ' squares of 6 in, or ' + Math.ceil(w * h / 144) + ' charm packs',
          'Block grid: ' + Math.ceil(w / 10) + ' x ' + Math.ceil(h / 10) + ' of 10 in blocks',
        ];
      }
      const total = yards * (1 + waste / 100);
      return [
        'FABRIC YARDAGE',
        project + ': ' + fmt(w, 0) + ' x ' + fmt(h, 0) + ' in, ' + fmt(bolt, 0) + ' in wide fabric',
        '',
        ...detail.map((d) => '  ' + d),
        '',
        'Base yardage: ' + fmt(yards, 2) + ' yd',
        'With ' + fmt(waste, 0) + '% waste and shrinkage: ' + fmt(total, 2) + ' yd',
        'Buy: ' + fmt(Math.ceil(total * 4) / 4, 2) + ' yd (quarter-yard increments)',
        '',
        'Cutting note: pre-wash and press before cutting. Directional prints need extra yardage because every piece must run the same way; add 10-20% if the print has an obvious up direction.',
      ].join('\n');
    },
  });

  add({
    id: 'knitting-needle-size-converter',
    name: 'Knitting Needle Size Converter',
    group: 'Craft Tools',
    desc: 'Convert knitting needle sizes between metric, US, UK and Japanese numbers.',
    fields: [
      { k: 'size', l: 'Needle size', t: 'number', v: '4' },
      { k: 'unit', l: 'Known as', t: 'select', v: 'mm', o: OPT.knitting_needle_size_converter__unit, opts: OPT.knitting_needle_size_converter__unit },
    ],
    run(v) {
      const size = num(v.size);
      if (!(size > 0)) return 'Enter the needle size you know, for example 4 for a 4 mm needle.';
      const unit = v.unit || 'mm';
      const TABLE = [
        [2.0, '0', '14'], [2.25, '1', '13'], [2.5, '1.5', '13'], [2.75, '2', '12'],
        [3.0, '2.5', '11'], [3.25, '3', '10'], [3.5, '4', '9'], [3.75, '5', '9'],
        [4.0, '6', '8'], [4.5, '7', '7'], [5.0, '8', '6'], [5.5, '9', '5'],
        [6.0, '10', '4'], [6.5, '10.5', '3'], [7.0, '10.75', '2'], [8.0, '11', '0'],
        [9.0, '13', '00'], [10.0, '15', '000'], [12.0, '17', '-'],
      ];
      let mm = size;
      if (unit === 'us' || unit === 'uk') {
        const row = TABLE.find((r) => r[1] === String(size) || r[2] === String(size));
        mm = row ? row[0] : NaN;
      } else if (unit === 'jp') {
        mm = 2.1 + 0.3 * (size - 1);
      }
      if (!Number.isFinite(mm)) {
        return ['KNITTING NEEDLE SIZE', 'No standard needle matches "' + String(v.size == null ? '' : v.size) + '" in that numbering.', 'Use a metric size between 2 and 12 mm, or a US number 0-17.'].join('\n');
      }
      const nearest = TABLE.reduce((b, r) => (Math.abs(r[0] - mm) < Math.abs(b[0] - mm) ? r : b), TABLE[0]);
      const jp = Math.round((nearest[0] - 2.1) / 0.3) + 1;
      const rows = TABLE.map((r) => [fmt(r[0], 2) + ' mm', r[1], r[2], Math.abs(r[0] - nearest[0]) < 0.01 ? '<==' : '']);
      return [
        'KNITTING NEEDLE SIZE',
        'Input: ' + fmt(size, 2) + ' (' + unit + ')',
        '',
        'Metric: ' + fmt(nearest[0], 2) + ' mm',
        'US:     ' + nearest[1],
        'UK:     ' + (nearest[2] === '-' ? 'no equivalent' : nearest[2]),
        'Japan:  ' + (jp > 0 ? String(jp) : 'n/a'),
        '',
        'CONVERSION TABLE',
        table(['Metric', 'US', 'UK', ''], rows, [8, 6, 4, 3]),
        '',
        'US sizes are numbers, UK sizes run in the opposite direction, and Japanese sizes are sequential from 2.1 mm. Always swatch: needle material and the way you hold the yarn change gauge more than a size label does.',
      ].join('\n');
    },
  });

  add({
    id: 'knitting-pattern-calculator',
    name: 'Knitting Pattern Calculator',
    group: 'Craft Tools',
    desc: 'Cast-on stitches, row counts and shaping rates from gauge and finished size.',
    fields: [
      { k: 'sts', l: 'Gauge: stitches per 4 in', t: 'number', v: '22' },
      { k: 'rows', l: 'Gauge: rows per 4 in', t: 'number', v: '30' },
      { k: 'width', l: 'Finished width (in)', t: 'number', v: '20' },
      { k: 'height', l: 'Finished height (in)', t: 'number', v: '24' },
      { k: 'repeat', l: 'Pattern repeat (stitches)', t: 'number', v: '6' },
      { k: 'edge', l: 'Selvedge stitches', t: 'number', v: '1' },
    ],
    run(v) {
      const sts = num(v.sts);
      const rowsG = num(v.rows);
      const width = num(v.width);
      const height = num(v.height);
      if (!(sts > 0) || !(rowsG > 0)) return 'Enter your gauge in stitches and rows per 4 inches, for example 22 and 30.';
      if (!(width > 0) || !(height > 0)) return 'Enter the finished width and height in inches, for example 20 x 24.';
      const repeat = clamp(Math.round(num(v.repeat, 1)), 1, 40);
      const edge = clamp(Math.round(num(v.edge, 1)), 0, 6);
      const rawCast = Math.round(width * sts / 4);
      const body = Math.max(1, rawCast - edge * 2);
      const repeats = Math.max(1, Math.round(body / repeat));
      const castOn = repeats * repeat + edge * 2;
      const rowCount = Math.round(height * rowsG / 4);
      const actualW = castOn / sts * 4;
      const actualH = rowCount / rowsG * 4;
      const decRate = Math.max(1, Math.round(rowCount / 8));
      return [
        'KNITTING MATH',
        'Gauge: ' + fmt(sts, 1) + ' sts and ' + fmt(rowsG, 1) + ' rows per 4 in (' + fmt(sts / 4, 2) + ' sts/in)',
        'Target: ' + fmt(width, 1) + ' x ' + fmt(height, 1) + ' in, repeat of ' + repeat + ', ' + edge + ' selvedge stitch(es)',
        '',
        'Cast on: ' + castOn + ' stitches',
        '  (' + repeats + ' repeats x ' + repeat + ' + ' + edge * 2 + ' selvedge; the raw target was ' + rawCast + ')',
        'Actual width with this count: ' + fmt(actualW, 2) + ' in',
        '',
        'Rows to work: ' + rowCount + ' (' + fmt(actualH, 2) + ' in at this row gauge)',
        'Shaping: decrease one stitch each end every ' + decRate + ' rows for ' + Math.max(1, Math.round(rowCount / decRate / 2)) + ' steps to shape a raglan or sleeve cap',
        '',
        'Checks:',
        '  - Swatch at least 6 in square, wash and block it, then measure the middle 4 in.',
        '  - One stitch per 4 in of gauge error is about ' + fmt(width / sts, 1) + ' in of width error over this piece.',
        '  - If the stitch count must match a stitch pattern, round to the nearest whole repeat and adjust the width, never the pattern.',
      ].join('\n');
    },
  });

  add({
    id: 'minecraft-circle-generator',
    name: 'Minecraft Circle Generator',
    group: 'Craft Tools',
    desc: 'Block-by-block ASCII plan for a circle or ring in Minecraft, with block counts.',
    fields: [
      { k: 'diameter', l: 'Diameter (blocks)', t: 'number', v: '15' },
      { k: 'style', l: 'Style', t: 'select', v: 'filled', o: OPT.minecraft_circle_generator__style, opts: OPT.minecraft_circle_generator__style },
      { k: 'block', l: 'Block type', t: 'text', v: 'stone bricks' },
    ],
    run(v) {
      const dRaw = Math.round(num(v.diameter, 15));
      if (!(dRaw >= 3)) return 'Enter a diameter of at least 3 blocks, for example 15.';
      const d = Math.min(dRaw, 41);
      const style = v.style || 'filled';
      const r = d / 2;
      const rows = [];
      let solid = 0;
      for (let y = 0; y < d; y += 1) {
        let line = '';
        for (let x = 0; x < d; x += 1) {
          const dx = x - (r - 0.5);
          const dy = y - (r - 0.5);
          const dist = Math.sqrt(dx * dx + dy * dy);
          let on = false;
          if (style === 'filled') on = dist <= r - 0.15;
          else if (style === 'ring') on = dist <= r - 0.15 && dist >= r - 1.35;
          else on = dist <= r - 0.15 && dist >= r - 2.2;
          if (on) { line += '#'; solid += 1; } else line += '.';
        }
        rows.push(line);
      }
      const blockType = String(v.block || 'stone bricks').slice(0, 40);
      const edge = style === 'filled' ? Math.round(2 * Math.PI * r * 0.9) : solid;
      return [
        'MINECRAFT CIRCLE',
        'Diameter ' + d + ' blocks (' + (dRaw > 41 ? 'limited to 41 in the preview' : 'shown at full size') + '), ' + style + ', ' + blockType,
        '',
        rows.join('\n'),
        '',
        '# = ' + blockType + ', . = empty',
        'Blocks needed: ' + solid + (style === 'filled' ? ' (about ' + fmt(solid * 1.05, 0) + ' with a 5% margin)' : ''),
        'Edge length to walk: ' + edge + ' blocks',
        'Floor for a ' + d + ' block circle: ' + fmt(d * d, 0) + ' blocks of area; a 1 block thick ring needs ' + fmt(2 * Math.PI * r, 0) + '.',
        '',
        'Build tip: place the four cardinal points first, then mirror each quarter. For a dome, repeat this plan at 90%, 75% and 55% of the diameter and stack the layers a block in from the edge.',
      ].join('\n');
    },
  });

  add({
    id: 'origami-paper-size-calculator',
    name: 'Origami Paper Size Calculator',
    group: 'Craft Tools',
    desc: 'Paper size, folds and finished model size for common origami bases.',
    fields: [
      { k: 'model', l: 'Model', t: 'select', v: 'crane', o: OPT.origami_paper_size_calculator__model, opts: OPT.origami_paper_size_calculator__model },
      { k: 'size', l: 'Starting paper side (cm)', t: 'number', v: '15' },
      { k: 'folds', l: 'Folds in the model', t: 'number', v: '30' },
      { k: 'paper', l: 'Paper weight (gsm)', t: 'number', v: '80' },
    ],
    run(v) {
      const size = num(v.size);
      if (!(size >= 2) || size > 100) return 'Enter a starting paper side between 2 and 100 cm, for example 15.';
      const folds = clamp(Math.round(num(v.folds, 30)), 5, 200);
      const gsm = clamp(num(v.paper, 80), 20, 300);
      const MODELS = {
        crane: { ratio: 0.42, base: 'bird base', note: 'Traditional crane: 15 cm paper gives a 6-7 cm bird.' },
        box: { ratio: 0.5, base: 'masu box', note: 'A masu box finishes at half the paper width and about a quarter of the height.' },
        flower: { ratio: 0.38, base: 'blintz base', note: 'Kawasaki rose style flowers need thin paper; wet folding helps.' },
        birdbase: { ratio: 0.45, base: 'bird base', note: 'The bird base is a starting point, not a finish; final size depends on the model.' },
        modular: { ratio: 0.3, base: 'sonobe unit', note: 'A 30-unit sonobe ball from 7.5 cm squares is about 10 cm across.' },
        envelope: { ratio: 0.7, base: 'envelope fold', note: 'Finished envelope is 70% of the square in both directions.' },
      };
      const model = Object.prototype.hasOwnProperty.call(MODELS, v.model) ? v.model : 'crane';
      const m = MODELS[model];
      const final = size * m.ratio;
      const a4 = [21, 29.7];
      const fromA4 = Math.min(a4[0], a4[1]);
      const perA4 = Math.floor(a4[0] / size) * Math.floor(a4[1] / size);
      const thickness = (gsm / 1000) * folds / 4;
      return [
        'ORIGAMI PAPER PLAN',
        'Model: ' + model + ' (' + m.base + ')',
        'Starting square: ' + fmt(size, 1) + ' x ' + fmt(size, 1) + ' cm',
        'Finished size: about ' + fmt(final, 1) + ' cm (' + fmt(final / 2.54, 1) + ' in)',
        '',
        'Paper: ' + fmt(gsm, 0) + ' gsm',
        '  ' + (gsm < 60 ? 'Very thin - good for complex models, tears easily.' : gsm <= 100 ? 'Standard kami - the best all-round choice.' : gsm <= 160 ? 'Heavy - suits boxes and simple models, needs strong creases.' : 'Board-like - use for wet folding or simple structural models only.'),
        '  Estimated compressed thickness at ' + folds + ' folds: about ' + fmt(thickness, 2) + ' mm',
        '',
        'Cut from A4 (21 x 29.7 cm): ' + perA4 + ' square(s) per sheet at this size.',
        '  Largest square from A4: ' + fmt(fromA4, 1) + ' x ' + fmt(fromA4, 1) + ' cm.',
        '',
        m.note,
        'Crease sharply with a bone folder, and pre-crease all the reference folds before collapsing: crisp reference lines are the difference between a clean model and a crumpled one.',
      ].join('\n');
    },
  });

  add({
    id: 'pottery-clay-shrinkage-calculator',
    name: 'Pottery Clay Shrinkage Calculator',
    group: 'Craft Tools',
    desc: 'Wet clay dimensions, clay weight and firing allowance from shrinkage.',
    fields: [
      { k: 'width', l: 'Finished width (cm)', t: 'number', v: '10' },
      { k: 'height', l: 'Finished height (cm)', t: 'number', v: '12' },
      { k: 'shrink', l: 'Total shrinkage (%)', t: 'number', v: '12' },
      { k: 'wall', l: 'Wall thickness (cm)', t: 'number', v: '0.6' },
      { k: 'clay', l: 'Clay body', t: 'select', v: 'stoneware', o: ['stoneware', 'earthenware', 'porcelain', 'raku'], opts: ['stoneware', 'earthenware', 'porcelain', 'raku'] },
    ],
    run(v) {
      const width = num(v.width);
      const height = num(v.height);
      if (!(width > 0) || !(height > 0)) return 'Enter the finished width and height in centimetres, for example 10 x 12.';
      const shrink = clamp(num(v.shrink, 12), 0, 30);
      const wall = Math.max(0.2, num(v.wall, 0.6));
      const DENS = { stoneware: 2.1, earthenware: 1.9, porcelain: 2.0, raku: 1.85 };
      const key = Object.prototype.hasOwnProperty.call(DENS, v.clay) ? v.clay : 'stoneware';
      const factor = 100 / (100 - shrink);
      const wetW = width * factor;
      const wetH = height * factor;
      const wetWall = wall * factor;
      const wallVol = Math.PI * ((width + wall) * (height + wall) - width * height) * Math.max(wall, 0.3);
      const weight = wallVol * DENS[key];
      return [
        'CLAY SHRINKAGE',
        'Finished piece: ' + fmt(width, 1) + ' x ' + fmt(height, 1) + ' cm, ' + fmt(wall, 1) + ' cm wall, ' + key,
        'Total shrinkage: ' + fmt(shrink, 1) + '% (drying plus firing)',
        '',
        'Throw or build to: ' + fmt(wetW, 1) + ' x ' + fmt(wetH, 1) + ' cm (wet)',
        'Wall thickness wet: ' + fmt(wetWall, 2) + ' cm',
        'Scale factor: ' + fmt(factor, 4) + ' (multiply every finished dimension by this)',
        '',
        'Clay estimate (cylindrical form): ' + fmt(weight, 0) + ' g  (' + fmt(weight / 1000, 2) + ' kg)',
        '  Buy ' + fmt(Math.ceil(weight * 1.25 / 100) / 10, 1) + ' kg to allow for trimming and failures.',
        '',
        'Notes:',
        '  - Stoneware typically shrinks 10-13%, porcelain 14-18%, earthenware 6-8%; measure your own body with a test bar.',
        '  - Shrinkage is linear, so a 12% body loses 12% in every direction - not 12% of the volume.',
        '  - Dry slowly and evenly under plastic; uneven drying warps more than shrinkage itself.',
        '  - Fire to the body\'s rated cone: over-firing adds several percent of extra shrinkage.',
      ].join('\n');
    },
  });

  add({
    id: 'quilt-binding-calculator',
    name: 'Quilt Binding Calculator',
    group: 'Craft Tools',
    desc: 'Binding strip length, strip count, yardage and seam placement for a quilt.',
    fields: [
      { k: 'w', l: 'Quilt width (in)', t: 'number', v: '60' },
      { k: 'h', l: 'Quilt height (in)', t: 'number', v: '72' },
      { k: 'strip', l: 'Binding strip width (in)', t: 'number', v: '2.5' },
      { k: 'bolt', l: 'Fabric width (in)', t: 'number', v: '44' },
      { k: 'seam', l: 'Seam allowance (in)', t: 'number', v: '0.25' },
    ],
    run(v) {
      const w = num(v.w);
      const h = num(v.h);
      if (!(w > 0) || !(h > 0)) return 'Enter the quilt width and height in inches, for example 60 x 72.';
      const strip = num(v.strip, 2.5);
      const bolt = num(v.bolt, 44);
      const seam = num(v.seam, 0.25);
      if (!(strip > 1) || !(bolt > strip)) return 'Enter a strip width above 1 in and fabric wider than the strip.';
      const perimeter = 2 * (w + h) + 10;
      const usable = bolt - 1;
      const strips = Math.ceil(perimeter / usable);
      const strips45 = Math.ceil(perimeter / (usable * 0.9));
      const yardage = strips * strip / 36;
      const joins = Math.max(0, strips - 1);
      return [
        'QUILT BINDING',
        'Quilt: ' + fmt(w, 1) + ' x ' + fmt(h, 1) + ' in, perimeter ' + fmt(2 * (w + h), 1) + ' in',
        '',
        'Binding length needed: ' + fmt(perimeter, 1) + ' in (perimeter + 10 in for joins and corners)',
        'Strip width: ' + fmt(strip, 2) + ' in, folded -> ' + fmt(strip / 2 - seam, 2) + ' in visible on each side',
        'Strips to cut: ' + strips + ' x ' + fmt(bolt, 0) + ' in',
        'Yardage: ' + fmt(yardage, 2) + ' yd straight grain (' + fmt(strips45 * strip / 36, 2) + ' yd if cut on the bias)',
        'Seams between strips: ' + joins + ' at 45 degrees',
        '',
        'Process:',
        '  - Join strips end to end on a 45 degree seam, press seams open, then press the strip in half wrong sides together.',
        '  - Sew to the front with a ' + fmt(seam, 2) + ' in seam, mitre the corners by folding the strip up then down.',
        '  - Wrap to the back and stitch in the ditch, or hand sew with a hidden slip stitch.',
        '',
        'For a scrappy binding, cut ' + strips + ' strips at ' + fmt(strip, 1) + ' in from scraps at least ' + fmt(usable, 0) + ' in long.',
      ].join('\n');
    },
  });

  add({
    id: 'yarn-calculator',
    name: 'Yarn Calculator',
    group: 'Craft Tools',
    desc: 'Yardage and skein counts from project size, gauge and skein length.',
    fields: [
      { k: 'project', l: 'Project type', t: 'select', v: 'blanket', o: ['blanket', 'scarf', 'hat', 'sweater', 'shawl', 'socks'], opts: ['blanket', 'scarf', 'hat', 'sweater', 'shawl', 'socks'] },
      { k: 'w', l: 'Width (in)', t: 'number', v: '40' },
      { k: 'h', l: 'Length / height (in)', t: 'number', v: '50' },
      { k: 'gauge', l: 'Gauge (stitches per 4 in)', t: 'number', v: '16' },
      { k: 'skeinYds', l: 'Yards per skein', t: 'number', v: '170' },
      { k: 'waste', l: 'Waste (%)', t: 'number', v: '15' },
    ],
    run(v) {
      const w = num(v.w);
      const h = num(v.h);
      const gauge = num(v.gauge);
      const skein = num(v.skeinYds);
      if (!(w > 0) || !(h > 0)) return 'Enter the project width and length in inches, for example 40 x 50.';
      if (!(gauge > 0)) return 'Enter the gauge in stitches per 4 inches, for example 16.';
      if (!(skein > 0)) return 'Enter the yards per skein from the yarn label, for example 170.';
      const waste = clamp(num(v.waste, 15), 0, 40);
      const stsPerIn = gauge / 4;
      const area = w * h;
      const stitches = area * stsPerIn * stsPerIn;
      const yards = stitches * 0.11 / 1;
      const withWaste = yards * (1 + waste / 100);
      const skeins = Math.ceil(withWaste / skein);
      const projectFactor = v.project === 'socks' ? 0.85 : v.project === 'hat' ? 0.9 : 1;
      const adjusted = Math.ceil(withWaste * projectFactor / skein);
      return [
        'YARN ESTIMATE',
        (v.project || 'blanket') + ': ' + fmt(w, 1) + ' x ' + fmt(h, 1) + ' in, gauge ' + fmt(gauge, 0) + ' sts/4 in',
        '',
        'Area: ' + fmt(area / 144, 2) + ' sq ft   Approximate stitches: ' + fmt(stitches, 0),
        'Yarn: about ' + fmt(withWaste, 0) + ' yd (' + fmt(withWaste * 0.9144, 0) + ' m) with ' + fmt(waste, 0) + '% waste',
        'Skeins of ' + fmt(skein, 0) + ' yd: ' + (projectFactor === 1 ? skeins : adjusted),
        '',
        'Shape allowance: ' + (v.project === 'socks' ? 'sock legs and feet remove material, so a flat area estimate overcounts by about 15%.' : v.project === 'hat' ? 'a hat is a tube, so a flat rectangle overcounts by about 10%.' : 'a flat rectangle is a good approximation for blankets, scarves and shawls.'),
        '',
        'Tips:',
        '  - Buy all skeins in one dye lot; check the label batch numbers match.',
        '  - Swatch, wash and measure: yarn blooms and gauge can shift 5% after blocking.',
        '  - Keep one skein spare for repairs; matching a dye lot later is nearly impossible.',
        '  - For colourwork add 20-25% - floats on the wrong side eat yarn.',
      ].join('\n');
    },
  });

  /* ------------------------------------------------------------- DIY and electronics */

  add({
    id: 'candle-wax-fragrance-oil-calculator',
    name: 'Candle Wax & Fragrance Oil Calculator',
    group: 'DIY and Crafts',
    desc: 'Wax weight, fragrance oil, wick size and cost for container candles.',
    fields: [
      { k: 'oz', l: 'Container size (fl oz)', t: 'number', v: '8' },
      { k: 'count', l: 'Number of candles', t: 'number', v: '6' },
      { k: 'wax', l: 'Wax type', t: 'select', v: 'soy', o: OPT.candle_wax_fragrance_oil_calculator__wax, opts: OPT.candle_wax_fragrance_oil_calculator__wax },
      { k: 'fo', l: 'Fragrance load (%)', t: 'number', v: '8' },
      { k: 'wick', l: 'Wick series', t: 'select', v: 'cd', o: OPT.candle_wax_fragrance_oil_calculator__wick, opts: OPT.candle_wax_fragrance_oil_calculator__wick },
      { k: 'price', l: 'Wax price per lb ($)', t: 'number', v: '3.20' },
    ],
    run(v) {
      const oz = num(v.oz);
      const count = Math.round(num(v.count, 1));
      if (!(oz > 0) || count < 1) return 'Enter the container size in fluid ounces and the number of candles, for example 8 oz and 6.';
      const DENS = { soy: 0.86, paraffin: 0.90, coconut: 0.90, beeswax: 0.96, blend: 0.88 };
      const key = Object.prototype.hasOwnProperty.call(DENS, v.wax) ? v.wax : 'soy';
      const dens = DENS[key];
      const fo = clamp(num(v.fo, 8), 0, 12);
      const price = num(v.price, 0);
      const gramsEach = oz * 29.5735 * dens;
      const waxEach = gramsEach / (1 + fo / 100);
      const foEach = gramsEach - waxEach;
      const totalWax = waxEach * count;
      const totalFo = foEach * count;
      const wickSeries = v.wick || 'cd';
      const jarDia = Math.sqrt(oz * 29.5735 / (Math.PI * 3.5));
      const wickSize = wickSeries === 'wood' ? '0.03 x 5 in wood wick, doubled for soy' : jarDia < 2.6 ? wickSeries.toUpperCase() + ' 4-6' : jarDia < 3.2 ? wickSeries.toUpperCase() + ' 8-10' : wickSeries.toUpperCase() + ' 12-14';
      const cost = totalWax / 453.592 * price + totalFo / 453.592 * 18;
      return [
        'CANDLE BATCH',
        count + ' x ' + fmt(oz, 1) + ' fl oz containers, ' + { soy: 'soy wax', paraffin: 'paraffin', coconut: 'coconut-soy wax', beeswax: 'beeswax', blend: 'soy-paraffin blend' }[key] + ', ' + fmt(fo, 1) + '% fragrance',
        '',
        'Per candle:',
        '  Wax: ' + fmt(waxEach, 1) + ' g (' + fmt(waxEach / 28.3495, 2) + ' oz)',
        '  Fragrance: ' + fmt(foEach, 1) + ' g (' + fmt(foEach / 28.3495, 2) + ' oz, ' + fmt(foEach * 0.92, 1) + ' ml)',
        '  Total fill: ' + fmt(gramsEach, 1) + ' g',
        '',
        'BATCH TOTAL',
        '  Wax: ' + fmt(totalWax, 0) + ' g (' + fmt(totalWax / 453.592, 2) + ' lb)',
        '  Fragrance oil: ' + fmt(totalFo, 0) + ' g (' + fmt(totalFo / 28.3495, 1) + ' oz)',
        '  Approximate jar diameter for wicking: ' + fmt(jarDia, 1) + ' in',
        '  Starting wick: ' + wickSize + ' (' + wickSeries + ' series)',
        '',
        'Cost of wax and FO: ' + usd(cost, 2) + ' for the batch, ' + usd(cost / count, 2) + ' per candle.',
        '',
        'Method: melt wax to 185 F, add fragrance at 180 F, stir 2 minutes, pour at ' + (key === 'soy' ? '135-140 F' : key === 'beeswax' ? '150-160 F' : '140-150 F') + ', cure ' + (key === 'soy' ? '7-14' : '3-5') + ' days before burning.',
        'Wick testing is not optional: burn a test candle 3 hours, check for a full melt pool about 1/4 in deep without smoke or mushrooming, and adjust one size at a time.',
      ].join('\n');
    },
  });

  add({
    id: 'resin-casting-volume-calculator',
    name: 'Resin Casting Volume Calculator',
    group: 'DIY and Crafts',
    desc: 'Resin volume, grams and A/B parts for a mould, with pigment and layer math.',
    fields: [
      { k: 'len', l: 'Mould length (cm)', t: 'number', v: '15' },
      { k: 'wid', l: 'Mould width (cm)', t: 'number', v: '10' },
      { k: 'hgt', l: 'Depth (cm)', t: 'number', v: '1.5' },
      { k: 'shape', l: 'Mould shape', t: 'select', v: 'rect', o: OPT.resin_casting_volume_calculator__shape, opts: OPT.resin_casting_volume_calculator__shape },
      { k: 'layers', l: 'Pour layers', t: 'number', v: '1' },
      { k: 'ratio', l: 'Mix ratio (A:B)', t: 'select', v: '1:1', o: OPT.resin_casting_volume_calculator__ratio, opts: OPT.resin_casting_volume_calculator__ratio },
      { k: 'pigment', l: 'Pigment (% of resin)', t: 'number', v: '3' },
    ],
    run(v) {
      const L = num(v.len);
      const W = num(v.wid);
      const D = num(v.hgt);
      if (!(L > 0) || !(W > 0) || !(D > 0)) return 'Enter the mould length, width and depth in centimetres, for example 15 x 10 x 1.5.';
      const shape = v.shape || 'rect';
      const layers = clamp(Math.round(num(v.layers, 1)), 1, 10);
      const ratio = v.ratio === '3:1' ? 3 : v.ratio === '2:1' ? 2 : 1;
      const pigment = clamp(num(v.pigment, 3), 0, 15);
      const area = shape === 'round' ? Math.PI * L * L / 4 : L * W;
      const volume = area * D;
      const perLayer = volume / layers;
      const grams = volume * 1.1 * 1.05;
      const partA = grams * ratio / (ratio + 1);
      const partB = grams / (ratio + 1);
      const pigMl = grams * pigment / 100 / 1.0;
      return [
        'RESIN CASTING',
        'Mould: ' + (shape === 'round' ? 'round, ' + fmt(L, 1) + ' cm diameter' : fmt(L, 1) + ' x ' + fmt(W, 1) + ' cm') + ' x ' + fmt(D, 1) + ' cm deep',
        'Surface area: ' + fmt(area, 1) + ' sq cm   Volume: ' + fmt(volume, 1) + ' ml',
        '',
        'Resin needed: ' + fmt(volume * 1.05, 0) + ' ml (5% for mixing loss)',
        'Weight: about ' + fmt(grams, 0) + ' g at 1.1 g/ml',
        'Mix ' + (ratio + 1) + ' parts total, ratio ' + ratio + ':1 ->',
        '  Part A: ' + fmt(partA, 0) + ' g  (' + fmt(partA / 1.1, 0) + ' ml)',
        '  Part B: ' + fmt(partB, 0) + ' g  (' + fmt(partB / 1.05, 0) + ' ml)',
        '',
        'For ' + layers + ' layer(s): ' + fmt(perLayer * 1.05, 0) + ' ml per pour',
        'Pigment at ' + fmt(pigment, 1) + '%: ' + fmt(pigMl, 1) + ' ml (add dropwise, mica settles)',
        '',
        'Working notes:',
        '  - Measure by volume for 1:1 resins and by weight only if the manufacturer gives weight ratios; a 5% error leaves sticky resin.',
        '  - Pot life 20-45 minutes; pour within it and keep the room above 20 C.',
        '  - Deep pours over 1 in need a low-exotherm resin or several layers to avoid cracking.',
        '  - Cure 24 hours before demoulding, 72 hours before sanding or polishing.',
      ].join('\n');
    },
  });

  add({
    id: 'soap-making-lye-calculator-sap',
    name: 'Soap Making Lye Calculator (SAP)',
    group: 'DIY and Crafts',
    desc: 'Sodium hydroxide, water and fragrance from oil weights and superfat.',
    fields: [
      { k: 'oils', l: 'Oils (name: grams per line)', t: 'textarea', v: 'olive oil: 500\ncoconut oil: 300\npalm oil: 200' },
      { k: 'superfat', l: 'Superfat (%)', t: 'number', v: '5' },
      { k: 'water', l: 'Water as % of oils', t: 'number', v: '33' },
      { k: 'lye', l: 'Lye type', t: 'select', v: 'naoh', o: OPT.soap_making_lye_calculator_sap__lye, opts: OPT.soap_making_lye_calculator_sap__lye },
      { k: 'fo', l: 'Fragrance (%)', t: 'number', v: '3' },
    ],
    run(v) {
      const SAP = {
        'olive oil': 0.134, 'coconut oil': 0.183, 'palm oil': 0.141, 'castor oil': 0.128,
        'sunflower oil': 0.135, 'shea butter': 0.128, 'cocoa butter': 0.137, lard: 0.141,
        'tallow': 0.141, 'avocado oil': 0.133, 'canola oil': 0.132, 'sweet almond oil': 0.139,
        'grapeseed oil': 0.126, 'rice bran oil': 0.128, 'jojoba oil': 0.066, 'babassu oil': 0.175,
      };
      const lines = linesList(v.oils).map((s) => s.trim()).filter(Boolean);
      const parts = [];
      let totalOil = 0;
      let sapTotal = 0;
      for (let i = 0; i < lines.length; i += 1) {
        const m = /^(.+?)[:=]\s*([0-9.]+)\s*(g|kg|oz)?$/i.exec(lines[i]);
        if (!m) continue;
        const name = m[1].trim().toLowerCase();
        let grams = parseFloat(m[2]);
        const unit = (m[3] || 'g').toLowerCase();
        if (unit === 'kg') grams *= 1000;
        if (unit === 'oz') grams *= 28.3495;
        if (!(grams > 0)) continue;
        const sap = Object.prototype.hasOwnProperty.call(SAP, name) ? SAP[name] : 0.136;
        totalOil += grams;
        sapTotal += grams * sap;
        parts.push([m[1].trim().slice(0, 18), fmt(grams, 0), fmt(sap, 3), fmt(grams * sap, 1)]);
      }
      if (!parts.length) return 'Enter at least one oil as "name: grams", for example "olive oil: 500".';
      const superfat = clamp(num(v.superfat, 5), 0, 20);
      const waterPct = clamp(num(v.water, 33), 15, 45);
      const foPct = clamp(num(v.fo, 3), 0, 8);
      const naoh = sapTotal * (1 - superfat / 100);
      const koh = naoh * 1.4025;
      const lye = v.lye === 'koh' ? koh : naoh;
      const water = totalOil * waterPct / 100;
      const fo = totalOil * foPct / 100;
      const batch = totalOil + water + lye + fo;
      return [
        'LYE CALCULATION (' + (v.lye === 'koh' ? 'KOH, liquid soap' : 'NaOH, bar soap') + ')',
        '',
        table(['Oil', 'Grams', 'SAP NaOH', 'Lye (g)'], parts, [18, 7, 9, 8]),
        '',
        'Total oils: ' + fmt(totalOil, 0) + ' g',
        'Saponification value total: ' + fmt(sapTotal, 1) + ' g NaOH at 0% superfat',
        'Superfat ' + fmt(superfat, 1) + '% -> lye: ' + fmt(lye, 1) + ' g ' + (v.lye === 'koh' ? 'KOH' : 'NaOH'),
        'Water (' + fmt(waterPct, 0) + '% of oils): ' + fmt(water, 1) + ' g',
        'Fragrance (' + fmt(foPct, 0) + '%): ' + fmt(fo, 1) + ' g',
        'Total batch: ' + fmt(batch, 0) + ' g -> about ' + Math.max(1, Math.round(batch / 100)) + ' bars of 100 g',
        '',
        'Method:',
        '  - Wear goggles and gloves; always add lye to water, never water to lye, stirring in a well-ventilated space.',
        '  - Cool both to 100-110 F, then combine and stick-blend to trace.',
        '  - Add fragrance at trace, pour, insulate 24 hours, cut at 48 hours, cure 4-6 weeks.',
        '',
        'SAP values are typical published figures for these oils. Check your supplier\'s SAP chart: values vary a few percent between batches, and an unknown oil is assumed at 0.136 here.',
        'Never reduce the calculated lye to "make it milder" - use superfat instead. Excess lye makes caustic soap.',
      ].join('\n');
    },
  });

  add({
    id: '555-timer-calculator',
    name: '555 Timer Calculator',
    group: 'Electronics Tools',
    desc: 'Astable frequency, duty cycle and monostable pulse width for a 555 timer.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'astable', o: OPT.o_555_timer_calculator__mode, opts: OPT.o_555_timer_calculator__mode },
      { k: 'r1', l: 'R1 (k ohm)', t: 'number', v: '10' },
      { k: 'r2', l: 'R2 (k ohm)', t: 'number', v: '47' },
      { k: 'c', l: 'Capacitor C (uF)', t: 'number', v: '10' },
      { k: 'vcc', l: 'Supply (V)', t: 'number', v: '9' },
    ],
    run(v) {
      const r1 = num(v.r1);
      const r2 = num(v.r2);
      const c = num(v.c);
      if (!(r1 > 0) || !(r2 > 0) || !(c > 0)) return 'Enter positive values for R1, R2 (k ohm) and C (uF), for example 10, 47 and 10.';
      const vcc = clamp(num(v.vcc, 9), 4.5, 15);
      if (v.mode === 'monostable') {
        const t = 1.1 * r1 * 1000 * c * 1e-6;
        return [
          '555 MONOSTABLE',
          'R1 = ' + fmt(r1, 2) + ' k, C = ' + fmt(c, 3) + ' uF, supply ' + fmt(vcc, 1) + ' V',
          '',
          'Pulse width: ' + fmt(t * 1000, 3) + ' ms  (' + fmt(t, 4) + ' s)',
          '  t = 1.1 x R x C',
          'Trigger pulse must be shorter than the output pulse and pulled below Vcc/3.',
          'Reset (pin 4) should be tied high through 10 k if unused.',
          '',
          'Nearest standard values for a round pulse:',
          '  R ' + fmt(r1, 1) + ' k + C ' + fmt(c, 2) + ' uF gives ' + fmt(t * 1000, 1) + ' ms.',
          '  For 1 s use 909 k and 1 uF, or 91 k and 10 uF (watch leakage with large electrolytics).',
          '',
          'Max reliable timing is a few minutes; above that, capacitor leakage dominates and a microcontroller is the better tool.',
        ].join('\n');
      }
      const cF = c * 1e-6;
      const r1O = r1 * 1000;
      const r2O = r2 * 1000;
      const tHigh = 0.693 * (r1O + r2O) * cF;
      const tLow = 0.693 * r2O * cF;
      const period = tHigh + tLow;
      const freq = 1 / period;
      const duty = tHigh / period * 100;
      const minR2 = r1 / 2;
      return [
        '555 ASTABLE',
        'R1 = ' + fmt(r1, 2) + ' k, R2 = ' + fmt(r2, 2) + ' k, C = ' + fmt(c, 3) + ' uF, supply ' + fmt(vcc, 1) + ' V',
        '',
        'Frequency:  ' + fmt(freq, 3) + ' Hz  (' + fmt(period * 1000, 3) + ' ms period)',
        'High time:  ' + fmt(tHigh * 1000, 3) + ' ms',
        'Low time:   ' + fmt(tLow * 1000, 3) + ' ms',
        'Duty cycle: ' + fmt(duty, 2) + ' %',
        '',
        'Formulas: f = 1.44 / ((R1 + 2 R2) C), duty = (R1 + R2) / (R1 + 2 R2)',
        '',
        'Design notes:',
        '  - The classic astable cannot go below 50% duty; a diode across R2 gets close to 50%.',
        '  - Keep R1 + R2 between 1 k and 1 M: below 1 k the discharge transistor overheats, above 1 M leakage drifts.',
        '  - R2 should be at least ' + fmt(minR2, 1) + ' k here to keep the duty near 50%.',
        '  - Frequency stability is about 1% with a good film capacitor; electrolytics drift with temperature.',
        '  - Output can source or sink about 200 mA at ' + fmt(vcc, 1) + ' V, enough for an LED with a resistor: ' + fmt(Math.max(1, Math.round((vcc - 2) / 0.02)), 0) + ' ohm at 20 mA.',
      ].join('\n');
    },
  });

  add({
    id: 'antenna-length-calculator',
    name: 'Antenna Length Calculator',
    group: 'Electronics Tools',
    desc: 'Element lengths for dipoles, verticals and loops at a chosen frequency.',
    fields: [
      { k: 'freq', l: 'Frequency (MHz)', t: 'number', v: '146.52' },
      { k: 'type', l: 'Antenna type', t: 'select', v: 'dipole', o: OPT.antenna_length_calculator__type, opts: OPT.antenna_length_calculator__type },
      { k: 'vf', l: 'Velocity factor (wire)', t: 'number', v: '0.95' },
      { k: 'height', l: 'Mounting height (ft)', t: 'number', v: '20' },
    ],
    run(v) {
      const f = num(v.freq);
      if (!(f > 0.1) || f > 6000) return 'Enter a frequency between 0.1 and 6000 MHz, for example 146.52 for the 2 m band.';
      const vf = clamp(num(v.vf, 0.95), 0.5, 1.0);
      const height = Math.max(0, num(v.height, 20));
      const lambda = 300 / f;
      const type = v.type || 'dipole';
      const rows = [];
      let headline = '';
      if (type === 'dipole') {
        const total = lambda * vf / 2;
        headline = 'Half-wave dipole: ' + fmt(total, 3) + ' m total (' + fmt(total * 3.28084, 2) + ' ft), each leg ' + fmt(total / 2, 3) + ' m';
        rows.push(['Full length', fmt(total, 3) + ' m', fmt(total * 3.28084, 2) + ' ft']);
        rows.push(['Each leg', fmt(total / 2, 3) + ' m', fmt(total / 2 * 3.28084, 2) + ' ft']);
      } else if (type === 'quarter') {
        const q = lambda * vf / 4;
        headline = 'Quarter-wave vertical: ' + fmt(q, 3) + ' m (' + fmt(q * 3.28084, 2) + ' ft) plus radials';
        rows.push(['Vertical element', fmt(q, 3) + ' m', fmt(q * 3.28084, 2) + ' ft']);
        rows.push(['Radials (4)', fmt(q, 3) + ' m each', fmt(q * 3.28084, 2) + ' ft each']);
      } else if (type === 'fiveeighth') {
        const q = lambda * vf * 0.625;
        headline = '5/8 wave vertical: ' + fmt(q, 3) + ' m (' + fmt(q * 3.28084, 2) + ' ft), needs a matching coil';
        rows.push(['Vertical element', fmt(q, 3) + ' m', fmt(q * 3.28084, 2) + ' ft']);
        rows.push(['Matching coil', 'about 1-2 uH', 'tap for lowest SWR']);
      } else if (type === 'loop') {
        const side = lambda * vf / 4;
        headline = 'Full-wave loop: ' + fmt(lambda * vf, 3) + ' m of wire, ' + fmt(side, 3) + ' m per side';
        rows.push(['Total wire', fmt(lambda * vf, 3) + ' m', fmt(lambda * vf * 3.28084, 2) + ' ft']);
        rows.push(['Square side', fmt(side, 3) + ' m', fmt(side * 3.28084, 2) + ' ft']);
      } else {
        const q = lambda * vf / 4;
        headline = 'Ground plane: ' + fmt(q, 3) + ' m vertical with 3-4 radials at ' + fmt(q, 3) + ' m';
        rows.push(['Vertical', fmt(q, 3) + ' m', fmt(q * 3.28084, 2) + ' ft']);
        rows.push(['Each radial', fmt(q * 1.03, 3) + ' m', fmt(q * 1.03 * 3.28084, 2) + ' ft']);
      }
      const ideal = lambda * 0.5;
      return [
        'ANTENNA LENGTHS',
        'Frequency: ' + fmt(f, 3) + ' MHz   Wavelength: ' + fmt(lambda, 3) + ' m (' + fmt(lambda * 3.28084, 2) + ' ft)   Velocity factor: ' + fmt(vf, 2),
        '',
        headline,
        '',
        table(['Element', 'Metric', 'Imperial'], rows, [18, 12, 14]),
        '',
        'Reference: 1/2 wavelength above ground = ' + fmt(ideal, 2) + ' m; your ' + fmt(height, 1) + ' ft mount is ' + fmt(height * 0.3048 / lambda, 2) + ' wavelengths.',
        'Height matters more than length for radiation angle: under 1/4 wavelength the signal goes almost straight up.',
        '',
        'Practical: cut 2-3% long, then trim while watching SWR. Insulated wire, nearby metal and wet foliage all lower the resonant frequency. 468/f (MHz) in feet is the usual field formula for a half-wave dipole in free air.',
      ].join('\n');
    },
  });

  add({
    id: 'battery-life-calculator',
    name: 'Battery Life Calculator',
    group: 'Electronics Tools',
    desc: 'Runtime from battery capacity, load current, derating and duty cycle.',
    fields: [
      { k: 'capacity', l: 'Battery capacity (mAh)', t: 'number', v: '2000' },
      { k: 'current', l: 'Average load (mA)', t: 'number', v: '150' },
      { k: 'efficiency', l: 'Usable capacity (%)', t: 'number', v: '85' },
      { k: 'duty', l: 'Duty cycle (%)', t: 'number', v: '100' },
      { k: 'cells', l: 'Cells in parallel', t: 'number', v: '1' },
    ],
    run(v) {
      const cap = num(v.capacity);
      const cur = num(v.current);
      if (!(cap > 0)) return 'Enter the battery capacity in mAh, for example 2000.';
      if (!(cur > 0)) return 'Enter the average load current in mA, for example 150.';
      const eff = clamp(num(v.efficiency, 85), 10, 100);
      const duty = clamp(num(v.duty, 100), 1, 100);
      const cells = clamp(Math.round(num(v.cells, 1)), 1, 20);
      const usable = cap * cells * eff / 100;
      const avg = cur * duty / 100;
      const hours = usable / avg;
      const days = hours / 24;
      const daysAt10 = usable / (10 * duty / 100) / 24;
      return [
        'BATTERY RUNTIME',
        fmt(cap, 0) + ' mAh x ' + cells + ' cell(s), load ' + fmt(cur, 0) + ' mA at ' + fmt(duty, 0) + '% duty',
        '',
        'Usable capacity: ' + fmt(usable, 0) + ' mAh (' + fmt(eff, 0) + '% of nameplate)',
        'Average draw: ' + fmt(avg, 2) + ' mA',
        'Runtime: ' + fmt(hours, 2) + ' hours  (' + fmt(days, 2) + ' days)',
        '',
        'Other loads:',
        '  At 10 mA standby: ' + fmt(daysAt10, 1) + ' days',
        '  At 500 mA: ' + fmt(usable / (500 * duty / 100), 2) + ' hours',
        '  At 1 A: ' + fmt(usable / (1000 * duty / 100), 2) + ' hours',
        '',
        'Notes:',
        '  - Peukert effect: high discharge currents reduce real capacity, often 10-20% at 1C.',
        '  - Cold weather can halve lithium capacity; alkaline cells sag badly below freezing.',
        '  - A boost converter adds losses: divide the runtime by the converter efficiency (often 0.85-0.9).',
        '  - Rechargeable cells self-discharge 2-5% per month; plan a top-up for long storage.',
      ].join('\n');
    },
  });

  add({
    id: 'capacitor-calculator',
    name: 'Capacitor Calculator',
    group: 'Electronics Tools',
    desc: 'Series and parallel equivalents plus reactance, charge, energy and RC timing.',
    fields: [
      { k: 'c1', l: 'C1 (uF)', t: 'number', v: '10' },
      { k: 'c2', l: 'C2 (uF)', t: 'number', v: '22' },
      { k: 'mode', l: 'Connection', t: 'select', v: 'parallel', o: ['parallel', 'series'], opts: ['parallel', 'series'] },
      { k: 'freq', l: 'Frequency (Hz)', t: 'number', v: '1000' },
      { k: 'volt', l: 'Voltage (V)', t: 'number', v: '12' },
      { k: 'res', l: 'Series resistor (k ohm)', t: 'number', v: '10' },
    ],
    run(v) {
      const c1 = num(v.c1);
      const c2 = num(v.c2);
      if (!(c1 > 0) || !(c2 > 0)) return 'Enter two positive capacitance values in microfarads, for example 10 and 22.';
      const freq = num(v.freq, 1000);
      const volt = num(v.volt, 12);
      const res = num(v.res, 10);
      const series = v.mode === 'series';
      const eq = series ? (c1 * c2) / (c1 + c2) : c1 + c2;
      const eqF = eq * 1e-6;
      const xc = 1 / (2 * Math.PI * Math.max(freq, 1e-9) * eqF);
      const energy = 0.5 * eqF * volt * volt;
      const charge = eqF * volt;
      const tau = res * 1000 * eqF;
      return [
        'CAPACITOR NETWORK',
        'C1 = ' + fmt(c1, 3) + ' uF, C2 = ' + fmt(c2, 3) + ' uF in ' + (series ? 'series' : 'parallel'),
        '',
        'Equivalent capacitance: ' + fmt(eq, 3) + ' uF  (' + fmt(eq / 1000, 6) + ' mF, ' + fmt(eq * 1000, 0) + ' nF)',
        series ? '  Series follows the resistor rule: 1/C = 1/C1 + 1/C2, so the result is smaller than either part.' : '  Parallel adds directly: C = C1 + C2.',
        series ? '  Voltage sharing: ' + fmt(volt * c2 / (c1 + c2), 2) + ' V across C1, ' + fmt(volt * c1 / (c1 + c2), 2) + ' V across C2.' : '  Both parts see the full ' + fmt(volt, 2) + ' V; each must be rated above it.',
        '',
        'At ' + fmt(freq, 1) + ' Hz:',
        '  Reactance Xc: ' + fmt(xc, 2) + ' ohm',
        '  Impedance magnitude with ' + fmt(res, 1) + ' k series: ' + fmt(Math.sqrt(xc * xc + Math.pow(res * 1000, 2)), 1) + ' ohm',
        '  Corner frequency (RC): ' + fmt(1 / (2 * Math.PI * res * 1000 * eqF), 2) + ' Hz',
        '',
        'Energy at ' + fmt(volt, 1) + ' V: ' + fmt(energy * 1000, 3) + ' mJ  (E = 1/2 C V^2)',
        'Charge: ' + fmt(charge * 1e6, 1) + ' uC',
        'Time constant: ' + fmt(tau * 1000, 3) + ' ms (5 tau = ' + fmt(tau * 5000, 1) + ' ms to reach 99% charge)',
        '',
        'Keep at least a 1.5x voltage margin on the rating, and remember that electrolytics lose capacitance in the cold and with age.',
      ].join('\n');
    },
  });
})();
