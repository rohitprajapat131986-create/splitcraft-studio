(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const G = 'Dev & Web Utils A (B18)';

  /* ------------------------------------------------------------------ */
  /* shared local helpers                                                 */
  /* ------------------------------------------------------------------ */
  const S = (v, d = '') => {
    const t = v == null ? '' : String(v);
    return t.trim().length ? t : d;
  };
  const T = (v, d = '') => {
    const t = v == null ? '' : String(v).trim();
    return t.length ? t : d;
  };
  const NV = (v, d = 0) => {
    const n = Number(String(v == null ? '' : v).replace(/,/g, '').trim());
    return Number.isFinite(n) ? n : d;
  };
  const IV = (v, d = 0) => {
    const n = Math.trunc(NV(v, d));
    return Number.isFinite(n) ? n : d;
  };
  const FIN = (x) => typeof x === 'number' && Number.isFinite(x);
  const f = (x, d = 2) => {
    if (!FIN(x)) return 'n/a';
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e9 || a < 1e-4)) return x.toExponential(3);
    return String(Number(x.toFixed(d)));
  };
  const pc = (part, whole, d = 1) => {
    if (!FIN(part) || !FIN(whole) || whole === 0) return '0';
    return f(clamp((part / whole) * 100, -1e9, 1e9), d);
  };
  const L = (v) => linesList(v == null ? '' : String(v));
  const NONEMPTY = (v) => L(v).map((x) => x.trim()).filter((x) => x.length > 0);
  const IT = (v) => {
    const raw = itemsList(v == null ? '' : String(v));
    return (Array.isArray(raw) ? raw : String(v == null ? '' : v).split(/[\n,;]+/))
      .map((x) => String(x).trim()).filter((x) => x.length > 0);
  };
  const padR = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : t + ' '.repeat(n - t.length);
  };
  const padL = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : ' '.repeat(n - t.length) + t;
  };
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const round = (x, d = 2) => (FIN(x) ? Number(x.toFixed(d)) : 0);
  const safe = (fn) => (v) => {
    try {
      const out = fn(v || {});
      if (out && typeof out.then === 'function') {
        return out
          .then((x) => {
            const s = x == null ? '' : String(x);
            return s.trim().length ? s : '(no output)';
          })
          .catch((e) => 'Could not complete: ' + (e && e.message ? e.message : 'unexpected error'));
      }
      const s = out == null ? '' : String(out);
      return s.trim().length ? s : '(no output)';
    } catch (e) {
      return 'Could not complete: ' + (e && e.message ? e.message : 'unexpected error');
    }
  };
  const enc = (s) => new TextEncoder().encode(String(s == null ? '' : s));
  const dec = (b) => new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(b));
  const B64C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const b64e = (s) => {
    const b = enc(s);
    let out = '';
    for (let i = 0; i < b.length; i += 3) {
      const a = b[i], c = i + 1 < b.length ? b[i + 1] : 0, d = i + 2 < b.length ? b[i + 2] : 0;
      out += B64C[a >> 2] + B64C[((a & 3) << 4) | (c >> 4)] + (i + 1 < b.length ? B64C[((c & 15) << 2) | (d >> 6)] : '=') + (i + 2 < b.length ? B64C[d & 63] : '=');
    }
    return out;
  };
  const b64d = (s) => {
    const t = String(s == null ? '' : s).replace(/[\s\r\n]+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(t)) throw new Error('not valid Base64 text');
    let out = '';
    const clean = t.replace(/=+$/, '');
    for (let i = 0; i < clean.length; i += 4) {
      const a = B64C.indexOf(clean[i]);
      const b = B64C.indexOf(clean[i + 1]);
      const c = i + 2 < clean.length ? B64C.indexOf(clean[i + 2]) : 0;
      const d = i + 3 < clean.length ? B64C.indexOf(clean[i + 3]) : 0;
      if (a < 0 || b < 0 || c < 0 || d < 0) throw new Error('unexpected Base64 character');
      out += String.fromCharCode((a << 2) | (b >> 4));
      if (i + 2 < clean.length) out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
      if (i + 3 < clean.length) out += String.fromCharCode(((c & 3) << 6) | d);
    }
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
    return dec(bytes);
  };
  const hex = (n, w = 2) => {
    const v = Math.max(0, Math.trunc(NV(n, 0)));
    return v.toString(16).toUpperCase().padStart(w, '0');
  };
  const fnv = (s) => {
    let h = 0x811c9dc5;
    const t = String(s == null ? '' : s);
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  };
  const rng = (seed) => {
    let a = (seed >>> 0) || 1;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const localISO = (d) => {
    if (!(d instanceof Date) || !Number.isFinite(d.getTime())) return 'invalid date';
    const p = (x) => String(x).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  };
  const parseDate = (s) => {
    const t = String(s == null ? '' : s).trim();
    if (!t) return null;
    const d = new Date(t);
    return Number.isFinite(d.getTime()) ? d : null;
  };
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const b32d = (s) => {
    const t = String(s == null ? '' : s).toUpperCase().replace(/[^A-Z2-7]/g, '');
    if (!t.length) throw new Error('empty Base32 secret');
    let bits = 0, value = 0;
    const out = [];
    for (let i = 0; i < t.length; i++) {
      const idx = B32.indexOf(t[i]);
      if (idx < 0) throw new Error('invalid Base32 character');
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  };

  /* ------------------------------------------------------------------ */
  /* reference data                                                       */
  /* ------------------------------------------------------------------ */
  const MASS = {
    H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999,
    F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974,
    S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867,
    V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546,
    Zn: 65.38, Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798,
    Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224, Nb: 92.906, Mo: 95.95, Tc: 98, Ru: 101.07,
    Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71, Sb: 121.76,
    Te: 127.6, I: 126.9, Xe: 131.29, Cs: 132.91, Ba: 137.33, La: 138.91, Ce: 140.12,
    Pr: 140.91, Nd: 144.24, Pm: 145, Sm: 150.36, Eu: 151.96, Gd: 157.25, Tb: 158.93,
    Dy: 162.5, Ho: 164.93, Er: 167.26, Tm: 168.93, Yb: 173.05, Lu: 174.97, Hf: 178.49,
    Ta: 180.95, W: 183.84, Re: 186.21, Os: 190.23, Ir: 192.22, Pt: 195.08, Au: 196.97,
    Hg: 200.59, Tl: 204.38, Pb: 207.2, Bi: 208.98, Po: 209, At: 210, Rn: 222, Fr: 223,
    Ra: 226, Ac: 227, Th: 232.04, Pa: 231.04, U: 238.03
  };
  const MORSE = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
    I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
    Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
    5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--',
    '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
    '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-',
    _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.'
  };
  const MORSE_REV = Object.keys(MORSE).reduce((a, k) => { a[MORSE[k]] = k; return a; }, {});
  const EMOJI = [
    ['\u{1F600}', 'grinning face', 'smile happy grin'], ['\u{1F602}', 'face with tears of joy', 'laugh funny lol'],
    ['\u{1F60A}', 'smiling face', 'happy smile warm'], ['\u{1F60D}', 'smiling face with heart-eyes', 'love adore'],
    ['\u{1F614}', 'pensive face', 'sad thoughtful'], ['\u{1F622}', 'crying face', 'sad tears'],
    ['\u{1F621}', 'enraged face', 'angry mad'], ['\u{1F631}', 'face screaming in fear', 'shock fear'],
    ['\u{1F914}', 'thinking face', 'think hmm'], ['\u{1F644}', 'face with rolling eyes', 'annoyed whatever'],
    ['\u{1F44D}', 'thumbs up', 'like yes approve'], ['\u{1F44E}', 'thumbs down', 'dislike no'],
    ['\u{1F44F}', 'clapping hands', 'applause bravo'], ['\u{1F64F}', 'folded hands', 'please thanks pray'],
    ['\u{1F4AA}', 'flexed biceps', 'strong power'], ['\u{1F440}', 'eyes', 'look watch'],
    ['\u2764\uFE0F', 'red heart', 'love heart'], ['\u{1F525}', 'fire', 'hot lit'], ['\u2B50', 'star', 'favorite best'],
    ['\u{1F389}', 'party popper', 'celebrate party'], ['\u{1F680}', 'rocket', 'launch fast ship'],
    ['\u{1F4A1}', 'light bulb', 'idea bright'], ['\u2705', 'check mark button', 'done yes complete'],
    ['\u274C', 'cross mark', 'no wrong delete'], ['\u26A0\uFE0F', 'warning', 'alert caution'],
    ['\u{1F4CC}', 'pushpin', 'pin important'], ['\u{1F4C5}', 'calendar', 'date schedule'],
    ['\u{1F4C8}', 'chart increasing', 'growth up data'], ['\u{1F4C9}', 'chart decreasing', 'down loss'],
    ['\u{1F4BB}', 'laptop', 'computer code work'], ['\u{1F4F1}', 'mobile phone', 'phone cell'],
    ['\u{1F4E7}', 'e-mail', 'mail message'], ['\u{1F4AC}', 'speech balloon', 'chat talk'],
    ['\u{1F527}', 'wrench', 'fix tool settings'], ['\u2699\uFE0F', 'gear', 'settings config'],
    ['\u{1F512}', 'locked', 'secure private'], ['\u{1F513}', 'unlocked', 'open access'],
    ['\u{1F50D}', 'magnifying glass tilted left', 'search find'], ['\u{1F4DD}', 'memo', 'note write'],
    ['\u{1F4DA}', 'books', 'read study library'], ['\u{1F3AF}', 'bullseye', 'target goal'],
    ['\u{1F3C6}', 'trophy', 'win award'], ['\u{1F31F}', 'glowing star', 'shine excellent'],
    ['\u{1F4A5}', 'collision', 'boom crash'], ['\u{1F4A8}', 'dashing away', 'fast run'],
    ['\u{1F9E0}', 'brain', 'mind smart'], ['\u{1F916}', 'robot', 'bot ai'], ['\u{1F47B}', 'ghost', 'spooky boo'],
    ['\u{1F30D}', 'globe Europe-Africa', 'world earth'], ['\u{1F4CD}', 'round pushpin', 'location map'],
    ['\u23F0', 'alarm clock', 'time wake'], ['\u{1F4B0}', 'money bag', 'cash rich'], ['\u{1F4B3}', 'credit card', 'pay'],
    ['\u{1F381}', 'wrapped gift', 'present birthday'], ['\u{1F4E6}', 'package', 'box delivery'],
    ['\u{1F6D2}', 'shopping cart', 'buy store'], ['\u{1F3E0}', 'house', 'home'], ['\u{1F3E2}', 'office building', 'work company'],
    ['\u{1F4C4}', 'page facing up', 'file document'], ['\u{1F4C1}', 'file folder', 'folder'], ['\u{1F5D1}\uFE0F', 'wastebasket', 'delete trash'],
    ['\u{1F4E4}', 'outbox tray', 'send export'], ['\u{1F4E5}', 'inbox tray', 'receive import'], ['\u{1F517}', 'link', 'url chain'],
    ['\u{1F4CE}', 'paperclip', 'attach'], ['\u2702\uFE0F', 'scissors', 'cut'], ['\u{1F4CB}', 'clipboard', 'copy list'],
    ['\u{1F5D3}\uFE0F', 'spiral calendar', 'planner'], ['\u23F3', 'hourglass not done', 'wait loading'],
    ['\u{1F504}', 'counterclockwise arrows', 'refresh sync'], ['\u{1F6A7}', 'construction', 'wip build'],
    ['\u{1F41B}', 'bug', 'error issue'], ['\u2728', 'sparkles', 'magic new'], ['\u{1F44B}', 'waving hand', 'hello hi bye'],
    ['\u{1F64C}', 'raising hands', 'hooray'], ['\u{1F91D}', 'handshake', 'deal agree'], ['\u{1F4AF}', 'hundred points', 'perfect 100'],
    ['\u{1F4A3}', 'bomb', 'danger explosive'], ['\u{1F6E1}\uFE0F', 'shield', 'protect security'], ['\u{1F511}', 'key', 'password access'],
    ['\u{1F4F8}', 'camera with flash', 'photo'], ['\u{1F3AC}', 'clapper board', 'video film'], ['\u{1F3B5}', 'musical note', 'music'],
    ['\u{1F3A8}', 'artist palette', 'design art'], ['\u{1F58C}\uFE0F', 'paintbrush', 'paint'], ['\u{1F4D0}', 'triangular ruler', 'measure'],
    ['\u{1F9EA}', 'test tube', 'science lab'], ['\u{1F52C}', 'microscope', 'research'], ['\u2697\uFE0F', 'alembic', 'chemistry'],
    ['\u{1F4A7}', 'droplet', 'water'], ['\u2600\uFE0F', 'sun', 'sunny'], ['\u{1F319}', 'crescent moon', 'night'],
    ['\u{1F327}\uFE0F', 'cloud with rain', 'weather'], ['\u{1F30B}', 'volcano', 'eruption'], ['\u{1F343}', 'leaf fluttering', 'nature green'],
    ['\u{1F436}', 'dog face', 'pet puppy'], ['\u{1F431}', 'cat face', 'pet kitty'], ['\u{1F426}', 'bird', 'fly'],
    ['\u{1F41D}', 'honeybee', 'bee'], ['\u{1F41F}', 'fish', 'sea'], ['\u{1F339}', 'rose', 'flower love'],
    ['\u{1F382}', 'birthday cake', 'cake party'], ['\u2615', 'hot beverage', 'coffee tea'], ['\u{1F355}', 'pizza', 'food'],
    ['\u{1F34E}', 'red apple', 'fruit food'], ['\u{1F697}', 'motorway', 'road'] , ['\u{1F697}', 'automobile', 'car drive'],
    ['\u2708\uFE0F', 'airplane', 'flight travel'], ['\u{1F6B2}', 'bicycle', 'bike cycle'], ['\u26BD', 'soccer ball', 'football sport'],
    ['\u{1F3C0}', 'basketball', 'sport'], ['\u{1F3CB}\uFE0F', 'person lifting weights', 'gym fitness'], ['\u{1F9D8}', 'person in lotus position', 'meditate calm'],
    ['\u{1F4A4}', 'zzz', 'sleep tired'], ['\u{1F4AD}', 'thought balloon', 'idea think'], ['\u{1F440}', 'eyes', 'look see']
  ];
  const Pinyin = {
    '你': 'nǐ', '好': 'hǎo', '世': 'shì', '界': 'jiè', '中': 'zhōng', '国': 'guó', '人': 'rén', '民': 'mín',
    '我': 'wǒ', '他': 'tā', '她': 'tā', '们': 'men', '是': 'shì', '不': 'bù', '有': 'yǒu', '没': 'méi',
    '在': 'zài', '的': 'de', '地': 'de', '得': 'de', '了': 'le', '和': 'hé', '与': 'yǔ', '也': 'yě',
    '就': 'jiù', '都': 'dōu', '很': 'hěn', '太': 'tài', '大': 'dà', '小': 'xiǎo', '多': 'duō', '少': 'shǎo',
    '上': 'shàng', '下': 'xià', '左': 'zuǒ', '右': 'yòu', '前': 'qián', '后': 'hòu', '里': 'lǐ', '外': 'wài',
    '天': 'tiān', '日': 'rì', '月': 'yuè', '年': 'nián', '时': 'shí', '分': 'fēn', '秒': 'miǎo', '今': 'jīn',
    '明': 'míng', '昨': 'zuó', '早': 'zǎo', '晚': 'wǎn', '春': 'chūn', '夏': 'xià', '秋': 'qiū', '冬': 'dōng',
    '山': 'shān', '水': 'shuǐ', '火': 'huǒ', '土': 'tǔ', '木': 'mù', '金': 'jīn', '风': 'fēng', '雨': 'yǔ',
    '云': 'yún', '雪': 'xuě', '花': 'huā', '草': 'cǎo', '树': 'shù', '叶': 'yè', '鸟': 'niǎo', '鱼': 'yú',
    '猫': 'māo', '狗': 'gǒu', '马': 'mǎ', '牛': 'niú', '羊': 'yáng', '龙': 'lóng', '虎': 'hǔ', '兔': 'tù',
    '吃': 'chī', '喝': 'hē', '看': 'kàn', '听': 'tīng', '说': 'shuō', '读': 'dú', '写': 'xiě', '走': 'zǒu',
    '跑': 'pǎo', '来': 'lái', '去': 'qù', '回': 'huí', '出': 'chū', '入': 'rù', '开': 'kāi', '关': 'guān',
    '做': 'zuò', '用': 'yòng', '想': 'xiǎng', '知': 'zhī', '道': 'dào', '学': 'xué', '习': 'xí', '工': 'gōng',
    '作': 'zuò', '生': 'shēng', '活': 'huó', '事': 'shì', '情': 'qíng', '心': 'xīn', '手': 'shǒu', '头': 'tóu',
    '眼': 'yǎn', '口': 'kǒu', '耳': 'ěr', '身': 'shēn', '体': 'tǐ', '力': 'lì', '气': 'qì', '电': 'diàn',
    '脑': 'nǎo', '机': 'jī', '车': 'chē', '路': 'lù', '门': 'mén', '家': 'jiā', '房': 'fáng', '书': 'shū',
    '笔': 'bǐ', '纸': 'zhǐ', '字': 'zì', '文': 'wén', '语': 'yǔ', '话': 'huà', '音': 'yīn', '乐': 'yuè',
    '美': 'měi', '好': 'hǎo', '新': 'xīn', '旧': 'jiù', '高': 'gāo', '低': 'dī', '长': 'cháng', '短': 'duǎn',
    '快': 'kuài', '慢': 'màn', '冷': 'lěng', '热': 'rè', '白': 'bái', '黑': 'hēi', '红': 'hóng', '绿': 'lǜ',
    '蓝': 'lán', '黄': 'huáng', '一': 'yī', '二': 'èr', '三': 'sān', '四': 'sì', '五': 'wǔ', '六': 'liù',
    '七': 'qī', '八': 'bā', '九': 'jiǔ', '十': 'shí', '百': 'bǎi', '千': 'qiān', '万': 'wàn', '零': 'líng',
    '你': 'nǐ', '您': 'nín', '请': 'qǐng', '谢': 'xiè', '对': 'duì', '起': 'qǐ', '再': 'zài', '见': 'jiàn',
    '朋': 'péng', '友': 'yǒu', '爱': 'ài', '喜': 'xǐ', '欢': 'huān', '希': 'xī', '望': 'wàng', '可': 'kě',
    '以': 'yǐ', '能': 'néng', '会': 'huì', '要': 'yào', '需': 'xū', '给': 'gěi', '让': 'ràng', '把': 'bǎ',
    '被': 'bèi', '从': 'cóng', '到': 'dào', '向': 'xiàng', '为': 'wèi', '因': 'yīn', '所': 'suǒ', '但': 'dàn',
    '而': 'ér', '或': 'huò', '如': 'rú', '果': 'guǒ', '虽': 'suī', '然': 'rán', '还': 'hái', '只': 'zhǐ',
    '最': 'zuì', '更': 'gèng', '第': 'dì', '每': 'měi', '些': 'xiē', '个': 'gè', '这': 'zhè', '那': 'nà',
    '哪': 'nǎ', '谁': 'shuí', '什': 'shén', '么': 'me', '怎': 'zěn', '样': 'yàng', '吗': 'ma', '呢': 'ne',
    '吧': 'ba', '啊': 'a', '呀': 'ya', '哦': 'ó', '喂': 'wèi', '嗯': 'èn', '北': 'běi', '京': 'jīng',
    '上': 'shàng', '海': 'hǎi', '广': 'guǎng', '州': 'zhōu', '深': 'shēn', '圳': 'zhèn', '杭': 'háng', '州': 'zhōu',
    '成': 'chéng', '都': 'dū', '重': 'chóng', '庆': 'qìng', '武': 'wǔ', '汉': 'hàn', '西': 'xī', '安': 'ān',
    '台': 'tái', '湾': 'wān', '香': 'xiāng', '港': 'gǎng', '澳': 'ào', '门': 'mén', '亚': 'yà', '洲': 'zhōu',
    '欧': 'ōu', '美': 'měi', '国': 'guó', '英': 'yīng', '法': 'fǎ', '德': 'dé', '日': 'rì', '本': 'běn',
    '韩': 'hán', '印': 'yìn', '度': 'dù', '俄': 'é', '罗': 'luó', '斯': 'sī', '加': 'jiā', '拿': 'ná',
    '大': 'dà', '澳': 'ào', '非': 'fēi', '南': 'nán', '东': 'dōng', '南': 'nán'
  };
  Object.assign(Pinyin, {
    '具': 'jù', '软': 'ruǎn', '件': 'jiàn', '项': 'xiàng', '目': 'mù', '这': 'zhè', '个': 'gè',
    '会': 'huì', '很': 'hěn', '快': 'kuài', '完': 'wán', '成': 'chéng', '习': 'xí', '需': 'xū',
    '要': 'yào', '学': 'xué', '们': 'men', '的': 'de', '新': 'xīn', '工': 'gōng'
  });
  const ZH_S2T = {
    '们': '們', '这': '這', '个': '個', '说': '說', '时': '時', '会': '會', '来': '來', '为': '為',
    '国': '國', '学': '學', '对': '對', '开': '開', '关': '關', '门': '門', '问': '問', '间': '間',
    '见': '見', '现': '現', '实': '實', '发': '發', '现': '現', '电': '電', '话': '話', '车': '車',
    '马': '馬', '鸟': '鳥', '鱼': '魚', '龙': '龍', '龟': '龜', '边': '邊', '过': '過', '还': '還',
    '进': '進', '运': '運', '动': '動', '员': '員', '听': '聽', '读': '讀', '写': '寫', '书': '書',
    '笔': '筆', '纸': '紙', '画': '畫', '图': '圖', '风': '風', '云': '雲', '雨': '雨', '雪': '雪',
    '飞': '飛', '机': '機', '场': '場', '长': '長', '张': '張', '东': '東', '西': '西', '南': '南',
    '北': '北', '中': '中', '华': '華', '台': '臺', '湾': '灣', '万': '萬', '与': '與', '专': '專',
    '业': '業', '务': '務', '经': '經', '济': '濟', '贸': '貿', '银': '銀', '钱': '錢', '买': '買',
    '卖': '賣', '货': '貨', '价': '價', '费': '費', '账': '賬', '单': '單', '号': '號', '码': '碼',
    '网': '網', '络': '絡', '线': '線', '连': '連', '接': '接', '软': '軟', '件': '件', '应': '應',
    '用': '用', '数': '數', '据': '據', '库': '庫', '服': '服', '务': '務', '器': '器', '云': '雲',
    '计': '計', '算': '算', '机': '機', '智': '智', '能': '能', '技': '技', '术': '術', '科': '科',
    '学': '學', '研': '研', '究': '究', '开': '開', '发': '發', '测': '測', '试': '試', '质': '質',
    '量': '量', '管': '管', '理': '理', '团': '團', '队': '隊', '项': '項', '目': '目', '计': '計',
    '划': '劃', '进': '進', '度': '度', '报': '報', '告': '告', '总': '總', '结': '結', '问': '問',
    '题': '題', '解': '解', '决': '決', '方': '方', '案': '案', '设': '設', '计': '計', '产': '產',
    '品': '品', '客': '客', '户': '戶', '市': '市', '场': '場', '营': '營', '销': '銷', '广': '廣',
    '告': '告', '品': '品', '牌': '牌', '内': '內', '容': '容', '视': '視', '频': '頻', '音': '音',
    '乐': '樂', '图': '圖', '片': '片', '照': '照', '相': '相', '新': '新', '闻': '聞', '媒': '媒',
    '体': '體', '社': '社', '交': '交', '平': '平', '台': '臺', '用': '用', '户': '戶', '体': '體',
    '验': '驗', '支': '支', '付': '付', '安': '安', '全': '全', '隐': '隱', '私': '私', '权': '權',
    '限': '限', '制': '制', '规': '規', '则': '則', '政': '政', '策': '策', '法': '法', '律': '律',
    '条': '條', '例': '例', '标': '標', '准': '準', '认': '認', '证': '證', '检': '檢', '查': '查',
    '错': '錯', '误': '誤', '成': '成', '功': '功', '失': '失', '败': '敗', '完': '完', '成': '成',
    '始': '始', '终': '終', '快': '快', '慢': '慢', '高': '高', '低': '低', '大': '大', '小': '小',
    '多': '多', '少': '少', '好': '好', '坏': '壞', '真': '真', '假': '假', '新': '新', '旧': '舊',
    '热': '熱', '冷': '冷', '轻': '輕', '重': '重', '爱': '愛', '情': '情', '心': '心', '头': '頭',
    '脸': '臉', '眼': '眼', '耳': '耳', '鼻': '鼻', '口': '口', '手': '手', '脚': '腳', '身': '身',
    '体': '體', '力': '力', '气': '氣', '血': '血', '骨': '骨', '肉': '肉', '饭': '飯', '菜': '菜',
    '汤': '湯', '茶': '茶', '酒': '酒', '水': '水', '果': '果', '花': '花', '草': '草', '树': '樹',
    '叶': '葉', '林': '林', '森': '森', '山': '山', '河': '河', '湖': '湖', '海': '海', '天': '天',
    '空': '空', '日': '日', '月': '月', '星': '星', '光': '光', '火': '火', '土': '土', '石': '石'
  };
  Object.assign(ZH_S2T, { '习': '習', '项': '項', '软': '軟', '具': '具', '件': '件' });
  const ZH_T2S = Object.keys(ZH_S2T).reduce((a, k) => { if (!a[ZH_S2T[k]]) a[ZH_S2T[k]] = k; return a; }, {});
  const KEYMAP = {
    Enter: { code: 'Enter', keyCode: 13, location: 0 }, Escape: { code: 'Escape', keyCode: 27, location: 0 },
    Tab: { code: 'Tab', keyCode: 9, location: 0 }, Backspace: { code: 'Backspace', keyCode: 8, location: 0 },
    Delete: { code: 'Delete', keyCode: 46, location: 0 }, ArrowUp: { code: 'ArrowUp', keyCode: 38, location: 0 },
    ArrowDown: { code: 'ArrowDown', keyCode: 40, location: 0 }, ArrowLeft: { code: 'ArrowLeft', keyCode: 37, location: 0 },
    ArrowRight: { code: 'ArrowRight', keyCode: 39, location: 0 }, Space: { code: 'Space', keyCode: 32, location: 0 },
    Home: { code: 'Home', keyCode: 36, location: 0 }, End: { code: 'End', keyCode: 35, location: 0 },
    PageUp: { code: 'PageUp', keyCode: 33, location: 0 }, PageDown: { code: 'PageDown', keyCode: 34, location: 0 },
    Shift: { code: 'ShiftLeft', keyCode: 16, location: 1 }, Control: { code: 'ControlLeft', keyCode: 17, location: 1 },
    Alt: { code: 'AltLeft', keyCode: 18, location: 1 }, Meta: { code: 'MetaLeft', keyCode: 91, location: 1 },
    CapsLock: { code: 'CapsLock', keyCode: 20, location: 0 }, F1: { code: 'F1', keyCode: 112, location: 0 },
    F2: { code: 'F2', keyCode: 113, location: 0 }, F3: { code: 'F3', keyCode: 114, location: 0 },
    F4: { code: 'F4', keyCode: 115, location: 0 }, F5: { code: 'F5', keyCode: 116, location: 0 },
    F6: { code: 'F6', keyCode: 117, location: 0 }, F7: { code: 'F7', keyCode: 118, location: 0 },
    F8: { code: 'F8', keyCode: 119, location: 0 }, F9: { code: 'F9', keyCode: 120, location: 0 },
    F10: { code: 'F10', keyCode: 121, location: 0 }, F11: { code: 'F11', keyCode: 122, location: 0 },
    F12: { code: 'F12', keyCode: 123, location: 0 }
  };
  const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

  /* ------------------------------------------------------------------ */
  /* QR encoder (byte mode, versions 1-5, error correction L)             */
  /* ------------------------------------------------------------------ */
  const GF_EXP = new Array(512);
  const GF_LOG = new Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();
  const gmul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);
  const qrGenPoly = (deg) => {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gmul(poly[j], GF_EXP[i]);
      }
      poly = next;
    }
    return poly;
  };
  const qrEc = (data, ecLen) => {
    const gen = qrGenPoly(ecLen);
    const buf = data.slice();
    for (let i = 0; i < data.length; i++) {
      const factor = buf[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) buf[i + j] ^= gmul(gen[j], factor);
      }
    }
    return buf.slice(data.length);
  };
  const QR_CAP = { 1: { d: 19, e: 7 }, 2: { d: 34, e: 10 }, 3: { d: 55, e: 15 }, 4: { d: 80, e: 20 }, 5: { d: 108, e: 26 } };
  const qrFormatBits = (data) => {
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
    return ((data << 10) | rem) ^ 0x5412;
  };
  const qrPenalty = (m) => {
    const n = m.length;
    let score = 0;
    const runScore = (line) => {
      let run = 1;
      for (let i = 1; i < line.length; i++) {
        if (line[i] === line[i - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    };
    for (let r = 0; r < n; r++) {
      runScore(m[r]);
      runScore(m.map((x) => x[r]));
    }
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const check = (line, pat) => {
      for (let i = 0; i + pat.length <= line.length; i++) {
        let ok = true;
        for (let j = 0; j < pat.length; j++) if (line[i + j] !== pat[j]) { ok = false; break; }
        if (ok) score += 40;
      }
    };
    for (let r = 0; r < n; r++) {
      check(m[r], p1);
      check(m[r], p2);
      check(m.map((x) => x[r]), p1);
      check(m.map((x) => x[r]), p2);
    }
    let dark = 0;
    m.forEach((row) => row.forEach((v) => { if (v) dark++; }));
    score += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
    return score;
  };
  const qrBuild = (ver, codewords, mask) => {
    const size = 17 + ver * 4;
    const m = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const put = (r, c, v) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      m[r][c] = !!v;
      fn[r][c] = true;
    };
    const finder = (row, col) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          if (r < 0 || r > 6 || c < 0 || c > 6) put(row + r, col + c, false);
          else put(row + r, col + c, r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        }
      }
    };
    finder(0, 0);
    finder(0, size - 7);
    finder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) {
      put(6, i, i % 2 === 0);
      put(i, 6, i % 2 === 0);
    }
    const aligns = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30] }[ver];
    aligns.forEach((r) => {
      aligns.forEach((c) => {
        if (fn[r][c]) return;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            put(r + dr, c + dc, on);
          }
        }
      });
    });
    put(size - 8, 8, true);
    const reserve = (r, c) => { if (r >= 0 && c >= 0 && r < size && c < size) fn[r][c] = true; };
    for (let i = 0; i < 15; i++) {
      if (i < 6) reserve(i, 8);
      else if (i < 8) reserve(i + 1, 8);
      else reserve(size - 15 + i, 8);
      if (i < 8) reserve(8, size - i - 1);
      else if (i < 9) reserve(8, 15 - i);
      else reserve(8, 15 - i - 1);
    }
    let bit = 0;
    let row = size - 1;
    let inc = -1;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (;;) {
        for (let c = 0; c < 2; c++) {
          const cc = col - c;
          if (!fn[row][cc]) {
            let v = false;
            if (bit < codewords.length * 8) {
              v = ((codewords[bit >> 3] >>> (7 - (bit & 7))) & 1) === 1;
              bit++;
            }
            m[row][cc] = v;
          }
        }
        row += inc;
        if (row < 0 || row >= size) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
    const masks = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) if (!fn[r][c] && masks[mask](r, c)) m[r][c] = !m[r][c];
    }
    const fmt = qrFormatBits((1 << 3) | mask);
    for (let i = 0; i < 15; i++) {
      const v = ((fmt >> i) & 1) === 1;
      if (i < 6) m[i][8] = v;
      else if (i < 8) m[i + 1][8] = v;
      else m[size - 15 + i][8] = v;
      if (i < 8) m[8][size - i - 1] = v;
      else if (i < 9) m[8][15 - i] = v;
      else m[8][15 - i - 1] = v;
    }
    m[size - 8][8] = true;
    return m;
  };
  const qrMake = (text) => {
    const bytes = enc(text);
    let ver = 0;
    for (let v = 1; v <= 5; v++) {
      if (4 + 8 + bytes.length * 8 <= QR_CAP[v].d * 8) { ver = v; break; }
    }
    if (!ver) return { error: 'Text is too long for the built-in QR encoder (about 106 UTF-8 bytes maximum).' };
    const cap = QR_CAP[ver].d;
    const bits = [];
    const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(4, 4);
    push(bytes.length, 8);
    bytes.forEach((b) => push(b, 8));
    const capBits = cap * 8;
    const term = Math.min(4, capBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    let pad = 0;
    while (data.length < cap) {
      data.push(pad % 2 === 0 ? 0xec : 0x11);
      pad++;
    }
    const codewords = data.concat(qrEc(data, QR_CAP[ver].e));
    let best = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const mat = qrBuild(ver, codewords, mask);
      const score = qrPenalty(mat);
      if (score < bestScore) { bestScore = score; best = { mat, mask }; }
    }
    return { mat: best.mat, mask: best.mask, ver, bytes: bytes.length, capacity: cap, ec: QR_CAP[ver].e };
  };

  /* ------------------------------------------------------------------ */
  /* 1. tools                                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-tools', group: G, cat: 'dev', name: 'Tool Inventory Auditor',
    desc: 'Audit a pasted tool manifest for totals, duplicate names, category spread and naming gaps.',
    fields: [
      { k: 'manifest', l: 'Manifest (one tool per line, optional "| category")', t: 'textarea', rows: 9, v: 'JSON Formatter | dev\nWord Counter | text\nRegex Tester | dev\nWord Counter | text\nBase64 Codec | dev\nCron Explainer | dev\nMarkdown Preview | text\nColor Contrast Checker | dev' },
      { k: 'strict', l: 'Name matching', t: 'select', v: 'Trim spaces', opts: ['Trim spaces', 'Exact characters', 'Case-insensitive'] }
    ],
    run: safe((v) => {
      const raw = NONEMPTY(v.manifest);
      if (!raw.length) return 'Add at least one tool line to audit.';
      const mode = S(v.strict, 'Trim spaces');
      const rows = raw.map((line, i) => {
        const parts = line.split('|');
        const name = parts[0].trim();
        const cat = (parts[1] || 'uncategorized').trim() || 'uncategorized';
        return { name, cat, i };
      }).filter((r) => r.name.length);
      if (!rows.length) return 'No usable tool names were found.';
      const keyOf = (r) => mode === 'Exact characters' ? r.name : mode === 'Case-insensitive' ? r.name.toLowerCase() : r.name.replace(/\s+/g, ' ');
      const seen = new Map();
      const dupes = [];
      rows.forEach((r) => {
        const k = keyOf(r);
        if (seen.has(k)) dupes.push(r.name + ' (lines ' + (seen.get(k) + 1) + ' and ' + (r.i + 1) + ')');
        else seen.set(k, r.i);
      });
      const cats = {};
      rows.forEach((r) => { cats[r.cat] = (cats[r.cat] || 0) + 1; });
      const catLines = Object.keys(cats).sort((a, b) => cats[b] - cats[a] || a.localeCompare(b))
        .map((c) => '  ' + padR(c, 18) + padL(cats[c], 3) + '  ' + pc(cats[c], rows.length) + '%');
      const shortNames = rows.filter((r) => r.name.length < 4).map((r) => r.name);
      const longNames = rows.filter((r) => r.name.length > 32).map((r) => r.name);
      const out = [
        'TOOL MANIFEST AUDIT',
        'Entries: ' + rows.length + '   Unique: ' + seen.size + '   Categories: ' + Object.keys(cats).length,
        'Duplicates: ' + (dupes.length ? dupes.length : 'none'),
        dupes.length ? '  ' + dupes.slice(0, 8).join('\n  ') : '',
        '',
        'CATEGORY SPREAD',
        catLines.join('\n'),
        '',
        'NAMING NOTES',
        '  Short names (<4 chars): ' + (shortNames.length ? shortNames.join(', ') : 'none'),
        '  Long names (>32 chars): ' + (longNames.length ? longNames.length + ' found' : 'none'),
        '  Average name length: ' + f(rows.reduce((s, r) => s + r.name.length, 0) / rows.length, 1) + ' characters'
      ];
      return out.filter((x) => x !== '').join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 2. chemistry                                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-chemistry', group: G, cat: 'dev', name: 'Molecular Mass Calculator',
    desc: 'Parse a chemical formula, including nested groups and hydrates, and total its molar mass.',
    fields: [
      { k: 'formula', l: 'Chemical formula', t: 'text', v: 'C6H12O6' },
      { k: 'sample', l: 'Sample mass (g)', t: 'number', v: '18' }
    ],
    run: safe((v) => {
      const formula = T(v.formula).replace(/\s+/g, '');
      if (!formula) return 'Enter a formula such as C6H12O6 or Ca(OH)2.';
      const parsePart = (src, counts) => {
        const stack = [counts];
        let i = 0;
        while (i < src.length) {
          const ch = src[i];
          if (ch === '(' || ch === '[') {
            const obj = {};
            stack.push(obj);
            i++;
          } else if (ch === ')' || ch === ']') {
            if (stack.length < 2) throw new Error('unbalanced bracket in formula');
            const obj = stack.pop();
            i++;
            let mult = '';
            while (i < src.length && /[0-9]/.test(src[i])) { mult += src[i]; i++; }
            const m = mult ? Number(mult) : 1;
            Object.keys(obj).forEach((el) => { const top = stack[stack.length - 1]; top[el] = (top[el] || 0) + obj[el] * m; });
          } else if (/[A-Z]/.test(ch)) {
            let sym = ch;
            i++;
            while (i < src.length && /[a-z]/.test(src[i])) { sym += src[i]; i++; }
            let digits = '';
            while (i < src.length && /[0-9]/.test(src[i])) { digits += src[i]; i++; }
            if (!Object.prototype.hasOwnProperty.call(MASS, sym)) throw new Error('unknown element ' + sym);
            const top = stack[stack.length - 1];
            top[sym] = (top[sym] || 0) + (digits ? Number(digits) : 1);
          } else if (ch === '.') {
            i++;
            const dot = { m: 1 };
            if (/[0-9]/.test(src[i] || '')) {
              let d = '';
              while (i < src.length && /[0-9]/.test(src[i])) { d += src[i]; i++; }
              dot.m = Number(d);
            }
            const part = {};
            parsePart(src.slice(i), part);
            Object.keys(part).forEach((el) => { const top = stack[stack.length - 1]; top[el] = (top[el] || 0) + part[el] * dot.m; });
            i = src.length;
          } else {
            throw new Error('unexpected character "' + ch + '"');
          }
        }
        if (stack.length !== 1) throw new Error('missing closing bracket');
      };
      const counts = {};
      try { parsePart(formula, counts); } catch (e) { return 'Formula problem: ' + e.message + '. Try a formula such as Al2(SO4)3.'; }
      const elements = Object.keys(counts).filter((el) => counts[el] > 0).sort();
      if (!elements.length) return 'No elements were recognised in that formula.';
      const total = elements.reduce((s, el) => s + MASS[el] * counts[el], 0);
      const atoms = elements.reduce((s, el) => s + counts[el], 0);
      const sample = Math.max(0, NV(v.sample, 0));
      const rows = elements.map((el) => {
        const mass = MASS[el] * counts[el];
        return {
          el, n: counts[el], mass,
          pct: total ? (mass / total) * 100 : 0
        };
      }).sort((a, b) => b.mass - a.mass);
      const lines = rows.map((r) => '  ' + padR(r.el, 3) + padL(r.n, 4) + ' atoms   ' + padL(f(r.mass, 3), 10) + ' g/mol   ' + padL(f(r.pct, 2), 7) + '%');
      const out = [
        'FORMULA: ' + formula,
        'Molar mass: ' + f(total, 4) + ' g/mol',
        'Atoms per formula unit: ' + atoms,
        'Elements present: ' + elements.length,
        '',
        'COMPOSITION BY MASS',
        lines.join('\n')
      ];
      if (sample > 0) {
        const moles = sample / total;
        out.push('', 'SAMPLE CHECK', '  Mass: ' + f(sample, 3) + ' g', '  Amount: ' + f(moles, 5) + ' mol', '  Molecules: ' + (moles * 6.02214076e23).toExponential(3));
      }
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 3. physics                                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-physics', group: G, cat: 'dev', name: 'Kinematics Motion Solver',
    desc: 'Solve constant-acceleration motion for a chosen unknown, with unit-aware checks.',
    fields: [
      { k: 'u', l: 'Initial velocity (m/s)', t: 'number', v: '5' },
      { k: 'a', l: 'Acceleration (m/s^2)', t: 'number', v: '2' },
      { k: 't', l: 'Time (s)', t: 'number', v: '4' },
      { k: 'mode', l: 'Report', t: 'select', v: 'Summary', opts: ['Summary', 'Step by step'] }
    ],
    run: safe((v) => {
      const u = NV(v.u, 0), a = NV(v.a, 0), t = NV(v.t, 0);
      if (t < 0) return 'Time must be zero or greater.';
      const vel = u + a * t;
      const disp = u * t + 0.5 * a * t * t;
      const avg = t > 0 ? disp / t : u;
      const keHint = 0.5 * vel * vel;
      const out = [
        'CONSTANT-ACCELERATION RESULT',
        '  Initial velocity u : ' + f(u, 3) + ' m/s',
        '  Acceleration a     : ' + f(a, 3) + ' m/s^2',
        '  Elapsed time t     : ' + f(t, 3) + ' s',
        '',
        '  Final velocity v   : ' + f(vel, 3) + ' m/s',
        '  Displacement s     : ' + f(disp, 3) + ' m',
        '  Average velocity   : ' + f(avg, 3) + ' m/s',
        '  Velocity change    : ' + f(a * t, 3) + ' m/s'
      ];
      if (v.mode === 'Step by step') {
        out.push('', 'WORKING', '  v = u + at = ' + f(u, 3) + ' + (' + f(a, 3) + ' x ' + f(t, 3) + ') = ' + f(vel, 3) + ' m/s', '  s = ut + 0.5at^2 = ' + f(u * t, 3) + ' + ' + f(0.5 * a * t * t, 3) + ' = ' + f(disp, 3) + ' m', '  Kinetic-energy proxy v^2/2 = ' + f(keHint, 3) + ' J/kg');
      }
      out.push('', 'CHECK', a === 0 ? '  Zero acceleration: velocity stays constant.' : (a > 0 ? '  Speeding up in the positive direction.' : '  Slowing down or moving in the negative direction.'));
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 4. office                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-office', group: G, cat: 'dev', name: 'Office Capacity Planner',
    desc: 'Turn floor area and room counts into desk capacity, density and occupancy headroom.',
    fields: [
      { k: 'area', l: 'Usable floor area (m^2)', t: 'number', v: '420' },
      { k: 'sqm', l: 'Area per desk (m^2)', t: 'number', v: '6.5' },
      { k: 'rooms', l: 'Meeting rooms', t: 'number', v: '3' },
      { k: 'seats', l: 'Seats per meeting room', t: 'number', v: '8' },
      { k: 'occ', l: 'Planned desk occupancy (%)', t: 'number', v: '80' }
    ],
    run: safe((v) => {
      const area = Math.max(0, NV(v.area, 0));
      const sqm = Math.max(0.1, NV(v.sqm, 6));
      const rooms = Math.max(0, IV(v.rooms, 0));
      const seats = Math.max(0, IV(v.seats, 0));
      const occ = clamp(NV(v.occ, 0), 0, 100);
      if (area <= 0) return 'Enter a usable floor area greater than zero.';
      const desks = Math.floor(area / sqm);
      const meetingSeats = rooms * seats;
      const total = desks + meetingSeats;
      const planned = Math.round(desks * occ / 100);
      const out = [
        'OFFICE CAPACITY PLAN',
        '  Floor area          : ' + f(area, 0) + ' m^2',
        '  Desk allowance      : ' + f(sqm, 1) + ' m^2 per person',
        '  Desks               : ' + desks,
        '  Meeting seats       : ' + meetingSeats + ' (' + rooms + ' rooms x ' + seats + ')',
        '  Peak capacity       : ' + total + ' people',
        '  Planned desk use    : ' + planned + ' desks at ' + f(occ, 0) + '%',
        '',
        'DENSITY CHECK',
        '  Area per peak person: ' + f(safeDiv(area, total, 0), 2) + ' m^2',
        '  Meeting-seat share  : ' + pc(meetingSeats, total) + '% of capacity',
        '  Spare desks         : ' + (desks - planned)
      ];
      if (total > 0 && area / total < 4) out.push('', 'NOTE: Below 4 m^2 per person is tight for a full-time office.');
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 5. mindmap                                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-mindmap', group: G, cat: 'text', name: 'Outline to Mind Map',
    desc: 'Convert an indented outline into a readable ASCII tree with depth and leaf statistics.',
    fields: [
      { k: 'outline', l: 'Indented outline', t: 'textarea', rows: 10, v: 'Launch plan\n  Design\n    Wireframes\n    Visual system\n  Build\n    API contracts\n    Frontend shell\n  Test\n    Usability pass\n  Release\n    Changelog\n    Announcement' },
      { k: 'style', l: 'Branch style', t: 'select', v: 'Unicode', opts: ['Unicode', 'ASCII'] }
    ],
    run: safe((v) => {
      const raw = L(v.outline);
      const rows = [];
      raw.forEach((line) => {
        if (!line.trim()) return;
        const lead = (line.match(/^[ \t]*/) || [''])[0].replace(/\t/g, '  ');
        const depth = Math.floor(lead.length / 2);
        rows.push({ text: line.trim(), depth });
      });
      if (!rows.length) return 'Paste an outline with one topic per line.';
      const roots = [];
      const stack = [];
      rows.forEach((r) => {
        const node = { text: r.text, depth: r.depth, children: [] };
        while (stack.length && stack[stack.length - 1].depth >= r.depth) stack.pop();
        if (!stack.length) roots.push(node);
        else stack[stack.length - 1].node.children.push(node);
        stack.push({ depth: r.depth, node });
      });
      const unicode = v.style !== 'ASCII';
      const branch = unicode ? '├─ ' : '|-- ';
      const last = unicode ? '└─ ' : '`-- ';
      const pipe = unicode ? '│  ' : '|  ';
      const space = '   ';
      const out = ['MIND MAP: ' + roots[0].text, ''];
      let leaves = 0;
      let maxDepth = 0;
      let count = 0;
      const render = (node, prefix, isLast, depth, root) => {
        count++;
        maxDepth = Math.max(maxDepth, depth);
        if (root) out.push(node.text);
        else out.push(prefix + (isLast ? last : branch) + node.text);
        if (!node.children.length) leaves++;
        const childPrefix = root ? '' : prefix + (isLast ? space : pipe);
        node.children.forEach((child, i) => render(child, childPrefix, i === node.children.length - 1, depth + 1, false));
      };
      roots.forEach((root, i) => render(root, '', i === roots.length - 1, 0, true));
      out.push('', 'STATS', '  Nodes: ' + count, '  Leaves: ' + leaves, '  Maximum depth: ' + maxDepth, '  Average label length: ' + f(rows.reduce((s, r) => s + r.text.length, 0) / rows.length, 1));
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 6. base64                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-base64', group: G, cat: 'dev', name: 'Base64 Text Codec',
    desc: 'Encode or decode UTF-8 text as Base64, including URL-safe input, with byte counts.',
    fields: [
      { k: 'mode', l: 'Direction', t: 'select', v: 'Encode', opts: ['Encode', 'Decode'] },
      { k: 'text', l: 'Input', t: 'textarea', rows: 6, v: 'SplitCraft Studio ships tiny browser tools.' }
    ],
    run: safe((v) => {
      const input = S(v.text);
      if (!input.trim()) return 'Enter some text first.';
      if (v.mode === 'Decode') {
        try {
          const out = b64d(input);
          return ['BASE64 DECODE', 'Decoded characters: ' + out.length, 'Decoded UTF-8 bytes: ' + enc(out).length, '', out].join('\n');
        } catch (e) {
          return 'Decode failed: ' + e.message + '. Check padding and stray characters.';
        }
      }
      const out = b64e(input);
      const bytes = enc(input).length;
      return ['BASE64 ENCODE', 'Input characters: ' + input.length, 'UTF-8 bytes: ' + bytes, 'Encoded length: ' + out.length, 'Padding added: ' + (out.match(/=+$/) || [''])[0].length, '', out].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 7. regex                                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-regex', group: G, cat: 'dev', name: 'Regex Match Inspector',
    desc: 'Compile a pattern, list every match with indices and capture groups, and flag empty matches.',
    fields: [
      { k: 'pattern', l: 'Pattern (without slashes)', t: 'text', v: '(\\w+)@(\\w+)\\.com' },
      { k: 'flags', l: 'Flags', t: 'text', v: 'gi' },
      { k: 'text', l: 'Test text', t: 'textarea', rows: 6, v: 'Write to ada@example.com or ops@splitcraft.com.\nA malformed line: hello@world.net' }
    ],
    run: safe((v) => {
      const pat = S(v.pattern);
      if (!pat) return 'Enter a regular expression pattern.';
      const flags = T(v.flags).replace(/[^dgimsuvy]/g, '');
      let re;
      try { re = new RegExp(pat, flags.includes('g') ? flags : flags + 'g'); }
      catch (e) { return 'Pattern error: ' + e.message; }
      const text = String(v.text == null ? '' : v.text);
      const out = ['REGEX INSPECTOR', 'Pattern: /' + pat + '/' + flags, 'Global scan: ' + (re.global ? 'yes' : 'no'), ''];
      const matches = [];
      let m;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard < 200) {
        matches.push(m);
        if (m[0] === '') re.lastIndex++;
        guard++;
      }
      out.push('Matches: ' + matches.length);
      if (!matches.length) out.push('No match found. Try a looser pattern or add the i flag.');
      matches.slice(0, 50).forEach((mm, i) => {
        const groups = mm.slice(1).map((g, j) => 'group ' + (j + 1) + '=' + (g === undefined ? '<unset>' : JSON.stringify(g)));
        out.push('  ' + padL(i + 1, 2) + '. index ' + padL(mm.index, 4) + '  ' + JSON.stringify(mm[0]) + (groups.length ? '  [' + groups.join(', ') + ']' : ''));
      });
      if (matches.length > 50) out.push('  ... ' + (matches.length - 50) + ' more matches not shown');
      const empty = matches.filter((x) => x[0] === '').length;
      if (empty) out.push('', 'Warning: ' + empty + ' zero-length match' + (empty === 1 ? '' : 'es') + ' detected.');
      out.push('', 'QUICK READ', '  Capturing groups in pattern: ' + (new RegExp(pat + '|').exec('') || []).length);
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 8. qrcode                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-qrcode', group: G, cat: 'dev', name: 'QR Code Matrix Builder',
    desc: 'Build a real byte-mode QR code (versions 1-5, level L) and render its module matrix as text.',
    fields: [
      { k: 'text', l: 'Content to encode', t: 'textarea', rows: 3, v: 'https://splitcraft.studio/b18' },
      { k: 'quiet', l: 'Quiet border (modules)', t: 'number', v: '2' }
    ],
    run: safe((v) => {
      const text = S(v.text);
      if (!text) return 'Enter content to encode.';
      const qr = qrMake(text);
      if (qr.error) return qr.error;
      const quiet = clamp(IV(v.quiet, 2), 0, 8);
      const pad = '  '.repeat(quiet);
      const rows = [];
      for (let i = 0; i < quiet; i++) rows.push(pad + '  '.repeat(qr.mat.length) + pad);
      qr.mat.forEach((row) => {
        rows.push(pad + row.map((x) => (x ? '##' : '  ')).join('') + pad);
      });
      for (let i = 0; i < quiet; i++) rows.push(pad + '  '.repeat(qr.mat.length) + pad);
      return ['QR CODE', 'Version: ' + qr.ver + '   EC level: L   Mask: ' + qr.mask, 'Modules: ' + qr.mat.length + ' x ' + qr.mat.length, 'Payload: ' + qr.bytes + ' of ' + qr.capacity + ' data codewords', '', rows.join('\n')].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 9. word-count                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-word-count', group: G, cat: 'text', name: 'Word & Readability Counter',
    desc: 'Count words, sentences and paragraphs, estimate reading time, and score readability.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', rows: 8, v: 'A small tool should do one job well. It should explain its result clearly, handle awkward input, and stay out of the way. Readers notice when a sentence wanders; writers notice when a paragraph has no point.' },
      { k: 'top', l: 'Top terms to show', t: 'number', v: '6' }
    ],
    run: safe((v) => {
      const text = S(v.text);
      if (!text.trim()) return 'Paste text to count.';
      const words = text.match(/[A-Za-z0-9\u00C0-\u024F\u0900-\u097F\u4E00-\u9FFF']+/g) || [];
      const sentences = (text.match(/[.!?]+(?=\s|$)/g) || []).length || (words.length ? 1 : 0);
      const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length).length;
      const chars = text.length;
      const noSpace = text.replace(/\s/g, '').length;
      const syllables = words.reduce((s, w) => {
        const t = w.toLowerCase().replace(/[^a-z]/g, '');
        if (!t) return s + 1;
        const groups = t.replace(/e$/, '').match(/[aeiouy]+/g);
        return s + Math.max(1, groups ? groups.length : 1);
      }, 0);
      const wps = safeDiv(words.length, sentences, 0);
      const spw = safeDiv(syllables, words.length, 0);
      const flesch = words.length ? 206.835 - 1.015 * wps - 84.6 * spw : 0;
      const grade = flesch >= 80 ? 'Very easy' : flesch >= 60 ? 'Plain English' : flesch >= 40 ? 'Fairly difficult' : flesch >= 20 ? 'Difficult' : 'Very difficult';
      const stop = new Set('the a an and or but of to in on for with is are was were be been it this that as at by from not have has had they you we i he she them their our your'.split(' '));
      const freq = {};
      words.forEach((w) => {
        const k = w.toLowerCase();
        if (k.length < 3 || stop.has(k)) return;
        freq[k] = (freq[k] || 0) + 1;
      });
      const top = Object.keys(freq).sort((a, b) => freq[b] - freq[a] || a.localeCompare(b)).slice(0, clamp(IV(v.top, 6), 1, 20));
      const readMin = Math.max(1, Math.round(words.length / 220));
      const out = [
        'TEXT STATISTICS',
        '  Words        : ' + words.length,
        '  Characters   : ' + chars + ' (without spaces: ' + noSpace + ')',
        '  Sentences    : ' + sentences,
        '  Paragraphs   : ' + paragraphs,
        '  Avg word     : ' + f(safeDiv(chars, words.length, 0), 2) + ' characters',
        '  Avg sentence : ' + f(wps, 1) + ' words',
        '  Reading time : about ' + readMin + ' min at 220 wpm',
        '',
        'READABILITY',
        '  Flesch score : ' + f(clamp(flesch, -100, 120), 1) + ' (' + grade + ')',
        '  Syllables    : ' + syllables + ' (estimated)',
        '',
        'MOST FREQUENT TERMS'
      ];
      if (!top.length) out.push('  No repeated content words.');
      else top.forEach((w) => out.push('  ' + padR(w, 18) + padL(freq[w], 3) + '  ' + pc(freq[w], words.length) + '%'));
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 10. lorem                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-lorem', group: G, cat: 'text', name: 'Seeded Lorem Generator',
    desc: 'Generate repeatable placeholder paragraphs from a seed, with sentence-length control.',
    fields: [
      { k: 'paras', l: 'Paragraphs', t: 'number', v: '3' },
      { k: 'sent', l: 'Sentences per paragraph', t: 'number', v: '4' },
      { k: 'seed', l: 'Seed word or number', t: 'text', v: 'splitcraft' },
      { k: 'classic', l: 'Opening', t: 'select', v: 'Classic opener', opts: ['Classic opener', 'Plain start'] }
    ],
    run: safe((v) => {
      const paras = clamp(IV(v.paras, 3), 1, 12);
      const sent = clamp(IV(v.sent, 4), 1, 12);
      const random = rng(fnv(S(v.seed, 'splitcraft')));
      const bank = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum').split(' ');
      const pick = () => bank[Math.floor(random() * bank.length)];
      const sentence = (first) => {
        const n = 7 + Math.floor(random() * 11);
        const words = [];
        for (let i = 0; i < n; i++) words.push(pick());
        if (first) words.unshift('Lorem', 'ipsum', 'dolor', 'sit', 'amet,');
        else words[0] = cap(words[0]);
        return words.join(' ').replace(/\s+([,.;])/g, '$1') + '.';
      };
      const out = [];
      for (let p = 0; p < paras; p++) {
        const sentences = [];
        for (let s = 0; s < sent; s++) sentences.push(sentence(p === 0 && s === 0 && v.classic === 'Classic opener'));
        out.push(sentences.join(' '));
      }
      const body = out.join('\n\n');
      const wc = (body.match(/[A-Za-z]+/g) || []).length;
      return ['SEEDED LOREM', 'Seed: ' + S(v.seed, 'splitcraft') + '   Paragraphs: ' + paras + '   Words: ' + wc, '', body].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 11. html-entity                                                      */
  /* ------------------------------------------------------------------ */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '\u00a9', reg: '\u00ae', trade: '\u2122', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', middot: '\u00b7', bull: '\u2022', euro: '\u20ac', pound: '\u00a3', yen: '\u00a5', cent: '\u00a2', deg: '\u00b0', plusmn: '\u00b1', times: '\u00d7', divide: '\u00f7', frac12: '\u00bd', frac14: '\u00bc', frac34: '\u00be', sup2: '\u00b2', sup3: '\u00b3', micro: '\u00b5', para: '\u00b6', sect: '\u00a7', dagger: '\u2020', Dagger: '\u2021', larr: '\u2190', rarr: '\u2192', uarr: '\u2191', darr: '\u2193', harr: '\u2194', infin: '\u221e', ne: '\u2260', le: '\u2264', ge: '\u2265', asymp: '\u2248', sum: '\u2211', radic: '\u221a', int: '\u222b' };
  add({
    id: 'b18-qt-root-html-entity', group: G, cat: 'dev', name: 'HTML Entity Codec',
    desc: 'Encode text for HTML or decode named and numeric entities back to readable characters.',
    fields: [
      { k: 'mode', l: 'Direction', t: 'select', v: 'Encode', opts: ['Encode', 'Decode'] },
      { k: 'text', l: 'Input', t: 'textarea', rows: 6, v: 'Tom & Jerry <say "hi"> \u2014 caf\u00e9 \u20ac12' },
      { k: 'all', l: 'Encoding range', t: 'select', v: 'Safe HTML', opts: ['Safe HTML', 'All non-ASCII'] }
    ],
    run: safe((v) => {
      const text = S(v.text);
      if (!text.trim()) return 'Enter text to convert.';
      if (v.mode === 'Decode') {
        let unknown = 0;
        const out = text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (m, body) => {
          if (body[0] === '#') {
            const cp = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
            if (Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff) return String.fromCodePoint(cp);
            unknown++;
            return m;
          }
          if (Object.prototype.hasOwnProperty.call(ENT, body)) return ENT[body];
          unknown++;
          return m;
        });
        return ['HTML ENTITY DECODE', 'Input length: ' + text.length, 'Decoded length: ' + out.length, 'Unknown entities kept: ' + unknown, '', out].join('\n');
      }
      let out;
      if (v.all === 'All non-ASCII') {
        out = text.replace(/[^\x00-\x7f]/g, (ch) => '&#' + ch.codePointAt(0) + ';');
        out = out.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        out = out.replace(/&amp;#/g, '&#');
      } else {
        out = escHtml(text);
      }
      const entities = (out.match(/&(?:#\d+|#x[0-9a-f]+|[a-z]+);/gi) || []).length;
      return ['HTML ENTITY ENCODE', 'Mode: ' + v.all, 'Entities produced: ' + entities, 'Output length: ' + out.length, '', out].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 12. cron                                                             */
  /* ------------------------------------------------------------------ */
  const CRON_NAMES = {
    mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0,
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };
  const cronValue = (s) => {
    const t = String(s).toLowerCase();
    if (Object.prototype.hasOwnProperty.call(CRON_NAMES, t)) return CRON_NAMES[t];
    if (!/^\d+$/.test(t)) throw new Error('unrecognised value "' + s + '"');
    return Number(t);
  };
  const cronField = (spec, lo, hi, isDow) => {
    const out = new Set();
    String(spec).split(',').forEach((part) => {
      const bits = part.split('/');
      const step = bits.length > 1 ? Math.max(1, IV(bits[1], 1)) : 1;
      let start = lo, end = hi;
      if (bits[0] !== '*') {
        const range = bits[0].split('-');
        start = cronValue(range[0]);
        end = range.length > 1 ? cronValue(range[1]) : start;
      }
      if (isDow) {
        if (start === 7) start = 0;
        if (end === 7) end = 0;
        if (start > end) { const tmp = start; start = end; end = tmp; }
      }
      if (start < lo || end > hi) throw new Error('value outside ' + lo + '-' + hi);
      for (let i = start; i <= end; i += step) out.add(i);
    });
    return out;
  };
  const cronDescribe = (set, labels) => {
    const arr = Array.from(set).sort((a, b) => a - b);
    return arr.slice(0, 12).map((x) => labels ? labels[x] : String(x)).join(', ') + (arr.length > 12 ? ' ...' : '');
  };
  add({
    id: 'b18-qt-root-cron', group: G, cat: 'dev', name: 'Cron Schedule Explainer',
    desc: 'Parse a five-field cron expression and list the next matching local times.',
    fields: [
      { k: 'expr', l: 'Cron expression', t: 'text', v: '*/15 9-17 * * 1-5' },
      { k: 'count', l: 'Next runs to list', t: 'number', v: '6' }
    ],
    run: safe((v) => {
      const expr = T(v.expr).replace(/\s+/g, ' ');
      const parts = expr.split(' ');
      if (parts.length !== 5) return 'A five-field cron needs minute, hour, day-of-month, month and day-of-week. Received ' + parts.length + ' field(s).';
      let mins, hours, doms, months, dows;
      try {
        mins = cronField(parts[0], 0, 59);
        hours = cronField(parts[1], 0, 23);
        doms = cronField(parts[2], 1, 31);
        months = cronField(parts[3], 1, 12);
        dows = cronField(parts[4], 0, 6, true);
        if (!mins.size || !hours.size || !doms.size || !months.size || !dows.size) throw new Error('one field has no values');
      } catch (e) {
        return 'Cron problem: ' + e.message;
      }
      const domStar = parts[2] === '*';
      const dowStar = parts[4] === '*';
      const matches = (d) => {
        if (!mins.has(d.getMinutes()) || !hours.has(d.getHours()) || !months.has(d.getMonth() + 1)) return false;
        const a = doms.has(d.getDate());
        const b = dows.has(d.getDay());
        return domStar || dowStar ? a && b : a || b;
      };
      const count = clamp(IV(v.count, 6), 1, 20);
      const runs = [];
      const start = new Date();
      start.setSeconds(0, 0);
      start.setMinutes(start.getMinutes() + 1);
      const limit = 60 * 24 * 400;
      for (let i = 0; i < limit && runs.length < count; i++) {
        const d = new Date(start.getTime() + i * 60000);
        if (matches(d)) runs.push(localISO(d).replace('T', ' '));
      }
      const out = [
        'CRON SCHEDULE',
        'Expression: ' + expr,
        '',
        'FIELDS',
        '  minute       ' + padR(parts[0], 14) + cronDescribe(mins),
        '  hour         ' + padR(parts[1], 14) + cronDescribe(hours),
        '  day of month ' + padR(parts[2], 14) + cronDescribe(doms),
        '  month        ' + padR(parts[3], 14) + cronDescribe(months, ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']),
        '  day of week  ' + padR(parts[4], 14) + cronDescribe(dows, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
      ];
      out.push('', 'Day rule: ' + (domStar || dowStar ? 'day-of-month and day-of-week must both match.' : 'when both are restricted, either may match (standard cron OR rule).'));
      out.push('', 'NEXT ' + count + ' LOCAL RUNS');
      if (runs.length) runs.forEach((r, i) => out.push('  ' + padL(i + 1, 2) + '. ' + r));
      else out.push('  No run found within the next 400 days.');
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 13. markdown                                                         */
  /* ------------------------------------------------------------------ */
  const mdSafeHref = (u) => {
    const t = String(u).trim();
    return /^(https?:\/\/|mailto:|\/|#)/i.test(t) ? t : '#';
  };
  const mdInline = (s) => {
    let out = escHtml(s);
    const codes = [];
    out = out.replace(/`([^`]+)`/g, (m, code) => { codes.push(code); return '\u0000C' + (codes.length - 1) + '\u0000'; });
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, alt, src) => '<img src="' + escHtml(mdSafeHref(src)) + '" alt="' + alt + '">');
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, txt, href) => '<a href="' + escHtml(mdSafeHref(href)) + '">' + txt + '</a>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1<em>$2</em>');
    out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    out = out.replace(/\u0000C(\d+)\u0000/g, (m, i) => '<code>' + codes[Number(i)] + '</code>');
    return out;
  };
  const mdToHtml = (src) => {
    const lines = String(src == null ? '' : src).replace(/\r\n/g, '\n').split('\n');
    const html = [];
    let i = 0;
    let listType = null;
    const closeList = () => { if (listType) { html.push('</' + listType + '>'); listType = null; } };
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        closeList();
        const lang = line.replace(/^\s*```/, '').trim();
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        html.push('<pre><code' + (lang ? ' class="language-' + escHtml(lang) + '"' : '') + '>' + escHtml(buf.join('\n')) + '</code></pre>');
        continue;
      }
      if (!line.trim()) { closeList(); i++; continue; }
      const h = line.match(/^\s*(#{1,6})\s+(.*)$/);
      if (h) { closeList(); html.push('<h' + h[1].length + '>' + mdInline(h[2].replace(/\s+#+\s*$/, '')) + '</h' + h[1].length + '>'); i++; continue; }
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { closeList(); html.push('<hr>'); i++; continue; }
      if (/^\s*>/.test(line)) {
        closeList();
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        html.push('<blockquote>' + mdInline(buf.join(' ')) + '</blockquote>');
        continue;
      }
      const ul = line.match(/^\s*[*+-]\s+(.*)$/);
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        const type = ul ? 'ul' : 'ol';
        if (listType !== type) { closeList(); html.push('<' + type + '>'); listType = type; }
        html.push('<li>' + mdInline((ul || ol)[1]) + '</li>');
        i++;
        continue;
      }
      closeList();
      const buf = [line.trim()];
      i++;
      while (i < lines.length && lines[i].trim() && !/^\s*(#{1,6})\s|^\s*[*+-]\s|^\s*\d+[.)]\s|^\s*>|^\s*```/.test(lines[i])) {
        buf.push(lines[i].trim());
        i++;
      }
      html.push('<p>' + mdInline(buf.join(' ')) + '</p>');
    }
    closeList();
    return html.join('\n');
  };
  add({
    id: 'b18-qt-root-markdown', group: G, cat: 'text', name: 'Markdown to HTML Preview',
    desc: 'Convert headings, lists, links, code fences and inline emphasis into escaped, safe HTML.',
    fields: [
      { k: 'md', l: 'Markdown source', t: 'textarea', rows: 10, v: '# Release notes\n\nA **small** release with `inline code` and a [guide](https://example.com).\n\n- Faster startup\n- Clearer errors\n- Safer links\n\n> Ship the useful part first.\n\n```js\nconsole.log("hello");\n```' }
    ],
    run: safe((v) => {
      const src = S(v.md);
      if (!src.trim()) return 'Paste Markdown to convert.';
      const html = mdToHtml(src);
      const tags = (html.match(/<[a-z][a-z0-9]*/gi) || []).length;
      return ['MARKDOWN PREVIEW', 'Input lines: ' + src.split('\n').length, 'Output characters: ' + html.length, 'HTML tags: ' + tags, '', html].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 14. text-sort                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-text-sort', group: G, cat: 'text', name: 'Line Sorter & Deduper',
    desc: 'Sort lines alphabetically, numerically or by length, with optional deduplication.',
    fields: [
      { k: 'text', l: 'Lines', t: 'textarea', rows: 9, v: 'beta 12\nAlpha 3\ngamma 120\nbeta 12\nDelta 7\nalpha 3' },
      { k: 'mode', l: 'Sort key', t: 'select', v: 'Alphabetical', opts: ['Alphabetical', 'Numeric (leading)', 'Line length', 'Reverse original'] },
      { k: 'dir', l: 'Direction', t: 'select', v: 'Ascending', opts: ['Ascending', 'Descending'] },
      { k: 'dedupe', l: 'Duplicates', t: 'select', v: 'Keep all', opts: ['Keep all', 'Remove duplicates', 'Only duplicates'] }
    ],
    run: safe((v) => {
      const raw = NONEMPTY(v.text);
      if (!raw.length) return 'Add at least one non-empty line.';
      const mode = S(v.mode, 'Alphabetical');
      const dir = v.dir === 'Descending' ? -1 : 1;
      const seen = new Map();
      raw.forEach((x) => seen.set(x, (seen.get(x) || 0) + 1));
      let rows = raw.slice();
      if (v.dedupe === 'Remove duplicates') rows = Array.from(new Set(rows));
      if (v.dedupe === 'Only duplicates') rows = Array.from(new Set(rows.filter((x) => seen.get(x) > 1)));
      const numberAt = (s) => {
        const m = s.match(/-?\d+(?:\.\d+)?/);
        return m ? Number(m[0]) : 0;
      };
      if (mode === 'Alphabetical') rows.sort((a, b) => dir * a.localeCompare(b, undefined, { sensitivity: 'base' }));
      else if (mode === 'Numeric (leading)') rows.sort((a, b) => dir * (numberAt(a) - numberAt(b)) || a.localeCompare(b));
      else if (mode === 'Line length') rows.sort((a, b) => dir * (a.length - b.length) || a.localeCompare(b));
      else if (dir < 0) rows.reverse();
      const chars = rows.join('').length;
      const out = ['SORTED LINES', 'Input lines: ' + raw.length + '   Output lines: ' + rows.length, 'Mode: ' + mode + ' / ' + v.dir + ' / ' + v.dedupe, 'Characters: ' + chars, ''];
      rows.forEach((r, i) => out.push(padL(i + 1, 3) + '. ' + r));
      if (v.dedupe === 'Only duplicates') out.push('', 'Duplicate counts: ' + Array.from(seen.entries()).filter((x) => x[1] > 1).map((x) => x[0] + ' x' + x[1]).join(', '));
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 15. cidr                                                             */
  /* ------------------------------------------------------------------ */
  const ipToInt = (s) => {
    const p = String(s).trim().split('.');
    if (p.length !== 4) throw new Error('IPv4 needs four octets');
    let n = 0;
    p.forEach((x) => {
      if (!/^\d{1,3}$/.test(x)) throw new Error('octet "' + x + '" is not numeric');
      const v = Number(x);
      if (v < 0 || v > 255) throw new Error('octet ' + v + ' is outside 0-255');
      n = ((n << 8) | v) >>> 0;
    });
    return n >>> 0;
  };
  const intToIp = (n) => {
    const v = Number(n) >>> 0;
    return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
  };
  const cidrInfo = (cidr) => {
    const parts = String(cidr).trim().split('/');
    if (parts.length !== 2) throw new Error('use address/prefix, for example 192.168.10.42/24');
    const ip = ipToInt(parts[0]);
    if (!/^\d{1,2}$/.test(parts[1])) throw new Error('prefix must be a number');
    const prefix = Number(parts[1]);
    if (prefix < 0 || prefix > 32) throw new Error('prefix must be between 0 and 32');
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const network = (ip & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix >= 31 ? total : Math.max(0, total - 2);
    return { ip, prefix, mask, network, broadcast, total, usable };
  };
  add({
    id: 'b18-qt-root-cidr', group: G, cat: 'dev', name: 'IPv4 CIDR Calculator',
    desc: 'Work out the network, broadcast, usable host range and membership for an IPv4 CIDR block.',
    fields: [
      { k: 'cidr', l: 'CIDR block', t: 'text', v: '192.168.10.42/24' },
      { k: 'check', l: 'Test address (optional)', t: 'text', v: '192.168.10.200' }
    ],
    run: safe((v) => {
      let c;
      try { c = cidrInfo(T(v.cidr)); } catch (e) { return 'CIDR problem: ' + e.message; }
      const bin = c.mask.toString(2).padStart(32, '0').match(/.{8}/g).join('.');
      const out = [
        'CIDR REPORT',
        '  Address        : ' + intToIp(c.ip),
        '  Prefix         : /' + c.prefix,
        '  Subnet mask    : ' + intToIp(c.mask) + '  (' + bin + ')',
        '  Network        : ' + intToIp(c.network) + '/' + c.prefix,
        '  Broadcast      : ' + intToIp(c.broadcast),
        '  First usable   : ' + (c.prefix >= 31 ? intToIp(c.network) : intToIp((c.network + 1) >>> 0)),
        '  Last usable    : ' + (c.prefix >= 31 ? intToIp(c.broadcast) : intToIp((c.broadcast - 1) >>> 0)),
        '  Address space  : ' + c.total + ' addresses',
        '  Usable hosts   : ' + c.usable
      ];
      const check = T(v.check);
      if (check) {
        try {
          const q = ipToInt(check);
          const inside = (q & c.mask) >>> 0 === c.network;
          out.push('', 'MEMBERSHIP CHECK', '  ' + check + ' is ' + (inside ? 'inside' : 'outside') + ' ' + intToIp(c.network) + '/' + c.prefix + '.');
          out.push('  Host offset: ' + (inside ? (q - c.network) : 'not applicable'));
        } catch (e) {
          out.push('', 'Membership check skipped: ' + e.message);
        }
      }
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 16. sql-format                                                       */
  /* ------------------------------------------------------------------ */
  const SQL_KW = new Set('SELECT FROM WHERE GROUP BY ORDER HAVING LIMIT OFFSET INSERT INTO VALUES UPDATE SET DELETE JOIN LEFT RIGHT INNER OUTER FULL CROSS ON AS AND OR NOT NULL IS IN EXISTS BETWEEN LIKE UNION ALL DISTINCT CASE WHEN THEN ELSE END CREATE TABLE ALTER DROP INDEX VIEW WITH RETURNING ASC DESC CONFLICT DO NOTHING'.split(' '));
  const sqlFormat = (src) => {
    const text = String(src);
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '-' && text[i + 1] === '-') {
        const e = text.indexOf('\n', i);
        tokens.push({ t: 'comment', v: text.slice(i, e < 0 ? text.length : e) });
        i = e < 0 ? text.length : e;
        continue;
      }
      if (ch === '/' && text[i + 1] === '*') {
        const e = text.indexOf('*/', i + 2);
        tokens.push({ t: 'comment', v: text.slice(i, e < 0 ? text.length : e + 2) });
        i = e < 0 ? text.length : e + 2;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = ch;
        let j = i + 1;
        let buf = ch;
        while (j < text.length) {
          buf += text[j];
          if (text[j] === q) {
            if (text[j + 1] === q) { buf += text[j + 1]; j += 2; continue; }
            break;
          }
          j++;
        }
        tokens.push({ t: 'str', v: buf });
        i = j + 1;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < text.length && /[A-Za-z0-9_$]/.test(text[j])) j++;
        tokens.push({ t: 'word', v: text.slice(i, j) });
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < text.length && /[0-9._]/.test(text[j])) j++;
        tokens.push({ t: 'num', v: text.slice(i, j) });
        i = j;
        continue;
      }
      if ('(),;.'.includes(ch)) { tokens.push({ t: ch, v: ch }); i++; continue; }
      const ops = ['<=', '>=', '<>', '!=', '||'];
      const found = ops.find((x) => text.slice(i, i + x.length) === x);
      if (found) { tokens.push({ t: 'op', v: found }); i += found.length; continue; }
      tokens.push({ t: 'op', v: ch });
      i++;
    }
    const merged = [];
    for (let k = 0; k < tokens.length; k++) {
      const tok = tokens[k];
      const up = tok.t === 'word' ? tok.v.toUpperCase() : '';
      const next = k + 1 < tokens.length && tokens[k + 1].t === 'word' ? tokens[k + 1].v.toUpperCase() : '';
      if ((up === 'GROUP' || up === 'ORDER') && next === 'BY') { merged.push({ t: 'kw', v: up + ' BY' }); k++; continue; }
      if (up === 'INSERT' && next === 'INTO') { merged.push({ t: 'kw', v: 'INSERT INTO' }); k++; continue; }
      if (up === 'DELETE' && next === 'FROM') { merged.push({ t: 'kw', v: 'DELETE FROM' }); k++; continue; }
      if (up === 'UNION' && next === 'ALL') { merged.push({ t: 'kw', v: 'UNION ALL' }); k++; continue; }
      if (['LEFT', 'RIGHT', 'INNER', 'OUTER', 'FULL', 'CROSS'].includes(up) && next === 'JOIN') { merged.push({ t: 'kw', v: up + ' JOIN' }); k++; continue; }
      if (up && SQL_KW.has(up)) merged.push({ t: 'kw', v: up });
      else merged.push(tok);
    }
    const clause = new Set(['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'UNION', 'UNION ALL', 'RETURNING', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'OUTER JOIN', 'FULL JOIN', 'CROSS JOIN']);
    const lines = [];
    let line = '';
    let indent = 0;
    let paren = 0;
    let mode = '';
    let prev = null;
    const trim = () => { line = line.replace(/[ \t]+$/, ''); };
    const flush = () => { if (line.trim()) lines.push('  '.repeat(Math.max(0, indent)) + line.trim()); line = ''; };
    const addWord = (val) => {
      if (!line) line = val;
      else if (/[.(\[]$/.test(line) || line.endsWith(' ')) line += val;
      else line += ' ' + val;
    };
    merged.forEach((tok) => {
      const val = tok.v;
      const up = val.toUpperCase();
      if (tok.t === 'comment') { flush(); lines.push('  '.repeat(Math.max(0, indent)) + val); prev = tok; return; }
      if (tok.t === 'kw' && clause.has(up)) {
        flush();
        indent = 0;
        line = val;
        mode = up;
        prev = tok;
        return;
      }
      if (up === 'ON' && (mode === 'JOIN' || mode.endsWith('JOIN'))) { addWord('ON'); mode = 'ON'; prev = tok; return; }
      if ((up === 'AND' || up === 'OR') && paren === 0 && ['WHERE', 'ON', 'HAVING'].includes(mode)) {
        flush();
        indent = 1;
        line = up;
        prev = tok;
        return;
      }
      if (val === '(') {
        const p = prev ? String(prev.v).toUpperCase() : '';
        const needSpace = ['WHERE', 'AND', 'OR', 'ON', 'IN', 'EXISTS', 'VALUES', 'SELECT', 'RETURNING'].includes(p) || (mode === 'INSERT INTO' && prev && prev.t === 'word');
        if (!line) line = '(';
        else if (needSpace) line += ' (';
        else line += '(';
        paren++;
        prev = tok;
        return;
      }
      if (val === ')') { trim(); line += ')'; paren = Math.max(0, paren - 1); prev = tok; return; }
      if (val === '.') { trim(); line += '.'; prev = tok; return; }
      if (val === ',') {
        trim();
        line += ',';
        if (paren === 0 && ['SELECT', 'GROUP BY', 'ORDER BY', 'VALUES'].includes(mode)) {
          flush();
          indent = 1;
        } else line += ' ';
        prev = tok;
        return;
      }
      if (val === ';') { trim(); line += ';'; flush(); indent = 0; mode = ''; prev = tok; return; }
      if (['=', '<', '>', '<=', '>=', '<>', '!=', '||'].includes(val)) { trim(); line += ' ' + val + ' '; prev = tok; return; }
      if ((val === '*' || val === '+') && paren > 0) { trim(); line += val; prev = tok; return; }
      addWord(val);
      prev = tok;
    });
    flush();
    return lines.join('\n');
  };
  add({
    id: 'b18-qt-root-sql-format', group: G, cat: 'dev', name: 'SQL Statement Formatter',
    desc: 'Re-indent a SQL statement clause by clause while preserving strings, identifiers and comments.',
    fields: [
      { k: 'sql', l: 'SQL', t: 'textarea', rows: 8, v: 'select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = 1 and u.created_at > \'2026-01-01\' group by u.id, u.name having count(o.id) > 2 order by orders desc limit 25;' }
    ],
    run: safe((v) => {
      const sql = S(v.sql);
      if (!sql.trim()) return 'Paste a SQL statement.';
      const formatted = sqlFormat(sql);
      const keywords = (sql.match(/\b(select|from|where|join|group|order|having|limit|insert|update|delete)\b/gi) || []).length;
      const semis = (sql.match(/;/g) || []).length;
      return ['SQL FORMATTER', 'Input characters: ' + sql.length, 'Output lines: ' + formatted.split('\n').length, 'Clause keywords: ' + keywords, 'Statements: ' + Math.max(1, semis), '', formatted].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 17. unicode                                                          */
  /* ------------------------------------------------------------------ */
  const uniCat = (ch) => {
    try {
      if (/\p{Cc}/u.test(ch)) return 'Control';
      if (/\p{Zs}/u.test(ch)) return 'Space';
      if (/\p{Emoji_Presentation}/u.test(ch)) return 'Emoji';
      if (/\p{L}/u.test(ch)) return 'Letter';
      if (/\p{N}/u.test(ch)) return 'Number';
      if (/\p{P}/u.test(ch)) return 'Punctuation';
      if (/\p{S}/u.test(ch)) return 'Symbol';
      if (/\p{M}/u.test(ch)) return 'Mark';
    } catch (e) { return 'Character'; }
    return 'Other';
  };
  add({
    id: 'b18-qt-root-unicode', group: G, cat: 'dev', name: 'Unicode Character Inspector',
    desc: 'Inspect code points, UTF-8 bytes, UTF-16 units and categories for every character.',
    fields: [
      { k: 'text', l: 'Text to inspect', t: 'textarea', rows: 4, v: 'Caf\u00e9 \u2014 \u4f60\u597d \u{1F600}' },
      { k: 'limit', l: 'Characters to list', t: 'number', v: '24' }
    ],
    run: safe((v) => {
      const text = S(v.text);
      if (!text.length) return 'Enter text to inspect.';
      const chars = Array.from(text);
      const rows = chars.slice(0, clamp(IV(v.limit, 24), 1, 100)).map((ch, i) => {
        const cp = ch.codePointAt(0);
        const utf8 = Array.from(enc(ch)).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
        const units = [];
        for (let k = 0; k < ch.length; k++) units.push('0x' + ch.charCodeAt(k).toString(16).toUpperCase().padStart(4, '0'));
        return '  ' + padL(i + 1, 2) + '. ' + padR(JSON.stringify(ch), 8) + 'U+' + cp.toString(16).toUpperCase().padStart(4, '0') + '  ' + padL(cp, 7) + '  ' + padR(uniCat(ch), 11) + ' UTF-8 ' + padR(utf8, 12) + ' UTF-16 ' + units.join(' ');
      });
      const uniq = new Set(chars).size;
      const bytes = enc(text).length;
      return ['UNICODE INSPECTOR', 'Characters (code points): ' + chars.length, 'Unique characters: ' + uniq, 'UTF-8 bytes: ' + bytes, 'UTF-16 units: ' + text.length, '', 'CHARACTERS'].concat(rows).concat(chars.length > rows.length ? ['  ... ' + (chars.length - rows.length) + ' more'] : []).join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 18. barcode                                                          */
  /* ------------------------------------------------------------------ */
  const ean13 = (input) => {
    const digits = String(input).replace(/\D/g, '');
    if (digits.length !== 12 && digits.length !== 13) throw new Error('EAN-13 needs 12 or 13 digits');
    const first12 = digits.slice(0, 12);
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
    const check = (10 - (sum % 10)) % 10;
    if (digits.length === 13 && Number(digits[12]) !== check) throw new Error('the supplied check digit should be ' + check);
    const code = first12 + check;
    const pattern = EAN_PARITY[Number(code[0])];
    let bits = '101';
    for (let i = 1; i <= 6; i++) {
      const d = Number(code[i]);
      bits += pattern[i - 1] === 'L' ? EAN_L[d] : EAN_G[d];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) {
      const d = Number(code[i]);
      bits += EAN_L[d].split('').map((x) => (x === '1' ? '0' : '1')).join('');
    }
    bits += '101';
    return { code, check, bits, first: code[0] };
  };
  add({
    id: 'b18-qt-root-barcode', group: G, cat: 'dev', name: 'EAN-13 Barcode Builder',
    desc: 'Validate or complete an EAN-13 number, then build its 95-module pattern and SVG bars.',
    fields: [
      { k: 'digits', l: '12 or 13 digits', t: 'text', v: '590123412345' },
      { k: 'height', l: 'Bar height (px)', t: 'number', v: '70' }
    ],
    run: safe((v) => {
      let b;
      try { b = ean13(T(v.digits)); } catch (e) { return 'Barcode problem: ' + e.message; }
      const h = clamp(IV(v.height, 70), 20, 240);
      const rects = [];
      let x = 0;
      for (let i = 0; i < b.bits.length; i++) {
        if (b.bits[i] === '1') {
          const guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
          rects.push('<rect x="' + x + '" y="0" width="1" height="' + (guard ? h : Math.round(h * 0.88)) + '"/>');
        }
        x++;
      }
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 95 ' + h + '" width="285" height="' + h + '"><rect width="95" height="' + h + '" fill="#fff"/><g fill="#111">' + rects.join('') + '</g></svg>';
      return [
        'EAN-13 BARCODE',
        'Number      : ' + b.code,
        'Check digit : ' + b.check,
        'Modules     : ' + b.bits.length,
        'Pattern     : ' + b.bits,
        '',
        'SVG',
        svg
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 19. text-clean                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-text-clean', group: G, cat: 'text', name: 'Text Cleanup Bench',
    desc: 'Normalise whitespace, smart punctuation, zero-width characters and blank lines in one pass.',
    fields: [
      { k: 'text', l: 'Dirty text', t: 'textarea', rows: 8, v: '  The   quick\tbrown fox  \n\n\n\u201cJumps\u201d over \u2014 the lazy dog\u2026  \n\u200bHidden zero-width character\n  Trailing spaces here   ' },
      { k: 'level', l: 'Cleanup level', t: 'select', v: 'Normalise', opts: ['Light', 'Normalise', 'Aggressive'] },
      { k: 'quotes', l: 'Quote style', t: 'select', v: 'Straight quotes', opts: ['Keep smart quotes', 'Straight quotes'] }
    ],
    run: safe((v) => {
      const src = S(v.text);
      if (!src.length) return 'Paste text to clean.';
      let out = src.replace(/\r\n?/g, '\n');
      const zero = (out.match(/[\u200b-\u200d\u2060\ufeff]/g) || []).length;
      out = out.replace(/[\u200b-\u200d\u2060\ufeff]/g, '');
      const smartBefore = out;
      out = out.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, '...').replace(/[\u2013\u2014]/g, ' - ');
      const smartCount = smartBefore === out ? 0 : 1;
      if (v.level !== 'Light') {
        out = out.split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim()).join('\n');
        out = out.replace(/\n{3,}/g, '\n\n');
      }
      if (v.level === 'Aggressive') {
        out = out.replace(/\n{3,}/g, '\n\n');
        out = out.replace(/[ \t]*\n[ \t]*/g, '\n').trim();
      }
      if (v.quotes === 'Straight quotes') { /* already normalised above */ }
      const beforeLines = src.split(/\n/).length;
      const afterLines = out.split(/\n/).length;
      const removed = Math.max(0, src.length - out.length);
      return [
        'TEXT CLEANUP',
        'Level: ' + v.level,
        'Characters: ' + src.length + ' -> ' + out.length + ' (' + removed + ' removed)',
        'Lines: ' + beforeLines + ' -> ' + afterLines,
        'Zero-width characters removed: ' + zero,
        'Smart punctuation touched: ' + (smartCount ? 'yes' : 'no'),
        '',
        'CLEAN TEXT',
        out
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 20. text-replace                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-text-replace', group: G, cat: 'text', name: 'Find & Replace Workbench',
    desc: 'Replace literal text or a regular expression, with flags, whole-word matching and a change count.',
    fields: [
      { k: 'text', l: 'Source text', t: 'textarea', rows: 7, v: 'The report is ready. The report needs one more review. Email the report owner.' },
      { k: 'find', l: 'Find', t: 'text', v: 'report' },
      { k: 'replace', l: 'Replace with', t: 'text', v: 'summary' },
      { k: 'mode', l: 'Matching', t: 'select', v: 'Literal', opts: ['Literal', 'Regular expression'] },
      { k: 'flags', l: 'Regex flags', t: 'text', v: 'gi' },
      { k: 'whole', l: 'Whole words only', t: 'select', v: 'No', opts: ['No', 'Yes'] }
    ],
    run: safe((v) => {
      const src = S(v.text);
      const find = S(v.find);
      if (!src.length) return 'Enter source text.';
      if (!find.length) return 'Enter something to find.';
      const repl = String(v.replace == null ? '' : v.replace);
      let pattern;
      let flags = T(v.flags).replace(/[^dgimsuvy]/g, '');
      if (!flags.includes('g')) flags += 'g';
      if (v.mode === 'Regular expression') {
        pattern = find;
      } else {
        pattern = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
      if (v.whole === 'Yes') pattern = '\\b(?:' + pattern + ')\\b';
      let re;
      try { re = new RegExp(pattern, flags); } catch (e) { return 'Pattern problem: ' + e.message; }
      const matches = (src.match(re) || []).length;
      let out;
      try { out = src.replace(re, repl); } catch (e) { return 'Replacement problem: ' + e.message; }
      return ['FIND AND REPLACE', 'Mode: ' + v.mode + ' / ' + v.flags + ' / whole words: ' + v.whole, 'Matches replaced: ' + matches, 'Characters: ' + src.length + ' -> ' + out.length, '', out].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 21. text-to-speech                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-text-to-speech', group: G, cat: 'text', name: 'Speech Script Builder',
    desc: 'Turn copy into SSML with prosody, pauses and a speaking-time estimate for browser speech.',
    fields: [
      { k: 'text', l: 'Script', t: 'textarea', rows: 7, v: 'Welcome to SplitCraft Studio. Today we are shipping three small tools: a cleaner, a counter, and a very fast formatter. Ready? Let us begin.' },
      { k: 'voice', l: 'Voice character', t: 'select', v: 'Neutral', opts: ['Neutral', 'Warm', 'Bright', 'Serious'] },
      { k: 'rate', l: 'Rate (%)', t: 'number', v: '100' },
      { k: 'pitch', l: 'Pitch (%)', t: 'number', v: '100' }
    ],
    run: safe((v) => {
      const text = S(v.text);
      if (!text.trim()) return 'Enter a script.';
      const rate = clamp(NV(v.rate, 100), 50, 200);
      const pitch = clamp(NV(v.pitch, 100), 50, 200);
      const voice = S(v.voice, 'Neutral');
      const ssmlText = escHtml(text)
        .replace(/\n{2,}/g, '</p><p>')
        .replace(/\n/g, ' ')
        .replace(/([.!?])\s+/g, '$1<break time="420ms"/> ')
        .replace(/,\s+/g, ',<break time="180ms"/> ')
        .replace(/:\s+/g, ':<break time="240ms"/> ');
      const style = voice === 'Warm' ? ' rate="' + (rate * 0.94).toFixed(0) + '%" pitch="' + (pitch * 0.96).toFixed(0) + '%"' : voice === 'Bright' ? ' rate="' + (rate * 1.04).toFixed(0) + '%" pitch="' + (pitch * 1.05).toFixed(0) + '%"' : voice === 'Serious' ? ' rate="' + (rate * 0.9).toFixed(0) + '%" pitch="' + (pitch * 0.92).toFixed(0) + '%"' : ' rate="' + rate.toFixed(0) + '%" pitch="' + pitch.toFixed(0) + '%"';
      const ssml = '<speak version="1.0" xml:lang="en">\n  <p><prosody' + style + '>' + ssmlText + '</prosody></p>\n</speak>';
      const words = (text.match(/[A-Za-z0-9']+/g) || []).length;
      const seconds = Math.round((words / 165) * (100 / rate) * 60);
      const breaks = (ssml.match(/<break /g) || []).length;
      return [
        'SPEECH SCRIPT',
        'Voice: ' + voice + '   Rate: ' + rate + '%   Pitch: ' + pitch + '%',
        'Words: ' + words + '   Breaks: ' + breaks,
        'Estimated speaking time: ' + Math.floor(seconds / 60) + ' min ' + String(seconds % 60).padStart(2, '0') + ' s',
        '',
        'SSML',
        ssml
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 22. timezone                                                         */
  /* ------------------------------------------------------------------ */
  const tzParts = (date, zone) => {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });
    const p = {};
    fmt.formatToParts(date).forEach((x) => { if (x.type !== 'literal') p[x.type] = x.value; });
    return { y: Number(p.year), m: Number(p.month), d: Number(p.day), h: Number(p.hour), mi: Number(p.minute), s: Number(p.second) };
  };
  const tzOffset = (date, zone) => {
    const p = tzParts(date, zone);
    return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - date.getTime();
  };
  const wallToUtc = (wall, zone) => {
    const base = Date.UTC(wall.y, wall.m - 1, wall.d, wall.h, wall.mi, 0);
    let guess = base;
    for (let i = 0; i < 4; i++) guess = base - tzOffset(new Date(guess), zone);
    return new Date(guess);
  };
  const TZ_LIST = ['UTC', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Africa/Johannesburg', 'Australia/Sydney', 'Pacific/Auckland'];
  add({
    id: 'b18-qt-root-timezone', group: G, cat: 'dev', name: 'Time Zone Converter',
    desc: 'Convert a wall-clock time between named IANA zones, with offset and UTC cross-checks.',
    fields: [
      { k: 'when', l: 'Local date and time', t: 'text', v: '2027-01-02T09:30' },
      { k: 'from', l: 'From zone', t: 'select', v: 'Asia/Kolkata', opts: TZ_LIST },
      { k: 'to', l: 'To zone', t: 'select', v: 'America/New_York', opts: TZ_LIST }
    ],
    run: safe((v) => {
      const m = T(v.when).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
      if (!m) return 'Use a date and time in the form YYYY-MM-DDTHH:MM.';
      const wall = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]), h: Number(m[4]), mi: Number(m[5]) };
      const from = S(v.from, 'UTC');
      const to = S(v.to, 'UTC');
      try {
        const instant = wallToUtc(wall, from);
        if (!Number.isFinite(instant.getTime())) return 'That wall-clock time could not be resolved.';
        const target = tzParts(instant, to);
        const src = tzParts(instant, from);
        const offFrom = tzOffset(instant, from) / 60000;
        const offTo = tzOffset(instant, to) / 60000;
        const sign = (x) => (x >= 0 ? '+' : '-') + String(Math.floor(Math.abs(x) / 60)).padStart(2, '0') + ':' + String(Math.abs(x) % 60).padStart(2, '0');
        const wallText = (x) => String(x.y) + '-' + String(x.m).padStart(2, '0') + '-' + String(x.d).padStart(2, '0') + ' ' + String(x.h).padStart(2, '0') + ':' + String(x.mi).padStart(2, '0');
        return [
          'TIME ZONE CONVERSION',
          'Input wall time : ' + v.when + ' (' + from + ')',
          'UTC instant     : ' + instant.toISOString(),
          '',
          'SOURCE          : ' + wallText(src) + '  offset ' + sign(offFrom),
          'TARGET          : ' + String(target.y) + '-' + String(target.m).padStart(2, '0') + '-' + String(target.d).padStart(2, '0') + ' ' + String(target.h).padStart(2, '0') + ':' + String(target.mi).padStart(2, '0') + '  (' + to + ', offset ' + sign(offTo) + ')',
          '',
          'Difference      : ' + f((offTo - offFrom) / 60, 1) + ' hours from source to target',
          'UTC hour        : ' + String(instant.getUTCHours()).padStart(2, '0') + ':' + String(instant.getUTCMinutes()).padStart(2, '0')
        ].join('\n');
      } catch (e) {
        return 'Zone error: ' + e.message + '. Pick a listed IANA zone.';
      }
    })
  });

  /* ------------------------------------------------------------------ */
  /* 23. css-format                                                       */
  /* ------------------------------------------------------------------ */
  const parseCss = (src) => {
    const root = { prelude: '', decls: [], children: [] };
    const stack = [root];
    const text = String(src);
    let i = 0;
    let buf = '';
    const cur = () => stack[stack.length - 1];
    const flushDecl = () => {
      const piece = buf.trim();
      buf = '';
      if (!piece) return;
      if (piece.startsWith('@')) { cur().decls.push({ at: true, prop: piece.replace(/\s+/g, ' '), value: '' }); return; }
      let depth = 0;
      let cut = -1;
      for (let j = 0; j < piece.length; j++) {
        const c = piece[j];
        if (c === '(') depth++;
        else if (c === ')') depth = Math.max(0, depth - 1);
        else if (c === ':' && depth === 0) { cut = j; break; }
      }
      if (cut > 0) cur().decls.push({ prop: piece.slice(0, cut).trim(), value: piece.slice(cut + 1).trim().replace(/\s+/g, ' ') });
      else cur().decls.push({ prop: piece, value: '' });
    };
    while (i < text.length) {
      const ch = text[i];
      if (ch === '/' && text[i + 1] === '*') {
        const e = text.indexOf('*/', i + 2);
        const comment = text.slice(i, e < 0 ? text.length : e + 2);
        if (!buf.trim()) {
          if (stack.length > 1) cur().decls.push({ comment });
          else cur().children.push({ comment });
        } else buf += comment;
        i = e < 0 ? text.length : e + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const q = ch;
        let j = i + 1;
        let str = ch;
        while (j < text.length) {
          str += text[j];
          if (text[j] === '\\' && j + 1 < text.length) { str += text[j + 1]; j += 2; continue; }
          if (text[j] === q) { j++; break; }
          j++;
        }
        buf += str;
        i = j;
        continue;
      }
      if (ch === '{') {
        const node = { prelude: buf.trim(), decls: [], children: [] };
        cur().children.push(node);
        stack.push(node);
        buf = '';
        i++;
        continue;
      }
      if (ch === '}') {
        flushDecl();
        if (stack.length > 1) stack.pop();
        buf = '';
        i++;
        continue;
      }
      if (ch === ';') { flushDecl(); i++; continue; }
      buf += ch;
      i++;
    }
    flushDecl();
    return root;
  };
  const cssPre = (prelude) => {
    let out = String(prelude).replace(/\s+/g, ' ').trim();
    if (out.startsWith('@')) out = out.replace(/:\s*/g, ': ');
    else out = out.replace(/\s*,\s*/g, ', ').replace(/\s*([>+~])\s*/g, ' $1 ');
    return out;
  };
  const cssRender = (root, minify) => {
    if (minify) {
      const rec = (node) => {
        let out = '';
        node.decls.forEach((d) => {
          if (d.comment) return;
          out += d.at ? d.prop + ';' : d.prop + ':' + d.value + ';';
        });
        node.children.forEach((ch) => {
          if (ch.comment || !ch.prelude) return;
          out += cssPre(ch.prelude) + '{' + rec(ch) + '}';
        });
        return out;
      };
      return rec(root).replace(/;}/g, '}');
    }
    const lines = [];
    const rec = (node, ind) => {
      node.decls.forEach((d) => {
        if (d.comment) { lines.push(ind + d.comment); return; }
        lines.push(ind + (d.at ? d.prop : d.prop + ': ' + d.value) + ';');
      });
      node.children.forEach((ch) => {
        if (ch.comment) { lines.push(ind + ch.comment); return; }
        if (!ch.prelude) return;
        lines.push(ind + cssPre(ch.prelude) + ' {');
        rec(ch, ind + '  ');
        lines.push(ind + '}');
      });
    };
    rec(root, '');
    return lines.join('\n');
  };
  add({
    id: 'b18-qt-root-css-format', group: G, cat: 'dev', name: 'CSS Formatter & Minifier',
    desc: 'Pretty-print or minify CSS while preserving strings and comments, and report the size change.',
    fields: [
      { k: 'css', l: 'CSS', t: 'textarea', rows: 9, v: '/* card shell */\n.card{display:flex;gap:12px;padding:16px 20px;border:1px solid #d8dee9;border-radius:12px}.card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.08)}@media (max-width:640px){.card{flex-direction:column;padding:12px}}' },
      { k: 'mode', l: 'Output', t: 'select', v: 'Pretty print', opts: ['Pretty print', 'Minify'] }
    ],
    run: safe((v) => {
      const src = S(v.css);
      if (!src.trim()) return 'Paste some CSS.';
      const out = cssRender(parseCss(src), v.mode === 'Minify');
      const saved = src.length - out.length;
      return ['CSS FORMATTER', 'Output: ' + v.mode, 'Input characters: ' + src.length, 'Output characters: ' + out.length, 'Size change: ' + (saved >= 0 ? '-' + saved : '+' + Math.abs(saved)), '', out].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 24. json-diff                                                        */
  /* ------------------------------------------------------------------ */
  const jdVal = (x) => {
    if (x === undefined) return '<missing>';
    const s = JSON.stringify(x);
    return s && s.length > 80 ? s.slice(0, 77) + '...' : s;
  };
  const jsonDiff = (a, b, path, out, depth) => {
    if (out.length >= 80 || depth > 8) return;
    const ta = Array.isArray(a) ? 'array' : a === null ? 'null' : typeof a;
    const tb = Array.isArray(b) ? 'array' : b === null ? 'null' : typeof b;
    if (ta !== tb) { out.push('~ ' + path + '  ' + jdVal(a) + ' -> ' + jdVal(b)); return; }
    if (ta === 'object' || ta === 'array') {
      if (ta === 'array') {
        const n = Math.max(a.length, b.length);
        for (let i = 0; i < n; i++) jsonDiff(a[i], b[i], path + '[' + i + ']', out, depth + 1);
      } else {
        const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).sort();
        keys.forEach((k) => {
          if (!Object.prototype.hasOwnProperty.call(a, k)) out.push('+ ' + path + '.' + k + '  ' + jdVal(b[k]));
          else if (!Object.prototype.hasOwnProperty.call(b, k)) out.push('- ' + path + '.' + k + '  ' + jdVal(a[k]));
          else jsonDiff(a[k], b[k], path + '.' + k, out, depth + 1);
        });
      }
      return;
    }
    if (a !== b) out.push('~ ' + path + '  ' + jdVal(a) + ' -> ' + jdVal(b));
  };
  add({
    id: 'b18-qt-root-json-diff', group: G, cat: 'dev', name: 'JSON Structural Diff',
    desc: 'Compare two JSON documents by path and list added, removed and changed values.',
    fields: [
      { k: 'a', l: 'Original JSON', t: 'textarea', rows: 7, v: '{"name":"SplitCraft","version":"1.2.0","tools":12,"flags":{"beta":false,"dark":true},"tags":["dev","text"]}' },
      { k: 'b', l: 'Updated JSON', t: 'textarea', rows: 7, v: '{"name":"SplitCraft Studio","version":"1.3.0","tools":15,"flags":{"beta":true,"dark":true},"tags":["dev","web"],"owner":"B18"}' }
    ],
    run: safe((v) => {
      let a, b;
      try { a = JSON.parse(S(v.a, 'null')); } catch (e) { return 'Original JSON error: ' + e.message; }
      try { b = JSON.parse(S(v.b, 'null')); } catch (e) { return 'Updated JSON error: ' + e.message; }
      const out = [];
      jsonDiff(a, b, '$', out, 0);
      const added = out.filter((x) => x.startsWith('+ ')).length;
      const removed = out.filter((x) => x.startsWith('- ')).length;
      const changed = out.filter((x) => x.startsWith('~ ')).length;
      return ['JSON DIFF', 'Added: ' + added + '   Removed: ' + removed + '   Changed: ' + changed, 'Total differences: ' + out.length, '', out.length ? out.join('\n') : 'The documents are structurally identical.'].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 25. xml-format                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-xml-format', group: G, cat: 'dev', name: 'XML Beautifier & Checker',
    desc: 'Indent XML, keep declarations and CDATA intact, and count opening and closing tags.',
    fields: [
      { k: 'xml', l: 'XML', t: 'textarea', rows: 8, v: '<?xml version="1.0" encoding="UTF-8"?><catalog><book id="b1"><title>Small Tools</title><author>N. Root</author><price currency="INR">499</price></book><book id="b2"><title>Browser Notes</title><author>A. Byte</author></book></catalog>' },
      { k: 'pad', l: 'Indent spaces', t: 'number', v: '2' }
    ],
    run: safe((v) => {
      const src = S(v.xml);
      if (!src.trim()) return 'Paste XML.';
      const pad = ' '.repeat(clamp(IV(v.pad, 2), 1, 8));
      const tokens = src.match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/?[^>]+>|[^<]+/g) || [];
      let depth = 0;
      const lines = [];
      let opens = 0, closes = 0, self = 0;
      for (let ti = 0; ti < tokens.length; ti++) {
        const t = tokens[ti].trim();
        if (!t) continue;
        if (/^<\?/.test(t) || /^<!/.test(t)) { lines.push(pad.repeat(depth) + t); continue; }
        if (/^<\//.test(t)) {
          closes++;
          depth = Math.max(0, depth - 1);
          lines.push(pad.repeat(depth) + t);
          continue;
        }
        if (/^</.test(t)) {
          if (/\/>$/.test(t)) { self++; lines.push(pad.repeat(depth) + t); continue; }
          const tag = t.match(/^<([A-Za-z_][\w:.-]*)\b[^>]*>$/);
          const next = ti + 1 < tokens.length ? tokens[ti + 1].trim() : '';
          const next2 = ti + 2 < tokens.length ? tokens[ti + 2].trim() : '';
          if (tag && next && !next.startsWith('<') && next2 === '</' + tag[1] + '>') {
            opens++;
            closes++;
            lines.push(pad.repeat(depth) + t + next + next2);
            ti += 2;
            continue;
          }
          opens++;
          lines.push(pad.repeat(depth) + t);
          depth++;
          continue;
        }
        lines.push(pad.repeat(depth) + t);
      }
      const balance = opens - closes;
      return ['XML FORMATTER', 'Elements opened: ' + opens + '   Closed: ' + closes + '   Self-closing: ' + self, 'Balance: ' + balance + (balance === 0 ? ' (well paired)' : ' (check nesting)'), 'Maximum depth reached: ' + Math.max.apply(null, [0].concat(lines.map((l) => Math.floor((l.match(/^ +/) || [''])[0].length / pad.length)))), '', lines.join('\n')].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 26. chart                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-chart', group: G, cat: 'dev', name: 'CSV to SVG Chart',
    desc: 'Build a clean bar or line chart from label,value pairs and return the SVG markup.',
    fields: [
      { k: 'data', l: 'CSV rows (label,value)', t: 'textarea', rows: 7, v: 'Mon,12\nTue,18\nWed,9\nThu,24\nFri,31\nSat,22\nSun,14' },
      { k: 'type', l: 'Chart type', t: 'select', v: 'Bar', opts: ['Bar', 'Line'] },
      { k: 'title', l: 'Chart title', t: 'text', v: 'Weekly tool runs' },
      { k: 'width', l: 'Width (px)', t: 'number', v: '560' },
      { k: 'height', l: 'Height (px)', t: 'number', v: '320' }
    ],
    run: safe((v) => {
      const rows = NONEMPTY(v.data).map((line) => {
        const bits = line.split(',');
        const label = (bits[0] || '').trim() || 'Item';
        return { label, value: NV(bits[1], 0) };
      });
      if (!rows.length) return 'Add rows such as Mon,12.';
      const w = clamp(IV(v.width, 560), 280, 1200);
      const h = clamp(IV(v.height, 320), 200, 800);
      const left = 48, right = 18, top = 46, bottom = 42;
      const iw = w - left - right;
      const ih = h - top - bottom;
      const max = Math.max.apply(null, rows.map((r) => r.value).concat([0]));
      const min = Math.min.apply(null, rows.map((r) => r.value).concat([0]));
      const span = max - min || 1;
      const band = iw / rows.length;
      const x = (i) => left + band * (i + 0.5);
      const y = (val) => top + ih - ((val - min) / span) * ih;
      const title = escHtml(S(v.title, 'Chart'));
      const parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">', '<rect width="' + w + '" height="' + h + '" fill="#ffffff"/>', '<text x="' + left + '" y="26" font-family="Inter, sans-serif" font-size="16" font-weight="600" fill="#111827">' + title + '</text>'];
      for (let g = 0; g <= 4; g++) {
        const val = min + (span * g) / 4;
        const gy = y(val);
        parts.push('<line x1="' + left + '" y1="' + gy.toFixed(1) + '" x2="' + (w - right) + '" y2="' + gy.toFixed(1) + '" stroke="#e5e7eb"/>');
        parts.push('<text x="' + (left - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-family="Inter, sans-serif" font-size="10" fill="#6b7280">' + escHtml(f(val, 1)) + '</text>');
      }
      if (v.type === 'Line') {
        const pts = rows.map((r, i) => x(i).toFixed(1) + ',' + y(r.value).toFixed(1)).join(' ');
        parts.push('<polyline points="' + pts + '" fill="none" stroke="#4f46e5" stroke-width="3" stroke-linejoin="round"/>');
        rows.forEach((r, i) => {
          parts.push('<circle cx="' + x(i).toFixed(1) + '" cy="' + y(r.value).toFixed(1) + '" r="4" fill="#4f46e5"/>');
        });
      } else {
        const bw = Math.max(6, Math.min(54, band * 0.62));
        rows.forEach((r, i) => {
          const cx = x(i);
          const yy = y(r.value);
          const base = y(Math.max(0, min));
          const topY = Math.min(yy, base);
          const hh = Math.max(1, Math.abs(base - yy));
          parts.push('<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + topY.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="3" fill="#4f46e5"/>');
        });
      }
      rows.forEach((r, i) => {
        parts.push('<text x="' + x(i).toFixed(1) + '" y="' + (h - 16) + '" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="#374151">' + escHtml(r.label.slice(0, 12)) + '</text>');
      });
      parts.push('</svg>');
      const total = rows.reduce((s, r) => s + r.value, 0);
      return ['SVG CHART', 'Type: ' + v.type + '   Points: ' + rows.length, 'Range: ' + f(min, 2) + ' to ' + f(max, 2) + '   Total: ' + f(total, 2) + '   Mean: ' + f(total / rows.length, 2), 'Canvas: ' + w + ' x ' + h, '', parts.join('\n')].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 27. pinyin                                                           */
  /* ------------------------------------------------------------------ */
  const toneNum = (s) => {
    const map = { 'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4], 'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4], 'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4], 'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4], 'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4], 'ǖ': ['v', 1], 'ǘ': ['v', 2], 'ǚ': ['v', 3], 'ǜ': ['v', 4], 'ü': ['v', 0] };
    let tone = 0;
    let out = '';
    for (const ch of String(s)) {
      if (map[ch]) { out += map[ch][0]; if (map[ch][1]) tone = map[ch][1]; }
      else out += ch;
    }
    return { plain: out, tone };
  };
  add({
    id: 'b18-qt-root-pinyin', group: G, cat: 'text', name: 'Pinyin Syllable Guide',
    desc: 'Convert common Chinese characters to tone-marked pinyin, with tone-number and coverage views.',
    fields: [
      { k: 'text', l: 'Chinese text', t: 'textarea', rows: 5, v: '\u4f60\u597d\uff0c\u4e16\u754c\uff01\u6211\u4eec\u4eca\u5929\u5b66\u4e60\u65b0\u7684\u5de5\u5177\u3002' },
      { k: 'style', l: 'Output style', t: 'select', v: 'Tone marks', opts: ['Tone marks', 'Tone numbers', 'Plain syllables'] }
    ],
    run: safe((v) => {
      const src = S(v.text);
      if (!src.length) return 'Enter Chinese text.';
      const chars = Array.from(src);
      let known = 0;
      let chinese = 0;
      const tokens = chars.map((ch) => {
        if (!/[\u4e00-\u9fff]/.test(ch)) return ch;
        chinese++;
        if (Pinyin[ch]) { known++; return Pinyin[ch]; }
        return '\u25a1';
      });
      const styled = tokens.map((tok) => {
        if (!/^[a-zü\u00e0-\u01ff\u0100-\u01ff]+$/i.test(tok)) return tok;
        const t = toneNum(tok);
        if (v.style === 'Tone numbers') return t.plain + (t.tone ? t.tone : '');
        if (v.style === 'Plain syllables') return t.plain;
        return tok;
      });
      return [
        'PINYIN GUIDE',
        'Chinese characters: ' + chinese + '   Recognised: ' + known + '   Coverage: ' + pc(known, chinese || 1) + '%',
        'Unknown characters appear as a square.',
        '',
        'SYLLABLES',
        tokens.join(' ').replace(/\s+([，。！？；：、])/g, '$1').replace(/([，。！？；：、])(?=\S)/g, '$1 '),
        '',
        'OUTPUT (' + v.style + ')',
        styled.join(' ').replace(/\s+([，。！？；：、])/g, '$1').replace(/([，。！？；：、])(?=\S)/g, '$1 ')
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 28. zh-convert                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-zh-convert', group: G, cat: 'text', name: 'Simplified / Traditional Converter',
    desc: 'Swap common Simplified and Traditional Chinese characters and report changed coverage.',
    fields: [
      { k: 'text', l: 'Chinese text', t: 'textarea', rows: 5, v: '\u6211\u4eec\u9700\u8981\u5b66\u4e60\u65b0\u7684\u8f6f\u4ef6\u5de5\u5177\uff0c\u8fd9\u4e2a\u9879\u76ee\u4f1a\u5f88\u5feb\u5b8c\u6210\u3002' },
      { k: 'dir', l: 'Direction', t: 'select', v: 'Simplified to Traditional', opts: ['Simplified to Traditional', 'Traditional to Simplified'] }
    ],
    run: safe((v) => {
      const src = S(v.text);
      if (!src.length) return 'Enter Chinese text.';
      const table = v.dir === 'Traditional to Simplified' ? ZH_T2S : ZH_S2T;
      let changed = 0;
      let chinese = 0;
      const out = Array.from(src).map((ch) => {
        if (/[\u4e00-\u9fff]/.test(ch)) chinese++;
        if (table[ch]) { changed++; return table[ch]; }
        return ch;
      }).join('');
      return [
        'CHINESE SCRIPT CONVERTER',
        'Direction: ' + v.dir,
        'Characters: ' + Array.from(src).length + '   Chinese: ' + chinese,
        'Changed: ' + changed + ' (' + pc(changed, chinese || 1) + '% of Chinese characters)',
        'Table entries loaded: ' + Object.keys(table).length,
        '',
        'RESULT',
        out
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 29. encrypt                                                          */
  /* ------------------------------------------------------------------ */
  const bytesToB64 = (u8) => {
    let out = '';
    for (let i = 0; i < u8.length; i += 3) {
      const a = u8[i], b = i + 1 < u8.length ? u8[i + 1] : 0, c = i + 2 < u8.length ? u8[i + 2] : 0;
      out += B64C[a >> 2] + B64C[((a & 3) << 4) | (b >> 4)] + (i + 1 < u8.length ? B64C[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < u8.length ? B64C[c & 63] : '=');
    }
    return out;
  };
  const b64ToBytes = (s) => {
    const t = String(s).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(t)) throw new Error('payload is not valid Base64');
    const clean = t.replace(/=+$/, '');
    const out = [];
    for (let i = 0; i < clean.length; i += 4) {
      const a = B64C.indexOf(clean[i]), b = B64C.indexOf(clean[i + 1]);
      const c = i + 2 < clean.length ? B64C.indexOf(clean[i + 2]) : 0;
      const d = i + 3 < clean.length ? B64C.indexOf(clean[i + 3]) : 0;
      if (a < 0 || b < 0 || c < 0 || d < 0) throw new Error('payload has an unexpected character');
      out.push((a << 2) | (b >> 4));
      if (i + 2 < clean.length) out.push(((b & 15) << 4) | (c >> 2));
      if (i + 3 < clean.length) out.push(((c & 3) << 6) | d);
    }
    return new Uint8Array(out);
  };
  add({
    id: 'b18-qt-root-encrypt', group: G, cat: 'dev', name: 'AES-GCM Text Vault',
    desc: 'Encrypt or decrypt text with AES-256-GCM and a PBKDF2-derived passphrase key.',
    fields: [
      { k: 'mode', l: 'Operation', t: 'select', v: 'Encrypt', opts: ['Encrypt', 'Decrypt'] },
      { k: 'text', l: 'Plain text or Base64 payload', t: 'textarea', rows: 6, v: 'The launch code is ORBIT-42. Keep it between us.' },
      { k: 'pass', l: 'Passphrase', t: 'text', v: 'correct horse battery staple' },
      { k: 'iter', l: 'PBKDF2 iterations', t: 'number', v: '60000' }
    ],
    run: safe(async (v) => {
      const text = S(v.text);
      const pass = S(v.pass);
      if (!text.length) return 'Enter text or a payload.';
      if (!pass.length) return 'Enter a passphrase.';
      const iterations = clamp(IV(v.iter, 60000), 1000, 400000);
      const c = globalThis.crypto;
      if (!c || !c.subtle) return 'Web Crypto is not available in this browser context.';
      const importKey = await c.subtle.importKey('raw', enc(pass), 'PBKDF2', false, ['deriveKey']);
      if (v.mode === 'Decrypt') {
        let all;
        try { all = b64ToBytes(text); } catch (e) { return 'Payload problem: ' + e.message; }
        if (all.length < 30) return 'Payload is too short to contain salt, IV and ciphertext.';
        const salt = all.slice(0, 16), iv = all.slice(16, 28), body = all.slice(28);
        const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, importKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        try {
          const plain = await c.subtle.decrypt({ name: 'AES-GCM', iv }, key, body);
          return ['AES-GCM DECRYPT', 'Iterations: ' + iterations, 'Ciphertext bytes: ' + body.length, '', 'PLAIN TEXT', dec(plain)].join('\n');
        } catch (e) {
          return 'Decryption failed. The passphrase, iteration count or payload is wrong.';
        }
      }
      const salt = c.getRandomValues(new Uint8Array(16));
      const iv = c.getRandomValues(new Uint8Array(12));
      const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, importKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const cipher = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc(text));
      const all = new Uint8Array(salt.length + iv.length + cipher.byteLength);
      all.set(salt, 0); all.set(iv, 16); all.set(new Uint8Array(cipher), 28);
      return ['AES-GCM ENCRYPT', 'Algorithm: AES-256-GCM / PBKDF2-SHA-256', 'Iterations: ' + iterations, 'Salt: 16 bytes   IV: 12 bytes   Ciphertext: ' + cipher.byteLength + ' bytes', 'Plain bytes: ' + enc(text).length, '', 'BASE64 PAYLOAD', bytesToB64(all)].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 30. morse                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-morse', group: G, cat: 'text', name: 'Morse Code Translator',
    desc: 'Translate text to Morse or decode dots and dashes, with signal timing at a chosen speed.',
    fields: [
      { k: 'mode', l: 'Direction', t: 'select', v: 'Encode', opts: ['Encode', 'Decode'] },
      { k: 'text', l: 'Text or Morse', t: 'textarea', rows: 5, v: 'SOS splitcraft 2027' },
      { k: 'wpm', l: 'Speed (words per minute)', t: 'number', v: '20' }
    ],
    run: safe((v) => {
      const input = S(v.text);
      if (!input.trim()) return 'Enter text or Morse code.';
      const wpm = clamp(NV(v.wpm, 20), 5, 60);
      if (v.mode === 'Decode') {
        const cleaned = input.replace(/\s*\/\s*/g, ' / ').trim();
        let bad = 0;
        const words = cleaned.split(/\s+/).map((w) => {
          if (w === '/') return ' ';
          return w.split('').map((c) => {
            if (c === '.' || c === '-') return c;
            if (c === '|' || c === '/') return ' ';
            bad++;
            return '';
          }).join('');
        }).join(' ');
        const decoded = words.split(/\s+/).map((code) => {
          if (!code) return '';
          if (MORSE_REV[code]) return MORSE_REV[code];
          bad++;
          return '?';
        }).join('').replace(/\s+/g, ' ').trim();
        return ['MORSE DECODE', 'Symbols read: ' + input.replace(/\s/g, '').length, 'Unknown codes: ' + bad, '', 'TEXT', decoded || '(nothing decoded)'].join('\n');
      }
      const unknown = [];
      const encoded = input.toUpperCase().split(/\s+/).map((word) => word.split('').map((ch) => {
        if (MORSE[ch]) return MORSE[ch];
        if (ch === '\n') return '/';
        unknown.push(ch);
        return '?';
      }).join(' ')).join(' / ');
      let units = 0;
      encoded.split('').forEach((ch, i, arr) => {
        if (ch === '.') units += 1;
        else if (ch === '-') units += 3;
        else if (ch === ' ') {
          if (arr[i + 1] === '/') units += 3;
          else if (arr[i - 1] !== '/') units += 3;
        }
        else if (ch === '/') units += 7;
      });
      const unitMs = 1200 / wpm;
      return ['MORSE ENCODE', 'Speed: ' + f(wpm, 0) + ' wpm (unit ' + f(unitMs, 0) + ' ms)', 'Unsupported characters: ' + (unknown.length ? Array.from(new Set(unknown)).join(', ') : 'none'), 'Estimated duration: ' + f((units * unitMs) / 1000, 1) + ' s', '', 'MORSE', encoded].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 31. notepad                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-notepad', group: G, cat: 'text', name: 'Notepad Session Snapshot',
    desc: 'Turn a rough note into a timestamped snapshot with numbered lines, tags and TODO extraction.',
    fields: [
      { k: 'title', l: 'Note title', t: 'text', v: 'Release checklist' },
      { k: 'note', l: 'Raw note', t: 'textarea', rows: 8, v: 'check the export button\nTODO: add empty state copy\n#release #b18\nship before lunch\nTODO: verify the copy button\nconfirm keyboard focus' },
      { k: 'numbers', l: 'Number the lines', t: 'select', v: 'Yes', opts: ['Yes', 'No'] }
    ],
    run: safe((v) => {
      const note = S(v.note);
      if (!note.trim()) return 'Write a note first.';
      const lines = NONEMPTY(note);
      const todos = [];
      const tags = [];
      lines.forEach((line) => {
        const m = line.match(/^\s*(?:todo|task|next)[:\s-]+(.+)$/i);
        if (m) todos.push(m[1].trim());
        const t = line.match(/#[\w-]+/g);
        if (t) t.forEach((x) => { if (!tags.includes(x)) tags.push(x); });
      });
      const id = fnv(note + S(v.title)).toString(36).toUpperCase().padStart(7, '0').slice(-7);
      const stamp = localISO(new Date()).replace('T', ' ');
      const body = lines.map((line, i) => (v.numbers === 'Yes' ? padL(i + 1, 2) + '. ' : '') + line).join('\n');
      const out = [
        '# ' + S(v.title, 'Untitled note'),
        '',
        'Snapshot: ' + stamp,
        'Reference: N-' + id,
        '',
        body
      ];
      if (todos.length) out.push('', 'OPEN ITEMS', ...todos.map((t, i) => '  [ ] ' + (i + 1) + '. ' + t));
      if (tags.length) out.push('', 'TAGS', '  ' + tags.join('  '));
      out.push('', 'STATS', '  Lines: ' + lines.length + '   Words: ' + (note.match(/\S+/g) || []).length + '   Characters: ' + note.length);
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 32. typing-test                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-typing-test', group: G, cat: 'text', name: 'Typing Test Scorer',
    desc: 'Compare typed text with a target passage and score speed, accuracy and error positions.',
    fields: [
      { k: 'target', l: 'Target passage', t: 'textarea', rows: 5, v: 'Small tools reward clear thinking. Type the sentence exactly, keep a steady rhythm, and let accuracy lead speed.' },
      { k: 'typed', l: 'Your typed text', t: 'textarea', rows: 5, v: 'Small tools reward clear thinking. Type the sentence exactly, keep a steady rhythm, and let accuracy lead speed.' },
      { k: 'seconds', l: 'Elapsed seconds', t: 'number', v: '38' }
    ],
    run: safe((v) => {
      const target = S(v.target);
      const typed = S(v.typed);
      const sec = Math.max(1, NV(v.seconds, 1));
      if (!target.length) return 'Add a target passage.';
      let correct = 0;
      const errors = [];
      const n = Math.max(target.length, typed.length);
      for (let i = 0; i < n; i++) {
        if (target[i] === typed[i]) correct++;
        else if (errors.length < 20) errors.push({ i, want: target[i] === undefined ? 'end' : target[i], got: typed[i] === undefined ? 'missing' : typed[i] });
      }
      const accuracy = target.length ? (correct / target.length) * 100 : 0;
      const words = typed.trim() ? typed.trim().split(/\s+/).length : 0;
      const wpm = (correct / 5) / (sec / 60);
      const cpm = correct / (sec / 60);
      const shown = errors.slice(0, 8).map((e) => '  position ' + padL(e.i + 1, 3) + ': expected ' + JSON.stringify(e.want) + ', got ' + JSON.stringify(e.got));
      return [
        'TYPING TEST RESULT',
        '  Elapsed       : ' + f(sec, 1) + ' s',
        '  Target chars  : ' + target.length,
        '  Typed chars   : ' + typed.length,
        '  Correct chars : ' + correct,
        '  Accuracy      : ' + f(accuracy, 1) + '%',
        '  Speed         : ' + f(wpm, 1) + ' wpm (' + f(cpm, 0) + ' correct chars/min)',
        '  Typed words   : ' + words,
        '',
        errors.length ? 'FIRST MISMATCHES\n' + shown.join('\n') : 'FIRST MISMATCHES\n  None. Clean run.',
        '',
        'VERDICT: ' + (accuracy >= 98 && wpm >= 50 ? 'Fast and accurate.' : accuracy >= 95 ? 'Accurate, with room to build speed.' : 'Slow down and fix the mismatch pattern first.')
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 33. wheel                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-wheel', group: G, cat: 'text', name: 'Seeded Decision Wheel',
    desc: 'Pick from weighted options with a repeatable seed, and show the odds for every slice.',
    fields: [
      { k: 'options', l: 'Options (one per line, optional "| weight")', t: 'textarea', rows: 7, v: 'Ship the smaller fix | 3\nRun one more test pass | 2\nAsk the editor | 1\nDefer to next week | 1' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'b18-demo' },
      { k: 'spins', l: 'Spins to simulate', t: 'number', v: '1' }
    ],
    run: safe((v) => {
      const rows = NONEMPTY(v.options).map((line) => {
        const bits = line.split('|');
        const weight = Math.max(0, NV(bits[1], 1));
        return { name: bits[0].trim(), weight };
      }).filter((x) => x.name.length);
      if (!rows.length) return 'Add at least one option.';
      const total = rows.reduce((s, r) => s + r.weight, 0);
      if (total <= 0) rows.forEach((r) => { r.weight = 1; });
      const sum = rows.reduce((s, r) => s + r.weight, 0);
      const random = rng(fnv(S(v.seed, 'wheel')));
      const spins = clamp(IV(v.spins, 1), 1, 20);
      const picks = [];
      for (let s = 0; s < spins; s++) {
        let ticket = random() * sum;
        let chosen = rows[rows.length - 1].name;
        for (const r of rows) {
          ticket -= r.weight;
          if (ticket <= 0) { chosen = r.name; break; }
        }
        picks.push(chosen);
      }
      const out = [
        'DECISION WHEEL',
        'Seed: ' + S(v.seed, 'wheel') + '   Slices: ' + rows.length + '   Spins: ' + spins,
        '',
        'ODDS',
        ...rows.map((r) => '  ' + padR(r.name.slice(0, 28), 28) + padL(pc(r.weight, sum), 6) + '%  weight ' + f(r.weight, 0)),
        '',
        'RESULT',
        ...picks.map((p, i) => '  spin ' + (i + 1) + ': ' + p)
      ];
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 34. html-preview                                                     */
  /* ------------------------------------------------------------------ */
  const sanitizeHtml = (src) => {
    let s = String(src);
    let blocked = 0;
    s = s.replace(/<script\b[\s\S]*?<\/script\s*>/gi, () => { blocked++; return ''; });
    s = s.replace(/<style\b[\s\S]*?<\/style\s*>/gi, () => { blocked++; return ''; });
    s = s.replace(/<(iframe|object|embed|form|input|button|textarea|select)\b[\s\S]*?<\/\1\s*>/gi, () => { blocked++; return ''; });
    s = s.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select)\b[^>]*\/?>/gi, () => { blocked++; return ''; });
    s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, () => { blocked++; return ''; });
    s = s.replace(/\s(style|srcdoc)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, () => { blocked++; return ''; });
    s = s.replace(/\s(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, () => { blocked++; return ''; });
    return { html: s, blocked };
  };
  add({
    id: 'b18-qt-root-html-preview', group: G, cat: 'dev', name: 'Safe HTML Preview Sanitizer',
    desc: 'Strip scripts, event handlers and dangerous URLs, then return a preview-ready fragment.',
    fields: [
      { k: 'html', l: 'HTML fragment', t: 'textarea', rows: 8, v: '<h2>Release card</h2>\n<p onclick="steal()">A <strong>small</strong> change with a <a href="javascript:alert(1)">bad link</a>.</p>\n<script>alert("xss")</script>\n<ul><li>Faster</li><li>Clearer</li></ul>' },
      { k: 'wrap', l: 'Output wrapper', t: 'select', v: 'Preview div', opts: ['Preview div', 'Fragment only'] }
    ],
    run: safe((v) => {
      const src = S(v.html);
      if (!src.trim()) return 'Paste an HTML fragment.';
      const clean = sanitizeHtml(src);
      const tags = (clean.html.match(/<[a-z][a-z0-9]*/gi) || []).length;
      const attrs = (clean.html.match(/\s[a-z-]+\s*=/gi) || []).length;
      const wrapped = v.wrap === 'Fragment only' ? clean.html : '<div class="preview">\n' + clean.html + '\n</div>';
      return ['HTML PREVIEW', 'Blocked items: ' + clean.blocked, 'Tags kept: ' + tags + '   Attributes kept: ' + attrs, 'Output characters: ' + wrapped.length, '', 'SAFE OUTPUT', wrapped].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 35. jwt-generate                                                     */
  /* ------------------------------------------------------------------ */
  const b64url = (bytes) => bytesToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  add({
    id: 'b18-qt-root-jwt-generate', group: G, cat: 'dev', name: 'HS256 JWT Builder',
    desc: 'Create a signed JSON Web Token with issued-at and expiry claims using Web Crypto.',
    fields: [
      { k: 'payload', l: 'Payload JSON', t: 'textarea', rows: 6, v: '{"sub":"user_5018","name":"Phone User","role":"editor","scope":["tools:read","tools:write"]}' },
      { k: 'secret', l: 'Signing secret', t: 'text', v: 'splitcraft-demo-secret' },
      { k: 'minutes', l: 'Expires in (minutes, 0 = no exp)', t: 'number', v: '60' },
      { k: 'kid', l: 'Key ID (optional)', t: 'text', v: 'b18-key-1' }
    ],
    run: safe(async (v) => {
      const secret = S(v.secret);
      if (!secret) return 'Enter a signing secret.';
      let payload;
      try { payload = JSON.parse(S(v.payload, '{}')); } catch (e) { return 'Payload JSON error: ' + e.message; }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 'Payload must be a JSON object.';
      const now = Math.floor(Date.now() / 1000);
      const outPayload = Object.assign({}, payload);
      if (outPayload.iat === undefined) outPayload.iat = now;
      const minutes = Math.max(0, NV(v.minutes, 0));
      if (minutes > 0 && outPayload.exp === undefined) outPayload.exp = now + Math.round(minutes * 60);
      const header = { alg: 'HS256', typ: 'JWT' };
      if (T(v.kid)) header.kid = T(v.kid);
      const h = b64url(enc(JSON.stringify(header)));
      const p = b64url(enc(JSON.stringify(outPayload)));
      const c = globalThis.crypto;
      if (!c || !c.subtle) return 'Web Crypto is not available in this browser context.';
      const key = await c.subtle.importKey('raw', enc(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sig = await c.subtle.sign('HMAC', key, enc(h + '.' + p));
      const token = h + '.' + p + '.' + b64url(new Uint8Array(sig));
      return [
        'JWT BUILT',
        'Algorithm: HS256   Segments: 3',
        'Issued at: ' + outPayload.iat + (outPayload.exp ? '   Expires: ' + outPayload.exp + ' (' + f(minutes, 0) + ' min)' : '   No expiry'),
        '',
        'TOKEN',
        token,
        '',
        'HEADER',
        JSON.stringify(header, null, 2),
        '',
        'PAYLOAD',
        JSON.stringify(outPayload, null, 2),
        '',
        'SIGNATURE BYTES: ' + sig.byteLength + '   TOKEN LENGTH: ' + token.length
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 36. keycode                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-keycode', group: G, cat: 'dev', name: 'Keyboard Event Decoder',
    desc: 'Look up key, code, legacy keyCode and modifier flags for a named key.',
    fields: [
      { k: 'key', l: 'Key name or character', t: 'text', v: 'Enter' },
      { k: 'ctrl', l: 'Control', t: 'select', v: 'No', opts: ['No', 'Yes'] },
      { k: 'alt', l: 'Alt', t: 'select', v: 'No', opts: ['No', 'Yes'] },
      { k: 'shift', l: 'Shift', t: 'select', v: 'No', opts: ['No', 'Yes'] },
      { k: 'meta', l: 'Meta', t: 'select', v: 'No', opts: ['No', 'Yes'] }
    ],
    run: safe((v) => {
      const key = S(v.key);
      if (!key.length) return 'Enter a key name such as Enter, ArrowLeft or K.';
      const known = KEYMAP[key] || KEYMAP[cap(key)] || KEYMAP[key.toLowerCase()];
      let code, keyCode, location;
      let eventKey = key;
      if (known) {
        code = known.code; keyCode = known.keyCode; location = known.location;
      } else if (key.length === 1) {
        const ch = key;
        eventKey = ch;
        if (/[a-zA-Z]/.test(ch)) { code = 'Key' + ch.toUpperCase(); keyCode = ch.toUpperCase().charCodeAt(0); }
        else if (/[0-9]/.test(ch)) { code = 'Digit' + ch; keyCode = ch.charCodeAt(0); }
        else { code = 'Unidentified'; keyCode = ch.charCodeAt(0); }
        location = 0;
      } else {
        code = 'Unidentified'; keyCode = 0; location = 0;
      }
      const mods = { ctrlKey: v.ctrl === 'Yes', altKey: v.alt === 'Yes', shiftKey: v.shift === 'Yes', metaKey: v.meta === 'Yes' };
      const lines = [
        'KEYBOARD EVENT DECODER',
        '  key      : ' + JSON.stringify(eventKey),
        '  code     : ' + code,
        '  keyCode  : ' + keyCode,
        '  which    : ' + keyCode,
        '  location : ' + location + (location === 0 ? ' (standard)' : location === 1 ? ' (left)' : location === 2 ? ' (right)' : ' (numpad)'),
        '  ctrlKey  : ' + mods.ctrlKey,
        '  altKey   : ' + mods.altKey,
        '  shiftKey : ' + mods.shiftKey,
        '  metaKey  : ' + mods.metaKey,
        '  repeat   : false',
        '',
        'LISTENER SNIPPET',
        "document.addEventListener('keydown', (e) => {",
        "  if (e.code === '" + code + "' && e.ctrlKey === " + mods.ctrlKey + " && e.altKey === " + mods.altKey + ") {",
        '    // handle the shortcut here',
        '  }',
        '});'
      ];
      if (known) lines.push('', 'TIP: Prefer event.code for physical-position shortcuts and event.key for printable characters.');
      else lines.push('', 'TIP: This name is not in the built-in table; the key is treated as a printable character.');
      return lines.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 37. websocket-test                                                   */
  /* ------------------------------------------------------------------ */
  const sha1 = (bytes) => {
    const ml = bytes.length * 8;
    const withOne = new Uint8Array((((bytes.length + 8) >> 6) + 1) * 64);
    withOne.set(bytes);
    withOne[bytes.length] = 0x80;
    const dv = new DataView(withOne.buffer);
    dv.setUint32(withOne.length - 4, ml >>> 0);
    dv.setUint32(withOne.length - 8, Math.floor(ml / 4294967296));
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const rol = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
    for (let off = 0; off < withOne.length; off += 64) {
      const w = new Array(80);
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        let fv, k;
        if (i < 20) { fv = (b & c) | (~b & d); k = 0x5a827999; }
        else if (i < 40) { fv = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (i < 60) { fv = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { fv = b ^ c ^ d; k = 0xca62c1d6; }
        const tmp = (rol(a, 5) + fv + e + k + w[i]) >>> 0;
        e = d; d = c; c = rol(b, 30); b = a; a = tmp;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20);
    const odv = new DataView(out.buffer);
    [h0, h1, h2, h3, h4].forEach((val, i) => odv.setUint32(i * 4, val));
    return out;
  };
  add({
    id: 'b18-qt-root-websocket-test', group: G, cat: 'dev', name: 'WebSocket Handshake Builder',
    desc: 'Break down a WebSocket URL and build the HTTP upgrade request with a valid Sec-WebSocket-Accept.',
    fields: [
      { k: 'url', l: 'WebSocket URL', t: 'text', v: 'wss://echo.websocket.org/socket?room=b18' },
      { k: 'origin', l: 'Origin', t: 'text', v: 'https://splitcraft.studio' },
      { k: 'protocol', l: 'Subprotocol (optional)', t: 'text', v: 'json' }
    ],
    run: safe((v) => {
      let u;
      try { u = new URL(S(v.url)); } catch (e) { return 'URL error: ' + e.message; }
      if (u.protocol !== 'ws:' && u.protocol !== 'wss:') return 'Use a ws:// or wss:// URL.';
      const secure = u.protocol === 'wss:';
      const port = u.port || (secure ? '443' : '80');
      const random = globalThis.crypto && globalThis.crypto.getRandomValues ? globalThis.crypto.getRandomValues(new Uint8Array(16)) : new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      const key = bytesToB64(random);
      const accept = bytesToB64(sha1(enc(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')));
      const origin = S(v.origin, secure ? 'https://' + u.hostname : 'http://' + u.hostname);
      const protocol = T(v.protocol);
      const lines = [
        'GET ' + (u.pathname || '/') + (u.search || '') + ' HTTP/1.1',
        'Host: ' + u.hostname + ':' + port,
        'Upgrade: websocket',
        'Connection: Upgrade',
        'Sec-WebSocket-Key: ' + key,
        'Sec-WebSocket-Version: 13',
        'Origin: ' + origin
      ];
      if (protocol) lines.push('Sec-WebSocket-Protocol: ' + protocol);
      lines.push('', '');
      return [
        'WEBSOCKET HANDSHAKE',
        'Scheme: ' + u.protocol + '   Host: ' + u.hostname + '   Port: ' + port,
        'Path: ' + (u.pathname || '/') + (u.search || ''),
        'Secure transport: ' + (secure ? 'yes (TLS)' : 'no'),
        '',
        'EXPECTED ACCEPT',
        '  Sec-WebSocket-Accept: ' + accept,
        '',
        'REQUEST',
        lines.join('\n'),
        'NOTE: Browser WebSocket cannot set Origin or custom headers; this is a diagnostic preview.'
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 38. emoji                                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-emoji', group: G, cat: 'text', name: 'Emoji Finder',
    desc: 'Search a curated emoji set by name or keyword and inspect code points and UTF-8 bytes.',
    fields: [
      { k: 'query', l: 'Search word or emoji', t: 'text', v: 'smile' },
      { k: 'limit', l: 'Results', t: 'number', v: '8' }
    ],
    run: safe((v) => {
      const q = T(v.query).toLowerCase();
      const limit = clamp(IV(v.limit, 8), 1, 40);
      const hits = EMOJI.filter((e) => !q || e[1].toLowerCase().includes(q) || e[2].toLowerCase().includes(q) || e[0] === q).slice(0, limit);
      const out = ['EMOJI FINDER', 'Query: ' + (q || '(all)') + '   Matches shown: ' + hits.length + ' of ' + EMOJI.length, ''];
      if (!hits.length) out.push('No emoji matched. Try a broader word such as heart, work, food or weather.');
      hits.forEach((e) => {
        const cps = Array.from(e[0]).map((ch) => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
        const utf8 = Array.from(enc(e[0])).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
        out.push('  ' + padR(e[0], 4) + ' ' + padR(e[1], 30) + ' ' + cps + '   UTF-8 ' + utf8);
      });
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 39. js-format                                                        */
  /* ------------------------------------------------------------------ */
  const jsLex = (src) => {
    const t = String(src);
    const out = [];
    let i = 0;
    const regStart = () => {
      for (let k = out.length - 1; k >= 0; k--) {
        if (out[k].type === 'space') continue;
        return ['{', '(', '[', '=', ':', ',', ';', '!', '&', '|', '?', '+', '-', '*', '/', '%', '<', '>'].includes(out[k].v);
      }
      return true;
    };
    while (i < t.length) {
      const ch = t[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '/' && t[i + 1] === '/') {
        const e = t.indexOf('\n', i);
        out.push({ type: 'comment', v: t.slice(i, e < 0 ? t.length : e) });
        i = e < 0 ? t.length : e;
        continue;
      }
      if (ch === '/' && t[i + 1] === '*') {
        const e = t.indexOf('*/', i + 2);
        out.push({ type: 'comment', v: t.slice(i, e < 0 ? t.length : e + 2) });
        i = e < 0 ? t.length : e + 2;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        const q = ch;
        let j = i + 1;
        while (j < t.length) {
          if (t[j] === '\\') { j += 2; continue; }
          if (t[j] === q) break;
          j++;
        }
        out.push({ type: 'string', v: t.slice(i, j + 1) });
        i = j + 1;
        continue;
      }
      if (ch === '/' && regStart()) {
        let j = i + 1;
        let inClass = false;
        while (j < t.length) {
          if (t[j] === '\\') { j += 2; continue; }
          if (t[j] === '[') inClass = true;
          else if (t[j] === ']') inClass = false;
          else if (t[j] === '/' && !inClass) break;
          j++;
        }
        j++;
        while (j < t.length && /[a-z]/i.test(t[j])) j++;
        out.push({ type: 'regex', v: t.slice(i, j) });
        i = j;
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < t.length && /[A-Za-z0-9_$]/.test(t[j])) j++;
        out.push({ type: 'word', v: t.slice(i, j) });
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < t.length && /[0-9a-fx._eE+-]/.test(t[j])) {
          if ((t[j] === '+' || t[j] === '-') && !/[eE]/.test(t[j - 1])) break;
          j++;
        }
        out.push({ type: 'number', v: t.slice(i, j) });
        i = j;
        continue;
      }
      const two = t.slice(i, i + 3);
      const op3 = ['===', '!==', '**=', '>>>', '<<=', '>>=', '...', '&&=', '||=', '??='];
      const op2 = ['=>', '==', '!=', '<=', '>=', '&&', '||', '??', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>', '?.', '::'];
      if (op3.includes(t.slice(i, i + 3))) { out.push({ type: 'op', v: t.slice(i, i + 3) }); i += 3; continue; }
      if (op2.includes(t.slice(i, i + 2))) { out.push({ type: 'op', v: t.slice(i, i + 2) }); i += 2; continue; }
      out.push({ type: 'op', v: ch });
      i++;
    }
    return out;
  };
  const jsPretty = (tokens, ind) => {
    const lines = [];
    let line = '';
    let depth = 0;
    let paren = 0;
    let bracket = 0;
    const flush = () => { if (line.trim()) lines.push(ind.repeat(Math.max(0, depth)) + line.trim()); line = ''; };
    const add = (val, space) => {
      if (space && line && !line.endsWith(' ')) line += ' ';
      line += val;
    };
    const wordish = (tok) => !!tok && (tok.type === 'word' || tok.type === 'number' || tok.type === 'string' || tok.type === 'regex' || [')', ']', '++', '--'].includes(tok.v));
    const control = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'function', 'return', 'typeof', 'void', 'await', 'yield', 'throw', 'case']);
    const binary = new Set(['=', '+', '-', '*', '/', '%', '==', '===', '!=', '!==', '<', '>', '<=', '>=', '&&', '||', '??', '=>', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>', '>>>', '?', '?.']);
    tokens.forEach((tok, idx) => {
      const val = tok.v;
      if (tok.type === 'comment') { flush(); lines.push(ind.repeat(Math.max(0, depth)) + val); return; }
      if (val === '{') { add('{', true); flush(); depth++; return; }
      if (val === '}') {
        flush();
        depth = Math.max(0, depth - 1);
        line = '}';
        const next = tokens[idx + 1];
        if (!next || ![';', ',', ')', ']', 'else', 'catch', 'finally', 'while'].includes(next.v)) flush();
        return;
      }
      if (val === ';') {
        line = line.replace(/\s+$/, '') + ';';
        if (paren === 0) flush();
        else line += ' ';
        return;
      }
      if (val === ',') {
        line = line.replace(/\s+$/, '') + ',';
        if (paren === 0 && bracket === 0 && depth > 0) flush();
        else line += ' ';
        return;
      }
      if (val === '(') {
        const prev = tokens[idx - 1];
        add('(', !!prev && prev.type === 'word' && control.has(prev.v));
        paren++;
        return;
      }
      if (val === ')') { line = line.replace(/\s+$/, '') + ')'; paren = Math.max(0, paren - 1); return; }
      if (val === '[') {
        const prev = tokens[idx - 1];
        add('[', !prev || ['=', '(', ',', 'return', '=>', ':'].includes(prev.v));
        bracket++;
        return;
      }
      if (val === ']') { line = line.replace(/\s+$/, '') + ']'; bracket = Math.max(0, bracket - 1); return; }
      if (val === '.' || val === '?.') { line = line.replace(/\s+$/, '') + val; return; }
      if (val === ':') { line = line.replace(/\s+$/, '') + ': '; return; }
      if (val === '!' || val === '~') { add(val, wordish(tokens[idx - 1])); return; }
      if (val === '++' || val === '--') { line = line.replace(/\s+$/, '') + val; return; }
      if (binary.has(val)) { line = line.replace(/\s+$/, '') + ' ' + val + ' '; return; }
      const prev = tokens[idx - 1];
      const space = wordish(prev) || (prev && (prev.v === '}' || (prev.type === 'word' && control.has(prev.v))));
      add(val, space);
    });
    flush();
    return lines.join('\n');
  };
  add({
    id: 'b18-qt-root-js-format', group: G, cat: 'dev', name: 'JavaScript Beautifier',
    desc: 'Re-indent JavaScript with a small lexer that protects strings, regex literals and comments.',
    fields: [
      { k: 'code', l: 'JavaScript source', t: 'textarea', rows: 10, v: 'function greet(name){const msg=`Hello, ${name}!`;if(!name){return "anonymous";}return msg;}const items=[1,2,3].map(x=>x*2);console.log(greet("SplitCraft"),items);' },
      { k: 'indent', l: 'Indent spaces', t: 'number', v: '2' },
      { k: 'mode', l: 'Output', t: 'select', v: 'Pretty print', opts: ['Pretty print', 'Compact'] }
    ],
    run: safe((v) => {
      const src = S(v.code);
      if (!src.trim()) return 'Paste JavaScript.';
      const tokens = jsLex(src);
      if (v.mode === 'Compact') {
        let out = '';
        tokens.forEach((tok, i) => {
          if (tok.type === 'comment') return;
          const prev = tokens[i - 1];
          const needSpace = prev && /[A-Za-z0-9_$]/.test(prev.v.slice(-1)) && /[A-Za-z0-9_$]/.test(tok.v[0]);
          out += (needSpace ? ' ' : '') + tok.v;
        });
        return ['JAVASCRIPT COMPACT', 'Input characters: ' + src.length, 'Output characters: ' + out.length, '', out].join('\n');
      }
      const ind = ' '.repeat(clamp(IV(v.indent, 2), 1, 8));
      const out = jsPretty(tokens, ind);
      return ['JAVASCRIPT BEAUTIFIER', 'Input characters: ' + src.length, 'Output lines: ' + out.split('\n').length, 'Tokens: ' + tokens.length, '', out.trim()].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 40. resume                                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-resume', group: G, cat: 'text', name: 'Resume Bullet Reviewer',
    desc: 'Score a resume bullet for action, specificity and measurable impact, then suggest a tighter rewrite.',
    fields: [
      { k: 'bullet', l: 'Resume bullet', t: 'textarea', rows: 4, v: 'Responsible for helping the team improve the onboarding flow and worked on several projects that made things better.' },
      { k: 'role', l: 'Target role', t: 'text', v: 'Product designer' }
    ],
    run: safe((v) => {
      const bullet = S(v.bullet);
      if (!bullet.trim()) return 'Paste a resume bullet.';
      const words = bullet.match(/[A-Za-z0-9%$.,'-]+/g) || [];
      const lower = bullet.toLowerCase();
      const weak = ['responsible for', 'helped', 'worked on', 'assisted', 'participated', 'involved in', 'various', 'several', 'things', 'stuff', 'duties included'].filter((x) => lower.includes(x));
      const strong = ['led', 'built', 'shipped', 'reduced', 'increased', 'designed', 'launched', 'automated', 'streamlined', 'negotiated', 'migrated', 'trained', 'cut', 'grew', 'delivered', 'owned'];
      const first = (words[0] || '').toLowerCase().replace(/[^a-z]/g, '');
      const action = strong.includes(first);
      const metrics = (bullet.match(/\b\d+(?:\.\d+)?\s?(?:%|percent|x|k|m|bn|hours?|days?|weeks?|users?|customers?|people|projects?)?\b/gi) || []).length;
      const score = clamp((action ? 30 : 0) + (metrics ? 30 : 0) + (weak.length ? 0 : 20) + (words.length >= 10 && words.length <= 28 ? 20 : 8), 0, 100);
      const suggestions = [];
      if (!action) suggestions.push('Start with a concrete action verb such as led, shipped, reduced or designed.');
      if (!metrics) suggestions.push('Add one measurable result: percent, count, time saved or revenue.');
      if (weak.length) suggestions.push('Replace vague framing: ' + weak.join(', ') + '.');
      if (words.length > 28) suggestions.push('Trim to roughly 18-24 words; the current bullet has ' + words.length + '.');
      if (!suggestions.length) suggestions.push('Strong structure. Keep the result near the front.');
      const role = S(v.role, 'the target role');
      const rewrite = cap((action ? words[0] : 'Led')) + ' ' + (lower.includes('onboarding') ? 'the onboarding flow redesign' : 'the ' + role.toLowerCase() + ' initiative') + ', improving ' + (metrics ? 'the measured result' : 'a key metric') + ' by [X%] and cutting cycle time by [Y days].';
      return [
        'RESUME BULLET REVIEW',
        'Score: ' + score + '/100',
        'Words: ' + words.length + '   Metrics found: ' + metrics + '   Action opening: ' + (action ? 'yes' : 'no'),
        '',
        'SIGNALS',
        '  Strong verbs detected: ' + (strong.filter((x) => lower.includes(x)).join(', ') || 'none'),
        '  Weak phrases: ' + (weak.join(', ') || 'none'),
        '',
        'SUGGESTIONS',
        ...suggestions.map((s) => '  - ' + s),
        '',
        'REWRITE PATTERN',
        '  ' + rewrite
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 41. docker-convert                                                   */
  /* ------------------------------------------------------------------ */
  const shellSplit = (s) => {
    const out = [];
    let cur = '';
    let quote = '';
    const t = String(s);
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (quote) {
        if (ch === quote) quote = '';
        else if (ch === '\\' && quote === '"' && i + 1 < t.length) { cur += t[++i]; }
        else cur += ch;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } }
      else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  };
  add({
    id: 'b18-qt-root-docker-convert', group: G, cat: 'dev', name: 'docker run to Compose',
    desc: 'Translate a docker run command into a compose service with ports, volumes and environment.',
    fields: [
      { k: 'cmd', l: 'docker run command', t: 'textarea', rows: 6, v: 'docker run -d --name splitcraft-api -p 8080:3000 -v ./data:/app/data -e NODE_ENV=production -e LOG_LEVEL=info --restart unless-stopped node:20-alpine node server.js' }
    ],
    run: safe((v) => {
      const raw = S(v.cmd).replace(/\\\n/g, ' ');
      const tokens = shellSplit(raw);
      if (!tokens.length) return 'Paste a docker run command.';
      if (tokens[0] !== 'docker' || tokens[1] !== 'run') return 'The command should start with "docker run".';
      const flags = [];
      const env = [];
      const ports = [];
      const volumes = [];
      let name = '';
      let restart = '';
      let network = '';
      let image = '';
      let i = 2;
      const take = () => (i + 1 < tokens.length ? tokens[++i] : '');
      while (i < tokens.length) {
        const t = tokens[i];
        if (t === '-d' || t === '--detach') { flags.push('detached'); i++; continue; }
        if (t === '--name') { name = take(); i++; continue; }
        if (t === '-p' || t === '--publish') { ports.push(take()); i++; continue; }
        if (t === '-v' || t === '--volume') { volumes.push(take()); i++; continue; }
        if (t === '-e' || t === '--env') { env.push(take()); i++; continue; }
        if (t === '--restart') { restart = take(); i++; continue; }
        if (t === '--network') { network = take(); i++; continue; }
        if (t.startsWith('-')) { flags.push(t); i++; continue; }
        image = t;
        i++;
        break;
      }
      const command = tokens.slice(i);
      if (!image) return 'No image name was found after the flags.';
      const svc = name || image.split('/').pop().split(':')[0].replace(/[^a-zA-Z0-9_-]/g, '-');
      const yamlStr = (x) => '"' + String(x).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
      const lines = ['services:', '  ' + svc + ':', '    image: ' + image];
      if (name) lines.push('    container_name: ' + name);
      if (restart) lines.push('    restart: ' + restart);
      if (flags.includes('detached')) lines.push('    # detach is the default for compose');
      if (ports.length) { lines.push('    ports:'); ports.forEach((p) => lines.push('      - ' + yamlStr(p))); }
      if (volumes.length) { lines.push('    volumes:'); volumes.forEach((p) => lines.push('      - ' + yamlStr(p))); }
      if (env.length) {
        lines.push('    environment:');
        env.forEach((pair) => {
          const k = pair.split('=')[0];
          const val = pair.includes('=') ? pair.slice(pair.indexOf('=') + 1) : '';
          lines.push('      ' + k + ': ' + yamlStr(val));
        });
      }
      if (network) lines.push('    networks:', '      - ' + network);
      if (command.length) {
        lines.push('    command:');
        lines.push('      - ' + command.map(yamlStr).join('\n      - '));
      }
      const out = ['DOCKER COMPOSE DRAFT', 'Service: ' + svc, 'Image: ' + image, 'Ports: ' + (ports.length || 0) + '   Volumes: ' + (volumes.length || 0) + '   Env vars: ' + (env.length || 0), '', 'compose.yaml', lines.join('\n')];
      if (flags.filter((x) => x.startsWith('-')).length) out.push('', 'Unmapped flags: ' + flags.filter((x) => x.startsWith('-')).join(', '));
      return out.join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 42. http-request                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-http-request', group: G, cat: 'dev', name: 'Raw HTTP Request Builder',
    desc: 'Assemble a raw HTTP/1.1 request with host, content length and header ordering checks.',
    fields: [
      { k: 'method', l: 'Method', t: 'select', v: 'POST', opts: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] },
      { k: 'url', l: 'URL', t: 'text', v: 'https://api.splitcraft.studio/v1/tools?limit=5' },
      { k: 'headers', l: 'Extra headers (one per line)', t: 'textarea', rows: 5, v: 'Accept: application/json\nAuthorization: Bearer demo-token' },
      { k: 'body', l: 'Body (optional)', t: 'textarea', rows: 4, v: '{"name":"Word Counter","enabled":true}' }
    ],
    run: safe((v) => {
      let u;
      try { u = new URL(S(v.url)); } catch (e) { return 'URL error: ' + e.message; }
      if (!/^https?:$/.test(u.protocol)) return 'Use an http:// or https:// URL.';
      const method = S(v.method, 'GET').toUpperCase();
      const body = String(v.body == null ? '' : v.body);
      const headers = [];
      NONEMPTY(v.headers).forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) headers.push({ k: line.slice(0, idx).trim(), v: line.slice(idx + 1).trim() });
        else headers.push({ k: line.trim(), v: '' });
      });
      const has = (name) => headers.some((h) => h.k.toLowerCase() === name.toLowerCase());
      if (!has('Host')) headers.unshift({ k: 'Host', v: u.host });
      if (!has('User-Agent')) headers.push({ k: 'User-Agent', v: 'SplitCraft/1.0' });
      if (!has('Accept')) headers.push({ k: 'Accept', v: '*/*' });
      if (body.length && !has('Content-Type')) headers.push({ k: 'Content-Type', v: 'application/json; charset=utf-8' });
      if (body.length && !has('Content-Length')) headers.push({ k: 'Content-Length', v: String(enc(body).length) });
      const lines = [method + ' ' + (u.pathname || '/') + (u.search || '') + ' HTTP/1.1', ...headers.map((h) => h.k + ': ' + h.v), '', body];
      const malformed = headers.filter((h) => !h.k || /[\r\n]/.test(h.k + h.v)).length;
      return ['HTTP REQUEST', 'Method: ' + method + '   Scheme: ' + u.protocol.replace(':', '') + '   Host: ' + u.host, 'Headers: ' + headers.length + '   Body bytes: ' + enc(body).length, 'Malformed header lines: ' + malformed, '', lines.join('\n')].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 43. nginx-config                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-nginx-config', group: G, cat: 'dev', name: 'nginx Server Block Generator',
    desc: 'Generate a static or proxied nginx server block with TLS, gzip and sensible cache headers.',
    fields: [
      { k: 'domain', l: 'Domain', t: 'text', v: 'tools.splitcraft.studio' },
      { k: 'root', l: 'Static root (blank for proxy)', t: 'text', v: '' },
      { k: 'upstream', l: 'Proxy upstream', t: 'text', v: 'http://127.0.0.1:3000' },
      { k: 'ssl', l: 'TLS', t: 'select', v: 'Redirect HTTP to HTTPS', opts: ['None', 'Redirect HTTP to HTTPS'] }
    ],
    run: safe((v) => {
      const domain = T(v.domain);
      if (!/^[a-zA-Z0-9.-]+$/.test(domain) || domain.includes('..')) return 'Domain looks invalid. Use letters, digits, dots and hyphens.';
      const root = T(v.root);
      const upstream = T(v.upstream);
      if (!root && !upstream) return 'Set a static root or a proxy upstream.';
      if (upstream && !/^https?:\/\/[^\s]+$/.test(upstream)) return 'Upstream must start with http:// or https://.';
      const ssl = v.ssl === 'Redirect HTTP to HTTPS';
      const out = [];
      if (ssl) {
        out.push('server {', '    listen 80;', '    server_name ' + domain + ';', '    return 301 https://$host$request_uri;', '}', '');
      }
      out.push('server {');
      out.push('    listen ' + (ssl ? '443 ssl http2' : '80') + ';');
      out.push('    server_name ' + domain + ';');
      if (ssl) {
        out.push('    ssl_certificate     /etc/letsencrypt/live/' + domain + '/fullchain.pem;');
        out.push('    ssl_certificate_key /etc/letsencrypt/live/' + domain + '/privkey.pem;');
        out.push('    ssl_protocols       TLSv1.2 TLSv1.3;');
      }
      out.push('');
      out.push('    gzip on;', '    gzip_types text/css application/javascript application/json image/svg+xml;', '    gzip_min_length 1024;', '');
      if (root) {
        out.push('    root ' + root + ';', '    index index.html;', '');
        out.push('    location / {', '        try_files $uri $uri/ /index.html;', '    }', '');
        out.push('    location ~* \\.(?:css|js|svg|png|jpg|webp|woff2)$ {', '        expires 30d;', '        add_header Cache-Control "public, immutable";', '    }');
      }
      if (upstream) {
        out.push('    location / {', '        proxy_pass ' + upstream + ';', '        proxy_http_version 1.1;', '        proxy_set_header Host $host;', '        proxy_set_header X-Real-IP $remote_addr;', '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;', '        proxy_set_header X-Forwarded-Proto $scheme;', '        proxy_read_timeout 60s;', '    }');
      }
      out.push('}');
      const config = out.join('\n');
      const directives = (config.match(/^\s*[a-z_]+\s/gm) || []).length;
      return ['NGINX SERVER BLOCK', 'Domain: ' + domain, 'Mode: ' + (root ? 'static' : 'proxy') + '   TLS: ' + (ssl ? 'redirect + 443' : 'off'), 'Directives: ' + directives, '', config].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 44. svg-optimize                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-svg-optimize', group: G, cat: 'dev', name: 'SVG Size Optimizer',
    desc: 'Remove comments and metadata, collapse whitespace and round path numbers to shrink an SVG.',
    fields: [
      { k: 'svg', l: 'SVG source', t: 'textarea', rows: 9, v: '<svg xmlns="http://www.w3.org/2000/svg" width="120.0000" height="120.0000" viewBox="0 0 120 120">\n  <!-- generated mark -->\n  <metadata>editor export</metadata>\n  <g>\n    <circle cx="60.0000" cy="60.0000" r="42.0000" fill="#4f46e5" />\n    <path d="M 35.000 60.000 L 52.000 77.000 L 86.000 43.000" stroke="#ffffff" stroke-width="8.000" fill="none" />\n  </g>\n</svg>' },
      { k: 'precision', l: 'Decimal precision', t: 'number', v: '2' }
    ],
    run: safe((v) => {
      const src = S(v.svg);
      if (!src.trim()) return 'Paste SVG markup.';
      const prec = clamp(IV(v.precision, 2), 0, 5);
      let out = src;
      const comments = (out.match(/<!--[\s\S]*?-->/g) || []).length;
      out = out.replace(/<!--[\s\S]*?-->/g, '');
      const meta = (out.match(/<metadata[\s\S]*?<\/metadata>/gi) || []).length;
      out = out.replace(/<metadata[\s\S]*?<\/metadata>/gi, '');
      out = out.replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '');
      out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ');
      out = out.replace(/(-?\d+\.\d+)/g, (m) => {
        const x = Number(m);
        return Number.isFinite(x) ? String(Number(x.toFixed(prec))) : m;
      });
      out = out.replace(/\s*\/>/g, '/>').trim();
      const saved = src.length - out.length;
      const els = (out.match(/<[a-z][a-z0-9-]*/gi) || []).length;
      return ['SVG OPTIMIZER', 'Input: ' + src.length + ' bytes   Output: ' + out.length + ' bytes', 'Reduction: ' + (saved >= 0 ? f((saved / Math.max(1, src.length)) * 100, 1) + '%' : 'size increased'), 'Comments removed: ' + comments + '   Metadata blocks: ' + meta + '   Elements: ' + els, '', out].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 45. habit-tracker                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-habit-tracker', group: G, cat: 'dev', name: 'Habit Streak Tracker',
    desc: 'Turn a list of completed dates into current streak, longest streak and an ASCII heatmap.',
    fields: [
      { k: 'dates', l: 'Completed dates (YYYY-MM-DD, one per line)', t: 'textarea', rows: 8, v: '2026-12-20\n2026-12-21\n2026-12-22\n2026-12-23\n2026-12-24\n2026-12-27\n2026-12-28\n2026-12-29\n2026-12-30\n2026-12-31\n2027-01-01\n2027-01-02' },
      { k: 'habit', l: 'Habit name', t: 'text', v: 'Daily sketch' },
      { k: 'target', l: 'Target days per week', t: 'number', v: '6' }
    ],
    run: safe((v) => {
      const dates = NONEMPTY(v.dates).map((x) => {
        const m = x.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return null;
        const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
        return Number.isFinite(d.getTime()) ? d : null;
      }).filter(Boolean).sort((a, b) => a - b);
      if (!dates.length) return 'Add dates in YYYY-MM-DD form.';
      const key = (d) => d.toISOString().slice(0, 10);
      const uniq = Array.from(new Map(dates.map((d) => [key(d), d])).values()).sort((a, b) => a - b);
      let longest = 1, run = 1;
      for (let i = 1; i < uniq.length; i++) {
        const gap = (uniq[i] - uniq[i - 1]) / 86400000;
        if (gap === 1) run++; else run = 1;
        if (run > longest) longest = run;
      }
      const last = uniq[uniq.length - 1];
      const today = new Date();
      const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
      const lastGap = Math.round((todayUTC - last) / 86400000);
      let current = 0;
      if (lastGap <= 1) {
        current = 1;
        for (let i = uniq.length - 1; i > 0; i--) {
          if ((uniq[i] - uniq[i - 1]) / 86400000 === 1) current++;
          else break;
        }
      }
      const mondayOffset = (todayUTC.getUTCDay() + 6) % 7;
      const start = new Date(todayUTC.getTime() - (mondayOffset + 49) * 86400000);
      const set = new Set(uniq.map(key));
      const weeks = [];
      for (let w = 0; w < 8; w++) {
        let row = '';
        for (let d = 0; d < 7; d++) {
          const cur = new Date(start.getTime() + (w * 7 + d) * 86400000);
          const filled = set.has(key(cur));
          row += filled ? ' ## ' : ' .. ';
        }
        weeks.push(row);
      }
      const last30 = uniq.filter((d) => (todayUTC - d) / 86400000 < 30).length;
      const target = clamp(NV(v.target, 6), 1, 7);
      return [
        'HABIT TRACKER: ' + S(v.habit, 'Habit'),
        'Recorded days: ' + uniq.length + '   Current streak: ' + current + '   Longest streak: ' + longest,
        'Last 30 days: ' + last30 + ' completed (' + f((last30 / 30) * 100, 1) + '%)',
        'Weekly target: ' + target + ' days   Last 30 vs target: ' + (last30 >= (target / 7) * 30 ? 'on pace' : 'behind pace'),
        '',
        'LAST 8 WEEKS (Mon -> Sun)',
        ...weeks,
        '',
        'Weekday coverage',
        ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, idx) => {
          const n = uniq.filter((d) => (d.getUTCDay() + 6) % 7 === idx).length;
          return '  ' + name + ' ' + padR('#'.repeat(Math.min(20, n)), 20) + ' ' + n;
        })
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 46. speech-to-text                                                   */
  /* ------------------------------------------------------------------ */
  const srtTime = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const ms = Math.round((sec - s) * 1000);
    const p = (x, n) => String(x).padStart(n, '0');
    return p(Math.floor(s / 3600), 2) + ':' + p(Math.floor((s % 3600) / 60), 2) + ':' + p(s % 60, 2) + ',' + p(ms, 3);
  };
  add({
    id: 'b18-qt-root-speech-to-text', group: G, cat: 'text', name: 'Transcript to SRT',
    desc: 'Split a transcript into timed subtitle cues, count filler words and estimate speaking pace.',
    fields: [
      { k: 'transcript', l: 'Transcript', t: 'textarea', rows: 9, v: 'Welcome back. Today we are looking at three small tools. First, a cleaner that removes stray spaces. Second, a counter that measures reading time. Finally, a formatter that keeps code readable. Let us try them in order.' },
      { k: 'duration', l: 'Audio duration (seconds)', t: 'number', v: '44' },
      { k: 'maxchars', l: 'Max characters per cue', t: 'number', v: '64' }
    ],
    run: safe((v) => {
      const text = S(v.transcript).replace(/\s+/g, ' ').trim();
      if (!text) return 'Paste a transcript.';
      const duration = Math.max(1, NV(v.duration, 1));
      const maxChars = clamp(IV(v.maxchars, 64), 20, 120);
      const sentences = text.match(/[^.!?]+[.!?]?/g) || [text];
      const cues = [];
      let buf = '';
      sentences.forEach((s) => {
        const t = s.trim();
        if (!t) return;
        if (buf && (buf + ' ' + t).length > maxChars) { cues.push(buf); buf = t; }
        else buf = buf ? buf + ' ' + t : t;
      });
      if (buf) cues.push(buf);
      const totalChars = cues.reduce((s, c) => s + c.length, 0);
      let t = 0;
      const srt = [];
      cues.forEach((c, i) => {
        const span = Math.max(0.8, (c.length / Math.max(1, totalChars)) * duration);
        srt.push(String(i + 1), srtTime(t) + ' --> ' + srtTime(t + span), c, '');
        t += span;
      });
      const words = text.match(/[A-Za-z0-9']+/g) || [];
      const fillers = (text.match(/\b(um|uh|erm|like|you know|sort of|kind of)\b/gi) || []).length;
      return [
        'TRANSCRIPT TO SRT',
        'Cues: ' + cues.length + '   Words: ' + words.length + '   Duration: ' + f(duration, 1) + ' s',
        'Speaking pace: ' + f((words.length / duration) * 60, 1) + ' wpm',
        'Filler words: ' + fillers + ' (' + f((fillers / Math.max(1, words.length)) * 100, 1) + '% of words)',
        '',
        'SRT',
        srt.join('\n').trim()
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 47. whiteboard                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-whiteboard', group: G, cat: 'dev', name: 'Whiteboard Stroke Smoother',
    desc: 'Turn raw x,y points into a smooth SVG path with bounds, length and a tidy canvas.',
    fields: [
      { k: 'points', l: 'Points (x,y per line or semicolon separated)', t: 'textarea', rows: 7, v: '20,80\n45,42\n78,62\n110,26\n146,58\n184,34\n220,72' },
      { k: 'stroke', l: 'Stroke colour', t: 'text', v: '#4f46e5' },
      { k: 'width', l: 'Stroke width', t: 'number', v: '4' }
    ],
    run: safe((v) => {
      const raw = String(v.points == null ? '' : v.points).split(/[\n;]+/).join('|').split('|').map((x) => x.trim()).filter(Boolean);
      const pts = raw.map((pair) => {
        const m = pair.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);
        return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
      }).filter(Boolean);
      if (pts.length < 2) return 'Add at least two points such as 20,80.';
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
      const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
      const pad = 16;
      const w = Math.max(40, maxX - minX + pad * 2);
      const h = Math.max(40, maxY - minY + pad * 2);
      const shift = (p) => ({ x: p.x - minX + pad, y: p.y - minY + pad });
      const sp = pts.map(shift);
      let d = 'M ' + f(sp[0].x, 2) + ' ' + f(sp[0].y, 2);
      for (let i = 0; i < sp.length - 1; i++) {
        const p0 = sp[i - 1] || sp[i];
        const p1 = sp[i];
        const p2 = sp[i + 1];
        const p3 = sp[i + 2] || p2;
        const c1x = p1.x + (p2.x - p0.x) / 6;
        const c1y = p1.y + (p2.y - p0.y) / 6;
        const c2x = p2.x - (p3.x - p1.x) / 6;
        const c2y = p2.y - (p3.y - p1.y) / 6;
        d += ' C ' + f(c1x, 2) + ' ' + f(c1y, 2) + ', ' + f(c2x, 2) + ' ' + f(c2y, 2) + ', ' + f(p2.x, 2) + ' ' + f(p2.y, 2);
      }
      let length = 0;
      for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      const stroke = /^#[0-9a-f]{3,8}$/i.test(T(v.stroke)) ? T(v.stroke) : '#4f46e5';
      const sw = clamp(NV(v.width, 4), 1, 24);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + f(w, 0) + ' ' + f(h, 0) + '" width="' + f(w, 0) + '" height="' + f(h, 0) + '"><path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return ['WHITEBOARD SMOOTHER', 'Points: ' + pts.length + '   Bounds: ' + f(maxX - minX, 1) + ' x ' + f(maxY - minY, 1), 'Approximate path length: ' + f(length, 1) + ' px', 'Canvas: ' + f(w, 0) + ' x ' + f(h, 0), '', svg].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 48. encoding                                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-encoding', group: G, cat: 'dev', name: 'Encoding Converter Bench',
    desc: 'Convert between percent-encoding, UTF-8 hex, hex text, Base64 and Unicode escapes.',
    fields: [
      { k: 'mode', l: 'Conversion', t: 'select', v: 'UTF-8 hex', opts: ['Percent encode', 'Percent decode', 'UTF-8 hex', 'Hex to text', 'Base64', 'Unicode escapes', 'Unicode unescape'] },
      { k: 'text', l: 'Input', t: 'textarea', rows: 4, v: 'caf\u00e9 & tea \u2014 \u4f60\u597d' }
    ],
    run: safe((v) => {
      const input = S(v.text);
      if (!input.length) return 'Enter text or an encoded value.';
      const mode = S(v.mode, 'UTF-8 hex');
      let out = '';
      if (mode === 'Percent encode') out = encodeURIComponent(input);
      else if (mode === 'Percent decode') {
        try { out = decodeURIComponent(input.replace(/\+/g, ' ')); } catch (e) { return 'Percent decode failed: ' + e.message; }
      } else if (mode === 'UTF-8 hex') out = Array.from(enc(input)).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
      else if (mode === 'Hex to text') {
        const clean = input.replace(/0x/gi, '').replace(/[^0-9a-f]/gi, '');
        if (clean.length % 2 !== 0) return 'Hex input needs an even number of digits.';
        const bytes = new Uint8Array(clean.length / 2);
        for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
        out = dec(bytes);
      } else if (mode === 'Base64') out = b64e(input);
      else if (mode === 'Unicode escapes') out = Array.from(input).map((ch) => {
        const cp = ch.codePointAt(0);
        return cp > 0xffff ? '\\u{' + cp.toString(16).toUpperCase() + '}' : '\\u' + cp.toString(16).toUpperCase().padStart(4, '0');
      }).join('');
      else if (mode === 'Unicode unescape') {
        out = input.replace(/\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g, (m, a, b) => {
          const cp = parseInt(a || b, 16);
          return Number.isFinite(cp) && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
        });
      }
      return ['ENCODING BENCH', 'Mode: ' + mode, 'Input length: ' + input.length + '   Output length: ' + out.length, 'UTF-8 bytes: ' + enc(input).length, '', out].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 49. regex-visualizer                                                 */
  /* ------------------------------------------------------------------ */
  const regexExplain = (pattern) => {
    const p = String(pattern);
    const steps = [];
    let group = 0;
    const stack = [];
    const addStep = (depth, label, note) => steps.push({ depth, label, note });
    for (let i = 0; i < p.length; i++) {
      const ch = p[i];
      const depth = stack.length;
      if (ch === '\\') {
        const next = p[i + 1] || '';
        const map = { d: 'digit', w: 'word character', s: 'whitespace', b: 'word boundary', n: 'newline', t: 'tab', D: 'non-digit', W: 'non-word', S: 'non-whitespace' };
        addStep(depth, '\\' + next, map[next] || ('escaped literal "' + next + '"'));
        i++;
      } else if (ch === '[') {
        let j = i + 1;
        let cls = '';
        while (j < p.length && p[j] !== ']') { cls += p[j]; j++; }
        addStep(depth, '[' + cls + ']', 'character class' + (cls.startsWith('^') ? ' (negated)' : ''));
        i = j;
      } else if (ch === '(') {
        let prefix = '';
        let kind = '';
        if (p[i + 1] === '?') {
          if (p[i + 2] === ':') { prefix = '?:'; kind = 'non-capturing group'; }
          else if (p[i + 2] === '=' || p[i + 2] === '!') { prefix = p.slice(i + 1, i + 3); kind = 'lookahead'; }
          else if (p[i + 2] === '<' && (p[i + 3] === '=' || p[i + 3] === '!')) { prefix = p.slice(i + 1, i + 4); kind = 'lookbehind'; }
          else if (p[i + 2] === '<') {
            const close = p.indexOf('>', i + 3);
            if (close > 0) {
              group++;
              prefix = p.slice(i + 1, close + 1);
              kind = 'named group #' + group + ' "' + p.slice(i + 3, close) + '"';
            }
          }
        }
        if (!kind) { group++; kind = 'capturing group #' + group; }
        addStep(depth, '(' + prefix, kind);
        stack.push(kind);
        i += prefix.length;
      } else if (ch === ')') {
        if (!stack.length) throw new Error('unmatched closing parenthesis at position ' + i);
        stack.pop();
        addStep(stack.length, ')', 'end group');
      } else if (ch === '|') {
        addStep(depth, '|', 'alternation: match either side');
      } else if (ch === '^') {
        addStep(depth, '^', 'start of string or line');
      } else if (ch === '$') {
        addStep(depth, '$', 'end of string or line');
      } else if (ch === '.') {
        addStep(depth, '.', 'any character except newline (unless s flag)');
      } else if (ch === '*' || ch === '+' || ch === '?') {
        addStep(depth, ch, ch === '*' ? 'zero or more' : ch === '+' ? 'one or more' : 'zero or one');
      } else if (ch === '{') {
        const m = p.slice(i).match(/^\{(\d+)(?:,(\d*))?\}/);
        if (m) { addStep(depth, m[0], 'repeat ' + (m[2] === undefined ? m[1] + ' times' : m[2] === '' ? 'at least ' + m[1] + ' times' : m[1] + ' to ' + m[2] + ' times')); i += m[0].length - 1; }
        else addStep(depth, ch, 'literal brace');
      } else {
        addStep(depth, ch, 'literal character');
      }
    }
    if (stack.length) throw new Error('unclosed group');
    return steps;
  };
  add({
    id: 'b18-qt-root-regex-visualizer', group: G, cat: 'dev', name: 'Regex Structure Visualizer',
    desc: 'Break a regular expression into an indented map of groups, classes and quantifiers.',
    fields: [
      { k: 'pattern', l: 'Pattern', t: 'text', v: '^(?<user>[a-z0-9._-]{2,24})@([a-z0-9-]+\\.)+[a-z]{2,6}$' },
      { k: 'sample', l: 'Sample to test', t: 'text', v: 'ada.lovelace@example.co' }
    ],
    run: safe((v) => {
      const pattern = S(v.pattern);
      if (!pattern.length) return 'Enter a regular expression.';
      let steps;
      try { steps = regexExplain(pattern); } catch (e) { return 'Pattern structure error: ' + e.message; }
      let test = '';
      try {
        const re = new RegExp(pattern);
        const m = re.exec(String(v.sample == null ? '' : v.sample));
        test = m ? 'MATCH at index ' + m.index + ': ' + JSON.stringify(m[0]) + (m.groups ? '   Named groups: ' + JSON.stringify(m.groups) : '') : 'No match for the sample.';
      } catch (e) { test = 'Compile error: ' + e.message; }
      const maxDepth = steps.reduce((m, s) => Math.max(m, s.depth), 0);
      return ['REGEX STRUCTURE', 'Pattern: /' + pattern + '/', 'Steps: ' + steps.length + '   Maximum nesting: ' + maxDepth, '', steps.map((s) => '  ' + '  '.repeat(s.depth) + padR(s.label, 14) + s.note).join('\n'), '', 'SAMPLE CHECK', '  ' + test].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 50. semver                                                           */
  /* ------------------------------------------------------------------ */
  const semParse = (s) => {
    const m = String(s).trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
    if (!m) return null;
    return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ? m[4].split('.') : [], build: m[5] || '' };
  };
  const semCmp = (a, b) => {
    for (const k of ['major', 'minor', 'patch']) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
    if (!a.pre.length && !b.pre.length) return 0;
    if (!a.pre.length) return 1;
    if (!b.pre.length) return -1;
    const n = Math.max(a.pre.length, b.pre.length);
    for (let i = 0; i < n; i++) {
      const x = a.pre[i], y = b.pre[i];
      if (x === undefined) return -1;
      if (y === undefined) return 1;
      const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
      if (nx && ny) { if (Number(x) !== Number(y)) return Number(x) < Number(y) ? -1 : 1; }
      else if (nx) return -1;
      else if (ny) return 1;
      else if (x !== y) return x < y ? -1 : 1;
    }
    return 0;
  };
  const semSat = (ver, range) => {
    const v = semParse(ver);
    if (!v) return { ok: false, why: 'invalid version' };
    const rtext = String(range).trim();
    if (rtext === '*' || rtext === 'x' || rtext === 'X') return { ok: true, why: 'wildcard' };
    const parts = rtext.split('||').map((x) => x.trim()).filter(Boolean);
    for (const part of parts) {
      const atoms = part.split(/\s+/).filter(Boolean);
      let ok = true;
      for (const atom of atoms) {
        let op = '=';
        let val = atom;
        if (atom.startsWith('^') || atom.startsWith('~') || atom.startsWith('>=') || atom.startsWith('<=') || atom.startsWith('>') || atom.startsWith('<') || atom.startsWith('=')) {
          op = atom.startsWith('>=') || atom.startsWith('<=') ? atom.slice(0, 2) : atom[0];
          val = atom.slice(op.length);
        }
        const b = semParse(val);
        if (!b) { ok = false; break; }
        let lo = b, hi = null;
        if (op === '^') {
          if (b.major > 0) hi = { major: b.major + 1, minor: 0, patch: 0, pre: [] };
          else if (b.minor > 0) hi = { major: 0, minor: b.minor + 1, patch: 0, pre: [] };
          else hi = { major: 0, minor: 0, patch: b.patch + 1, pre: [] };
          op = 'range';
        } else if (op === '~') {
          hi = { major: b.major, minor: b.minor + 1, patch: 0, pre: [] };
          op = 'range';
        }
        if (op === '=' && semCmp(v, b) !== 0) ok = false;
        else if (op === '>' && semCmp(v, b) <= 0) ok = false;
        else if (op === '>=' && semCmp(v, b) < 0) ok = false;
        else if (op === '<' && semCmp(v, b) >= 0) ok = false;
        else if (op === '<=' && semCmp(v, b) > 0) ok = false;
        else if (op === 'range' && (semCmp(v, lo) < 0 || semCmp(v, hi) >= 0)) ok = false;
      }
      if (ok) return { ok: true, why: part };
    }
    return { ok: false, why: 'no range branch matched' };
  };
  add({
    id: 'b18-qt-root-semver', group: G, cat: 'dev', name: 'SemVer Comparator',
    desc: 'Parse a semantic version, compare it with another, and test caret, tilde and comparison ranges.',
    fields: [
      { k: 'version', l: 'Version', t: 'text', v: '1.4.2' },
      { k: 'other', l: 'Compare with', t: 'text', v: '1.5.0-beta.1' },
      { k: 'range', l: 'Range to test', t: 'text', v: '^1.2.0' }
    ],
    run: safe((v) => {
      const a = semParse(S(v.version));
      const b = semParse(S(v.other));
      if (!a) return 'Version "' + S(v.version) + '" is not valid SemVer (expected major.minor.patch).';
      if (!b) return 'Comparison version "' + S(v.other) + '" is not valid SemVer.';
      const cmp = semCmp(a, b);
      const sat = semSat(S(v.version), S(v.range, '*'));
      return [
        'SEMVER COMPARATOR',
        'Version: ' + S(v.version),
        '  major ' + a.major + '   minor ' + a.minor + '   patch ' + a.patch + '   prerelease ' + (a.pre.length ? a.pre.join('.') : 'none') + '   build ' + (a.build || 'none'),
        '',
        'COMPARISON',
        '  ' + S(v.version) + (cmp === 0 ? ' = ' : cmp < 0 ? ' < ' : ' > ') + S(v.other),
        '  Precedence rank: ' + (cmp < 0 ? 'lower' : cmp > 0 ? 'higher' : 'equal'),
        '',
        'RANGE CHECK',
        '  Range: ' + S(v.range, '*'),
        '  Satisfies: ' + (sat.ok ? 'yes' : 'no') + '   (' + sat.why + ')',
        '',
        'NEXT BUMPS',
        '  patch: ' + a.major + '.' + a.minor + '.' + (a.patch + 1),
        '  minor: ' + a.major + '.' + (a.minor + 1) + '.0',
        '  major: ' + (a.major + 1) + '.0.0'
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 51. flowchart                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-flowchart', group: G, cat: 'dev', name: 'Flowchart DSL to Mermaid',
    desc: 'Turn a compact arrow DSL into a Mermaid flowchart, preserving node shapes and edge labels.',
    fields: [
      { k: 'dsl', l: 'Flow lines', t: 'textarea', rows: 8, v: 'start[Open app] --> check{Logged in?}\ncheck -->|yes| home[Dashboard]\ncheck -->|no| login[Sign in]\nlogin --> home\nhome --> end[Finish]' },
      { k: 'dir', l: 'Direction', t: 'select', v: 'TD', opts: ['TD', 'LR', 'BT', 'RL'] },
      { k: 'title', l: 'Diagram title', t: 'text', v: 'Access flow' }
    ],
    run: safe((v) => {
      const lines = NONEMPTY(v.dsl);
      if (!lines.length) return 'Add at least one flow line.';
      const nodes = new Map();
      const edges = [];
      const problems = [];
      const parseNode = (raw) => {
        const t = raw.trim();
        const m = t.match(/^([A-Za-z0-9_]+)\s*(\(\(|\[|\{|\(|>)([\s\S]*?)(\)\)|\]|\}|\))$/);
        if (m) {
          const open = m[2];
          const label = m[3].replace(/^["']|["']$/g, '').trim();
          const shape = open === '[[' ? 'subroutine' : open === '[' ? 'rect' : open === '{' ? 'diamond' : open === '(' ? 'round' : open === '((' ? 'circle' : 'rect';
          return { id: m[1], label: label || m[1], shape };
        }
        if (/^[A-Za-z0-9_]+$/.test(t)) return { id: t, label: t, shape: 'rect' };
        return null;
      };
      let auto = 0;
      lines.forEach((line, idx) => {
        const m = line.match(/^(.+?)\s*-{1,2}>\s*(?:\|([^|]*)\|\s*)?(.+)$/);
        if (!m) { problems.push('line ' + (idx + 1) + ' has no arrow'); return; }
        let left = parseNode(m[1]);
        let right = parseNode(m[3]);
        if (!left || !right) { problems.push('line ' + (idx + 1) + ' has an unreadable node'); return; }
        [left, right].forEach((n) => {
          if (!nodes.has(n.id)) nodes.set(n.id, n);
          else if (n.label !== n.id) nodes.set(n.id, n);
        });
        edges.push({ from: left.id, to: right.id, label: (m[2] || '').trim() });
        auto++;
      });
      if (!edges.length) return 'No usable edges found. Use A[Label] --> B[Label].';
      const shapeOpen = (sh) => sh === 'diamond' ? '{' : sh === 'round' ? '(' : sh === 'circle' ? '((' : '[';
      const shapeClose = (sh) => sh === 'diamond' ? '}' : sh === 'round' ? ')' : sh === 'circle' ? '))' : ']';
      const out = ['flowchart ' + S(v.dir, 'TD')];
      if (T(v.title)) out.push('  %% ' + T(v.title));
      nodes.forEach((n) => out.push('  ' + n.id + shapeOpen(n.shape) + '"' + n.label.replace(/"/g, '&quot;') + '"' + shapeClose(n.shape)));
      edges.forEach((e) => out.push('  ' + e.from + (e.label ? ' -->|' + e.label.replace(/\|/g, '/') + '| ' : ' --> ') + e.to));
      return ['FLOWCHART BUILDER', 'Nodes: ' + nodes.size + '   Edges: ' + edges.length + '   Direction: ' + S(v.dir, 'TD'), problems.length ? 'Skipped: ' + problems.join('; ') : 'All lines parsed cleanly.', '', 'MERMAID', out.join('\n')].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 52. gantt                                                            */
  /* ------------------------------------------------------------------ */
  const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
  const ymd = (d) => d.toISOString().slice(0, 10);
  add({
    id: 'b18-qt-root-gantt', group: G, cat: 'dev', name: 'Task Plan to Gantt',
    desc: 'Convert task lines with dates or durations into a Mermaid Gantt chart and a dated plan.',
    fields: [
      { k: 'tasks', l: 'Tasks (Task | start date | duration)', t: 'textarea', rows: 8, v: 'Discovery | 2027-01-04 | 3d\nWireframes | 2027-01-07 | 4d\nBuild shell | 2027-01-11 | 5d\nContent pass | 2027-01-13 | 4d\nQA and launch | 2027-01-18 | 3d' },
      { k: 'title', l: 'Plan title', t: 'text', v: 'B18 release plan' }
    ],
    run: safe((v) => {
      const lines = NONEMPTY(v.tasks);
      if (!lines.length) return 'Add tasks in the form Task | 2027-01-04 | 3d.';
      const tasks = [];
      let cursor = null;
      const problems = [];
      lines.forEach((line, idx) => {
        const bits = line.split('|').map((x) => x.trim());
        if (bits.length < 2) { problems.push('line ' + (idx + 1) + ' needs a pipe'); return; }
        const name = bits[0];
        let start = null;
        let dur = 1;
        const dateBits = bits.slice(1);
        dateBits.forEach((b) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(b)) start = new Date(b + 'T00:00:00Z');
          else if (/^\d+(?:\.\d+)?[dw]$/.test(b)) dur = Math.max(1, Math.round(parseFloat(b) * (b.endsWith('w') ? 7 : 1)));
        });
        if (!start) start = cursor ? addDays(cursor, 1) : new Date('2027-01-04T00:00:00Z');
        if (!Number.isFinite(start.getTime())) { problems.push('line ' + (idx + 1) + ' has an invalid date'); return; }
        const end = addDays(start, dur - 1);
        cursor = end;
        tasks.push({ name, start, end, dur, id: 't' + (idx + 1) });
      });
      if (!tasks.length) return 'No valid tasks found.';
      const min = new Date(Math.min.apply(null, tasks.map((t) => t.start.getTime())));
      const max = new Date(Math.max.apply(null, tasks.map((t) => t.end.getTime())));
      const out = ['gantt', '  dateFormat YYYY-MM-DD', '  axisFormat %d %b', '  title ' + S(v.title, 'Project plan'), '  section Work'];
      tasks.forEach((t) => out.push('  ' + t.name.replace(/:/g, ' -') + ' :' + t.id + ', ' + ymd(t.start) + ', ' + t.dur + 'd'));
      const table = tasks.map((t) => '  ' + padR(t.name.slice(0, 22), 22) + ymd(t.start) + ' -> ' + ymd(t.end) + '  (' + t.dur + 'd)');
      return ['GANTT PLAN', 'Tasks: ' + tasks.length + '   Span: ' + ymd(min) + ' to ' + ymd(max), 'Calendar days: ' + (Math.round((max - min) / 86400000) + 1), problems.length ? 'Notes: ' + problems.join('; ') : 'All rows parsed cleanly.', '', 'SCHEDULE', table.join('\n'), '', 'MERMAID', out.join('\n')].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 53. bcrypt                                                           */
  /* ------------------------------------------------------------------ */
  const BCRYPT_ALPHABET = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bcryptBytes = (s) => {
    const out = [];
    let bits = 0, value = 0;
    for (const ch of String(s)) {
      const idx = BCRYPT_ALPHABET.indexOf(ch);
      if (idx < 0) throw new Error('invalid bcrypt base64 character');
      value = (value << 6) | idx;
      bits += 6;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  };
  const humanDur = (sec) => {
    if (!FIN(sec) || sec < 0) return 'n/a';
    if (sec < 1) return f(sec * 1000, 0) + ' ms';
    if (sec < 60) return f(sec, 2) + ' s';
    if (sec < 3600) return f(sec / 60, 2) + ' min';
    if (sec < 86400) return f(sec / 3600, 2) + ' h';
    if (sec < 31557600) return f(sec / 86400, 2) + ' days';
    return f(sec / 31557600, 2) + ' years';
  };
  add({
    id: 'b18-qt-root-bcrypt', group: G, cat: 'dev', name: 'bcrypt Hash Auditor',
    desc: 'Inspect a bcrypt hash for version, cost, salt and digest, then estimate guessing resistance.',
    fields: [
      { k: 'hash', l: 'bcrypt hash', t: 'textarea', rows: 3, v: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxhqJ8m8fL5x5mT9Qm4pW1vQ3K6' },
      { k: 'rate', l: 'Guesses per second at cost 12', t: 'number', v: '7' },
      { k: 'policy', l: 'Minimum cost policy', t: 'number', v: '12' }
    ],
    run: safe((v) => {
      const hash = S(v.hash);
      if (!hash) return 'Paste a bcrypt hash.';
      const m = hash.match(/^\$(2[aby])\$(\d{2})\$([./A-Za-z0-9]{22})([./A-Za-z0-9]{31})$/);
      if (!m) return 'That is not a complete bcrypt hash. Expected $2b$12$ + 22-char salt + 31-char digest.';
      const version = m[1];
      const cost = Number(m[2]);
      if (cost < 4 || cost > 31) return 'Bcrypt cost must be between 04 and 31.';
      let salt, digest;
      try { salt = bcryptBytes(m[3]); digest = bcryptBytes(m[4]); } catch (e) { return 'Hash payload error: ' + e.message; }
      const rounds = Math.pow(2, cost);
      const rate = Math.max(0.001, NV(v.rate, 7));
      const perHash = Math.pow(2, cost - 12) / rate;
      const policy = clamp(IV(v.policy, 12), 4, 31);
      const hexSalt = Array.from(salt).slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
      const hexDigest = Array.from(digest).slice(0, 23).map((b) => b.toString(16).padStart(2, '0')).join('');
      const checks = [
        '  version ' + version + ': ' + (version === '2b' ? 'modern and preferred' : version === '2a' ? 'legacy but widely accepted' : 'legacy; prefer 2b'),
        '  cost ' + String(cost).padStart(2, '0') + ': ' + (cost >= policy ? 'meets policy' : 'below policy minimum ' + policy),
        '  salt length: ' + salt.length + ' bytes ' + (salt.length === 16 ? '(correct)' : '(unexpected)'),
        '  digest length: ' + digest.length + ' bytes ' + (digest.length === 23 ? '(correct)' : '(unexpected)'),
        '  total length: ' + hash.length + ' characters'
      ];
      return [
        'BCRYPT HASH AUDIT',
        '  Prefix     : ' + version + '   Cost: ' + cost + '   Rounds: ' + rounds,
        '  Salt (hex) : ' + hexSalt,
        '  Digest hex : ' + hexDigest,
        '',
        'POLICY CHECKS',
        ...checks,
        '',
        'GUESSING RESISTANCE',
        '  Benchmark: ' + f(rate, 2) + ' guesses/s at cost 12',
        '  One hash  : ' + humanDur(perHash),
        '  1 million candidates: ' + humanDur(perHash * 1e6),
        '  1 billion candidates: ' + humanDur(perHash * 1e9)
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 54. cert-decoder                                                     */
  /* ------------------------------------------------------------------ */
  const OID_NAMES = {
    '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU',
    '2.5.4.5': 'serialNumber', '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption', '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
    '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption', '1.2.840.113549.1.1.1': 'rsaEncryption',
    '1.2.840.10045.4.3.2': 'ecdsa-with-SHA256', '1.2.840.10045.4.3.3': 'ecdsa-with-SHA384', '1.2.840.10045.2.1': 'id-ecPublicKey',
    '1.2.840.10045.3.1.7': 'prime256v1', '1.3.132.0.34': 'secp384r1', '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
    '2.5.29.17': 'subjectAltName', '2.5.29.19': 'basicConstraints', '2.5.29.15': 'keyUsage', '2.5.29.14': 'subjectKeyIdentifier',
    '2.5.29.35': 'authorityKeyIdentifier', '2.5.29.37': 'extendedKeyUsage'
  };
  const derRead = (bytes) => {
    const read = (start, limit) => {
      let i = start;
      if (i >= limit) throw new Error('unexpected end of DER data');
      const first = bytes[i++];
      const cls = first >> 6;
      const cons = (first & 0x20) !== 0;
      let tag = first & 0x1f;
      if (tag === 0x1f) {
        tag = 0;
        let b;
        do { if (i >= limit) throw new Error('truncated high tag'); b = bytes[i++]; tag = (tag << 7) | (b & 0x7f); } while (b & 0x80);
      }
      if (i >= limit) throw new Error('missing DER length');
      let len = bytes[i++];
      if (len & 0x80) {
        const n = len & 0x7f;
        if (n === 0) throw new Error('indefinite lengths are not valid DER');
        if (n > 4) throw new Error('DER length is too large');
        len = 0;
        for (let k = 0; k < n; k++) {
          if (i >= limit) throw new Error('truncated DER length');
          len = len * 256 + bytes[i++];
        }
      }
      const vs = i;
      const ve = i + len;
      if (ve > limit) throw new Error('DER value runs past its container');
      const node = { tag, cls, cons, start, vs, ve, source: bytes, children: [] };
      if (cons) {
        let p = vs;
        while (p < ve) {
          const child = read(p, ve);
          node.children.push(child);
          p = child.ve;
        }
      }
      return node;
    };
    return read(0, bytes.length);
  };
  const derBytes = (node) => bytesOf(node);
  let DER_SOURCE = null;
  const bytesOf = (node) => (node.source || DER_SOURCE).slice(node.vs, node.ve);
  const derOid = (node) => {
    const b = bytesOf(node);
    if (!b.length) return '';
    const parts = [Math.floor(b[0] / 40), b[0] % 40];
    let v = 0;
    for (let i = 1; i < b.length; i++) {
      v = v * 128 + (b[i] & 0x7f);
      if (!(b[i] & 0x80)) { parts.push(v); v = 0; }
    }
    return parts.join('.');
  };
  const derText = (node) => dec(bytesOf(node));
  const derHex = (node) => Array.from(bytesOf(node)).map((b) => b.toString(16).padStart(2, '0')).join(':');
  const derTime = (node) => {
    const s = derText(node).replace(/Z$/, '');
    if (/^\d{12}$/.test(s)) {
      const yy = Number(s.slice(0, 2));
      return (yy >= 50 ? '19' : '20') + s.slice(0, 2) + '-' + s.slice(2, 4) + '-' + s.slice(4, 6) + ' ' + s.slice(6, 8) + ':' + s.slice(8, 10) + ':' + s.slice(10, 12) + ' UTC';
    }
    const m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
    return m ? m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5] + ':' + m[6] + ' UTC' : s;
  };
  const derName = (node) => {
    const parts = [];
    node.children.forEach((set) => {
      set.children.forEach((seq) => {
        if (seq.children.length >= 2) {
          const oid = derOid(seq.children[0]);
          const name = OID_NAMES[oid] || oid;
          parts.push(name + '=' + derText(seq.children[1]));
        }
      });
    });
    return parts;
  };
  const parseCert = (b64) => {
    const clean = String(b64).replace(/-----BEGIN[^-]+-----/g, '').replace(/-----END[^-]+-----/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
    const bytes = b64ToBytes(clean);
    DER_SOURCE = bytes;
    const root = derRead(bytes);
    const cert = root.tag === 16 && root.children.length >= 3 ? root : root.children[0];
    if (!cert || !cert.children || cert.children.length < 3) throw new Error('certificate sequence is too short');
    const tbs = cert.children[0];
    const sigAlg = cert.children[1];
    const sigVal = cert.children[2];
    let idx = 0;
    let version = 'v1';
    if (tbs.children[0].cls === 2 && tbs.children[0].tag === 0) {
      const v = tbs.children[0].children[0];
      version = 'v' + (Number(derHex(v).replace(/:/g, '')) + 1);
      idx = 1;
    }
    const serial = tbs.children[idx++];
    idx++; /* inner signature AlgorithmIdentifier */
    const issuer = tbs.children[idx++];
    const validity = tbs.children[idx++];
    const subject = tbs.children[idx++];
    const spki = tbs.children[idx++];
    const extensions = tbs.children.slice(idx).find((n) => n.cls === 2 && n.tag === 3);
    const sigOid = sigAlg.children && sigAlg.children[0] ? derOid(sigAlg.children[0]) : '';
    const sanNames = [];
    let basic = '';
    if (extensions && extensions.children[0]) {
      extensions.children[0].children.forEach((ext) => {
        if (!ext.children || ext.children.length < 2) return;
        const oid = derOid(ext.children[0]);
        const oct = ext.children[ext.children.length - 1];
        if (oid === '2.5.29.17' && oct.tag === 0x04) {
          try {
            const inner = derRead(bytesOf(oct));
            inner.children.forEach((gn) => {
              if (gn.cls === 2 && gn.tag === 2) sanNames.push('DNS:' + dec(bytesOf(gn)));
              else if (gn.cls === 2 && gn.tag === 7) {
                const ip = Array.from(bytesOf(gn));
                sanNames.push('IP:' + ip.join('.'));
              }
            });
          } catch (e) { /* ignore malformed SAN */ }
        }
        if (oid === '2.5.29.19' && oct.tag === 0x04) {
          try {
            const inner = derRead(bytesOf(oct));
            const seq = inner;
            basic = 'parsed';
            if (seq.children && seq.children.length) {
              const ca = seq.children.find((x) => x.tag === 0x01);
              if (ca) basic = (bytesOf(ca)[0] ? 'CA: true' : 'CA: false');
            }
          } catch (e) { basic = 'unreadable'; }
        }
      });
    }
    return {
      version, serial: derHex(serial), issuer: derName(issuer), subject: derName(subject),
      notBefore: derTime(validity.children[0]), notAfter: derTime(validity.children[1]),
      sigOid, sigName: OID_NAMES[sigOid] || sigOid, sigBytes: bytesOf(sigVal).length - 1,
      spkiOid: spki.children[0] ? derOid(spki.children[0].children[0]) : '', spkiName: '', sanNames, basic,
      certBytes: bytes.length
    };
  };
  add({
    id: 'b18-qt-root-cert-decoder', group: G, cat: 'dev', name: 'X.509 Certificate Decoder',
    desc: 'Decode a DER or PEM certificate into subject, issuer, validity, public-key and SAN fields.',
    fields: [
      { k: 'pem', l: 'Certificate PEM or base64 body', t: 'textarea', rows: 6, v: 'MIIEJjCCAw6gAwIBAgIUIYkcAKvO4NKTPXzluMptFXAr8LcwDQYJKoZIhvcNAQELBQAwgYIxCzAJBgNVBAYTAklOMRIwEAYDVQQIDAlSYWphc3RoYW4xETAPBgNVBAcMCEJoaWx3YXJhMRowGAYDVQQKDBFTcGxpdENyYWZ0IFN0dWRpbzEOMAwGA1UECwwFVG9vbHMxIDAeBgNVBAMMF3Rvb2xzLnNwbGl0Y3JhZnQuc3R1ZGlvMB4XDTI3MDEwMjA3MDAzMFoXDTI4MDEwMjA3MDAzMFowgYIxCzAJBgNVBAYTAklOMRIwEAYDVQQIDAlSYWphc3RoYW4xETAPBgNVBAcMCEJoaWx3YXJhMRowGAYDVQQKDBFTcGxpdENyYWZ0IFN0dWRpbzEOMAwGA1UECwwFVG9vbHMxIDAeBgNVBAMMF3Rvb2xzLnNwbGl0Y3JhZnQuc3R1ZGlvMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAnS37sk0g0mFCj4cXNAs2kFcFyL8qaz+ii4GOyEM+xmk9G1rs7bqBDs5YoPQHenCTqC4ayyI1EGgVggIEmQW4VxQBs02udy1ikzR2oS34Q8Ew+CuxaN3aa9/qhRx6Fj18/Sua9Jw3yRGUe0vCZNav+nu8gbVwM3Vogpu5isMbuAsS2Xj2WeIssDP60RlLwxTUCIWYtteuxu0XmX+RtOv3hUYmzZgLtKE11sm9g4WXL8mXYJGr4w4y/E7xNdRuj19cG8CxNihmoJZ/kOIsDHUg6EYiYrHJJwTPLUmjfT5LIlDjvOutgas0JkJAfs34ljQQbdGq4f3/3tc5kYLpXnAxgwIDAQABo4GRMIGOMB0GA1UdDgQWBBRotDDysjJq4JO/2O7xUdVDXtXGyzAfBgNVHSMEGDAWgBRotDDysjJq4JO/2O7xUdVDXtXGyzAPBgNVHRMBAf8EBTADAQH/MDsGA1UdEQQ0MDKCF3Rvb2xzLnNwbGl0Y3JhZnQuc3R1ZGlvghFzcGxpdGNyYWZ0LnN0dWRpb4cEfwAAATANBgkqhkiG9w0BAQsFAAOCAQEAchPaqfcY3GewOvpd5BkTKGgKKj2eMlMgWq4VIedv5xLaOVF/+p0s9GFchp+M8jj+kek+KDFie+6Byn3Ofj4wzyJunTBvyAEw6DqKGj0BtR4jTmjtcf75RIGKhBsM2CvcXwGiUYSlGdWQNxXnyvztn/xeiScqT4D9hW5+cG7PFIRmrHXHsRPaonpB3S0jz8xwD9ZJdgUzbiKgn4/8lwsDznpsJNdSG5Sn1RzgM4T4f+n4Ic11uvm91hAD6MXcbfdNFBeyYM4tFChPC1SHQtz1sgaddg3xK2cAXvCN4Cf7RHLDiLVOJLS4OlUnaH3/gxksmv/lwm3VfVWhQlAvRBa0gQ==' }
    ],
    run: safe((v) => {
      const src = S(v.pem);
      if (!src.trim()) return 'Paste a PEM certificate or its base64 body.';
      let c;
      try { c = parseCert(src); } catch (e) { return 'Certificate decode failed: ' + e.message; }
      const spkiName = OID_NAMES[c.spkiOid] || c.spkiOid || 'unknown';
      const san = c.sanNames.length ? c.sanNames : ['(none listed)'];
      return [
        'X.509 CERTIFICATE',
        '  Version      : ' + c.version,
        '  Serial       : ' + c.serial,
        '  Signature    : ' + c.sigName + ' (' + c.sigOid + ')',
        '  Signature sz : ' + c.sigBytes + ' bytes',
        '  Public key   : ' + spkiName + ' (' + c.spkiOid + ')',
        '  DER size     : ' + c.certBytes + ' bytes',
        '',
        'SUBJECT',
        ...c.subject.map((x) => '  ' + x),
        '',
        'ISSUER',
        ...c.issuer.map((x) => '  ' + x),
        '',
        'VALIDITY',
        '  Not before : ' + c.notBefore,
        '  Not after  : ' + c.notAfter,
        '',
        'SUBJECT ALT NAMES',
        ...san.map((x) => '  ' + x),
        '',
        'BASIC CONSTRAINTS',
        '  ' + (c.basic || 'not present')
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 55. code-screenshot                                                  */
  /* ------------------------------------------------------------------ */
  const codeHl = (code) => {
    const kw = 'const|let|var|function|return|if|else|for|while|class|new|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|switch|case|break|continue|do|in|of|this|null|undefined|true|false|void|yield|static|get|set';
    const re = new RegExp('(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`)|(\\b(?:' + kw + ')\\b)|(\\b\\d+(?:\\.\\d+)?\\b)', 'g');
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code))) {
      out += escHtml(code.slice(last, m.index));
      const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
      out += '<tspan fill="' + (cls === 'c' ? '#7c8b9b' : cls === 's' ? '#a5d6a7' : cls === 'k' ? '#c792ea' : '#f6c177') + '">' + escHtml(m[0]) + '</tspan>';
      last = m.index + m[0].length;
    }
    out += escHtml(code.slice(last));
    return out;
  };
  add({
    id: 'b18-qt-root-code-screenshot', group: G, cat: 'dev', name: 'Code Card Screenshot',
    desc: 'Render syntax-coloured code as a self-contained SVG card suitable for screenshots.',
    fields: [
      { k: 'code', l: 'Code', t: 'textarea', rows: 9, v: 'function sumTools(prices) {\n  // keep only usable numbers\n  const clean = prices.filter((p) => Number.isFinite(p));\n  return clean.reduce((total, p) => total + p, 0);\n}\n\nsumTools([12, 18, 9]);' },
      { k: 'title', l: 'Card title', t: 'text', v: 'tools.js' },
      { k: 'width', l: 'Width (px)', t: 'number', v: '680' }
    ],
    run: safe((v) => {
      const code = S(v.code);
      if (!code.trim()) return 'Paste some code.';
      const w = clamp(IV(v.width, 680), 320, 1200);
      const lines = code.replace(/\t/g, '  ').split('\n');
      const maxLen = Math.max.apply(null, lines.map((l) => l.length).concat([12]));
      const fontSize = clamp(Math.floor((w - 56) / Math.max(12, maxLen) * 1.7), 9, 15);
      const lineH = fontSize + 8;
      const h = 66 + lines.length * lineH + 24;
      const title = escHtml(S(v.title, 'code'));
      const rows = lines.map((line, i) => '<text x="26" y="' + (74 + i * lineH) + '" xml:space="preserve" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="' + fontSize + '" fill="#e6edf3">' + codeHl(line) + '</text>');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '"><rect width="' + w + '" height="' + h + '" rx="14" fill="#0d1117"/><rect width="' + w + '" height="40" rx="14" fill="#161b22"/><circle cx="26" cy="20" r="5" fill="#ff5f56"/><circle cx="44" cy="20" r="5" fill="#ffbd2e"/><circle cx="62" cy="20" r="5" fill="#27c93f"/><text x="' + (w / 2) + '" y="25" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#8b949e">' + title + '</text>' + rows.join('') + '</svg>';
      return ['CODE CARD', 'Lines: ' + lines.length + '   Width: ' + w + '   Height: ' + h, 'Font size: ' + fontSize + 'px   Characters: ' + code.length, '', 'SVG', svg].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 56. html-markdown                                                    */
  /* ------------------------------------------------------------------ */
  const htmlUnescape = (s) => String(s).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, body) => {
    if (body[0] === '#') {
      const cp = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return ENT[body] !== undefined ? ENT[body] : m;
  });
  add({
    id: 'b18-qt-root-html-markdown', group: G, cat: 'text', name: 'HTML to Markdown',
    desc: 'Convert ordinary article HTML into Markdown headings, lists, links, emphasis and code.',
    fields: [
      { k: 'html', l: 'HTML input', t: 'textarea', rows: 9, v: '<article><h1>Shipping notes</h1><p>A <strong>small</strong> release with <em>clear</em> copy and a <a href="https://example.com/guide">guide</a>.</p><ul><li>Faster startup</li><li>Fewer errors</li></ul><blockquote>Ship the useful part first.</blockquote><pre><code>console.log("ready");</code></pre></article>' }
    ],
    run: safe((v) => {
      const src = S(v.html);
      if (!src.trim()) return 'Paste HTML.';
      let s = src.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
      s = s.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (m, code) => '\n\n```\n' + htmlUnescape(code).trim() + '\n```\n\n');
      s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (m, n, t) => '\n\n' + '#'.repeat(Number(n)) + ' ' + htmlUnescape(t.replace(/<[^>]+>/g, '')).trim() + '\n\n');
      s = s.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (m, t) => '\n\n> ' + htmlUnescape(t.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() + '\n\n');
      s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (m, t) => '- ' + htmlUnescape(t.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim() + '\n');
      s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, (m, tag, t) => '**' + t + '**');
      s = s.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, (m, tag, t) => '*' + t + '*');
      s = s.replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (m, href, t) => '[' + t.replace(/<[^>]+>/g, '') + '](' + href + ')');
      s = s.replace(/<img[^>]*alt=["']([^"']*)["'][^>]*src=["']([^"']+)["'][^>]*>/gi, (m, alt, src2) => '![' + alt + '](' + src2 + ')');
      s = s.replace(/<br\s*\/?>/gi, '\n');
      s = s.replace(/<\/(p|div|section|article|ul|ol|table|tr)>/gi, '\n\n');
      s = s.replace(/<[^>]+>/g, '');
      s = htmlUnescape(s);
      s = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      return ['HTML TO MARKDOWN', 'Input characters: ' + src.length, 'Output characters: ' + s.length, 'Headings: ' + (s.match(/^#{1,6} /gm) || []).length + '   List items: ' + (s.match(/^- /gm) || []).length, '', s].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 57. totp                                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-totp', group: G, cat: 'dev', name: 'TOTP Code Generator',
    desc: 'Generate a time-based one-time password from a Base32 secret using Web Crypto HMAC.',
    fields: [
      { k: 'secret', l: 'Base32 secret', t: 'text', v: 'JBSWY3DPEHPK3PXP' },
      { k: 'digits', l: 'Digits', t: 'select', v: '6', opts: ['6', '7', '8'] },
      { k: 'period', l: 'Period (seconds)', t: 'number', v: '30' },
      { k: 'algo', l: 'Algorithm', t: 'select', v: 'SHA-1', opts: ['SHA-1', 'SHA-256', 'SHA-512'] }
    ],
    run: safe(async (v) => {
      const secret = S(v.secret).replace(/\s+/g, '');
      if (!secret) return 'Enter a Base32 secret.';
      let keyBytes;
      try { keyBytes = b32d(secret); } catch (e) { return 'Secret problem: ' + e.message; }
      const digits = clamp(IV(v.digits, 6), 6, 8);
      const period = clamp(IV(v.period, 30), 10, 120);
      const algo = S(v.algo, 'SHA-1');
      const c = globalThis.crypto;
      if (!c || !c.subtle) return 'Web Crypto is not available in this browser context.';
      const counter = Math.floor(Date.now() / 1000 / period);
      const buf = new ArrayBuffer(8);
      const dv = new DataView(buf);
      dv.setUint32(0, Math.floor(counter / 4294967296));
      dv.setUint32(4, counter >>> 0);
      const key = await c.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: algo }, false, ['sign']);
      const sig = new Uint8Array(await c.subtle.sign('HMAC', key, buf));
      const off = sig[sig.length - 1] & 15;
      const bin = ((sig[off] & 0x7f) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3];
      const code = String(bin % Math.pow(10, digits)).padStart(digits, '0');
      const remain = period - (Math.floor(Date.now() / 1000) % period);
      const label = 'SplitCraft:user';
      const uri = 'otpauth://totp/' + encodeURIComponent(label) + '?secret=' + secret + '&issuer=SplitCraft&algorithm=' + algo.replace('-', '') + '&digits=' + digits + '&period=' + period;
      return [
        'TOTP CODE',
        '  Code       : ' + code,
        '  Valid for  : ' + remain + ' s',
        '  Counter    : ' + counter,
        '  Digits     : ' + digits + '   Period: ' + period + ' s   Algorithm: ' + algo,
        '  Secret size: ' + keyBytes.length + ' bytes',
        '',
        'OTPAUTH URI',
        uri
      ].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 58. certificate                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-certificate', group: G, cat: 'text', name: 'Certificate of Completion Maker',
    desc: 'Lay out a printable certificate of completion with a reference code and date check.',
    fields: [
      { k: 'recipient', l: 'Recipient', t: 'text', v: 'Phone User 5018' },
      { k: 'course', l: 'Course or achievement', t: 'text', v: 'Browser Tool Fundamentals' },
      { k: 'issuer', l: 'Issuer', t: 'text', v: 'SplitCraft Studio' },
      { k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' },
      { k: 'style', l: 'Layout', t: 'select', v: 'Formal', opts: ['Formal', 'Compact'] }
    ],
    run: safe((v) => {
      const recipient = S(v.recipient);
      const course = S(v.course);
      if (!recipient || !course) return 'Recipient and course are required.';
      const d = parseDate(T(v.date));
      const dateText = d ? String(d.getFullYear()) + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') : S(v.date, 'undated');
      const issuer = S(v.issuer, 'SplitCraft Studio');
      const ref = 'SC-' + fnv(recipient + '|' + course + '|' + dateText).toString(36).toUpperCase().padStart(7, '0');
      const width = 64;
      const center = (s) => {
        const t = s.length > width - 4 ? s.slice(0, width - 7) + '...' : s;
        const left = Math.floor((width - t.length) / 2);
        return '|' + ' '.repeat(left) + t + ' '.repeat(width - left - t.length) + '|';
      };
      const line = '+' + '-'.repeat(width) + '+';
      const out = [line, center('CERTIFICATE OF COMPLETION'), line, center(''), center('This certifies that'), center(''), center(recipient), center(''), center('has completed'), center(''), center(course), center(''), center('Issued by ' + issuer), center('Date: ' + dateText), center('Reference: ' + ref), line];
      if (v.style === 'Compact') {
        return ['CERTIFICATE', '', 'Certificate of Completion', 'Recipient: ' + recipient, 'Achievement: ' + course, 'Issuer: ' + issuer, 'Date: ' + dateText, 'Reference: ' + ref, '', 'Verify the reference against the issuer record.'].join('\n');
      }
      return ['CERTIFICATE', '', out.join('\n'), '', 'Reference: ' + ref + '   Width: ' + width + ' characters'].join('\n');
    })
  });

  /* ------------------------------------------------------------------ */
  /* 59. wechat-format                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-root-wechat-format', group: G, cat: 'text', name: 'WeChat Article Formatter',
    desc: 'Convert Markdown into inline-styled HTML sections suited to a WeChat article draft.',
    fields: [
      { k: 'md', l: 'Markdown draft', t: 'textarea', rows: 8, v: '# Three small tools\n\nA **cleaner**, a **counter**, and a **formatter**. Each one does a single job.\n\n- Remove stray spaces\n- Measure reading time\n- Keep code readable\n\n> Small is a feature, not a compromise.\n\nRead the [field notes](https://example.com/notes) for the full reasoning.' },
      { k: 'accent', l: 'Accent colour', t: 'text', v: '#4f46e5' },
      { k: 'size', l: 'Body text size (px)', t: 'number', v: '16' }
    ],
    run: safe((v) => {
      const src = S(v.md);
      if (!src.trim()) return 'Paste a Markdown draft.';
      const accent = /^#[0-9a-f]{3,8}$/i.test(T(v.accent)) ? T(v.accent) : '#4f46e5';
      const size = clamp(IV(v.size, 16), 12, 22);
      let html = mdToHtml(src);
      const style = (tag, css) => {
        html = html.replace(new RegExp('<' + tag + '>', 'g'), '<' + tag + ' style="' + css + '">');
      };
      style('h1', 'font-size:26px;line-height:1.35;margin:26px 0 14px;color:#1f2937;font-weight:700;');
      style('h2', 'font-size:21px;line-height:1.4;margin:24px 0 12px;color:' + accent + ';font-weight:700;');
      style('h3', 'font-size:18px;line-height:1.45;margin:20px 0 10px;color:#1f2937;font-weight:700;');
      style('p', 'font-size:' + size + 'px;line-height:1.9;margin:0 0 16px;color:#374151;letter-spacing:0.2px;');
      style('blockquote', 'margin:20px 0;padding:12px 16px;border-left:3px solid ' + accent + ';background:#f6f7fb;color:#4b5563;font-size:' + size + 'px;line-height:1.8;');
      style('ul', 'margin:0 0 16px;padding-left:22px;font-size:' + size + 'px;line-height:1.9;color:#374151;');
      style('ol', 'margin:0 0 16px;padding-left:22px;font-size:' + size + 'px;line-height:1.9;color:#374151;');
      style('li', 'margin:6px 0;');
      style('code', 'background:#eef2ff;color:' + accent + ';border-radius:4px;padding:2px 5px;font-size:0.92em;');
      style('a', 'color:' + accent + ';text-decoration:none;border-bottom:1px solid ' + accent + ';');
      html = html.replace(/<pre><code[^>]*>/g, '<pre style="overflow:auto;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:14px 16px;font-size:13px;line-height:1.7;margin:18px 0;"><code>');
      html = html.replace(/<img /g, '<img style="max-width:100%;border-radius:8px;display:block;margin:18px auto;" ');
      const body = '<section style="max-width:680px;margin:0 auto;padding:8px 4px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',sans-serif;">\n' + html + '\n</section>';
      return ['WECHAT ARTICLE HTML', 'Body size: ' + size + 'px   Accent: ' + accent, 'Characters: ' + body.length + '   Sections: ' + (body.match(/<section/g) || []).length, 'Headings: ' + (body.match(/<h[1-6]/g) || []).length + '   Paragraphs: ' + (body.match(/<p /g) || []).length, '', body].join('\n');
    })
  });

})();
