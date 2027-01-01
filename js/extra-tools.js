/* extra tools: appends to SC.TOOLS and SC.ENGINES */
window.SC = window.SC || {};
(function () {
  'use strict';
  var T = window.SC.TOOLS || (window.SC.TOOLS = []);
  var E = window.SC.ENGINES || (window.SC.ENGINES = {});
  function add(slug, category, name, desc, keywords, engine, ui) {
    if (T.some(function (t) { return t.slug === slug; })) return;
    T.push({ slug: slug, category: category, name: name, desc: desc, keywords: keywords, engine: engine, wasm: false, premium: false, ui: ui || 'textarea' });
  }

  E.reverseText = async function (text) { return String(text || '').split('').reverse().join(''); };
  E.wordFrequency = async function (text) {
    var words = (String(text || '').toLowerCase().match(/[a-z0-9']+/g) || []).filter(function (w) { return w.length > 2; });
    var f = {};
    words.forEach(function (w) { f[w] = (f[w] || 0) + 1; });
    return Object.keys(f).sort(function (a, b) { return f[b] - f[a]; }).slice(0, 15).map(function (w) { return w + ' × ' + f[w]; }).join('\n') || 'Type some text';
  };
  E.textStats = async function (text) {
    var t = String(text || ''), words = (t.trim().match(/\S+/g) || []).length, lines = t.split(/\n/).length;
    return 'Characters: ' + t.length + '\nCharacters (no spaces): ' + t.replace(/\s/g, '').length + '\nWords: ' + words + '\nLines: ' + lines + '\nParagraphs: ' + t.split(/\n\s*\n/).filter(function (x) { return x.trim(); }).length + '\nReading time: ' + Math.max(0, (words / 200).toFixed(1)) + ' min';
  };
  E.removeDuplicates = async function (text) {
    var seen = {}, out = [];
    String(text || '').split(/\n/).forEach(function (l) { var k = l.trim(); if (k && !seen[k]) { seen[k] = 1; out.push(k); } });
    return out.join('\n') || 'Paste lines to dedupe';
  };
  E.sortLines = async function (text, o) {
    var lines = String(text || '').split(/\n/).filter(function (l) { return l.trim(); });
    lines.sort(function (a, b) { return o && o.desc ? b.localeCompare(a) : a.localeCompare(b); });
    return lines.join('\n') || 'Paste lines to sort';
  };
  E.trimLines = async function (text) {
    return String(text || '').split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean).join('\n');
  };
  E.slugFromList = async function (text) {
    return String(text || '').split(/\n/).filter(Boolean).map(function (l) {
      return l.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }).join('\n');
  };
  E.markdownToHtml = async function (text) {
    var esc = window.SC.toolcard.esc, t = String(text || '');
    t = t.replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>');
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`(.+?)`/g, '<code>$1</code>');
    t = t.replace(/^- (.*)$/gm, '<li>$1</li>');
    return t.replace(/\n\n/g, '</p><p>');
  };
  E.htmlToText = async function (text) {
    var d = document.createElement('div'); d.innerHTML = String(text || ''); return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  };
  E.csvToJson = async function (text) {
    var rows = String(text || '').trim().split(/\r?\n/).map(function (r) { return r.split(',').map(function (c) { return c.trim(); }); });
    if (rows.length < 2) return 'Need a header row and at least one row';
    var head = rows[0];
    return JSON.stringify(rows.slice(1).map(function (r) { var o = {}; head.forEach(function (h, i) { o[h] = r[i] == null ? '' : r[i]; }); return o; }), null, 2);
  };
  E.jsonToCsv = async function (text) {
    try {
      var d = JSON.parse(String(text || '')), arr = Array.isArray(d) ? d : [d];
      if (!arr.length) return 'Empty array';
      var keys = Object.keys(arr[0]);
      return keys.join(',') + '\n' + arr.map(function (r) { return keys.map(function (k) { return String(r[k] == null ? '' : r[k]).replace(/,/g, ';'); }).join(','); }).join('\n');
    } catch (e) { return 'Invalid JSON: ' + e.message; }
  };
  E.numberToWords = async function (text) {
    var n = Math.floor(Math.abs(Number(String(text || '').replace(/[^0-9.-]/g, '')) || 0));
    if (n > 999999999) return 'Number too large';
    var a = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    var b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    function under1000(x) {
      var s = '';
      if (x >= 100) { s += a[Math.floor(x / 100)] + ' hundred '; x %= 100; }
      if (x >= 20) { s += b[Math.floor(x / 10)] + (x % 10 ? '-' + a[x % 10] : '') + ' '; }
      else if (x > 0) s += a[x] + ' ';
      return s;
    }
    var out = '';
    var cr = Math.floor(n / 10000000); n %= 10000000;
    if (cr) out += under1000(cr) + 'crore ';
    var lk = Math.floor(n / 100000); n %= 100000;
    if (lk) out += under1000(lk) + 'lakh ';
    var th = Math.floor(n / 1000); n %= 1000;
    if (th) out += under1000(th) + 'thousand ';
    out += under1000(n);
    return out.trim() || 'zero';
  };
  E.romanNumeral = async function (text) {
    var n = Math.max(1, Math.min(3999, Math.round(Number(text) || 1)));
    var map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    var out = '';
    map.forEach(function (p) { while (n >= p[0]) { out += p[1]; n -= p[0]; } });
    return out;
  };
  E.primeCheck = async function (text) {
    var n = Math.floor(Number(text) || 0);
    if (n < 2) return n + ' is not prime';
    if (n % 2 === 0) return n === 2 ? '2 is prime' : n + ' is not prime';
    for (var i = 3; i * i <= n; i += 2) if (n % i === 0) return n + ' is not prime';
    return n + ' is prime';
  };
  E.factorial = async function (text) {
    var n = Math.floor(Number(text) || 0);
    if (n < 0 || n > 170) return 'Enter 0-170';
    var r = 1n; for (var i = 2n; i <= BigInt(n); i++) r *= i;
    return String(r);
  };
  E.tipCalc = async function (o) {
    var bill = +(o.bill || 0), pct = +(o.tip || 10), people = Math.max(1, Math.round(+(o.people || 1)));
    var tip = bill * pct / 100, total = bill + tip;
    return 'Tip: ' + tip.toFixed(2) + '\nTotal: ' + total.toFixed(2) + '\nPer person: ' + (total / people).toFixed(2);
  };
  E.breakEven = async function (o) {
    var fixed = +(o.fixed || 0), price = +(o.price || 0), cost = +(o.cost || 0);
    var margin = price - cost;
    if (margin <= 0) return 'Price must be greater than variable cost';
    return 'Break-even units: ' + Math.ceil(fixed / margin) + '\nContribution per unit: ' + margin.toFixed(2);
  };
  E.retirement = async function (o) {
    var monthly = +(o.monthly || 0), r = (+(o.rate || 0)) / 12 / 100, years = +(o.years || 0);
    var n = years * 12, fv = r > 0 ? monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : monthly * n;
    return 'Corpus: ' + fv.toFixed(0) + '\nInvested: ' + (monthly * n).toFixed(0) + '\nGain: ' + (fv - monthly * n).toFixed(0);
  };
  E.calorieGoal = async function (o) {
    var w = +(o.weight || 0), h = +(o.height || 0), a = +(o.age || 0), s = o.sex === 'f' ? -161 : 5;
    var bmr = 10 * w + 6.25 * h - 5 * a + s;
    return 'BMR: ' + bmr.toFixed(0) + '\nMaintain: ' + (bmr * 1.4).toFixed(0) + '\nLose weight: ' + (bmr * 1.4 - 500).toFixed(0) + '\nGain weight: ' + (bmr * 1.4 + 300).toFixed(0);
  };
  E.idealWeight = async function (o) {
    var h = +(o.height || 0);
    var male = 50 + 0.9 * (h - 152), female = 45.5 + 0.9 * (h - 152);
    return 'Ideal weight range (approx):\nMale: ' + male.toFixed(1) + ' kg\nFemale: ' + female.toFixed(1) + ' kg';
  };
  E.percentOff = async function (o) {
    var orig = +(o.original || 0), sale = +(o.sale || 0);
    if (!orig) return 'Enter original price';
    return 'You save: ' + (orig - sale).toFixed(2) + '\nDiscount: ' + ((orig - sale) / orig * 100).toFixed(1) + '%';
  };

  // registry entries
  add('reverse-text', 'text', 'Reverse Text', 'Reverse the characters of a string', ['reverse', 'mirror', 'text'], 'reverseText', 'textarea');
  add('word-frequency', 'text', 'Word Frequency', 'Count how often each word appears', ['frequency', 'count', 'words'], 'wordFrequency', 'textarea');
  add('text-stats', 'text', 'Text Statistics', 'Characters, words, lines, paragraphs and reading time', ['stats', 'characters', 'words'], 'textStats', 'textarea');
  add('remove-duplicates', 'text', 'Remove Duplicate Lines', 'Dedupe a list of lines', ['dedupe', 'unique', 'lines'], 'removeDuplicates', 'textarea');
  add('sort-lines', 'text', 'Sort Lines', 'Sort lines alphabetically', ['sort', 'lines', 'alphabetical'], 'sortLines', 'textarea');
  add('trim-lines', 'text', 'Trim Lines', 'Trim spaces and drop empty lines', ['trim', 'clean', 'lines'], 'trimLines', 'textarea');
  add('slug-list', 'text', 'Slug Generator (list)', 'Turn each line into a URL slug', ['slug', 'url', 'list'], 'slugFromList', 'textarea');
  add('markdown-html', 'text', 'Markdown to HTML', 'Convert simple markdown to HTML', ['markdown', 'html', 'convert'], 'markdownToHtml', 'textarea');
  add('html-text', 'text', 'HTML to Text', 'Strip tags and keep readable text', ['html', 'strip', 'text'], 'htmlToText', 'textarea');
  add('csv-json', 'developer', 'CSV to JSON', 'Convert CSV rows into JSON objects', ['csv', 'json', 'convert'], 'csvToJson', 'textarea');
  add('json-csv', 'developer', 'JSON to CSV', 'Convert a JSON array into CSV', ['json', 'csv', 'convert'], 'jsonToCsv', 'textarea');
  add('number-words', 'text', 'Number to Words', 'Write a number out in English words (Indian system)', ['number', 'words', 'cheque'], 'numberToWords', 'textarea');
  add('roman-numeral', 'math', 'Number to Roman Numeral', 'Convert 1-3999 into a Roman numeral', ['roman', 'numeral'], 'romanNumeral', 'textarea');
  add('prime-check', 'math', 'Prime Number Checker', 'Check whether a number is prime', ['prime', 'number'], 'primeCheck', 'textarea');
  add('factorial', 'math', 'Factorial Calculator', 'n! for n up to 170', ['factorial', 'math'], 'factorial', 'textarea');
  add('tip-calculator', 'finance', 'Tip Calculator', 'Tip, total and split per person', ['tip', 'bill', 'split'], 'tipCalc', 'tip');
  add('break-even', 'finance', 'Break-Even Calculator', 'Units needed to cover fixed costs', ['breakeven', 'business', 'margin'], 'breakEven', 'breakeven');
  add('retirement-calc', 'finance', 'Retirement Corpus Calculator', 'Monthly investing to a target corpus', ['retirement', 'corpus', 'invest'], 'retirement', 'sip');
  add('calorie-goal', 'health', 'Calorie Goal Calculator', 'Maintain, lose or gain weight calories', ['calories', 'diet', 'tdee'], 'calorieGoal', 'bmr');
  add('ideal-weight', 'health', 'Ideal Weight', 'Approximate ideal body weight', ['ideal', 'weight', 'health'], 'idealWeight', 'ideal');
  add('percent-off', 'finance', 'Percent Off Calculator', 'Discount percent from original and sale price', ['discount', 'off', 'sale'], 'percentOff', 'percentoff');
})();
