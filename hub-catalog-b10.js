// SplitCraft Studio — Batch 10 catalog extension
(function () {
  'use strict';
  if (!Array.isArray(window.STUDIO_TOOLS)) return;
  var L = [
    ['b10-tbsp-tsp', 'math', 'Tablespoons to Teaspoons'], ['b10-tsp-tbsp', 'math', 'Teaspoons to Tablespoons'],
    ['b10-cup-tbsp', 'math', 'Cups to Tablespoons'], ['b10-tbsp-cup', 'math', 'Tablespoons to Cups'],
    ['b10-cup-tsp', 'math', 'Cups to Teaspoons'], ['b10-tsp-cup', 'math', 'Teaspoons to Cups'],
    ['b10-pint-ml', 'math', 'Pints to Milliliters'], ['b10-ml-pint', 'math', 'Milliliters to Pints'],
    ['b10-quart-l', 'math', 'Quarts to Liters'], ['b10-l-quart', 'math', 'Liters to Quarts'],
    ['b10-gallon-ml', 'math', 'US Gallons to Milliliters'], ['b10-ml-gallon', 'math', 'Milliliters to US Gallons'],
    ['b10-c-f', 'math', 'Oven °C to °F'], ['b10-f-c', 'math', 'Oven °F to °C'],
    ['b10-recipe-scale', 'math', 'Recipe Scaler'], ['b10-coffee-ratio', 'math', 'Coffee Brew Ratio'],
    ['b10-water-intake', 'math', 'Daily Water Intake'], ['b10-butter-stick', 'math', 'Butter Sticks Converter'],
    ['b10-concrete-vol', 'math', 'Concrete Volume & Bags'], ['b10-cement-plaster', 'math', 'Plaster Cement & Sand'],
    ['b10-bricks', 'math', 'Brick Count'], ['b10-paint', 'math', 'Paint Requirement'],
    ['b10-tiles', 'math', 'Tile & Box Calculator'], ['b10-rebar-weight', 'math', 'Rebar Weight (TMT)'],
    ['b10-steel-plate', 'math', 'Steel Plate Weight'], ['b10-wire-current', 'math', 'Load Current & Wire Size'],
    ['b10-voltage-drop', 'math', 'Voltage Drop (Copper)'], ['b10-load-power', 'math', 'Volts × Amps to kW & kVA'],
    ['b10-battery-backup', 'math', 'Battery Backup Time'], ['b10-solar-size', 'math', 'Solar Panel Sizing'],
    ['b10-inverter-size', 'math', 'Inverter VA Sizing'], ['b10-ac-tonnage', 'math', 'AC Tonnage Advisor'],
    ['b10-btu-room', 'math', 'Room BTU Estimator'], ['b10-water-tank', 'math', 'Water Tank Sizing'],
    ['b10-roof-slope', 'math', 'Roof Slope & Pitch'], ['b10-board-feet', 'math', 'Board Feet Calculator'],
    ['b10-ply-sheets', 'math', 'Plywood Sheet Count'], ['b10-days-between', 'math', 'Days Between Dates'],
    ['b10-add-days', 'math', 'Add / Subtract Days'], ['b10-age-exact', 'math', 'Exact Age Calculator'],
    ['b10-leap-year', 'math', 'Leap Year Checker'], ['b10-week-number', 'math', 'ISO Week Number'],
    ['b10-day-of-year', 'math', 'Day of Year & Weekday'], ['b10-workdays', 'math', 'Working Days Between'],
    ['b10-epoch-date', 'math', 'Unix Epoch to Date'], ['b10-date-epoch', 'math', 'Date to Unix Epoch'],
    ['b10-tz-diff', 'math', 'World Clock Time Difference'], ['b10-days-until', 'math', 'Days Until / Countdown'],
    ['b10-gst-ex', 'math', 'GST Exclusive → Total'], ['b10-gst-in', 'math', 'GST Inclusive → Base'],
    ['b10-gst-slab', 'math', 'GST Slab Helper'], ['b10-income-tax-new', 'math', 'New Regime Tax (FY 25-26)'],
    ['b10-income-tax-old', 'math', 'Old Regime Tax'], ['b10-epf', 'math', 'EPF Contribution Split'],
    ['b10-esi', 'math', 'ESI Contribution'], ['b10-professional-tax', 'math', 'Professional Tax Estimate'],
    ['b10-tds-194c', 'math', 'TDS 194C (Contractor)'], ['b10-tds-194j', 'math', 'TDS 194J (Professional)'],
    ['b10-advance-tax', 'math', 'Advance Tax Instalments'], ['b10-home-loan-24b', 'math', 'Home Loan Interest Deduction (24b)'],
    ['b10-80c', 'math', 'Section 80C Cap Check'], ['b10-80d', 'math', 'Section 80D Health Premium'],
    ['b10-stamp-duty', 'math', 'Stamp Duty & Registration'], ['b10-gst-late-fee', 'math', 'GST Return Late Fee'],
    ['b10-salary-inhand', 'math', 'CTC → Monthly Take-Home'], ['b10-hra-taxable', 'math', 'Taxable Rent Difference'],
    ['b10-gratuity-estimate', 'math', 'Gratuity (Basic + DA)'], ['b10-meta-tags', 'text', 'Meta Tag Generator'],
    ['b10-og-tags', 'text', 'Open Graph Tags'], ['b10-twitter-card', 'text', 'Twitter / X Card Tags'],
    ['b10-jsonld-article', 'text', 'Article JSON-LD Schema'], ['b10-robots-txt', 'text', 'robots.txt Builder'],
    ['b10-utm-builder', 'text', 'UTM Link Builder'], ['b10-keyword-density', 'text', 'Keyword Density Checker'],
    ['b10-reading-time', 'text', 'Reading Time Estimator'], ['b10-serp-fit', 'text', 'SEO Title & Description Fit'],
    ['b10-hashtag-gen', 'text', 'Hashtag Generator'], ['b10-youtube-tags', 'text', 'YouTube Tags Fit'],
    ['b10-youtube-chapters', 'text', 'YouTube Chapters Builder'], ['b10-canonical', 'text', 'Canonical & Hreflang Tag'],
    ['b10-hex-rgb', 'dev', 'HEX ↔ RGB'], ['b10-rgb-hsl', 'dev', 'RGB → HSL'], ['b10-hsl-hex', 'dev', 'HSL → HEX'],
    ['b10-contrast', 'dev', 'Contrast Ratio & WCAG'], ['b10-color-harmony', 'dev', 'Colour Harmony Sets'],
    ['b10-tints-shades', 'dev', 'Tints & Shades Scale'], ['b10-gradient-css', 'dev', 'CSS Gradient Builder'],
    ['b10-shadow-css', 'dev', 'CSS Box Shadow Builder'], ['b10-radius-css', 'dev', 'CSS Border Radius Builder'],
    ['b10-transform-css', 'dev', 'CSS Transform Builder'], ['b10-transition-css', 'dev', 'CSS Transition Builder'],
    ['b10-px-rem', 'dev', 'PX ↔ REM Converter'], ['b10-aspect-ratio', 'dev', 'Aspect Ratio Helper'],
    ['b10-cubic-bezier', 'dev', 'Cubic Bezier Easing Preset']
  ];
  var out = L.map(function (r) {
    return { id: r[0], cat: r[1], name: r[2], desc: r[2] + ' — free browser-side tool, no upload, no sign-up.', url: 'tools/mega-suite-b10.html#' + r[0], status: 'live', tag: 'v2.9' };
  });
  var seen = {};
  window.STUDIO_TOOLS.forEach(function (t) { seen[t.id] = 1; });
  out = out.filter(function (t) { if (seen[t.id]) return false; seen[t.id] = 1; return true; });
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, out);
})();
