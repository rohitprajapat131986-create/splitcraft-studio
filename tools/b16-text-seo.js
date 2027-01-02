(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, itemsList, linesList } = window.B16_HELPERS;
  const add = window.B16_ADD;
  const G = 'Text & SEO';

  const wordsOf = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
  const sentencesOf = (s) => String(s || '').split(/[.!?]+/).map((x) => x.trim()).filter(Boolean);
  const countSyllables = (word) => {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = cleaned.match(/[aeiouy]{1,2}/g);
    return Math.max(1, m ? m.length : 1);
  };
  const MORSE = {
    A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',
    N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'
  };
  const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
  const NATO = {
    A:'Alfa',B:'Bravo',C:'Charlie',D:'Delta',E:'Echo',F:'Foxtrot',G:'Golf',H:'Hotel',I:'India',J:'Juliett',
    K:'Kilo',L:'Lima',M:'Mike',N:'November',O:'Oscar',P:'Papa',Q:'Quebec',R:'Romeo',S:'Sierra',T:'Tango',
    U:'Uniform',V:'Victor',W:'Whiskey',X:'X-ray',Y:'Yankee',Z:'Zulu','0':'Zero','1':'One','2':'Two','3':'Three',
    '4':'Four','5':'Five','6':'Six','7':'Seven','8':'Eight','9':'Nine'
  };
  const BRAILLE = {
    a:'⠁',b:'⠃',c:'⠉',d:'⠙',e:'⠑',f:'⠋',g:'⠛',h:'⠓',i:'⠊',j:'⠚',k:'⠅',l:'⠇',m:'⠍',
    n:'⠝',o:'⠕',p:'⠏',q:'⠟',r:'⠗',s:'⠎',t:'⠞',u:'⠥',v:'⠧',w:'⠺',x:'⠭',y:'⠽',z:'⠵',' ':' '
  };
  const LEET = { a:'4', e:'3', i:'1', o:'0', s:'5', t:'7', g:'6', b:'8', z:'2' };
  const UPSIDE = {
    a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ı',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',
    s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z','.':'˙',',':"'",'?':'¿','!':'¡',' ':' '
  };
  const SMALL_CAPS = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',
    n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  };
  const numToWords = (n) => {
    n = Math.trunc(n);
    if (n === 0) return 'zero';
    if (n < 0) return 'minus ' + numToWords(-n);
    const ones = ['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
    const tens = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
    const below1000 = (x) => {
      if (x < 20) return ones[x];
      if (x < 100) return tens[Math.floor(x/10)] + (x%10 ? ' ' + ones[x%10] : '');
      return ones[Math.floor(x/100)] + ' hundred' + (x%100 ? ' ' + below1000(x%100) : '');
    };
    const scales = ['','thousand','million','billion','trillion'];
    let i = 0, parts = [];
    while (n > 0 && i < scales.length) {
      const rem = n % 1000;
      if (rem) parts.unshift(below1000(rem) + (scales[i] ? ' ' + scales[i] : ''));
      n = Math.floor(n / 1000);
      i++;
    }
    return parts.join(' ').trim();
  };

  // 1-14: Readability & SEO Analytics
  add({
    id: 'b16-readability-score', group: G, cat: 'text', name: 'Flesch Readability Score Calculator',
    desc: 'Compute Flesch Reading Ease and Flesch-Kincaid Grade Level for any English draft.',
    fields: [{ k: 'text', l: 'Draft Text', t: 'textarea', v: 'Clear writing helps every reader grasp complex ideas quickly. Short sentences keep attention strong and reduce confusion.' }],
    run: (v) => {
      const ws = wordsOf(v.text);
      const ss = Math.max(1, sentencesOf(v.text).length);
      const syl = ws.reduce((a, w) => a + countSyllables(w), 0);
      const wps = safeDiv(ws.length, ss, 1);
      const spw = safeDiv(syl, Math.max(1, ws.length), 1);
      const ease = 206.835 - 1.015 * wps - 84.6 * spw;
      const grade = 0.39 * wps + 11.8 * spw - 15.59;
      return `Words: ${ws.length} | Sentences: ${ss} | Syllables: ${syl}\nFlesch Reading Ease: ${fmt(ease, 1)}\nFlesch-Kincaid Grade: ${fmt(Math.max(0, grade), 1)}\nAvg Words/Sentence: ${fmt(wps, 1)}`;
    }
  });

  add({
    id: 'b16-ari-readability', group: G, cat: 'text', name: 'Automated Readability Index (ARI)',
    desc: 'Estimate reading grade level from character count, word count, and sentence length.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'Automated readability formulas help writers simplify documentation for broader audiences.' }],
    run: (v) => {
      const ws = wordsOf(v.text);
      const ss = Math.max(1, sentencesOf(v.text).length);
      const chars = String(v.text || '').replace(/[^a-zA-Z0-9]/g, '').length;
      const ari = 4.71 * safeDiv(chars, Math.max(1, ws.length)) + 0.5 * safeDiv(ws.length, ss) - 21.43;
      return `Characters: ${chars} | Words: ${ws.length} | Sentences: ${ss}\nARI Score: ${fmt(ari, 2)}\nApprox Grade Level: ${Math.max(1, Math.round(ari))}`;
    }
  });

  add({
    id: 'b16-syllable-counter', group: G, cat: 'text', name: 'Syllable & Meter Counter',
    desc: 'Count total syllables and per-line syllables for poetry, haiku, and lyrics.',
    fields: [{ k: 'text', l: 'Lines / Text', t: 'textarea', v: 'Silent morning light\nFading shadows on the wall\nNew day starts again' }],
    run: (v) => {
      const ls = linesList(v.text);
      let total = 0;
      const out = ls.map((l) => {
        const c = wordsOf(l).reduce((a, w) => a + countSyllables(w), 0);
        total += c;
        return `[${c}] ${l}`;
      });
      return `Total Syllables: ${total}\n${out.join('\n')}`;
    }
  });

  add({
    id: 'b16-keyword-density', group: G, cat: 'text', name: 'SEO Keyword Density Checker',
    desc: 'Rank top recurring terms and calculate exact percentage share across your copy.',
    fields: [
      { k: 'text', l: 'Content', t: 'textarea', v: 'Browser tools run fast. Fast browser tools protect privacy because browser tools keep files local.' },
      { k: 'top', l: 'Show Top N', t: 'number', v: 10 }
    ],
    run: (v) => {
      const stop = new Set(['the','a','an','and','or','of','to','in','is','it','for','on','with','as','by','at','this','that','be','are']);
      const ws = String(v.text || '').toLowerCase().match(/[a-z0-9']+/g) || [];
      const freq = {};
      ws.forEach((w) => { if (w.length > 2 && !stop.has(w)) freq[w] = (freq[w] || 0) + 1; });
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, clamp(Math.trunc(num(v.top,10)), 1, 30));
      return `Total Words: ${ws.length}\n` + top.map(([k, c]) => `${k}: ${c} (${fmt(safeDiv(c * 100, ws.length), 1)}%)`).join('\n');
    }
  });

  add({
    id: 'b16-ngram-freq', group: G, cat: 'text', name: 'N-Gram Phrase Frequency Analyzer',
    desc: 'Find the most repeated 2-word or 3-word phrases in articles and transcripts.',
    fields: [
      { k: 'n', l: 'N-Gram Size (2-4)', t: 'number', v: 2 },
      { k: 'text', l: 'Text', t: 'textarea', v: 'free online tools make online tools easy to use for daily online work' }
    ],
    run: (v) => {
      const n = clamp(Math.trunc(num(v.n, 2)), 2, 4);
      const ws = String(v.text || '').toLowerCase().match(/[a-z0-9']+/g) || [];
      const freq = {};
      for (let i = 0; i <= ws.length - n; i++) {
        const g = ws.slice(i, i + n).join(' ');
        freq[g] = (freq[g] || 0) + 1;
      }
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, c]) => `${k}: ${c}`).join('\n') || 'Not enough words.';
    }
  });

  add({
    id: 'b16-headline-analyzer', group: G, cat: 'text', name: 'Headline Score & Length Analyzer',
    desc: 'Score blog/YouTube headlines for length, power words, numbers, and clarity.',
    fields: [{ k: 'title', l: 'Headline', t: 'text', v: '7 Fast Ways to Cut Your Monthly Cloud Bill in Half' }],
    run: (v) => {
      const t = String(v.title || '').trim();
      const ws = wordsOf(t);
      const hasNum = /\d/.test(t);
      const power = ['free','fast','best','secret','ultimate','guide','easy','proven','simple','complete','new','instant','smart','how','why'];
      const hits = ws.filter((w) => power.includes(w.toLowerCase().replace(/[^a-z]/g,'')));
      let score = 50;
      if (t.length >= 40 && t.length <= 65) score += 20;
      else if (t.length >= 30 && t.length <= 75) score += 10;
      if (ws.length >= 6 && ws.length <= 12) score += 10;
      if (hasNum) score += 10;
      if (hits.length) score += 10;
      return `Score: ${clamp(score, 0, 100)} / 100\nLength: ${t.length} chars (SERP ideal: 50-60)\nWords: ${ws.length}\nContains Number: ${hasNum ? 'Yes' : 'No'}\nPower Words: ${hits.join(', ') || 'none'}`;
    }
  });

  add({
    id: 'b16-meta-tag-gen', group: G, cat: 'text', name: 'SEO Meta Tag HTML Generator',
    desc: 'Generate HTML title, description, canonical, and Open Graph tags for web pages.',
    fields: [
      { k: 'title', l: 'Page Title', t: 'text', v: 'SplitCraft Studio — Local Browser Tools' },
      { k: 'desc', l: 'Meta Description', t: 'text', v: 'Fast client-side calculators, converters, and dev tools running inside your browser.' },
      { k: 'url', l: 'Canonical URL', t: 'text', v: 'https://example.com/tools' }
    ],
    run: (v) => `<title>${v.title}</title>\n<meta name="description" content="${v.desc}">\n<link rel="canonical" href="${v.url}">\n<meta property="og:title" content="${v.title}">\n<meta property="og:description" content="${v.desc}">\n<meta property="og:url" content="${v.url}">\n<meta name="twitter:card" content="summary_large_image">`
  });

  add({
    id: 'b16-robots-txt-gen', group: G, cat: 'text', name: 'robots.txt File Generator',
    desc: 'Generate a clean robots.txt with crawl policy, disallowed paths, and sitemap URL.',
    fields: [
      { k: 'policy', l: 'Default Policy', t: 'select', v: 'allow', opts: [{v:'allow',l:'Allow All'},{v:'block',l:'Block All'}] },
      { k: 'disallow', l: 'Disallow Paths (comma)', t: 'text', v: '/admin, /private, /api/' },
      { k: 'sitemap', l: 'Sitemap URL', t: 'text', v: 'https://example.com/sitemap.xml' }
    ],
    run: (v) => {
      const lines = ['User-agent: *'];
      if (v.policy === 'block') lines.push('Disallow: /');
      else itemsList(v.disallow).forEach((p) => lines.push(`Disallow: ${p}`));
      if (v.sitemap.trim()) lines.push('', `Sitemap: ${v.sitemap.trim()}`);
      return lines.join('\n');
    }
  });

  add({
    id: 'b16-reading-time', group: G, cat: 'text', name: 'Reading & Speaking Time Estimator',
    desc: 'Calculate silent reading duration and voiceover speaking duration from word count.',
    fields: [{ k: 'text', l: 'Script / Article', t: 'textarea', v: 'Paste your article or YouTube script here to estimate both reading time and spoken video length accurately.' }],
    run: (v) => {
      const w = wordsOf(v.text).length;
      const fmtT = (min) => `${Math.floor(min)}m ${Math.round((min % 1) * 60)}s`;
      return `Words: ${w}\nCharacters: ${String(v.text || '').length}\nSilent Reading (220 WPM): ${fmtT(w / 220)}\nFast Reading (300 WPM): ${fmtT(w / 300)}\nSpeaking / Video (150 WPM): ${fmtT(w / 150)}`;
    }
  });

  add({
    id: 'b16-paragraph-stats', group: G, cat: 'text', name: 'Paragraph & Line Counter Pro',
    desc: 'Measure paragraphs, non-empty lines, blank lines, sentences, words, and byte size.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'First paragraph with two sentences. Here is sentence two.\n\nSecond paragraph here.' }],
    run: (v) => {
      const s = String(v.text || '');
      const ls = linesList(s);
      const paras = s.trim() ? s.trim().split(/\n\s*\n+/).length : 0;
      const nonEmpty = ls.filter((l) => l.trim()).length;
      return `Paragraphs: ${paras}\nTotal Lines: ${ls.length} (Non-empty: ${nonEmpty})\nSentences: ${sentencesOf(s).length}\nWords: ${wordsOf(s).length}\nChars (with spaces): ${s.length}\nUTF-8 Bytes: ${unescape(encodeURIComponent(s)).length}`;
    }
  });

  // 11-28: Case, Cleaning & Line Manipulation
  add({
    id: 'b16-slug-generator', group: G, cat: 'text', name: 'SEO URL Slug Generator',
    desc: 'Convert any title into a lowercase, hyphenated, ASCII-safe URL slug.',
    fields: [{ k: 'title', l: 'Title', t: 'text', v: '10 Best Free Browser Tools in 2027!' }],
    run: (v) => String(v.title || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')
  });

  add({
    id: 'b16-case-suite', group: G, cat: 'text', name: 'Developer Case Converter (All Cases)',
    desc: 'Convert text simultaneously into camelCase, PascalCase, snake_case, kebab-case, and CONSTANT_CASE.',
    fields: [{ k: 'text', l: 'Input Phrase', t: 'text', v: 'split craft studio batch 16' }],
    run: (v) => {
      const ws = String(v.text || '').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(/[a-z0-9]+/g) || [];
      const cap = (w) => w ? w[0].toUpperCase() + w.slice(1) : '';
      return [
        `camelCase:     ${ws.map((w,i)=>i?cap(w):w).join('')}`,
        `PascalCase:    ${ws.map(cap).join('')}`,
        `snake_case:    ${ws.join('_')}`,
        `kebab-case:    ${ws.join('-')}`,
        `CONSTANT_CASE: ${ws.join('_').toUpperCase()}`,
        `Title Case:    ${ws.map(cap).join(' ')}`
      ].join('\n');
    }
  });

  add({
    id: 'b16-remove-accents', group: G, cat: 'text', name: 'Remove Accents / Diacritics',
    desc: 'Strip accent marks and diacritics from Latin characters to produce clean ASCII.',
    fields: [{ k: 'text', l: 'Accented Text', t: 'textarea', v: 'Café résumé naïve São Paulo über Zürich' }],
    run: (v) => String(v.text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  });

  add({
    id: 'b16-invisible-char-remover', group: G, cat: 'text', name: 'Invisible Character Cleaner',
    desc: 'Detect and strip zero-width spaces, soft hyphens, and stray BOM characters.',
    fields: [{ k: 'text', l: 'Text to Clean', t: 'textarea', v: 'Hello\u200BWorld\uFEFF — test\u00ADstring' }],
    run: (v) => {
      const s = String(v.text || '');
      const re = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g;
      const found = (s.match(re) || []).length;
      return `Removed ${found} invisible character(s)\n\nClean Text:\n${s.replace(re, '')}`;
    }
  });

  add({
    id: 'b16-wrap-lines', group: G, cat: 'text', name: 'Break / Wrap Lines by Character Width',
    desc: 'Hard-wrap long paragraphs cleanly at a fixed column width without splitting words.',
    fields: [
      { k: 'width', l: 'Max Line Width', t: 'number', v: 40 },
      { k: 'text', l: 'Text', t: 'textarea', v: 'Writing clean plain text emails or README files looks much better when lines wrap gracefully around seventy or eighty characters.' }
    ],
    run: (v) => {
      const w = clamp(Math.trunc(num(v.width, 40)), 10, 200);
      const out = [];
      let line = '';
      wordsOf(v.text).forEach((word) => {
        if ((line + ' ' + word).trim().length > w) { if (line) out.push(line); line = word; }
        else line = (line ? line + ' ' : '') + word;
      });
      if (line) out.push(line);
      return out.join('\n');
    }
  });

  add({
    id: 'b16-add-line-breaks', group: G, cat: 'text', name: 'Add Line Breaks After Sentences',
    desc: 'Place each sentence on its own line for faster editing, voiceover, or subtitles.',
    fields: [{ k: 'text', l: 'Paragraph', t: 'textarea', v: 'First thought arrives quickly. Then we refine it. Finally we ship!' }],
    run: (v) => String(v.text || '').replace(/([.!?])\s+/g, '$1\n').trim()
  });

  add({
    id: 'b16-longest-shortest-line', group: G, cat: 'text', name: 'Find Longest & Shortest Line',
    desc: 'Identify the longest and shortest lines in a list with exact character lengths.',
    fields: [{ k: 'text', l: 'Lines', t: 'textarea', v: 'hi\nsplitcraft studio\nalpha\nbatch 16 gap fill' }],
    run: (v) => {
      const ls = linesList(v.text).filter((l) => l.length > 0);
      if (!ls.length) return 'No lines.';
      const longest = ls.reduce((a, b) => b.length > a.length ? b : a);
      const shortest = ls.reduce((a, b) => b.length < a.length ? b : a);
      const avg = safeDiv(ls.reduce((a, b) => a + b.length, 0), ls.length);
      return `Total Lines: ${ls.length}\nLongest (${longest.length} chars): ${longest}\nShortest (${shortest.length} chars): ${shortest}\nAverage Length: ${fmt(avg, 1)} chars`;
    }
  });

  add({
    id: 'b16-dedup-lines', group: G, cat: 'text', name: 'Remove Duplicate Lines & Count',
    desc: 'Keep only unique lines and report how many duplicate rows were removed.',
    fields: [{ k: 'text', l: 'Lines', t: 'textarea', v: 'apple\nbanana\napple\norange\nbanana\nmango' }],
    run: (v) => {
      const ls = linesList(v.text).map((l) => l.trim()).filter(Boolean);
      const uniq = [...new Set(ls)];
      return `Original: ${ls.length} | Unique: ${uniq.length} | Removed: ${ls.length - uniq.length}\n\n${uniq.join('\n')}`;
    }
  });

  add({
    id: 'b16-sort-lines', group: G, cat: 'text', name: 'Sort Lines (A-Z, Z-A, Length)',
    desc: 'Sort a list alphabetically, reverse alphabetically, by line length, or numerically.',
    fields: [
      { k: 'mode', l: 'Sort Mode', t: 'select', v: 'az', opts: [{v:'az',l:'A to Z'},{v:'za',l:'Z to A'},{v:'len',l:'Shortest to Longest'},{v:'num',l:'Numeric'}] },
      { k: 'text', l: 'Lines', t: 'textarea', v: 'zebra\napple\nkiwi\nbanana' }
    ],
    run: (v) => {
      const ls = linesList(v.text).filter((l) => l.trim());
      if (v.mode === 'za') ls.sort((a,b) => b.localeCompare(a));
      else if (v.mode === 'len') ls.sort((a,b) => a.length - b.length);
      else if (v.mode === 'num') ls.sort((a,b) => parseFloat(a) - parseFloat(b));
      else ls.sort((a,b) => a.localeCompare(b));
      return ls.join('\n');
    }
  });

  add({
    id: 'b16-reverse-text', group: G, cat: 'text', name: 'Reverse Characters / Words / Lines',
    desc: 'Flip text by character, by word order, or by line order instantly.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'chars', opts: ['chars','words','lines'] },
      { k: 'text', l: 'Text', t: 'textarea', v: 'One two three\nFour five six' }
    ],
    run: (v) => {
      if (v.mode === 'words') return linesList(v.text).map((l) => wordsOf(l).reverse().join(' ')).join('\n');
      if (v.mode === 'lines') return linesList(v.text).reverse().join('\n');
      return Array.from(String(v.text || '')).reverse().join('');
    }
  });

  add({
    id: 'b16-prefix-suffix', group: G, cat: 'text', name: 'Add Prefix / Suffix to Every Line',
    desc: 'Wrap every line in quotes, bullets, HTML tags, or custom prefixes and suffixes.',
    fields: [
      { k: 'pre', l: 'Prefix', t: 'text', v: '- ' },
      { k: 'suf', l: 'Suffix', t: 'text', v: ';' },
      { k: 'text', l: 'Lines', t: 'textarea', v: 'item one\nitem two\nitem three' }
    ],
    run: (v) => linesList(v.text).map((l) => `${v.pre}${l}${v.suf}`).join('\n')
  });

  add({
    id: 'b16-number-lines', group: G, cat: 'text', name: 'Add Line Numbers to Text',
    desc: 'Prepend sequential padded line numbers with a custom starting index.',
    fields: [
      { k: 'start', l: 'Start Number', t: 'number', v: 1 },
      { k: 'text', l: 'Lines', t: 'textarea', v: 'Open editor\nPaste draft\nExport output' }
    ],
    run: (v) => {
      const s = Math.trunc(num(v.start, 1));
      return linesList(v.text).map((l, i) => `${s + i}. ${l}`).join('\n');
    }
  });

  add({
    id: 'b16-random-line-picker', group: G, cat: 'text', name: 'Random Line / Name Picker',
    desc: 'Shuffle lines or pick random winners cleanly from any newline-separated list.',
    fields: [
      { k: 'count', l: 'How Many to Pick', t: 'number', v: 2 },
      { k: 'text', l: 'Entries (one per line)', t: 'textarea', v: 'Aarav\nDiya\nKabir\nMeera\nRohan' }
    ],
    run: (v) => {
      const ls = linesList(v.text).map((l) => l.trim()).filter(Boolean);
      const copy = [...ls];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      const n = clamp(Math.trunc(num(v.count, 1)), 1, Math.max(1, copy.length));
      return `Picked (${n} of ${ls.length}):\n` + copy.slice(0, n).map((x, i) => `${i+1}. ${x}`).join('\n');
    }
  });

  add({
    id: 'b16-strip-punctuation', group: G, cat: 'text', name: 'Strip Punctuation & Symbols',
    desc: 'Remove punctuation marks while keeping letters, digits, and spacing intact.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'Hello, world! Ready? (Yes — 100%.)' }],
    run: (v) => String(v.text || '').replace(/[^\w\s]|_/g, '').replace(/\s+/g, ' ').trim()
  });

  add({
    id: 'b16-collapse-whitespace', group: G, cat: 'text', name: 'Whitespace & Blank Line Cleaner',
    desc: 'Trim trailing spaces, collapse extra spaces, and strip empty lines.',
    fields: [{ k: 'text', l: 'Messy Text', t: 'textarea', v: '  Too   many   spaces   \n\n\n  Next   line  ' }],
    run: (v) => linesList(v.text).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
  });

  add({
    id: 'b16-number-to-words', group: G, cat: 'text', name: 'Number to English Words Converter',
    desc: 'Spell out integers up to trillions in plain English words for cheques and invoices.',
    fields: [{ k: 'n', l: 'Integer', t: 'number', v: 245089 }],
    run: (v) => `${num(v.n)}\n${numToWords(num(v.n))}`
  });

  // 29-46: Classic Ciphers & Translators
  add({
    id: 'b16-caesar-cipher', group: G, cat: 'text', name: 'Caesar Cipher Encoder / Decoder',
    desc: 'Shift Latin letters by any offset from -25 to +25 for classic rotation encoding.',
    fields: [
      { k: 'shift', l: 'Shift (-25 to 25)', t: 'number', v: 3 },
      { k: 'text', l: 'Text', t: 'textarea', v: 'Attack at dawn!' }
    ],
    run: (v) => {
      const sh = ((Math.trunc(num(v.shift)) % 26) + 26) % 26;
      return String(v.text || '').replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + sh) % 26) + base);
      });
    }
  });

  add({
    id: 'b16-rot13', group: G, cat: 'text', name: 'ROT13 Instant Encoder / Decoder',
    desc: 'Apply symmetric 13-letter rotation to obscure spoilers or decode clues.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'FcyvgPensg Fghqvb' }],
    run: (v) => String(v.text || '').replace(/[a-zA-Z]/g, (c) => {
      const b = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
    })
  });

  add({
    id: 'b16-atbash-cipher', group: G, cat: 'text', name: 'Atbash Mirror Cipher Tool',
    desc: 'Mirror A↔Z, B↔Y across the alphabet to encode or decode Atbash messages.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'Hello SplitCraft' }],
    run: (v) => String(v.text || '').replace(/[a-zA-Z]/g, (c) => {
      const b = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(b + (25 - (c.charCodeAt(0) - b)));
    })
  });

  add({
    id: 'b16-vigenere-cipher', group: G, cat: 'text', name: 'Vigenere Cipher Tool',
    desc: 'Encrypt or decrypt text with a repeating alphabetic keyword.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'encode', opts: ['encode','decode'] },
      { k: 'key', l: 'Keyword', t: 'text', v: 'KEY' },
      { k: 'text', l: 'Text', t: 'textarea', v: 'Hello World' }
    ],
    run: (v) => {
      const key = String(v.key || 'A').toUpperCase().replace(/[^A-Z]/g,'') || 'A';
      let ki = 0;
      return String(v.text || '').replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        const sh = key.charCodeAt(ki++ % key.length) - 65;
        const delta = v.mode === 'decode' ? 26 - sh : sh;
        return String.fromCharCode(((c.charCodeAt(0) - base + delta) % 26) + base);
      });
    }
  });

  add({
    id: 'b16-morse-codec', group: G, cat: 'text', name: 'Morse Code Translator',
    desc: 'Translate plain text into International Morse code or decode Morse back to text.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'encode', opts: ['encode','decode'] },
      { k: 'text', l: 'Input', t: 'textarea', v: 'SOS HELLO' }
    ],
    run: (v) => {
      if (v.mode === 'encode') {
        return String(v.text || '').toUpperCase().split('').map((c) => c === ' ' ? '/' : (MORSE[c] || '')).filter(Boolean).join(' ');
      }
      return String(v.text || '').trim().split(/\s+/).map((tok) => tok === '/' ? ' ' : (MORSE_REV[tok] || '?')).join('');
    }
  });

  add({
    id: 'b16-nato-phonetic', group: G, cat: 'text', name: 'NATO Phonetic Alphabet Converter',
    desc: 'Spell out codes, emails, or serial numbers using the NATO radio alphabet.',
    fields: [{ k: 'text', l: 'Text / Code', t: 'text', v: 'AB12Z' }],
    run: (v) => Array.from(String(v.text || '').toUpperCase()).map((c) => NATO[c] || (c === ' ' ? '(space)' : c)).join(' ')
  });

  add({
    id: 'b16-pig-latin', group: G, cat: 'text', name: 'Pig Latin Translator',
    desc: 'Convert English sentences into playful Pig Latin words.',
    fields: [{ k: 'text', l: 'Sentence', t: 'textarea', v: 'Hello world from browser tools' }],
    run: (v) => wordsOf(v.text).map((w) => {
      const m = w.match(/^([^a-zA-Z]*)([a-zA-Z]+)([^a-zA-Z]*)$/);
      if (!m) return w;
      const [, pre, core, post] = m;
      const low = core.toLowerCase();
      if (/^[aeiou]/.test(low)) return `${pre}${low}way${post}`;
      const vm = low.search(/[aeiouy]/);
      return vm > 0 ? `${pre}${low.slice(vm)}${low.slice(0,vm)}ay${post}` : `${pre}${low}ay${post}`;
    }).join(' ')
  });

  add({
    id: 'b16-braille-text', group: G, cat: 'text', name: 'Text to Unicode Braille Converter',
    desc: 'Render lowercase English letters into Grade 1 Unicode Braille cells.',
    fields: [{ k: 'text', l: 'Text', t: 'text', v: 'hello world' }],
    run: (v) => Array.from(String(v.text || '').toLowerCase()).map((c) => BRAILLE[c] || c).join('')
  });

  add({
    id: 'b16-leet-speak', group: G, cat: 'text', name: 'Leet Speak (1337) Generator',
    desc: 'Convert ordinary words into classic numeric 1337 gamer notation.',
    fields: [{ k: 'text', l: 'Text', t: 'text', v: 'Elite coder tools' }],
    run: (v) => Array.from(String(v.text || '')).map((c) => LEET[c.toLowerCase()] || c).join('')
  });

  add({
    id: 'b16-upside-down', group: G, cat: 'text', name: 'Upside Down Text Flipper',
    desc: 'Flip letters upside down and reverse character order with Unicode glyphs.',
    fields: [{ k: 'text', l: 'Text', t: 'text', v: 'Hello friend!' }],
    run: (v) => Array.from(String(v.text || '').toLowerCase()).reverse().map((c) => UPSIDE[c] || c).join('')
  });

  add({
    id: 'b16-small-caps', group: G, cat: 'text', name: 'Small Caps Unicode Stylizer',
    desc: 'Turn plain words into crisp Unicode small-cap characters for bios and headings.',
    fields: [{ k: 'text', l: 'Text', t: 'text', v: 'SplitCraft Studio' }],
    run: (v) => Array.from(String(v.text || '').toLowerCase()).map((c) => SMALL_CAPS[c] || c).join('')
  });

  add({
    id: 'b16-strikethrough', group: G, cat: 'text', name: 'Strikethrough & Underline Stylizer',
    desc: 'Apply Unicode combining strikethrough or underline formatting for social apps.',
    fields: [
      { k: 'style', l: 'Style', t: 'select', v: 'strike', opts: [{v:'strike',l:'Strikethrough'},{v:'under',l:'Underline'}] },
      { k: 'text', l: 'Text', t: 'text', v: 'Old price 999' }
    ],
    run: (v) => {
      const comb = v.style === 'under' ? '\u0332' : '\u0336';
      return Array.from(String(v.text || '')).map((c) => c === ' ' ? c : c + comb).join('');
    }
  });

  add({
    id: 'b16-a1z26', group: G, cat: 'text', name: 'A1Z26 Letter-Number Cipher',
    desc: 'Encode letters A=1..Z=26 or decode hyphenated number sequences back to text.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'encode', opts: ['encode','decode'] },
      { k: 'text', l: 'Input', t: 'text', v: 'HELLO' }
    ],
    run: (v) => {
      if (v.mode === 'encode') {
        return String(v.text || '').toUpperCase().split('').map((c) => {
          const code = c.charCodeAt(0);
          return code >= 65 && code <= 90 ? String(code - 64) : (c === ' ' ? '/' : '');
        }).filter(Boolean).join('-');
      }
      return String(v.text || '').split(/[\s,-]+/).map((tok) => {
        if (tok === '/') return ' ';
        const n = parseInt(tok, 10);
        return n >= 1 && n <= 26 ? String.fromCharCode(64 + n) : '';
      }).join('');
    }
  });

  // 47-68: Word Puzzles, Extractors, Formatters
  add({
    id: 'b16-palindrome-check', group: G, cat: 'text', name: 'Palindrome Checker',
    desc: 'Test whether a word or full sentence reads identically forward and backward.',
    fields: [{ k: 'text', l: 'Word or Phrase', t: 'text', v: 'A man, a plan, a canal: Panama' }],
    run: (v) => {
      const clean = String(v.text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const rev = clean.split('').reverse().join('');
      return `Normalized: ${clean}\nReversed:   ${rev}\nResult: ${clean && clean === rev ? 'YES, palindrome!' : 'No, not a palindrome.'}`;
    }
  });

  add({
    id: 'b16-pangram-check', group: G, cat: 'text', name: 'Pangram Checker (A-Z Coverage)',
    desc: 'Check if a sentence uses all 26 English letters and list any missing letters.',
    fields: [{ k: 'text', l: 'Sentence', t: 'text', v: 'The quick brown fox jumps over the lazy dog' }],
    run: (v) => {
      const present = new Set(String(v.text || '').toLowerCase().replace(/[^a-z]/g, ''));
      const missing = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((c) => !present.has(c));
      return `Unique Letters: ${present.size} / 26\nPangram: ${missing.length === 0 ? 'YES!' : 'No'}\nMissing: ${missing.join(', ') || 'none'}`;
    }
  });

  add({
    id: 'b16-anagram-check', group: G, cat: 'text', name: 'Anagram Checker',
    desc: 'Verify whether two words or phrases contain the exact same letters.',
    fields: [
      { k: 'a', l: 'Word / Phrase A', t: 'text', v: 'listen' },
      { k: 'b', l: 'Word / Phrase B', t: 'text', v: 'silent' }
    ],
    run: (v) => {
      const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').split('').sort().join('');
      const A = norm(v.a), B = norm(v.b);
      return `Sorted A: ${A}\nSorted B: ${B}\nAnagram: ${A === B && A.length > 0 ? 'YES!' : 'No'}`;
    }
  });

  add({
    id: 'b16-isogram-check', group: G, cat: 'text', name: 'Isogram Checker (No Repeat Letters)',
    desc: 'Check whether a word repeats any letter and display repeated characters.',
    fields: [{ k: 'word', l: 'Word', t: 'text', v: 'subdermatoglyphic' }],
    run: (v) => {
      const s = String(v.word || '').toLowerCase().replace(/[^a-z]/g, '');
      const seen = {}, dups = [];
      for (const c of s) { seen[c] = (seen[c] || 0) + 1; if (seen[c] === 2) dups.push(c); }
      return `Length: ${s.length}\nIsogram: ${dups.length === 0 ? 'YES (no repeated letters)' : 'No'}\nRepeated: ${dups.join(', ') || 'none'}`;
    }
  });

  add({
    id: 'b16-lorem-ipsum-gen', group: G, cat: 'text', name: 'Lorem Ipsum Placeholder Generator',
    desc: 'Generate clean placeholder paragraphs for mockups, wireframes, and layouts.',
    fields: [{ k: 'paras', l: 'Paragraphs (1-6)', t: 'number', v: 2 }],
    run: (v) => {
      const bank = [
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
        'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
        'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
        'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
        'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra.',
        'Integer in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula.'
      ];
      return bank.slice(0, clamp(Math.trunc(num(v.paras, 2)), 1, 6)).join('\n\n');
    }
  });

  add({
    id: 'b16-extract-emails', group: G, cat: 'text', name: 'Email Address Extractor',
    desc: 'Pull all unique email addresses out of raw notes, logs, or pasted HTML.',
    fields: [{ k: 'text', l: 'Raw Text', t: 'textarea', v: 'Contact sales@example.com, support@test.org, or sales@example.com.' }],
    run: (v) => {
      const found = [...new Set(String(v.text || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])];
      return `Found ${found.length} unique email(s):\n${found.join('\n') || '(none)'}`;
    }
  });

  add({
    id: 'b16-extract-urls', group: G, cat: 'text', name: 'URL & Link Extractor',
    desc: 'Extract every unique HTTP/HTTPS link from messages, markdown, or documents.',
    fields: [{ k: 'text', l: 'Raw Text', t: 'textarea', v: 'Check https://example.com/a and http://test.org/b for details.' }],
    run: (v) => {
      const found = [...new Set(String(v.text || '').match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/g) || [])];
      return `Found ${found.length} unique URL(s):\n${found.join('\n') || '(none)'}`;
    }
  });

  add({
    id: 'b16-extract-hashtags', group: G, cat: 'text', name: 'Hashtag & @Mention Extractor',
    desc: 'Separate #hashtags and @mentions cleanly from social media captions.',
    fields: [{ k: 'text', l: 'Caption', t: 'textarea', v: 'Launching #batch16 with @splitcraft and #devtools #webdev!' }],
    run: (v) => {
      const tags = [...new Set(String(v.text || '').match(/#[a-zA-Z0-9_]+/g) || [])];
      const mentions = [...new Set(String(v.text || '').match(/@[a-zA-Z0-9_]+/g) || [])];
      return `Hashtags (${tags.length}): ${tags.join(' ') || 'none'}\nMentions (${mentions.length}): ${mentions.join(' ') || 'none'}`;
    }
  });

  add({
    id: 'b16-extract-numbers', group: G, cat: 'text', name: 'Number Extractor & Quick Sum',
    desc: 'Extract every number from messy text and compute count, sum, average, min, and max.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'Orders: 120.50, 85, 240.25 and refund -40' }],
    run: (v) => {
      const nums = (String(v.text || '').match(/-?\d+(\.\d+)?/g) || []).map(Number);
      if (!nums.length) return 'No numbers found.';
      const sum = nums.reduce((a, b) => a + b, 0);
      return `Numbers (${nums.length}): ${nums.join(', ')}\nSum: ${fmt(sum, 4)}\nAvg: ${fmt(sum / nums.length, 4)}\nMin: ${Math.min(...nums)} | Max: ${Math.max(...nums)}`;
    }
  });

  add({
    id: 'b16-char-frequency', group: G, cat: 'text', name: 'Character Frequency Table',
    desc: 'Count occurrences and percentage share of each letter in a string.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'SplitCraft Studio' }],
    run: (v) => {
      const s = String(v.text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const freq = {};
      for (const c of s) freq[c] = (freq[c] || 0) + 1;
      return Object.entries(freq).sort((a,b) => b[1] - a[1]).map(([k, c]) => `${k}: ${c} (${fmt(safeDiv(c*100, s.length), 1)}%)`).join('\n') || 'No characters.';
    }
  });

  add({
    id: 'b16-word-replace', group: G, cat: 'text', name: 'Bulk Find & Replace (Exact / Case)',
    desc: 'Replace all occurrences of a word or phrase and count total substitutions.',
    fields: [
      { k: 'find', l: 'Find', t: 'text', v: 'foo' },
      { k: 'rep', l: 'Replace With', t: 'text', v: 'bar' },
      { k: 'text', l: 'Text', t: 'textarea', v: 'foo is great, FOO works, foobar stays.' }
    ],
    run: (v) => {
      if (!v.find) return v.text;
      const re = new RegExp(String(v.find).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'gi');
      let count = 0;
      const res = String(v.text || '').replace(re, () => { count++; return v.rep; });
      return `Replaced ${count} match(es):\n\n${res}`;
    }
  });

  add({
    id: 'b16-text-to-bullets', group: G, cat: 'text', name: 'Paragraph to Bullet List',
    desc: 'Turn sentences or comma-separated notes into a clean bulleted checklist.',
    fields: [{ k: 'text', l: 'Text', t: 'textarea', v: 'Plan roadmap. Audit existing tools. Write original modules. Run all checks.' }],
    run: (v) => sentencesOf(v.text).map((s) => `• ${s}`).join('\n')
  });

  add({
    id: 'b16-join-lines', group: G, cat: 'text', name: 'Join Lines with Custom Delimiter',
    desc: 'Collapse multi-line lists into comma, semicolon, pipe, or space-separated text.',
    fields: [
      { k: 'sep', l: 'Separator', t: 'text', v: ', ' },
      { k: 'text', l: 'Lines', t: 'textarea', v: 'alpha\nbeta\ngamma\ndelta' }
    ],
    run: (v) => linesList(v.text).map((l) => l.trim()).filter(Boolean).join(v.sep)
  });

  add({
    id: 'b16-split-to-lines', group: G, cat: 'text', name: 'Split Text by Delimiter to Lines',
    desc: 'Break delimited CSV, pipe, or semicolon strings into clean one-item-per-line lists.',
    fields: [
      { k: 'sep', l: 'Delimiter', t: 'text', v: ',' },
      { k: 'text', l: 'Text', t: 'textarea', v: 'react, vue, svelte, solid, astro' }
    ],
    run: (v) => String(v.text || '').split(v.sep || ',').map((x) => x.trim()).filter(Boolean).join('\n')
  });

  add({
    id: 'b16-string-len-bytes', group: G, cat: 'text', name: 'String Length & UTF-8 Byte Counter',
    desc: 'Compare JS UTF-16 length, Unicode code point count, and UTF-8 encoded byte size.',
    fields: [{ k: 'text', l: 'String', t: 'textarea', v: 'Hello 🌍 नमस्ते' }],
    run: (v) => {
      const s = String(v.text || '');
      const utf8 = unescape(encodeURIComponent(s)).length;
      return `UTF-16 (.length): ${s.length}\nUnicode Code Points: ${Array.from(s).length}\nUTF-8 Bytes: ${utf8}`;
    }
  });

  add({
    id: 'b16-title-case-ap', group: G, cat: 'text', name: 'Title Case Formatter (Minor Words)',
    desc: 'Capitalize headlines properly while keeping short prepositions and articles lowercase.',
    fields: [{ k: 'text', l: 'Headline', t: 'text', v: 'the art of building fast tools in the browser' }],
    run: (v) => {
      const minor = new Set(['a','an','the','and','but','or','for','nor','on','at','to','by','of','in','with']);
      return wordsOf(v.text).map((w, i, arr) => {
        const lw = w.toLowerCase();
        if (i !== 0 && i !== arr.length - 1 && minor.has(lw)) return lw;
        return lw[0].toUpperCase() + lw.slice(1);
      }).join(' ');
    }
  });

  add({
    id: 'b16-repeat-text', group: G, cat: 'text', name: 'Text Repeater with Separator',
    desc: 'Repeat any word or line up to 100 times with a custom delimiter.',
    fields: [
      { k: 'text', l: 'Text', t: 'text', v: 'SplitCraft' },
      { k: 'count', l: 'Repeats (1-100)', t: 'number', v: 5 },
      { k: 'sep', l: 'Separator', t: 'text', v: ' | ' }
    ],
    run: (v) => Array(clamp(Math.trunc(num(v.count, 5)), 1, 100)).fill(v.text).join(v.sep)
  });

  add({
    id: 'b16-initials-gen', group: G, cat: 'text', name: 'Monogram & Initials Generator',
    desc: 'Create clean avatar initials and monogram styles from any full name or brand.',
    fields: [{ k: 'name', l: 'Full Name / Brand', t: 'text', v: 'Split Craft Studio' }],
    run: (v) => {
      const ws = wordsOf(v.name);
      const init = ws.map((w) => w[0].toUpperCase()).join('');
      return `Initials: ${init}\nDotted: ${ws.map((w) => w[0].toUpperCase() + '.').join(' ')}\nTwo-letter Avatar: ${(ws[0]?.[0] || '') + (ws[ws.length-1]?.[0] || '')}`.toUpperCase();
    }
  });

  add({
    id: 'b16-random-string', group: G, cat: 'text', name: 'Random Alphanumeric String Gen',
    desc: 'Generate random tokens or coupon codes using letters, digits, or symbols.',
    fields: [
      { k: 'len', l: 'Length (4-64)', t: 'number', v: 16 },
      { k: 'count', l: 'Lines (1-10)', t: 'number', v: 5 },
      { k: 'set', l: 'Charset', t: 'select', v: 'alnum', opts: [{v:'alnum',l:'Letters + Digits'},{v:'hex',l:'Hexadecimal'},{v:'upper',l:'Uppercase + Digits'}] }
    ],
    run: (v) => {
      const pool = v.set === 'hex' ? '0123456789abcdef' : v.set === 'upper' ? 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      const len = clamp(Math.trunc(num(v.len, 16)), 4, 64);
      const cnt = clamp(Math.trunc(num(v.count, 5)), 1, 10);
      return Array.from({ length: cnt }, () => Array.from({ length: len }, () => pool[Math.floor(Math.random() * pool.length)]).join('')).join('\n');
    }
  });

  add({
    id: 'b16-strip-html-tags', group: G, cat: 'text', name: 'HTML Tag Stripper (Plain Text)',
    desc: 'Strip HTML markup cleanly to recover readable plain text.',
    fields: [{ k: 'html', l: 'HTML Snippet', t: 'textarea', v: '<article><h2>Hello</h2><p>Visit <b>SplitCraft</b> today.</p></article>' }],
    run: (v) => String(v.html || '').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
  });

  add({
    id: 'b16-word-truncate', group: G, cat: 'text', name: 'Smart Snippet Truncator',
    desc: 'Trim long descriptions neatly at a character or word limit with ellipsis.',
    fields: [
      { k: 'limit', l: 'Max Characters', t: 'number', v: 60 },
      { k: 'text', l: 'Text', t: 'textarea', v: 'Fast client-side tools save time because your files never leave your own browser session.' }
    ],
    run: (v) => {
      const s = String(v.text || '').trim();
      const lim = clamp(Math.trunc(num(v.limit, 60)), 10, 500);
      if (s.length <= lim) return s;
      const cut = s.slice(0, lim);
      const sp = cut.lastIndexOf(' ');
      return (sp > lim * 0.6 ? cut.slice(0, sp) : cut).trim() + '...';
    }
  });

  add({
    id: 'b16-email-mask', group: G, cat: 'text', name: 'Email & Phone Privacy Masker',
    desc: 'Partially redact emails or phone numbers for safe screenshots and public logs.',
    fields: [{ k: 'val', l: 'Email or Phone', t: 'text', v: 'dishant.dev@example.com' }],
    run: (v) => {
      const s = String(v.val || '').trim();
      if (s.includes('@')) {
        const [u, d] = s.split('@');
        return `${u.slice(0, 2)}${'*'.repeat(Math.max(2, u.length - 2))}@${d}`;
      }
      return s.slice(0, 2) + '*'.repeat(Math.max(2, s.length - 4)) + s.slice(-2);
    }
  });
})();
