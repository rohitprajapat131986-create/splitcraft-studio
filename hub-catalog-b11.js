// SplitCraft Studio — Batch 11 catalog extension
(function () {
  'use strict';
  if (!Array.isArray(window.STUDIO_TOOLS)) return;
  var RAW = [
    'b11-due-date|math|Pregnancy Due Date (LMP)','b11-ovulation|math|Ovulation & Fertile Window','b11-preg-week|math|Pregnancy Week Today','b11-gest-age|math|Gestational Age',
    'b11-preg-weight|math|Pregnancy Weight Gain Range','b11-ivf-due|math|IVF Due Date','b11-child-bmi|math|Child & Teen BMI','b11-baby-sleep|math|Baby Sleep Hours by Age',
    'b11-bsa|math|Body Surface Area','b11-creat-clear|math|Creatinine Clearance (Cockcroft-Gault)','b11-bun-creat|math|BUN : Creatinine Ratio','b11-corr-sodium|math|Corrected Sodium',
    'b11-a1c-glucose|math|HbA1c ↔ Average Glucose','b11-glucose-conv|math|Blood Sugar mg/dL ↔ mmol/L','b11-bp-cat|math|Blood Pressure Category','b11-blood-compat|math|Blood Type Compatibility',
    'b11-dose|math|Weight-Based Dose','b11-alcohol-cal|math|Alcohol Calorie Estimate','b11-caffeine-half|math|Caffeine Half-Life','b11-hrr|math|Heart Rate Recovery',
    'b11-steps-dist|math|Steps to Distance','b11-bf-calories|math|Breastfeeding Calorie Needs','b11-cricket-rr|math|Cricket Run Rate','b11-cricket-sr|math|Batting Strike Rate',
    'b11-bowl-econ|math|Bowling Economy','b11-era|math|Baseball ERA','b11-golf-hcp|math|Golf Handicap Estimate','b11-rugby-points|math|Rugby Score Builder',
    'b11-tennis-grip|math|Tennis Grip Size','b11-swim-pace|math|Swimming Pace & SWOLF','b11-tri-pace|math|Triathlon Pace Planner','b11-climb-grade|math|Climbing Grade Converter',
    'b11-dog-age|math|Dog Age in Human Years','b11-cat-age|math|Cat Age in Human Years','b11-dog-food|math|Dog Food Portion per Day','b11-cat-calories|math|Cat Daily Calories',
    'b11-puppy-weight|math|Puppy Adult Weight Predictor','b11-dog-pregnancy|math|Dog Pregnancy Calendar','b11-aquarium|math|Aquarium Volume & Stocking','b11-aq-heater|math|Aquarium Heater Wattage',
    'b11-horse-hay|math|Horse Hay per Day','b11-crate-size|math|Pet Crate Size Finder','b11-gpa|math|GPA Calculator','b11-cgpa-pct|math|CGPA ↔ Percentage',
    'b11-weighted-grade|math|Weighted Grade Calculator','b11-final-needed|math|Final Exam Grade Needed','b11-score-grade|math|Test Score to Grade','b11-sat-act|math|SAT ↔ ACT Concordance',
    'b11-sigfigs|math|Significant Figures Rounder','b11-drywall|math|Drywall Sheets & Compound','b11-studs|math|Framing Stud Count','b11-shingles|math|Roofing Shingles',
    'b11-decking|math|Decking Boards','b11-deck-stain|math|Deck Stain Coverage','b11-fence|math|Fence Panels & Posts','b11-insulation|math|Insulation R-Value & Batts',
    'b11-stairs|math|Stair Rise & Run','b11-wallpaper|math|Wallpaper Rolls','b11-grout|math|Tile Grout & Thinset','b11-gravel|math|Gravel / Sand / Topsoil',
    'b11-sod|math|Sod / Turf Area','b11-asphalt|math|Asphalt Tonnage','b11-siding|math|Siding Squares','b11-yaml-fmt|dev|YAML Indent Checker',
    'b11-xml-fmt|dev|XML Formatter','b11-sql-fmt|dev|SQL Formatter','b11-json-sql|dev|JSON → SQL INSERT','b11-json-ts|dev|JSON → TypeScript Interface',
    'b11-json-schema|dev|JSON Schema Generator','b11-jsonpath|dev|Simple JSON Path Picker','b11-mock-data|dev|Mock JSON Data Generator','b11-curl-fetch|dev|curl → fetch() Converter',
    'b11-graphql-fmt|dev|GraphQL Query Formatter','b11-openapi-view|dev|OpenAPI Endpoint List','b11-hex-viewer|dev|Text to Hex Dump','b11-ipv6|dev|IPv6 Expander',
    'b11-htaccess|dev|.htaccess Redirect Generator','b11-uuid-bulk|dev|UUID v4 Bulk Generator','b11-pw-strength|dev|Password Strength Checker','b11-jsonl|dev|JSON Lines ↔ JSON Array',
    'b11-query-parser|dev|URL Query Parser','b11-headers-json|dev|HTTP Headers → JSON','b11-mime|dev|MIME Type Lookup','b11-tz-meet|text|Meeting Time Planner',
    'b11-pomodoro|text|Pomodoro Session Plan','b11-email-sig|text|Email Signature Generator','b11-wordcloud|text|Word Frequency Cloud','b11-md-slides|text|Markdown to Slides Outline',
    'b11-typing-wpm|text|Typing Speed (WPM)','b11-teleprompter|text|Teleprompter Formatter','b11-kanban|text|Kanban Board (text)','b11-flashcards|text|Flashcard Set Builder',
    'b11-habit-streak|text|Habit Completion Rate','b11-expense-split|text|Expense List Totals','b11-invoice-calc|text|Invoice Total Calculator','b11-resume-text|text|Plain Text Resume Builder',
    'b11-mermaid-flow|text|Flowchart Code (Mermaid)','b11-mermaid-gantt|text|Gantt Chart Code (Mermaid)','b11-timetable|text|Timetable Generator','b11-ean13|text|EAN-13 Check Digit',
    'b11-srt-txt|text|SRT to Plain Text','b11-srt-shift|text|SRT Time Shift','b11-srt-renumber|text|SRT Renumber','b11-csv-json|text|CSV ↔ JSON',
    'b11-zodiac|text|Zodiac Sign Finder','b11-zodiac-compat|text|Zodiac Compatibility (fun)','b11-life-path|text|Numerology Life Path Number','b11-chinese-zodiac|text|Chinese Zodiac Animal',
    'b11-birthstone|text|Birthstone & Flower','b11-angel-number|text|Angel Number Meaning (fun)','b11-bingo|text|Bingo Card Generator','b11-wyr|text|Would You Rather Prompts',
    'b11-truth-dare|text|Truth or Dare Picker','b11-bracket|text|Tournament Bracket Maker','b11-wordsearch|text|Word Search Grid Maker'
  ];
  var seen = {};
  window.STUDIO_TOOLS.forEach(function (t) { seen[t.id] = 1; });
  var add = [];
  RAW.forEach(function (line) {
    var p = line.split('|');
    if (seen[p[0]]) return;
    seen[p[0]] = 1;
    add.push({ id: p[0], cat: p[1], name: p[2], desc: p[2] + ' — free browser-side tool, no upload, no sign-up.', url: 'tools/mega-suite-b11.html#' + p[0], status: 'live', tag: 'v3.0' });
  });
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, add);

  function sync() {
    var tools = window.STUDIO_TOOLS || [];
    var live = tools.filter(function (t) { return t.status === 'live'; }).length;
    var badge = document.querySelector('.brand-badge');
    if (badge) badge.textContent = 'v3.0 · ' + live + ' LIVE';
    var hero = document.querySelector('.hero p strong');
    if (hero) hero.textContent = live + ' live tools';
    var xp = document.getElementById('xpExplored');
    if (xp) xp.textContent = '0 / ' + live + ' explored';
    var counts = {};
    tools.forEach(function (t) { if (t.status === 'live') counts[t.cat] = (counts[t.cat] || 0) + 1; });
    document.querySelectorAll('.nav-links .nav-btn').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      var key = h.indexOf('dev-studio') > -1 ? 'dev' : h.indexOf('text-productivity') > -1 ? 'text' : h.indexOf('mega-suite') > -1 ? 'math' : h.indexOf('index.html') > -1 ? 'image' : null;
      if (key && counts[key]) a.textContent = a.textContent.replace(/\(\d+\)/, '(' + counts[key] + ')');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();
