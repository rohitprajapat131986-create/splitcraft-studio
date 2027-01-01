(() => {
  'use strict';
  const { fmt, num } = window.B10;
  const t = window.B10.t;

  // ---------- India finance ----------
  t('b10-gst-ex', 'math', 'india', 'GST Exclusive → Total', 'Add GST to a base amount and split CGST/SGST.', [['amt', 'Base amount (₹)', 1000], ['rate', 'GST %', 18]], (v) => {
    const a = num(v.amt, 0), r = num(v.rate, 18);
    const gst = a * r / 100;
    return `Base: ₹${fmt(a)}\nGST @${r}%: ₹${fmt(gst)}\nTotal: ₹${fmt(a + gst)}\nCGST: ₹${fmt(gst / 2)} · SGST: ₹${fmt(gst / 2)}\nIGST (inter-state): ₹${fmt(gst)}`;
  });

  t('b10-gst-in', 'math', 'india', 'GST Inclusive → Base', 'Remove GST from an inclusive price.', [['total', 'Total (₹)', 1180], ['rate', 'GST %', 18]], (v) => {
    const tot = num(v.total, 0), r = num(v.rate, 18);
    const base = tot / (1 + r / 100);
    return `Base value: ₹${fmt(base)}\nGST: ₹${fmt(tot - base)}\nCGST: ₹${fmt((tot - base) / 2)} · SGST: ₹${fmt((tot - base) / 2)}`;
  });

  t('b10-gst-slab', 'math', 'india', 'GST Slab Helper', 'Pick the usual GST slab for a category keyword.', [['cat', 'Item type', 'goods', 'select', [['goods', 'Goods (general)'], ['service', 'Services'], ['luxury', 'Luxury / sin'], ['essentials', 'Daily essentials'], ['export', 'Export / SEZ']]]], (v) => {
    const map = { goods: '5 / 12 / 18%', service: '18%', luxury: '28% + cess', essentials: '0 / 5%', export: '0% (LUT)' };
    return `Usual rate band: ${map[v.cat] || '18%'}\nVerify the exact HSN/SAC slab on the GST portal before invoicing.`;
  });

  t('b10-income-tax-new', 'math', 'india', 'New Regime Tax (FY 25-26)', 'Slab tax on taxable income with standard deduction and 87A rebate.', [['income', 'Gross salary (₹)', 1200000]], (v) => {
    const gross = num(v.income, 0);
    const sd = Math.min(75000, gross);
    const ti = Math.max(0, gross - sd);
    const slabs = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
    let tax = 0, prev = 0;
    for (const [hi, rate] of slabs) { if (ti > prev) { tax += (Math.min(ti, hi) - prev) * rate; prev = hi; } else break; }
    const rebate = ti <= 1200000 ? Math.min(tax, 60000) : 0;
    const cess = (tax - rebate) * 0.04;
    return `Standard deduction: ₹${fmt(sd)}\nTaxable income: ₹${fmt(ti)}\nTax: ₹${fmt(tax)}\nRebate 87A: ₹${fmt(rebate)}\nCess 4%: ₹${fmt(cess)}\nTotal tax: ₹${fmt(tax - rebate + cess)}`;
  });

  t('b10-income-tax-old', 'math', 'india', 'Old Regime Tax', 'Old slab tax on taxable income (excl. ties/surcharge).', [['income', 'Taxable income (₹)', 1000000], ['age', 'Age', 'below', 'select', [['below', 'Below 60'], ['senior', '60–80'], ['super', '80+']]]], (v) => {
    const ti = Math.max(0, num(v.income, 0));
    const base = v.age === 'senior' ? 300000 : v.age === 'super' ? 500000 : 250000;
    const slabs = [[base, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];
    let tax = 0, prev = 0;
    for (const [hi, rate] of slabs) { if (ti > prev) { tax += (Math.min(ti, hi) - prev) * rate; prev = hi; } else break; }
    return `Basic exemption: ₹${fmt(base)}\nTax before cess: ₹${fmt(tax)}\nCess 4%: ₹${fmt(tax * 0.04)}\nTotal: ₹${fmt(tax * 1.04)}\n(Health & education cess included; surcharge not added.)`;
  });

  t('b10-epf', 'math', 'india', 'EPF Contribution Split', 'Monthly EPF from basic salary (12% + 12%).', [['basic', 'Basic + DA (₹/month)', 30000], ['cap', 'Wage ceiling (₹)', 15000]], (v) => {
    const w = Math.min(num(v.basic, 0), num(v.cap, 15000) || 15000);
    return `On capped wages ₹${fmt(w)}:\nEmployee 12%: ₹${fmt(w * 0.12)}\nEmployer 12%: ₹${fmt(w * 0.12)} (8.33% EPS + 3.67% PF)\nTotal monthly: ₹${fmt(w * 0.24)}`;
  });

  t('b10-esi', 'math', 'india', 'ESI Contribution', 'Employee and employer ESI share on gross wages.', [['wage', 'Monthly wages (₹)', 18000]], (v) => {
    const w = num(v.wage, 0);
    return `Employee 0.75%: ₹${fmt(w * 0.0075)}\nEmployer 3.25%: ₹${fmt(w * 0.0325)}\nTotal: ₹${fmt(w * 0.04)}`;
  });

  t('b10-professional-tax', 'math', 'india', 'Professional Tax Estimate', 'Flat monthly professional tax helper.', [['salary', 'Monthly salary (₹)', 40000], ['pt', 'PT per month (₹)', 200]], (v) => {
    const pt = num(v.salary, 0) > 15000 ? num(v.pt, 200) : 0;
    return `Monthly PT: ₹${fmt(pt)}\nYearly: ₹${fmt(pt * 12)}`;
  });

  t('b10-tds-194c', 'math', 'india', 'TDS 194C (Contractor)', 'TDS on contractor payments at 1% / 2%.', [['amt', 'Payment (₹)', 50000], ['type', 'Payee', 'ind', 'select', [['ind', 'Individual / HUF (1%)'], ['co', 'Company / firm (2%)']]]], (v) => {
    const a = num(v.amt, 0), r = v.type === 'co' ? 0.02 : 0.01;
    return `TDS: ₹${fmt(a * r)}\nNet payable: ₹${fmt(a - a * r)}\nRate: ${fmt(r * 100, 1)}%`;
  });

  t('b10-tds-194j', 'math', 'india', 'TDS 194J (Professional)', 'TDS on professional / technical fees at 10%.', [['amt', 'Fees (₹)', 100000], ['tech', 'Technical service (2% instead of 10%)?', 0]], (v) => {
    const a = num(v.amt, 0), r = num(v.tech, 0) ? 0.02 : 0.10;
    return `TDS: ₹${fmt(a * r)}\nNet: ₹${fmt(a - a * r)}`;
  });

  t('b10-advance-tax', 'math', 'india', 'Advance Tax Instalments', 'Split estimated annual tax into the four instalments.', [['tax', 'Estimated annual tax (₹)', 100000]], (v) => {
    const x = num(v.tax, 0);
    return `By 15 Jun (15%): ₹${fmt(x * 0.15)}\nBy 15 Sep (45%): ₹${fmt(x * 0.45)}\nBy 15 Dec (75%): ₹${fmt(x * 0.75)}\nBy 15 Mar (100%): ₹${fmt(x)}`;
  });

  t('b10-home-loan-24b', 'math', 'india', 'Home Loan Interest Deduction (24b)', 'Deduction allowed on self-occupied house loan interest.', [['interest', 'Annual interest paid (₹)', 250000]], (v) => {
    const i = num(v.interest, 0);
    const ded = Math.min(i, 200000);
    return `Deduction allowed: ₹${fmt(ded)}\nDisallowed (over ₹2L cap): ₹${fmt(Math.max(0, i - ded))}`;
  });

  t('b10-80c', 'math', 'india', 'Section 80C Cap Check', 'How much of your 80C investments qualify.', [['inv', 'Total 80C investments (₹)', 180000]], (v) => {
    const i = num(v.inv, 0);
    return `Eligible deduction: ₹${fmt(Math.min(i, 150000))}\nOver the ₹1.5L cap: ₹${fmt(Math.max(0, i - 150000))}`;
  });

  t('b10-80d', 'math', 'india', 'Section 80D Health Premium', 'Health insurance premium deduction limits.', [['prem', 'Premium (₹)', 30000], ['parents', 'Parents covered (0/1)', 1], ['senior', 'Parents senior citizen (0/1)', 0]], (v) => {
    const prem = num(v.prem, 0);
    const cap = 25000 + (num(v.parents, 0) ? (num(v.senior, 0) ? 50000 : 25000) : 0);
    return `Limit this year: ₹${fmt(cap)}\nEligible: ₹${fmt(Math.min(prem, cap))}\nDisallowed: ₹${fmt(Math.max(0, prem - cap))}`;
  });

  t('b10-stamp-duty', 'math', 'india', 'Stamp Duty & Registration', 'Property buying cost over and above the sale price.', [['price', 'Property value (₹)', 5000000], ['sd', 'Stamp duty %', 6], ['reg', 'Registration %', 1]], (v) => {
    const p = num(v.price, 0);
    const sd = p * num(v.sd, 6) / 100, rg = p * num(v.reg, 1) / 100;
    return `Stamp duty: ₹${fmt(sd)}\nRegistration: ₹${fmt(rg)}\nTotal extra: ₹${fmt(sd + rg)}\nAll-in cost: ₹${fmt(p + sd + rg)}`;
  });

  t('b10-gst-late-fee', 'math', 'india', 'GST Return Late Fee', 'Late fee split into CGST and SGST per day.', [['days', 'Days late', 10], ['nil', 'Nil return (0/1)', 0], ['rate', '₹ per day per GSTIN', 50]], (v) => {
    const days = num(v.days, 0);
    const perDay = num(v.nil, 0) ? 20 : num(v.rate, 50);
    return `Late fee: ₹${fmt(days * perDay)}\nCGST: ₹${fmt(days * perDay / 2)} · SGST: ₹${fmt(days * perDay / 2)}\nNote: caps vary by return type — verify on the GST portal.`;
  });

  t('b10-salary-inhand', 'math', 'india', 'CTC → Monthly Take-Home (rough)', 'Approximate in-hand salary from CTC.', [['ctc', 'CTC (₹/year)', 900000], ['pf', 'Employee PF (₹/month)', 1800], ['pt', 'Prof tax (₹/month)', 200], ['tax', 'Monthly TDS (₹)', 4000]], (v) => {
    const gross = num(v.ctc, 0) * 0.86;
    const monthly = gross / 12;
    const net = monthly - num(v.pf, 0) - num(v.pt, 0) - num(v.tax, 0);
    return `Approx gross/month: ₹${fmt(monthly, 0)}\nDeductions: ₹${fmt(num(v.pf, 0) + num(v.pt, 0) + num(v.tax, 0), 0)}\nApprox in-hand: ₹${fmt(net, 0)}`;
  });

  t('b10-hra-taxable', 'math', 'india', 'Taxable Rent Difference', 'Rent paid above a threshold and its annual impact.', [['rent', 'Monthly rent (₹)', 20000], ['pct', '% of basic considered reasonable', 10], ['basic', 'Monthly basic (₹)', 50000]], (v) => {
    const r = num(v.rent, 0), b = num(v.basic, 0) * num(v.pct, 10) / 100;
    return `Rent: ₹${fmt(r)}\nThreshold: ₹${fmt(b)}\nPer month above threshold: ₹${fmt(Math.max(0, r - b))}\nPer year: ₹${fmt(Math.max(0, r - b) * 12)}`;
  });

  t('b10-gratuity-estimate', 'math', 'india', 'Gratuity (Basic + DA)', 'Custom basic+DA gratuity estimate (15/26 rule).', [['basic', 'Last drawn basic+DA (₹/month)', 40000], ['years', 'Years of service', 6]], (v) => {
    const y = num(v.years, 0);
    const g = num(v.basic, 0) * 15 / 26 * y;
    return `Gratuity: ₹${fmt(g)}\nTax-free cap: ₹${fmt(Math.min(g, 2000000))}`;
  });

  // ---------- SEO / social ----------
  t('b10-meta-tags', 'text', 'seo', 'Meta Tag Generator', 'Title + description → clean HTML meta block.', [['title', 'Page title', 'SplitCraft Studio', 'text'], ['desc', 'Meta description', 'Free browser tools that run 100% offline.', 'text'], ['url', 'Canonical URL', 'https://example.com/', 'text']], (v) => {
    const title = String(v.title || '').replace(/[<>]/g, '');
    const desc = String(v.desc || '').replace(/[<>]/g, '');
    const url = String(v.url || '').replace(/[<>]/g, '');
    return `<title>${title}</title>\n<meta name="description" content="${desc}" />\n<link rel="canonical" href="${url}" />\n<meta name="viewport" content="width=device-width, initial-scale=1" />\n\nTitle length: ${title.length} chars (aim 50-60)\nDescription length: ${desc.length} chars (aim 140-160)`;
  });

  t('b10-og-tags', 'text', 'seo', 'Open Graph Tags', 'Facebook / WhatsApp link preview tags.', [['title', 'Title', 'SplitCraft Studio', 'text'], ['desc', 'Description', 'Free browser tools.', 'text'], ['url', 'Page URL', 'https://example.com/', 'text'], ['img', 'Image URL', 'https://example.com/og.png', 'text']], (v) => {
    const s = (x) => String(x || '').replace(/[<>]/g, '');
    return `<meta property="og:title" content="${s(v.title)}" />\n<meta property="og:description" content="${s(v.desc)}" />\n<meta property="og:url" content="${s(v.url)}" />\n<meta property="og:image" content="${s(v.img)}" />\n<meta property="og:type" content="website" />`;
  });

  t('b10-twitter-card', 'text', 'seo', 'Twitter / X Card Tags', 'Summary card meta tags.', [['title', 'Title', 'SplitCraft Studio', 'text'], ['desc', 'Description', 'Free browser tools.', 'text'], ['img', 'Image URL', 'https://example.com/card.png', 'text']], (v) => {
    const s = (x) => String(x || '').replace(/[<>]/g, '');
    return `<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:title" content="${s(v.title)}" />\n<meta name="twitter:description" content="${s(v.desc)}" />\n<meta name="twitter:image" content="${s(v.img)}" />`;
  });

  t('b10-jsonld-article', 'text', 'seo', 'Article JSON-LD Schema', 'Structured data block for a blog post.', [['headline', 'Headline', 'How to split images', 'text'], ['author', 'Author', 'Rohit', 'text'], ['date', 'Date published', '2027-01-01', 'text'], ['url', 'URL', 'https://example.com/post', 'text']], (v) => {
    const o = { '@context': 'https://schema.org', '@type': 'Article', headline: String(v.headline || ''), author: { '@type': 'Person', name: String(v.author || '') }, datePublished: String(v.date || ''), url: String(v.url || '') };
    return '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2) + '\n</' + 'script>';
  });

  t('b10-robots-txt', 'text', 'seo', 'robots.txt Builder', 'Simple allow-all robots.txt with sitemap line.', [['sitemap', 'Sitemap URL', 'https://example.com/sitemap.xml', 'text'], ['block', 'Disallow path (blank = none)', '', 'text']], (v) => {
    let out = 'User-agent: *\nDisallow:\n';
    if (String(v.block || '').trim()) out = 'User-agent: *\nDisallow: ' + String(v.block).trim() + '\n';
    return out + '\nSitemap: ' + String(v.sitemap || '');
  });

  t('b10-utm-builder', 'text', 'seo', 'UTM Link Builder', 'Add campaign tracking params to a link.', [['url', 'Base URL', 'https://example.com/', 'text'], ['src', 'Source', 'instagram', 'text'], ['med', 'Medium', 'social', 'text'], ['camp', 'Campaign', 'launch', 'text']], (v) => {
    const base = String(v.url || '').trim();
    if (!base) return 'Enter a URL';
    const sep = base.includes('?') ? '&' : '?';
    return base + sep + 'utm_source=' + encodeURIComponent(String(v.src || '')) + '&utm_medium=' + encodeURIComponent(String(v.med || '')) + '&utm_campaign=' + encodeURIComponent(String(v.camp || ''));
  });

  t('b10-keyword-density', 'text', 'seo', 'Keyword Density Checker', 'Top words and their density in your text.', [['text', 'Text', 'Paste your article text here to check keyword density.', 'text']], (v) => {
    const words = String(v.text || '').toLowerCase().match(/[a-z0-9']+/g) || [];
    if (!words.length) return 'Paste some text';
    const stop = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'it', 'on', 'for', 'with', 'at', 'by', 'this', 'that']);
    const freq = {};
    words.forEach((w) => { if (!stop.has(w) && w.length > 2) freq[w] = (freq[w] || 0) + 1; });
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return `Words: ${words.length}\n\n` + top.map(([w, c]) => `${w}: ${c} (${fmt(c / words.length * 100, 2)}%)`).join('\n');
  });

  t('b10-reading-time', 'text', 'seo', 'Reading Time Estimator', 'How long a text takes to read aloud.', [['text', 'Text', 'Paste your article or script here.', 'text']], (v) => {
    const words = String(v.text || '').trim().split(/\s+/).filter(Boolean).length;
    return `Words: ${fmt(words, 0)}\nReading: ${fmt(words / 200, 1)} min (200 wpm)\nSkimming: ${fmt(words / 400, 1)} min\nSpeaking: ${fmt(words / 130, 1)} min (130 wpm)`;
  });

  t('b10-serp-fit', 'text', 'seo', 'SEO Title & Description Fit', 'Check if title and description fit search results.', [['title', 'Title', 'Free Image Splitter — SplitCraft Studio', 'text'], ['desc', 'Description', 'Split photos into grids in your browser, no upload, free.', 'text']], (v) => {
    const tl = String(v.title || '').length, dl = String(v.desc || '').length;
    return `Title: ${tl} chars (${tl <= 60 ? 'fits' : 'may be cut'})\nDescription: ${dl} chars (${dl <= 160 ? 'fits' : 'may be cut'})\nEstimated SERP pixels: ${tl * 9}px / ${dl * 7}px`;
  });

  t('b10-hashtag-gen', 'text', 'seo', 'Hashtag Generator', 'Turn keywords into clean hashtags.', [['words', 'Keywords (comma separated)', 'image splitter, free tool, online', 'text']], (v) => {
    const out = String(v.words || '').split(/,|\n/).map((s) => s.trim().replace(/[^a-zA-Z0-9 ]/g, '')).filter(Boolean).map((s) => '#' + s.replace(/\s+/g, ''));
    return out.length ? out.join(' ') : 'Enter keywords';
  });

  t('b10-youtube-tags', 'text', 'seo', 'YouTube Tags Fit', 'Check the total length of your YouTube tag list.', [['tags', 'Tags (comma separated)', 'image splitter, split photo, grid maker', 'text']], (v) => {
    const s = String(v.tags || '').trim();
    return `Characters: ${s.length} / 500 ${s.length <= 500 ? '✓' : '— too long'}\nTags: ${s.split(',').filter((x) => x.trim()).length}`;
  });

  t('b10-youtube-chapters', 'text', 'seo', 'YouTube Chapters Builder', 'Convert minute lines into chapter timestamps.', [['mins', 'Chapters (minutes, comma separated)', '0, 1.5, 4, 7.25', 'text']], (v) => {
    const arr = String(v.mins || '').split(/[,\s]+/).map(parseFloat).filter(Number.isFinite).sort((a, b) => a - b);
    if (!arr.length) return 'Enter minutes like 0, 1.5, 4';
    const tc = (s) => { const m = Math.floor(s / 60), sec = Math.floor(s % 60); return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; };
    return arr.map((s, i) => `${tc(s)} Chapter ${i + 1}`).join('\n');
  });

  t('b10-canonical', 'text', 'seo', 'Canonical & Hreflang Tag', 'Canonical link plus optional alternate language tag.', [['url', 'Canonical URL', 'https://example.com/', 'text'], ['lang', 'Alternate hreflang (blank = none)', '', 'text'], ['alt', 'Alternate URL', '', 'text']], (v) => {
    const s = (x) => String(x || '').replace(/[<>]/g, '');
    let out = `<link rel="canonical" href="${s(v.url)}" />`;
    if (String(v.lang || '').trim()) out += `\n<link rel="alternate" hreflang="${s(v.lang)}" href="${s(v.alt)}" />`;
    return out;
  });

  // ---------- design / CSS ----------
  const hex2rgb = (h) => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); if (isNaN(n) || h.length !== 6) return null; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h * 360, s * 100, l * 100]; };
  const hsl2hex = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100; const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }; if (s === 0) { const v = l * 255; return rgb2hex(v, v, v); } const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return rgb2hex(f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255); };

  t('b10-hex-rgb', 'dev', 'design', 'HEX ↔ RGB', 'Convert a hex colour to rgb() and back.', [['c', 'Hex colour', '#6366f1', 'text']], (v) => {
    const c = hex2rgb(v.c); if (!c) return 'Enter a hex colour like #6366f1';
    return `HEX: ${rgb2hex(c[0], c[1], c[2]).toUpperCase()}\nRGB: rgb(${c[0]}, ${c[1]}, ${c[2]})\nCSS: color: rgb(${c[0]} ${c[1]} ${c[2]});`;
  });

  t('b10-rgb-hsl', 'dev', 'design', 'RGB → HSL', 'Convert rgb() values into HSL.', [['r', 'Red', 99], ['g', 'Green', 102], ['b', 'Blue', 241]], (v) => {
    const c = rgb2hsl(num(v.r), num(v.g), num(v.b));
    return `HSL: hsl(${fmt(c[0], 0)}, ${fmt(c[1], 1)}%, ${fmt(c[2], 1)}%)\nHEX: ${hsl2hex(c[0], c[1], c[2]).toUpperCase()}`;
  });

  t('b10-hsl-hex', 'dev', 'design', 'HSL → HEX', 'Convert HSL values into hex.', [['h', 'Hue (°)', 238], ['s', 'Saturation %', 84], ['l', 'Lightness %', 67]], (v) => {
    const h = num(v.h, 0), s = num(v.s, 0), l = num(v.l, 0);
    const hex = hsl2hex(h, s, l);
    const c = hex2rgb(hex);
    return `HEX: ${hex.toUpperCase()}\nRGB: rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  });

  t('b10-contrast', 'dev', 'design', 'Contrast Ratio & WCAG', 'Colour contrast ratio between text and background.', [['fg', 'Text colour', '#ffffff', 'text'], ['bg', 'Background colour', '#11111a', 'text']], (v) => {
    const lum = (h) => { const c = hex2rgb(h); if (!c) return null; const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const a = lum(v.fg), b = lum(v.bg); if (a == null || b == null) return 'Enter valid hex colours';
    const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return `Contrast ratio: ${fmt(r, 2)}:1\nAA normal text (4.5): ${r >= 4.5 ? 'pass' : 'fail'}\nAA large text (3.0): ${r >= 3 ? 'pass' : 'fail'}\nAAA normal text (7.0): ${r >= 7 ? 'pass' : 'fail'}`;
  });

  t('b10-color-harmony', 'dev', 'design', 'Colour Harmony Sets', 'Complementary, analogous and triadic partners.', [['c', 'Base colour', '#6366f1', 'text']], (v) => {
    const c = hex2rgb(v.c); if (!c) return 'Enter a hex colour';
    const hsl = rgb2hsl(c[0], c[1], c[2]);
    const mk = (dh) => hsl2hex(hsl[0] + dh, hsl[1], hsl[2]).toUpperCase();
    return `Base: ${rgb2hex(c[0], c[1], c[2]).toUpperCase()}\nComplementary (+180°): ${mk(180)}\nAnalogous: ${mk(-30)} , ${mk(30)}\nTriadic: ${mk(120)} , ${mk(240)}\nSplit complementary: ${mk(150)} , ${mk(210)}`;
  });

  t('b10-tints-shades', 'dev', 'design', 'Tints & Shades Scale', 'Generate a light-to-dark scale from one colour.', [['c', 'Base colour', '#6366f1', 'text']], (v) => {
    const col = hex2rgb(v.c); if (!col) return 'Enter a hex colour';
    const hsl = rgb2hsl(col[0], col[1], col[2]);
    const steps = [90, 75, 60, 45, 30, 15];
    return steps.map((l) => `${hsl2hex(hsl[0], hsl[1], l).toUpperCase()}  (L ${l}%)`).join('\n');
  });

  t('b10-gradient-css', 'dev', 'design', 'CSS Gradient Builder', 'Copy-ready linear-gradient CSS.', [['c1', 'Colour 1', '#6366f1', 'text'], ['c2', 'Colour 2', '#22d3ee', 'text'], ['deg', 'Angle (°)', 135]], (v) => {
    const s = (x) => String(x || '').trim();
    return `background: linear-gradient(${num(v.deg, 135)}deg, ${s(v.c1)}, ${s(v.c2)});`;
  });

  t('b10-shadow-css', 'dev', 'design', 'CSS Box Shadow Builder', 'Generate a soft shadow declaration.', [['x', 'Offset X (px)', 0], ['y', 'Offset Y (px)', 10], ['blur', 'Blur (px)', 25], ['spread', 'Spread (px)', 0], ['alpha', 'Opacity', 0.35]], (v) => {
    const a = Math.max(0, Math.min(1, num(v.alpha, 0.35)));
    return `box-shadow: ${num(v.x, 0)}px ${num(v.y, 0)}px ${num(v.blur, 0)}px ${num(v.spread, 0)}px rgba(0,0,0,${fmt(a, 2)});`;
  });

  t('b10-radius-css', 'dev', 'design', 'CSS Border Radius Builder', 'Per-corner border-radius CSS.', [['tl', 'Top-left', 12], ['tr', 'Top-right', 12], ['br', 'Bottom-right', 12], ['bl', 'Bottom-left', 12]], (v) => `border-radius: ${num(v.tl, 0)}px ${num(v.tr, 0)}px ${num(v.br, 0)}px ${num(v.bl, 0)}px;`);

  t('b10-transform-css', 'dev', 'design', 'CSS Transform Builder', 'Combine translate, rotate and scale.', [['tx', 'Translate X (px)', 0], ['ty', 'Translate Y (px)', -4], ['rot', 'Rotate (°)', 0], ['sc', 'Scale', 1]], (v) => `transform: translate(${num(v.tx, 0)}px, ${num(v.ty, 0)}px) rotate(${num(v.rot, 0)}deg) scale(${num(v.sc, 1)});`);

  t('b10-transition-css', 'dev', 'design', 'CSS Transition Builder', 'Transition shorthand for a property.', [['prop', 'Property', 'all', 'text'], ['ms', 'Duration (ms)', 220], ['ease', 'Easing', 'ease-out', 'text']], (v) => `transition: ${String(v.prop || 'all')} ${num(v.ms, 220)}ms ${String(v.ease || 'ease-out')};`);

  t('b10-px-rem', 'dev', 'design', 'PX ↔ REM Converter', 'Convert pixel values to rem at a root size.', [['px', 'Pixels', 16], ['root', 'Root font size (px)', 16]], (v) => {
    const r = num(v.root, 16) || 16;
    return `${fmt(num(v.px, 0) / r, 3)} rem\n1 rem = ${fmt(r, 1)} px\n10 rem = ${fmt(r * 10, 0)} px`;
  });

  t('b10-aspect-ratio', 'dev', 'design', 'Aspect Ratio Helper', 'Aspect ratio as a ratio and CSS aspect-ratio value.', [['w', 'Width (px)', 1920], ['h', 'Height (px)', 1080]], (v) => {
    const w = num(v.w, 0), h = num(v.h, 1) || 1;
    const g = (a, b) => { a = Math.round(Math.abs(a)); b = Math.round(Math.abs(b)); while (b) { [a, b] = [b, a % b]; } return a || 1; };
    const d = g(w, h);
    return `Ratio: ${w / d}:${h / d}\nCSS: aspect-ratio: ${fmt(w / d, 0)} / ${fmt(h / d, 0)};\nDecimal: ${fmt(w / h, 3)}`;
  });

  t('b10-cubic-bezier', 'dev', 'design', 'Cubic Bezier Easing Preset', 'Pick a ready-made easing curve.', [['name', 'Curve', 'smooth', 'select', [['ease', 'ease (default)'], ['smooth', 'ease-in-out smooth'], ['snap', 'snap out'], ['bounce', 'overshoot'], ['linear', 'linear']]]], (v) => {
    const map = { ease: 'cubic-bezier(0.25, 0.1, 0.25, 1)', smooth: 'cubic-bezier(0.65, 0, 0.35, 1)', snap: 'cubic-bezier(0.16, 1, 0.3, 1)', bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)', linear: 'linear' };
    return `transition-timing-function: ${map[v.name] || map.ease};`;
  });
})();
