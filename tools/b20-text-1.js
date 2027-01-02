(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ============================================================
     Local text/formatting helpers (no DOM, no network)
     ============================================================ */
  const head = (t) => String(t) + '\n' + '='.repeat(Math.max(10, Math.min(String(t).length, 62)));
  const sub = (t) => String(t) + '\n' + '-'.repeat(Math.max(6, Math.min(String(t).length, 62)));
  const kv = (k, val, w = 30) => {
    const label = String(k);
    return (label.length >= w ? label + ' ' : label.padEnd(w)) + String(val);
  };
  const pad2 = (n) => String(Math.trunc(Math.abs(Number(n) || 0))).padStart(2, '0');
  const fx = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return '0';
    if (r !== 0 && (Math.abs(r) >= 1e12 || Math.abs(r) < 1e-6)) return r.toExponential(Math.min(6, Math.max(0, d)));
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const int = (x) => {
    const r = Math.round(Number(x));
    return Number.isFinite(r) ? r.toLocaleString('en-IN') : '0';
  };
  const txt = (v, fb = '') => {
    const s = v == null ? '' : String(v);
    return s.length ? s : fb;
  };
  const oneline = (s, max = 0) => {
    const out = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return max > 0 && out.length > max ? out.slice(0, Math.max(0, max - 1)) + '…' : out;
  };
  const clip = (s, n = 60) => {
    const t = String(s == null ? '' : s);
    return t.length > n ? t.slice(0, n) + '…' : t;
  };
  const words = (s) => String(s == null ? '' : s).trim().split(/\s+/).filter(Boolean);
  const wc = (s) => words(s).length;
  const bullets = (arr) => arr.filter((x) => String(x).length > 0).map((x) => '  - ' + x);
  const wrap = (s, width) => {
    const w = clamp(Math.round(Number(width) || 40), 8, 400);
    const src = String(s == null ? '' : s).replace(/\r\n/g, '\n');
    const out = [];
    src.split('\n').forEach((para) => {
      if (!para.trim()) { out.push(''); return; }
      let line = '';
      para.trim().split(/\s+/).forEach((word) => {
        if (!line.length) line = word;
        else if (line.length + 1 + word.length <= w) line += ' ' + word;
        else { out.push(line); line = word; }
      });
      if (line.length) out.push(line);
    });
    return out;
  };
  const median = (arr) => {
    const a = arr.filter((x) => Number.isFinite(x)).slice().sort((p, q) => p - q);
    if (!a.length) return 0;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  };
  const pctStr = (part, whole, d = 1) => {
    const p = safeDiv(Number(part) || 0, Number(whole) || 0, 0) * 100;
    return fx(p, d) + '%';
  };
  const repeatChar = (c, n) => {
    const k = clamp(Math.round(Number(n) || 0), 0, 5000);
    return c.repeat(k);
  };
  const scaleBar = (x, max, width = 24) => {
    const m = Number(max);
    const v = Number(x);
    const ratio = m > 0 && Number.isFinite(v) ? clamp(v / m, 0, 1) : 0;
    const n = Math.round(ratio * width);
    return repeatChar('#', n) + repeatChar('.', width - n);
  };
  const rng = (seed) => {
    let a = (Number(seed) || 1) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const utf8 = (s) => {
    const str = String(s == null ? '' : s);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff) {
        const d = str.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
        else c = 0xfffd;
      } else if (c >= 0xdc00 && c <= 0xdfff) c = 0xfffd;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  };
  const bytesToHex = (b) => b.map((x) => (x < 16 ? '0' : '') + x.toString(16)).join('');
  const utf16le = (s) => {
    const str = String(s == null ? '' : s);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      out.push(c & 255, (c >> 8) & 255);
    }
    return out;
  };
  const latin1 = (s) => {
    const str = String(s == null ? '' : s);
    const out = [];
    for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i) & 255);
    return out;
  };

  /* ---------- CRC32 ---------- */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  /* ---------- SHA-256 (used for webhook signatures) ---------- */
  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const sha256Bytes = (bytes) => {
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const msg = bytes.slice();
    const bitLen = bytes.length * 8;
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    const hi = Math.floor(bitLen / 4294967296);
    const lo = bitLen >>> 0;
    msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    msg.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    const w = new Array(64);
    for (let off = 0; off < msg.length; off += 64) {
      for (let i = 0; i < 16; i++) {
        const j = off + i * 4;
        w[i] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
        const mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    const out = [];
    H.forEach((x) => out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255));
    return out;
  };
  function rotr32(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }
  const hmacSha256Hex = (keyBytes, msgBytes) => {
    let k = keyBytes.slice();
    if (k.length > 64) k = sha256Bytes(k);
    while (k.length < 64) k.push(0);
    const inner = [], outer = [];
    for (let i = 0; i < 64; i++) { inner.push(k[i] ^ 0x36); outer.push(k[i] ^ 0x5c); }
    return bytesToHex(sha256Bytes(outer.concat(sha256Bytes(inner.concat(msgBytes)))));
  };

  /* ---------- Keccak / SHA-3 ---------- */
  const M64 = (1n << 64n) - 1n;
  const rotl64 = (x, n) => {
    const k = BigInt(n % 64);
    if (k === 0n) return x & M64;
    return ((x << k) | (x >> (64n - k))) & M64;
  };
  const KECCAK_RC = [
    0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
    0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
    0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
    0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
    0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
    0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n
  ];
  const KECCAK_ROT = [
    [0, 36, 3, 41, 18],
    [1, 44, 10, 45, 2],
    [62, 6, 43, 15, 61],
    [28, 55, 25, 21, 56],
    [27, 20, 39, 8, 14]
  ];
  const keccakF = (A) => {
    for (let round = 0; round < 24; round++) {
      const C = [];
      for (let x = 0; x < 5; x++) C[x] = A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20];
      for (let x = 0; x < 5; x++) {
        const D = C[(x + 4) % 5] ^ rotl64(C[(x + 1) % 5], 1);
        for (let y = 0; y < 5; y++) A[x + 5 * y] = (A[x + 5 * y] ^ D) & M64;
      }
      const B = new Array(25).fill(0n);
      for (let x = 0; x < 5; x++) {
        for (let y = 0; y < 5; y++) {
          B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl64(A[x + 5 * y], KECCAK_ROT[x][y]);
        }
      }
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 5; x++) {
          const n1 = B[((x + 1) % 5) + 5 * y];
          const n2 = B[((x + 2) % 5) + 5 * y];
          A[x + 5 * y] = (B[x + 5 * y] ^ ((~n1 & M64) & n2)) & M64;
        }
      }
      A[0] = (A[0] ^ KECCAK_RC[round]) & M64;
    }
    return A;
  };
  const keccakDigest = (bytes, bits) => {
    const rate = bits === 512 ? 72 : 136;
    const pad = 0x06;
    const msg = bytes.slice();
    msg.push(pad);
    while (msg.length % rate !== rate - 1) msg.push(0);
    msg.push(0x80);
    const A = new Array(25).fill(0n);
    for (let off = 0; off < msg.length; off += rate) {
      for (let i = 0; i < rate / 8; i++) {
        let lane = 0n;
        for (let b = 7; b >= 0; b--) lane = (lane << 8n) | BigInt(msg[off + i * 8 + b]);
        A[i] = (A[i] ^ lane) & M64;
      }
      keccakF(A);
    }
    const outBytes = bits / 8;
    const out = [];
    for (let i = 0; i < outBytes / 8; i++) {
      let lane = A[i];
      for (let b = 0; b < 8; b++) { out.push(Number(lane & 0xffn)); lane >>= 8n; }
    }
    return out;
  };

  /* ---------- base64 helpers ---------- */
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const b64decode = (raw) => {
    let s = String(raw == null ? '' : raw).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    const bad = [];
    for (let i = 0; i < s.length; i++) {
      if (B64.indexOf(s[i]) < 0 && s[i] !== '=') bad.push({ ch: s[i], at: i });
    }
    const stripped = s.replace(/=+$/, '');
    const bytes = [];
    let buffer = 0;
    let bits = 0;
    for (let i = 0; i < stripped.length; i++) {
      const val = B64.indexOf(stripped[i]);
      if (val < 0) continue;
      buffer = (buffer << 6) | val;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        bytes.push((buffer >> bits) & 0xff);
      }
    }
    return { bytes, bad, cleaned: s, padding: (s.match(/=+$/) || [''])[0].length };
  };
  const sniffImage = (bytes) => {
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'PNG';
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG';
    if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'GIF';
    if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'WEBP';
    if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) return 'BMP';
    if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) return 'ICO';
    return '';
  };

  /* ============================================================
     Word lists (curated, used by the lexical tools)
     ============================================================ */
  const WORDS5 = ('about above abuse actor acute admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter among anger angle angry apart apple apply arena argue arise armor array arrow aside asset audio audit avoid awake award aware badly baker basic basis beach began begin begun being below bench birth black blade blame blank blast blend blind block blood board boost booth bound brain brand brass brave bread break breed brick bride brief bring broad broke brown brush build built burst buyer cabin cable camel canal candy carry catch cause cease chain chair chalk chaos charm chart chase cheap check cheek cheer chess chest chief child chips choir chose civil claim class clean clear clerk click cliff climb clock close cloth cloud coach coast color couch cough could count court cover craft crane crash cream crime crisp cross crowd crown crude cruel crush curve cycle daily dairy dance dated dealt death debut delay delta dense depth dirty dozen draft drain drama drank drawn dream dress dried drift drill drink drive drove dying eager early earth eight elbow elder elect elite empty enemy enjoy enter entry equal error essay event every exact exist extra faint fairy faith false fancy fatal fault favor feast fence ferry fewer field fifth fifty fight final first fixed flash fleet flesh float flock flood floor flour fluid focus force forge forth forty forum found frame frank fraud fresh front frost fruit fully funny giant given glass globe glory glove going grace grade grain grand grant grape graph grass grave great green greet grief gross group grove grown guard guess guest guide happy harsh heart heavy hedge hello hence horse hotel house human humor ideal image index inner input issue joint judge juice known label labor large laser later laugh layer learn lease least leave legal lemon level light limit linen links liver lobby local logic loose lover lower loyal lucky lunch magic major maker maple march match maybe mayor meant medal media mercy merge merit metal meter midst might minor minus mixed model money month moral motor mount mouse mouth movie music needs never newly night noble noise north novel nurse ocean offer often olive onset opera orbit order organ other ought outer owner paint panel paper party pasta patch pause peace penny phase phone photo piano piece pilot pitch place plain plane plant plate plaza point polar porch pound power press price pride prime print prior prize proof proud prove queen query quick quiet quite quota quote radar radio raise rally ranch range rapid ratio reach react ready realm rebel refer reign relax reply rider ridge rifle right rigid rinse rival river roast robin robot rocky roman rough round route royal rural sadly saint salad sales sauce scale scene scope score sense serve seven shade shake shall shame shape share sharp sheep sheet shelf shell shift shine shirt shock shoot shore short shown sight silly since sixth sixty skill slave sleep slice slide slope small smart smell smile smoke snake solid solve sorry sound south space spare spark speak speed spell spend spent spice spine spite split spoke sport spray squad staff stage stake stand start state steam steel stick still stock stone stood store storm story strip stuck study stuff style sugar suite sunny super sushi swear sweat sweep sweet swift swing sword table taste teach teeth tempo tenth thank theft their theme there these thick thief thing think third those three threw throw thumb tiger tight timer tired title today token tooth topic total touch tough tower track trade train trait treat trend trial tribe trick tried troop truck truly trunk trust truth twice twist ultra uncle under union unity until upper upset urban usage usual valid value vapor vault video virus visit vital vivid vocal voice voter wagon waste watch water weary weigh weird whale wheat wheel where which while white whole whose widow width witch woman women world worry worse worst worth would wound write wrong wrote yacht yield young youth zebra zones')
    .split(' ');
  const WORDS4 = ('able acid aged also area army away baby back ball band bank barn base bath bear beat been beer bell belt bend best bike bill bind bird blow blue boat body boil bold bolt bond bone book boom boot born boss both bowl bulk burn bush busy cake call calm came camp card care case cash cast cave cell chat chef chip city clay clip club coal coat code coin cold come cook cool cope copy cord core cost crew crop dark data date dawn days dead deal dear debt deep deny desk dial diet disc disk does done door dose down draw drew drop drug dual duke dust duty each earn ease east easy edge else even ever evil exit face fact fail fair fall farm fast fate fear feed feel feet fell felt file fill film find fine fire firm fish five flat flow food foot form fort four free from fuel full fund gain game gate gave gear gift girl give glad goal goes gold golf gone good gray grew grey grow gulf hair half hall hand hang hard harm hate have head hear heat held hell help here hero high hill hire hold hole holy home hope host hour huge hung hunt hurt idea inch into iron item jack join jump jury just keen keep kept kick kill kind king knee knew know lack lady laid lake land lane last late lawn lead leaf lean left legs less life lift like line link list live load loan lock long look lord lose loss lost love luck made mail main make male many mark mass meal mean meat meet menu mere mike mile milk mill mind mine miss mode mood moon more most move much must name navy near neck need news next nice nine none nose note okay once only onto open oral over pace pack page paid pain pair palm park part pass past path peak pick pink pipe plan play plot plug plus poem poet poll pool poor port post pull pure push race rail rain rank rare rate read real rear rely rent rest rice rich ride ring rise risk road rock role roll roof room root rose rule rush safe said sake sale salt same sand save seat seed seek seem seen self sell send sent ship shop shot show shut sick side sigh sign site size skin slip slow snow soft soil sold sole some song soon sort soul spot star stay step stop such suit sure take tale talk tall tank tape task team tear tell tend term test than that them then they thin this thus till time tiny told toll tone took tool tore tour town tree trip true tube turn twin type unit upon used user vary vast very vice view vote wage wait wake walk wall want ward warm warn wash wave ways weak wear week well went were west what when whom wide wife wild will wind wine wing wire wise wish with wood word wore work yard yeah year your zero zone')
    .split(' ');
  const WORDS3 = ('act add age ago aid aim air all and any ape apt arc are arm art ash ask ate awe axe bad bag ban bar bat bay bed bee beg bet bid big bin bit boa bog bow box boy bud bug bun bus but buy cab cad cam can cap car cat cob cod cog cop cot cow coy cry cub cue cup cut dab dad dam day den dew die dig dim din dip doe dog dot dry dub due dug duo dye ear eat ebb eel egg ego elf elk elm emu end era err eve ewe eye fad fan far fat fax fed fee few fib fig fin fir fit fix flu fly foe fog for fox fry fun fur gag gap gas gel gem get gig gin gum gun gut guy gym had ham has hat hay hem hen her hew hex hid him hip his hit hoe hog hop hot how hub hue hug hum hut ice icy ilk ill imp ink inn ion ire irk its ivy jab jam jar jaw jet jig job jog jot joy jug jut keg key kid kin kit lab lad lag lap law lax lay led leg let lid lie lip lit log lot low lug mad man map mar mat maw may men met mew mid mix mob mop mow mud mug mum nab nag nap net new nib nil nip nod nor not now nun nut oak oar oat odd ode off oft oil old one opt orb ore our out owe owl own pad pal pan par pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pop pot pry pub pug pun pup put rag raid ram ran rap rat raw ray red ref rev rib rid rig rim rip rob rod roe rot row rub rug rum run rut rye sad sag sap sat saw say sea see set sew she shy sin sip sir sit six ski sky sly sob sod son sow spa spy sty sub sue sum sun tab tag tan tap tar tax tea ten the thy tie tin tip toe ton too top tot tow toy try tub tug two urn use van vat vet via vie vow wad wag war was wax way web wed wee wet who why wig win wit woe wok won woo wow yak yam yap yaw yes yet yew you zap zip zoo')
    .split(' ');
  const WORDS_LONG = ('action actual advice afford almost always amount animal answer anyone appeal around arrive artist aspect attack author autumn avenue backup banana basket battle beauty became become before behind belief belong better beyond bottle bottom branch breath bridge bright broken broker budget button camera campus cancel carbon career castle casual caught center chance change charge choose chosen church circle client coffee column combat comedy coming common comply copper corner county couple course cousin create credit crisis custom damage danger dealer debate decade decent decide defeat defend define degree demand depend deploy deputy desert design desire detail detect device differ dinner direct doctor dollar domain double driven driver during easily editor effect effort either eleven emerge empire enable ending energy engine enough ensure entire equity escape estate ethnic exceed except excess excuse expect expert export extend extent fabric facing factor failed fairly family famous father fellow female figure filter finish finger flight flower flying follow forest forget formal format former foster friend frozen future garden gather gender gifted global golden govern ground growth guilty handle happen hardly header health height hidden holder honest impact import income indeed injury inside intend invest island itself jacket junior kernel killed labour laptop launch lawyer leader league leaves legacy length lesson letter levels likely linear liquid listen little living locate losing luxury mainly manage manner manual margin marine market master matter medium member memory mental merely method middle mighty mobile modern modify moment morning mother motion moving muscle museum mutual myself narrow nation native nature nearby nearly needle network notice notion number object obtain office offset online option orange origin others output oxygen parent partly people period permit person phrase picked planet player please plenty pocket policy portal poster powder prefer pretty prince prison profit prompt proper proven public pursue raised random rarely rather rating reader really reason recall recent record reduce reform regard region relate relief remain remote remove repair repeat replace report rescue resist result retail retain return reveal review reward riding rising robust ruling runner safety salary sample saving saying scheme school screen script search season second secret sector secure select senior series server settle severe should signal silent silver simple simply single sister smooth soccer social source speech spirit spread spring square stable status steady stereo stolen strain stream street stress strict strike string strong struck studio submit sudden suffer summer supply surely survey switch symbol system taking talent target taught tenant tender theory thirty though thread threat thrown ticket timely tissue toward travel treaty trendy trying tunnel twelve twenty unable unfair unique united unless unlike update useful valley varied vendor versus victim vision visual volume walker wealth weapon weekly weight window winter within wonder wooden worker writer yellow')
    .split(' ');
  const ALL_WORDS = WORDS3.concat(WORDS4, WORDS5, WORDS_LONG);
  const WORD_SET = {};
  ALL_WORDS.forEach((w) => { WORD_SET[w] = (WORD_SET[w] || 0) + 1; });
  const DOLCH_PRE = 'a and away big blue can come down find for funny go help here I in is it jump little look make me my not one play red run said see the three to two up we where yellow you'.split(' ');
  const DOLCH_PRIMER = 'all am are at ate be black brown but came did do eat four get good have he into like must new no now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what white who will with yes'.split(' ');
  const DOLCH_GRADE1 = 'after again an any as ask by could every fly from give going had has her him his how just know let live may of old once open over put round some stop take thank them then think walk were when'.split(' ');
  const DOLCH_GRADE2 = 'always around because been before best both buy call cold does don\'t fast first five found gave goes green its made many off or pull read right sing sit sleep tell their these those upon us use very wash which why wish work would write your'.split(' ');
  const STOPWORDS = ('a an and are as at be been but by can could do does for from had has have he her his how i if in into is it its it\'s just me more most my no not now of on one only or other our out over said she so some than that the their them then there these they this those to too up us very was we were what when where which while who why will with would you your').split(' ');
  const STOP_SET = {};
  STOPWORDS.forEach((w) => { STOP_SET[w] = 1; });

  /* ============================================================
     Hash and checksum tools
     ============================================================ */
  add({
    id: 'crc32-checksum-calculator',
    name: 'CRC32 Checksum Calculator',
    group: 'Hash and Checksum',
    desc: 'Compute the standard CRC32 checksum of text in UTF-8, UTF-16LE or Latin-1 and show it as hex, decimal and binary.',
    fields: [
      { k: 'text', l: 'Text to checksum', t: 'textarea', v: 'The quick brown fox jumps over the lazy dog' },
      { k: 'enc', l: 'Encoding', t: 'select', opts: ['utf8', 'utf16le', 'latin1'], o: ['utf8', 'utf16le', 'latin1'], v: 'utf8' },
      { k: 'out', l: 'Report detail', t: 'select', opts: ['all', 'hex only'], o: ['all', 'hex only'], v: 'all' }
    ],
    run(v) {
      const s = String(v.text == null ? '' : v.text);
      if (!s.length) {
        return 'Enter the text you want to checksum.\nA CRC32 is a 32-bit fingerprint used to detect accidental changes, not malicious tampering.';
      }
      const enc = ['utf8', 'utf16le', 'latin1'].indexOf(String(v.enc)) >= 0 ? String(v.enc) : 'utf8';
      const bytes = enc === 'utf8' ? utf8(s) : enc === 'utf16le' ? utf16le(s) : latin1(s);
      const crc = crc32(bytes);
      const hex = crc.toString(16).toUpperCase().padStart(8, '0');
      const bin = crc.toString(2).padStart(32, '0');
      const check = crc32('123456789'.split('').map((c) => c.charCodeAt(0)));
      const out = [head('CRC32 Checksum'), ''];
      out.push(kv('Encoding', enc.toUpperCase()));
      out.push(kv('Characters', int(s.length)));
      out.push(kv('Bytes hashed', int(bytes.length)));
      out.push(kv('CRC32 (hex)', '0x' + hex));
      out.push(kv('CRC32 (decimal)', String(crc)));
      if (String(v.out) !== 'hex only') {
        out.push(kv('CRC32 (binary)', bin.replace(/(.{8})(?=.)/g, '$1 ')));
        out.push(kv('CRC32 (little-endian hex)', '0x' + [3, 2, 1, 0].map((i) => hex.substr(i * 2, 2)).join('')));
        out.push('');
        out.push(sub('Method'));
        out.push('Polynomial 0x04C11DB7 reflected (0xEDB88320), initial value 0xFFFFFFFF,');
        out.push('input and output reflected, final XOR 0xFFFFFFFF. This is the zlib/PNG/Ethernet CRC32.');
      }
      out.push('');
      out.push(sub('Sanity check'));
      out.push(kv('CRC32 of "123456789"', '0x' + check.toString(16).toUpperCase().padStart(8, '0') + (check === 0xcbf43926 ? '  (matches the standard test value)' : '  (unexpected)')));
      out.push('');
      out.push('Same text always gives the same checksum; one changed byte changes the value.');
      out.push('CRC32 detects accidental corruption but is not a security hash - use SHA-256 for that.');
      return out.join('\n');
    }
  });

  add({
    id: 'fnv1a-hash-generator',
    name: 'FNV-1a Hash Generator',
    group: 'Hash and Checksum',
    desc: 'Generate FNV-1a hashes at 32, 64, 128 or 256 bits from text, with hex, decimal and binary forms.',
    fields: [
      { k: 'text', l: 'Text to hash', t: 'textarea', v: 'https://example.com/page/42' },
      { k: 'bits', l: 'Hash width (bits)', t: 'select', opts: ['32', '64', '128', '256'], o: ['32', '64', '128', '256'], v: '64' },
      { k: 'enc', l: 'Byte encoding', t: 'select', opts: ['utf8', 'latin1'], o: ['utf8', 'latin1'], v: 'utf8' }
    ],
    run(v) {
      const s = String(v.text == null ? '' : v.text);
      if (!s.length) return 'Enter some text. FNV-1a hashes the exact bytes of the input, so even one added space changes the result.';
      const bits = [32, 64, 128, 256].indexOf(parseInt(v.bits, 10)) >= 0 ? parseInt(v.bits, 10) : 64;
      const enc = String(v.enc) === 'latin1' ? 'latin1' : 'utf8';
      const bytes = enc === 'latin1' ? latin1(s) : utf8(s);
      const P = {
        32: { prime: 16777619n, offset: 2166136261n },
        64: { prime: 1099511628211n, offset: 14695981039346656037n },
        128: { prime: 309485009821345068724781371n, offset: 144066263297769815596495629667062367629n },
        256: { prime: 374144419156711147060143317175368453031918731002211n, offset: 0xdd268dbcaac550362d98c384c4e576ccc8b1536847b6bbb31023b4c8caee0535n }
      }[bits];
      const mask = (1n << BigInt(bits)) - 1n;
      const digits = bits / 4;
      let h1 = P.offset;
      let h0 = P.offset;
      for (let i = 0; i < bytes.length; i++) {
        h1 = ((h1 ^ BigInt(bytes[i])) * P.prime) & mask;
        h0 = ((h0 * P.prime) & mask) ^ BigInt(bytes[i]);
      }
      const hex1 = h1.toString(16).padStart(digits, '0');
      const hex0 = h0.toString(16).padStart(digits, '0');
      const bin = h1.toString(2).padStart(bits, '0');
      const out = [head('FNV-1a Hash'), ''];
      out.push(kv('Hash width', bits + ' bits'));
      out.push(kv('Byte encoding', enc.toUpperCase()));
      out.push(kv('Input length', int(s.length) + ' characters, ' + int(bytes.length) + ' bytes'));
      out.push('');
      out.push(sub('Result'));
      out.push('FNV-1a (hex)     0x' + hex1);
      out.push('FNV-1a (hex bytes)' + (hex1.match(/.{2}/g) || []).join(' '));
      out.push('FNV-1a (decimal) ' + h1.toString());
      if (bits <= 64) out.push('FNV-1a (binary)  ' + bin.replace(/(.{8})(?=.)/g, '$1 '));
      out.push('');
      out.push(sub('For comparison'));
      out.push('FNV-1  (hex)     0x' + hex0 + '   (multiply first, then XOR)');
      out.push('The two differ because FNV-1a XORs each byte before multiplying, which mixes low bits better.');
      out.push('');
      out.push(sub('Use and limits'));
      out.push('Good for hash tables, cache keys and dedupe fingerprints: fast and simple.');
      out.push('Not suitable for passwords or signatures; collisions are easy to construct.');
      return out.join('\n');
    }
  });

  add({
    id: 'sha3-256-hash-generator',
    name: 'SHA3-256 Hash Generator',
    group: 'Hash and Checksum',
    desc: 'Hash text with the Keccak-based SHA-3 sponge (SHA3-256 or SHA3-512) and check the result against test vectors.',
    fields: [
      { k: 'text', l: 'Text to hash', t: 'textarea', v: 'Airtap checksum demo' },
      { k: 'mode', l: 'Algorithm', t: 'select', opts: ['sha3-256', 'sha3-512'], o: ['sha3-256', 'sha3-512'], v: 'sha3-256' }
    ],
    run(v) {
      const s = String(v.text == null ? '' : v.text);
      if (!s.length) return 'Enter the text to hash. SHA-3 works on bytes, so the encoding matters: this tool hashes UTF-8 bytes.';
      const mode = String(v.mode) === 'sha3-512' ? 'sha3-512' : 'sha3-256';
      const bits = mode === 'sha3-512' ? 512 : 256;
      const bytes = utf8(s);
      const digest = bytesToHex(keccakDigest(bytes, bits));
      const abc = bytesToHex(keccakDigest(utf8('abc'), bits));
      const empty = bytesToHex(keccakDigest([], bits));
      const known = {
        'sha3-256': { abc: '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532', empty: 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a' },
        'sha3-512': { abc: 'b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0', empty: 'a69f73cca23a9ac5c8b567dc185a756e97c982164fe25859e0d1dcc1475c80a615b2123af1f5f94c11e3e9402c3ac558f500199d95b6d3e301758586281dcd26' }
      }[mode];
      const out = [head('SHA3-' + bits + ' Digest'), ''];
      out.push('Input text    ' + clip(oneline(s, 90), 90));
      out.push('UTF-8 bytes   ' + int(bytes.length));
      out.push('Rate / block  ' + (bits === 512 ? 72 : 136) + ' bytes');
      out.push('');
      out.push(sub('Digest (hex)'));
      out.push((digest.match(/.{1,64}/g) || []).join('\n'));
      out.push('');
      out.push(sub('Checks'));
      out.push(kv('SHA3 of "abc"', abc === known.abc ? 'matches published vector' : 'differs from published vector'));
      out.push(kv('SHA3 of empty input', empty === known.empty ? 'matches published vector' : 'differs from published vector'));
      out.push('');
      out.push('SHA-3 is the NIST standard sponge construction: the padding byte is 0x06, not the 0x01 used by original Keccak-256.');
      out.push('Use it for integrity checks and fingerprints; store passwords only with a slow KDF such as Argon2 or bcrypt.');
      return out.join('\n');
    }
  });

  /* ============================================================
     Word puzzle and analysis tools
     ============================================================ */
  add({
    id: '5-letter-words',
    name: '5 Letter Words',
    group: 'Other Text Tools',
    desc: 'Find five-letter words by fixed positions, required letters and excluded letters, with letter-frequency hints for the next guess.',
    fields: [
      { k: 'pattern', l: 'Pattern (letters fixed, ? unknown)', t: 'text', v: 's???e' },
      { k: 'contains', l: 'Must contain these letters', t: 'text', v: 'a' },
      { k: 'without', l: 'Must not contain these letters', t: 'text', v: 'x' },
      { k: 'limit', l: 'Maximum words to show', t: 'number', v: 60 }
    ],
    run(v) {
      const raw = String(v.pattern == null ? '' : v.pattern).toLowerCase().replace(/\s+/g, '');
      if (!raw.length) return 'Enter a five-letter pattern such as s???e (letters you know, ? for blanks).';
      if (raw.length !== 5) {
        return 'The pattern must be exactly five characters, one per letter position.\nYou entered ' + raw.length + '. Use ? or _ for unknown positions, for example s???e or _r_a_.';
      }
      const pat = raw.replace(/[_.*]/g, '?');
      if (/[^a-z?]/.test(pat)) return 'Use only the letters a-z and ? for unknown positions. "' + raw + '" contains other characters.';
      const need = String(v.contains || '').toLowerCase().replace(/[^a-z]/g, '');
      const avoid = String(v.without || '').toLowerCase().replace(/[^a-z]/g, '');
      const limit = clamp(Math.round(num(v.limit, 60)), 1, 300);
      const fixed = {};
      let blanks = 0;
      for (let i = 0; i < 5; i++) {
        if (pat[i] === '?') blanks++;
        else fixed[pat[i]] = (fixed[pat[i]] || 0) + 1;
      }
      const conflict = Object.keys(fixed).filter((c) => avoid.indexOf(c) >= 0);
      if (conflict.length) {
        return 'Pattern and exclusions clash: "' + conflict.join('", "') + '" appears in the pattern but is excluded.\nRemove it from one of the two fields and try again.';
      }
      const hasLetters = (w) => {
        for (let i = 0; i < need.length; i++) if (w.indexOf(need[i]) < 0) return false;
        for (let i = 0; i < avoid.length; i++) if (w.indexOf(avoid[i]) >= 0) return false;
        return true;
      };
      const found = WORDS5.filter((w) => {
        for (let i = 0; i < 5; i++) if (pat[i] !== '?' && w[i] !== pat[i]) return false;
        return hasLetters(w);
      }).filter((w, i, arr) => arr.indexOf(w) === i).sort();
      const out = [head('Five-Letter Word Finder'), ''];
      out.push(kv('Pattern', pat.split('').join(' ')));
      out.push(kv('Must contain', need ? need.split('').join(' ') : 'nothing extra'));
      out.push(kv('Must avoid', avoid ? avoid.split('').join(' ') : 'nothing excluded'));
      out.push(kv('Open positions', String(blanks)));
      out.push(kv('Matches', int(found.length) + ' of ' + int(WORDS5.length) + ' words in the built-in list'));
      out.push('');
      if (!found.length) {
        out.push('No word in the list fits. Try relaxing one condition.');
        out.push('- Remove a letter from the excluded set.');
        out.push('- Check that fixed letters are in the right slot (they are position-sensitive).');
        out.push('- Words outside the built-in list may still exist; this finder only reports words it knows.');
        return out.join('\n');
      }
      out.push(sub('Words'));
      for (let i = 0; i < found.length && i < limit; i += 6) {
        out.push('  ' + found.slice(i, i + 6).map((w) => w.toUpperCase()).join('  '));
      }
      if (found.length > limit) out.push('  ... ' + int(found.length - limit) + ' more not shown; raise the maximum to see them.');
      out.push('');
      if (found.length > 1) {
        const freq = {};
        found.forEach((w) => {
          for (let i = 0; i < 5; i++) if (pat[i] === '?') freq[w[i]] = (freq[w[i]] || 0) + 1;
        });
        const ranked = Object.keys(freq).sort((a, b) => freq[b] - freq[a]).slice(0, 8);
        out.push(sub('Letters worth guessing next'));
        out.push('Blank positions only, ranked by how many candidates they unlock:');
        out.push('  ' + ranked.map((c) => c.toUpperCase() + '(' + freq[c] + ')').join('  '));
      }
      if (blanks === 0) out.push('All five positions are fixed, so this is the only shape that fits.');
      if (found.length === 1) out.push('Only one candidate remains - that is the answer for this pattern.');
      return out.join('\n');
    }
  });

  add({
    id: 'ai-data-visualizer-paste-csv',
    name: 'AI Data Visualizer (Paste CSV)',
    group: 'Other Text Tools',
    desc: 'Turn pasted CSV or TSV rows into an ASCII chart with summary statistics, a trend read-out and a chart recommendation.',
    fields: [
      { k: 'data', l: 'Paste CSV or TSV data', t: 'textarea', v: 'month,revenue,orders\nJan,120,12\nFeb,150,15\nMar,90,9\nApr,180,18\nMay,210,21' },
      { k: 'chart', l: 'Chart type', t: 'select', opts: ['bars', 'columns', 'line'], o: ['bars', 'columns', 'line'], v: 'bars' },
      { k: 'labelCol', l: 'Label column number', t: 'number', v: 1 },
      { k: 'valueCol', l: 'Value column number', t: 'number', v: 2 },
      { k: 'width', l: 'Bar width (characters)', t: 'number', v: 24 }
    ],
    run(v) {
      const raw = String(v.data == null ? '' : v.data).replace(/\r\n/g, '\n').trim();
      if (!raw) return 'Paste CSV or TSV rows, one record per line, with a header row such as: month,revenue';
      const sep = raw.indexOf('\t') >= 0 ? '\t' : ',';
      const rows = raw.split('\n').map((l) => l.split(sep).map((c) => c.trim()));
      if (rows.length < 2) return 'Only one line found. Add at least one data row under the header, for example:\nmonth,revenue\nJan,120';
      const li = Math.round(num(v.labelCol, 1)) - 1;
      const vi = Math.round(num(v.valueCol, 2)) - 1;
      const cols = rows[0].length;
      if (li < 0 || vi < 0 || li >= cols || vi >= cols) {
        return 'Column numbers must be between 1 and ' + cols + ' for these rows.\nThe first row has ' + cols + ' columns: ' + rows[0].join(' | ');
      }
      const body = rows.slice(1).filter((r) => r.length > Math.max(li, vi) && r.some((c) => c.length));
      if (!body.length) return 'No usable data rows. Each row needs at least ' + (Math.max(li, vi) + 1) + ' cells.';
      const labelOf = (r) => (r[li] && r[li].length ? r[li] : 'row ' + (body.indexOf(r) + 2));
      const nums = [];
      const skipped = [];
      body.forEach((r) => {
        const cleaned = String(r[vi]).replace(/[^0-9.\-]/g, '');
        const n = parseFloat(cleaned);
        if (Number.isFinite(n)) nums.push({ label: labelOf(r), value: n });
        else skipped.push(r[li] || '(blank)');
      });
      if (!nums.length) {
        return 'Column ' + (vi + 1) + ' has no numbers, so there is nothing to chart.\nPick the numeric column number or remove currency symbols and text from that column.';
      }
      const values = nums.map((d) => d.value);
      const total = values.reduce((a, b) => a + b, 0);
      const mean = safeDiv(total, values.length, 0);
      const min = Math.min.apply(null, values);
      const max = Math.max.apply(null, values);
      const sd = Math.sqrt(safeDiv(values.reduce((a, b) => a + (b - mean) * (b - mean), 0), values.length, 0));
      const width = clamp(Math.round(num(v.width, 24)), 6, 60);
      const chart = String(v.chart);
      const out = [head('Data Snapshot'), ''];
      out.push(kv('Rows charted', int(nums.length)));
      out.push(kv('Columns in file', int(cols)));
      out.push(kv('Label column', (li + 1) + ' (' + clip(rows[0][li] || 'unnamed', 24) + ')'));
      out.push(kv('Value column', (vi + 1) + ' (' + clip(rows[0][vi] || 'unnamed', 24) + ')'));
      if (skipped.length) out.push(kv('Rows skipped', int(skipped.length) + ' (non-numeric: ' + clip(skipped.slice(0, 4).join(', '), 60) + ')'));
      out.push('');
      out.push(sub(v.chart === 'line' ? 'Line chart' : 'Bar chart'));
      if (chart === 'columns') {
        const labelW = 6;
        const height = 14;
        const step = max > 0 ? max / height : 1;
        for (let h = height; h >= 1; h--) {
          const line = nums.map((d) => (d.value >= h * step - 1e-9 ? ' ### ' : '     ')).join('|');
          out.push(String(Math.round(h * step)).padStart(6) + ' |' + line);
        }
        out.push('       +' + nums.map(() => '-----').join('+'));
        out.push('        ' + nums.map((d) => clip(d.label, 5).padEnd(5).slice(0, 5)).join('|'));
      } else {
        const labelW = Math.min(14, Math.max(4, Math.max.apply(null, nums.map((d) => d.label.length))));
        nums.forEach((d) => {
          if (chart === 'line') {
            const pad = max !== min ? Math.round(safeDiv(d.value - min, max - min, 0) * width) : 0;
            out.push(d.label.padEnd(labelW) + ' ' + repeatChar(' ', pad) + '*' + ' ' + fx(d.value, 2));
          } else {
            out.push(d.label.padEnd(labelW) + ' ' + scaleBar(d.value - Math.min(0, min), max - Math.min(0, min), width) + ' ' + fx(d.value, 2));
          }
        });
      }
      out.push('');
      out.push(sub('Statistics'));
      out.push(kv('Total', fx(total, 2)));
      out.push(kv('Mean', fx(mean, 2)));
      out.push(kv('Median', fx(median(values), 2)));
      out.push(kv('Minimum', fx(min, 2) + '  (' + nums[values.indexOf(min)].label + ')'));
      out.push(kv('Maximum', fx(max, 2) + '  (' + nums[values.indexOf(max)].label + ')'));
      out.push(kv('Range', fx(max - min, 2)));
      out.push(kv('Std deviation', fx(sd, 2)));
      const first = values[0];
      const last = values[values.length - 1];
      const change = first !== 0 ? safeDiv(last - first, Math.abs(first), 0) * 100 : 0;
      out.push('');
      out.push(sub('What the data says'));
      if (first !== 0) {
        out.push('First value ' + fx(first, 2) + ' to last value ' + fx(last, 2) + ': ' + (change >= 0 ? 'up ' : 'down ') + fx(Math.abs(change), 1) + '%.');
      } else {
        out.push('The first value is zero, so a percentage change is not meaningful; compare absolute values instead.');
      }
      out.push('Highest value is ' + fx(max, 2) + ' against a median of ' + fx(median(values), 2) + '.');
      const cv = mean !== 0 ? safeDiv(sd, Math.abs(mean), 0) : 0;
      out.push(cv > 0.5 ? 'Spread is wide relative to the mean, so a bar chart suits this data better than an average line.' : 'Values sit close to the mean, so a line chart will read cleanly.');
      out.push('');
      out.push('Tip: keep one numeric column per series. Mixed units in one column distort every comparison.');
      return out.join('\n');
    }
  });

  add({
    id: 'api-tester',
    name: 'API Tester',
    group: 'Other Text Tools',
    desc: 'Build and validate an HTTP request: parse the URL, headers and JSON body, then emit a ready-to-run curl command and fetch snippet.',
    fields: [
      { k: 'method', l: 'Method', t: 'select', opts: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], o: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], v: 'POST' },
      { k: 'url', l: 'Endpoint URL', t: 'text', v: 'https://api.example.com/v1/orders' },
      { k: 'headers', l: 'Headers (one per line)', t: 'textarea', v: 'Content-Type: application/json\nAccept: application/json\nAuthorization: Bearer demo-token' },
      { k: 'body', l: 'Request body', t: 'textarea', v: '{"orderId": 1042, "status": "shipped"}' }
    ],
    run(v) {
      const method = String(v.method || 'GET').toUpperCase();
      const url = String(v.url == null ? '' : v.url).trim();
      const out = [head('API Request Builder'), ''];
      if (!url) return 'Enter the endpoint URL, for example https://api.example.com/v1/orders';
      if (/\s/.test(url)) return 'The URL contains a space. Encode spaces as %20 or remove them.';
      const m = url.match(/^(https?):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/i);
      if (!m) return 'That is not an absolute http or https URL. It should look like https://api.example.com/v1/orders';
      const scheme = m[1].toLowerCase();
      const host = m[2];
      const path = m[3] || '/';
      const query = m[4] ? m[4].slice(1) : '';
      const params = query.length ? query.split('&').filter(Boolean) : [];
      const hdrs = [];
      const problems = [];
      String(v.headers == null ? '' : v.headers).replace(/\r\n/g, '\n').split('\n').forEach((line) => {
        const s = line.trim();
        if (!s) return;
        const i = s.indexOf(':');
        if (i < 1) { problems.push('Header without a name/value split: ' + clip(s, 40)); return; }
        const name = s.slice(0, i).trim();
        const val = s.slice(i + 1).trim();
        if (!val) problems.push('Header "' + name + '" has an empty value.');
        hdrs.push({ name, val });
      });
      const seen = {};
      hdrs.forEach((h) => {
        const key = h.name.toLowerCase();
        if (seen[key]) problems.push('Header "' + h.name + '" is set more than once; the last value wins.');
        seen[key] = true;
      });
      const bodyRaw = String(v.body == null ? '' : v.body).trim();
      let bodyJson = null;
      if (bodyRaw.length) {
        try { bodyJson = JSON.parse(bodyRaw); }
        catch (e) { problems.push('Body is not valid JSON: ' + e.message); }
      }
      if ((method === 'GET' || method === 'DELETE') && bodyRaw.length) problems.push(method + ' normally has no body; some servers ignore it and some reject it.');
      if (method !== 'GET' && method !== 'DELETE' && !bodyRaw.length) problems.push(method + ' usually needs a body; this request has none.');
      const hasCt = hdrs.some((h) => h.name.toLowerCase() === 'content-type');
      if (bodyRaw.length && !hasCt) problems.push('No Content-Type header; add Content-Type: application/json for a JSON body.');
      out.push(kv('Method', method));
      out.push(kv('Scheme', scheme));
      out.push(kv('Host', host));
      out.push(kv('Path', path));
      out.push(kv('Query parameters', params.length ? String(params.length) : 'none'));
      params.slice(0, 12).forEach((p) => {
        const eq = p.indexOf('=');
        out.push('  - ' + (eq > 0 ? decodeURIComponent(p.slice(0, eq).replace(/\+/g, ' ')) : p) + ' = ' + (eq > 0 ? clip(decodeURIComponent(p.slice(eq + 1).replace(/\+/g, ' ')), 50) : '(no value)'));
      });
      out.push(kv('Headers', int(hdrs.length)));
      hdrs.slice(0, 12).forEach((h) => out.push('  - ' + h.name + ': ' + clip(h.val, 54)));
      if (hdrs.length > 12) out.push('  ... ' + (hdrs.length - 12) + ' more');
      out.push(kv('Body bytes', int(utf8(bodyRaw).length)));
      if (bodyJson !== null) {
        out.push(kv('Body JSON shape', Array.isArray(bodyJson) ? 'array of ' + bodyJson.length : typeof bodyJson === 'object' ? 'object with ' + Object.keys(bodyJson).length + ' keys' : typeof bodyJson));
      }
      out.push('');
      out.push(sub('Ready-to-run curl'));
      out.push('curl -X ' + method + ' "' + url + '" \\');
      hdrs.forEach((h) => out.push('  -H "' + h.name + ': ' + h.val.replace(/"/g, '\\"') + '" \\'));
      if (bodyRaw.length) out.push('  --data-raw ' + JSON.stringify(bodyRaw) + ' \\');
      out[out.length - 1] = out[out.length - 1].replace(/ \\$/, '');
      out.push('');
      out.push(sub('Browser fetch equivalent'));
      out.push('fetch(' + JSON.stringify(url) + ', {');
      out.push('  method: ' + JSON.stringify(method) + ',');
      if (hdrs.length) out.push('  headers: ' + JSON.stringify(hdrs.reduce((a, h) => { a[h.name] = h.val; return a; }, {})) + ',');
      if (bodyRaw.length) out.push('  body: ' + JSON.stringify(bodyRaw) + ',');
      out.push('}).then((r) => r.json()).then(console.log);');
      out.push('');
      out.push(sub(problems.length ? 'Issues to fix' : 'Checks'));
      if (problems.length) bullets(problems).forEach((l) => out.push(l));
      else out.push('  - URL, headers and body all look well formed.');
      out.push('');
      out.push('This assistant prepares and validates the request but sends nothing: no network call leaves the page.');
      out.push('Paste the curl command in a terminal, or run the fetch snippet in a page whose CORS policy allows ' + host + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'bionic-reading-converter',
    name: 'Bionic Reading Converter',
    group: 'Other Text Tools',
    desc: 'Bold the first few letters of each word to create a bionic-reading style text you can paste into notes or a reader app.',
    fields: [
      { k: 'text', l: 'Text to convert', t: 'textarea', v: 'Reading becomes easier when the first letters of each word are emphasised. Try it with this paragraph.' },
      { k: 'strength', l: 'Bold share per word', t: 'select', opts: ['light', 'medium', 'strong'], o: ['light (about 35%)', 'medium (about 50%)', 'strong (about 70%)'], v: 'medium' },
      { k: 'format', l: 'Output format', t: 'select', opts: ['markdown', 'html', 'unicode'], o: ['markdown (**bold**)', 'html (<b>)', 'unicode bold letters'], v: 'markdown' }
    ],
    run(v) {
      const s = String(v.text == null ? '' : v.text);
      if (!s.trim()) return 'Paste the text you want in bionic-reading style. Short paragraphs of 2-4 sentences work best.';
      const ratio = String(v.strength) === 'light' ? 0.35 : String(v.strength) === 'strong' ? 0.7 : 0.5;
      const format = ['markdown', 'html', 'unicode'].indexOf(String(v.format)) >= 0 ? String(v.format) : 'markdown';
      const MAP = 'abcdefghijklmnopqrstuvwxyz';
      const BOLD = '𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳';
      const toBold = (t) => t.split('').map((c) => {
        const i = MAP.indexOf(c.toLowerCase());
        if (i < 0) return c;
        const b = BOLD[i] || c;
        return c === c.toUpperCase() ? b.toUpperCase() : b;
      }).join('');
      let wordCount = 0;
      let boldChars = 0;
      let totalChars = 0;
      const converted = s.replace(/\r\n/g, '\n').split('\n').map((para) => para.replace(/\S+/g, (tok) => {
        const m = tok.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}]+)([^\p{L}\p{N}]*)$/u);
        if (!m) return tok;
        const core = m[2];
        wordCount++;
        totalChars += core.length;
        const cut = Math.max(1, Math.ceil(core.length * ratio));
        boldChars += cut;
        const headPart = core.slice(0, cut);
        const rest = core.slice(cut);
        if (format === 'html') return m[1] + '<b>' + headPart + '</b>' + escHtml(rest) + m[3];
        if (format === 'unicode') return m[1] + toBold(headPart) + rest + m[3];
        return m[1] + '**' + headPart + '**' + rest + m[3];
      })).join('\n');
      const out = [head('Bionic Reading Text'), ''];
      out.push(kv('Words converted', int(wordCount)));
      out.push(kv('Letters emphasised', int(boldChars) + ' of ' + int(totalChars) + ' (' + pctStr(boldChars, totalChars) + ')'));
      out.push(kv('Format', format === 'markdown' ? 'markdown **bold**' : format === 'html' ? 'html <b> tags' : 'unicode bold letters'));
      out.push('');
      out.push(sub('Converted text'));
      out.push(converted);
      out.push('');
      out.push(sub('Notes'));
      out.push('- Bold share is set per word, so two-letter words are fully bolded and long words keep a normal tail.');
      out.push('- Markdown output pastes into note apps; html output is for pages; unicode bold survives where styling is stripped.');
      out.push('- Keep paragraphs short: bionic styling helps most in running prose, not in tables or code.');
      return out.join('\n');
    }
  });

  add({
    id: 'counting-money-worksheet-generator',
    name: 'Counting Money Worksheet Generator',
    group: 'Other Text Tools',
    desc: 'Generate a printable coin-counting, make-the-amount or change worksheet with an answer key, using a repeatable seed.',
    fields: [
      { k: 'currency', l: 'Currency', t: 'select', opts: ['USD', 'EUR', 'GBP', 'INR'], o: ['USD ($, cents)', 'EUR (€, cents)', 'GBP (£, pence)', 'INR (₹, paise)'], v: 'USD' },
      { k: 'style', l: 'Worksheet style', t: 'select', opts: ['count', 'make', 'change'], o: ['count the coins', 'make the amount', 'work out the change'], v: 'count' },
      { k: 'count', l: 'Number of problems', t: 'number', v: 8 },
      { k: 'seed', l: 'Seed (same seed, same sheet)', t: 'number', v: 7 }
    ],
    run(v) {
      const cur = ['USD', 'EUR', 'GBP', 'INR'].indexOf(String(v.currency)) >= 0 ? String(v.currency) : 'USD';
      const style = ['count', 'make', 'change'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'count';
      const n = clamp(Math.round(num(v.count, 8)), 1, 30);
      const seed = Math.round(num(v.seed, 7)) || 1;
      const cfg = {
        USD: { sym: '$', sub: '¢', unit: 'cents', coins: [1, 5, 10, 25], names: { 1: 'penny', 5: 'nickel', 10: 'dime', 25: 'quarter' } },
        EUR: { sym: '€', sub: 'c', unit: 'cents', coins: [1, 2, 5, 10, 20, 50], names: { 1: '1c', 2: '2c', 5: '5c', 10: '10c', 20: '20c', 50: '50c' } },
        GBP: { sym: '£', sub: 'p', unit: 'pence', coins: [1, 2, 5, 10, 20, 50], names: { 1: '1p', 2: '2p', 5: '5p', 10: '10p', 20: '20p', 50: '50p' } },
        INR: { sym: '₹', sub: 'p', unit: 'paise', coins: [1, 2, 5, 10, 20, 50, 100], names: { 1: '₹1', 2: '₹2', 5: '₹5', 10: '₹10', 20: '₹20', 50: '₹50', 100: '₹100' } }
      }[cur];
      const money = (cents) => {
        const neg = cents < 0;
        const c = Math.abs(Math.round(cents));
        const whole = Math.floor(c / 100);
        const rem = c % 100;
        return (neg ? '-' : '') + cfg.sym + whole + '.' + pad2(rem);
      };
      const rand = rng(seed * 7919 + n * 13 + style.length);
      const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];
      const greedy = (cents) => {
        const used = [];
        let left = cents;
        cfg.coins.slice().sort((a, b) => b - a).forEach((coin) => {
          const k = Math.floor(left / coin);
          if (k) { used.push({ coin, k }); left -= k * coin; }
        });
        return used;
      };
      const rows = [];
      const seenQuestions = {};
      for (let i = 0; i < n; i++) {
        let attempt = 0;
        const build = () => {
        if (style === 'count') {
          const picks = [];
          const howMany = 3 + Math.floor(rand() * 4);
          for (let j = 0; j < howMany; j++) picks.push(pick(cfg.coins));
          picks.sort((a, b) => b - a);
          const total = picks.reduce((a, b) => a + b, 0);
          const counts = {};
          picks.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
          return {
            q: picks.map((c) => cfg.names[c]).join(' + ') + ' = ?',
            a: money(total) + '  (' + picks.join(' + ') + ' ' + cfg.unit + ')'
          };
        } else if (style === 'make') {
          const target = (2 + Math.floor(rand() * 18)) * 25 + pick([0, 5, 10, 25]);
          const used = greedy(target);
          return {
            q: 'Show ' + money(target) + ' using the fewest coins.',
            a: used.map((u) => u.k + ' x ' + cfg.names[u.coin]).join(', ') + ' = ' + money(target)
          };
        } else {
          const price = 50 + Math.floor(rand() * 900);
          const paid = Math.ceil(price / 100) * 100 + pick([0, 50, 100]);
          return {
            q: 'An item costs ' + money(price) + '. You pay with ' + money(paid) + '. How much change?',
            a: money(Math.max(0, paid - price)) + '  (' + (paid - price) + ' ' + cfg.unit + ')'
          };
        }
        return { q: '', a: '' };
        };
        let row = build();
        while (seenQuestions[row.q] && attempt < 40) { row = build(); attempt++; }
        seenQuestions[row.q] = 1;
        if (row.q) rows.push(row);
      }
      const titles = { count: 'Counting Coins', make: 'Making Amounts', change: 'Working Out Change' };
      const out = [head(titles[style] + ' Worksheet (' + cur + ')'), ''];
      out.push('Name: ____________________________     Date: ______________     Seed: ' + seed);
      out.push(kv('Currency', cfg.sym + '1.00 = 100 ' + cfg.unit + '; coins in use: ' + cfg.coins.map((c) => cfg.names[c]).join(', ')));
      out.push('');
      rows.forEach((r, i) => {
        out.push(String(i + 1).padStart(2) + '. ' + r.q);
        out.push('    Answer: ______________________');
      });
      out.push('');
      out.push(sub('Answer key'));
      rows.forEach((r, i) => out.push(String(i + 1).padStart(2) + '. ' + r.a));
      out.push('');
      out.push('Same currency, style, count and seed always produce the same sheet, so you can reprint a lost copy.');
      return out.join('\n');
    }
  });

  add({
    id: 'crossword-solver',
    name: 'Crossword Solver',
    group: 'Other Text Tools',
    desc: 'Match a crossword pattern with ? or _ wildcards against a built-in word list, grouped by length and letter options.',
    fields: [
      { k: 'pattern', l: 'Pattern (? or _ = unknown)', t: 'text', v: 'c_t' },
      { k: 'exclude', l: 'Letters to exclude', t: 'text', v: 'z' },
      { k: 'maxLen', l: 'Skip words longer than', t: 'number', v: 12 }
    ],
    run(v) {
      const raw = String(v.pattern == null ? '' : v.pattern).toLowerCase().replace(/\s+/g, '');
      if (!raw) return 'Enter the crossword pattern, for example c_t or ???ch. Use ? or _ for each unknown square.';
      const pat = raw.replace(/[._*]/g, '?');
      if (!/^[a-z?]+$/.test(pat)) return 'Patterns may contain only letters a-z and the wildcard ? (or _). "' + raw + '" has other characters.';
      if (pat.length < 2) return 'A pattern needs at least two squares. One letter alone would match too many words.';
      const maxLen = clamp(Math.round(num(v.maxLen, 12)), pat.length, 20);
      const excl = String(v.exclude || '').toLowerCase().replace(/[^a-z]/g, '');
      const regex = new RegExp('^' + pat.split('').map((c) => (c === '?' ? '[a-z]' : c)).join('') + '$');
      const pool = ALL_WORDS.filter((w) => w.length === pat.length && w.length <= maxLen);
      const found = pool.filter((w) => regex.test(w) && !(w.split('').some((c) => excl.indexOf(c) >= 0))).sort();
      const out = [head('Crossword Matches'), ''];
      out.push(kv('Pattern', pat.toUpperCase().split('').join(' ')));
      out.push(kv('Word length', pat.length + ' letters'));
      if (excl) out.push(kv('Excluded letters', excl.split('').join(' ')));
      out.push(kv('Candidates', int(found.length) + ' of ' + int(pool.length) + ' words of that length'));
      out.push('');
      if (!found.length) {
        out.push('No match in the built-in list. Check the pattern, then widen the search:');
        out.push('- Replace a letter you are unsure of with ?');
        out.push('- Clear the excluded letters');
        out.push('- Try a shorter word length if the crossword square count differs');
        return out.join('\n');
      }
      out.push(sub('Words, alphabetically'));
      for (let i = 0; i < found.length && i < 60; i += 5) {
        out.push('  ' + found.slice(i, i + 5).map((w) => w.toUpperCase()).join('   '));
      }
      if (found.length > 60) out.push('  ... ' + (found.length - 60) + ' more');
      const blanks = [];
      pat.split('').forEach((c, i) => { if (c === '?') blanks.push(i); });
      if (blanks.length) {
        out.push('');
        out.push(sub('Letter options for each blank'));
        blanks.forEach((i) => {
          const set = {};
          found.forEach((w) => { set[w[i]] = (set[w[i]] || 0) + 1; });
          const letters = Object.keys(set).sort().map((c) => c.toUpperCase() + '(' + set[c] + ')');
          out.push('  position ' + (i + 1) + ': ' + letters.join(' '));
        });
      }
      out.push('');
      out.push('Cross-check with crossing answers: a word that fits two intersecting patterns is nearly always right.');
      return out.join('\n');
    }
  });

  add({
    id: 'diff-checker',
    name: 'Diff Checker',
    group: 'Other Text Tools',
    desc: 'Compare two texts line by line or word by word and list additions, deletions and unchanged parts with counts.',
    fields: [
      { k: 'a', l: 'Original text', t: 'textarea', v: 'The quick brown fox\njumps over the lazy dog\nLine three stays the same\nLast line changes here' },
      { k: 'b', l: 'Changed text', t: 'textarea', v: 'The quick brown fox\njumps over the lazy dog\nLine three stays the same\nLast line changed here\nA new closing line' },
      { k: 'mode', l: 'Compare by', t: 'select', opts: ['lines', 'words'], o: ['lines', 'words'], v: 'lines' }
    ],
    run(v) {
      const A = String(v.a == null ? '' : v.a).replace(/\r\n/g, '\n');
      const B = String(v.b == null ? '' : v.b).replace(/\r\n/g, '\n');
      if (!A.length && !B.length) return 'Paste the original in the first box and the changed version in the second. Then the differences appear here.';
      const mode = String(v.mode) === 'words' ? 'words' : 'lines';
      const ta = mode === 'words' ? (A.trim() ? A.trim().split(/\s+/) : []) : A.split('\n');
      const tb = mode === 'words' ? (B.trim() ? B.trim().split(/\s+/) : []) : B.split('\n');
      if (ta.length > 1200 || tb.length > 1200) return 'This comparison is too large for the checker. Keep each side under 1200 ' + mode + '.';
      const n = ta.length;
      const m = tb.length;
      const dp = [];
      for (let i = 0; i <= n; i++) dp.push(new Int32Array(m + 1));
      for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
          dp[i][j] = ta[i] === tb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const ops = [];
      let i = 0, j = 0;
      while (i < n && j < m) {
        if (ta[i] === tb[j]) { ops.push({ t: '=', v: ta[i], li: i + 1, ri: j + 1 }); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ t: '-', v: ta[i], li: i + 1, ri: null }); i++; }
        else { ops.push({ t: '+', v: tb[j], li: null, ri: j + 1 }); j++; }
      }
      while (i < n) { ops.push({ t: '-', v: ta[i], li: i + 1, ri: null }); i++; }
      while (j < m) { ops.push({ t: '+', v: tb[j], li: null, ri: j + 1 }); j++; }
      const added = ops.filter((o) => o.t === '+').length;
      const removed = ops.filter((o) => o.t === '-').length;
      const same = ops.filter((o) => o.t === '=').length;
      const similarity = safeDiv(same * 2, n + m, 0) * 100;
      const out = [head('Diff Report'), ''];
      out.push(kv('Comparison', mode === 'words' ? 'word by word' : 'line by line'));
      out.push(kv('Original', int(n) + ' ' + mode + ', ' + int(A.length) + ' characters'));
      out.push(kv('Changed', int(m) + ' ' + mode + ', ' + int(B.length) + ' characters'));
      out.push(kv('Added', int(added)));
      out.push(kv('Removed', int(removed)));
      out.push(kv('Unchanged', int(same)));
      out.push(kv('Similarity', fx(similarity, 1) + '%'));
      out.push('');
      if (!added && !removed) {
        out.push('The two texts are identical ' + (mode === 'words' ? 'word for word' : 'line for line') + '.');
        return out.join('\n');
      }
      out.push(sub(mode === 'words' ? 'Differences' : 'Differences ( - original, + changed )'));
      let shown = 0;
      ops.forEach((o) => {
        if (mode === 'words') return;
        if (shown > 200) return;
        {
          const leftNo = o.li ? String(o.li).padStart(4) : '    ';
          const rightNo = o.ri ? String(o.ri).padStart(4) : '    ';
          const mark = o.t === '=' ? '   ' : ' ' + o.t + ' ';
          out.push(leftNo + rightNo + mark + clip(o.v, 120));
          shown++;
        }
      });
      if (mode === 'words') {
        out.push(sub('Merged text: [-removed-] {+added+}'));
        out.push(wrap(ops.map((o) => (o.t === '=' ? o.v : o.t === '-' ? '[-' + o.v + '-]' : '{+' + o.v + '+}')).join(' '), 96).join('\n'));
        out.push('');
        out.push(sub('Changed words'));
        const changed = ops.filter((o) => o.t !== '=' && String(o.v).trim().length);
        changed.slice(0, 60).forEach((o) => out.push((o.t === '-' ? '  removed: ' : '  added:   ') + clip(o.v, 60)));
        if (changed.length > 60) out.push('  ... ' + (changed.length - 60) + ' more changed words');
        out.push('');
        out.push('Words are split on whitespace, so spacing and line breaks are ignored in this mode.');
      } else {
        if (added + removed > 60) out.push('Only the first changes are listed; counts above cover the whole comparison.');
        out.push('');
        out.push('Blank lines count as lines. To ignore spacing changes, compare by words instead.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'find-longest-line',
    name: 'Find Longest Line',
    group: 'Other Text Tools',
    desc: 'Find the longest, shortest and average line in a block of text, with a ranked table of the top five by character count.',
    fields: [
      { k: 'text', l: 'Text to inspect', t: 'textarea', v: 'Short line.\nThe middle line has a few more words in it.\nThis particular line is by far the longest line in the whole block of text because it keeps going.\nTiny.' },
      { k: 'top', l: 'How many to rank', t: 'number', v: 5 }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste a block of text. Each newline starts a new line, and the longest one is reported with its position.';
      const arr = linesList(src);
      const rows = arr.map((s, i) => ({ no: i + 1, text: s, chars: s.length, trimmed: s.trim().length, words: wc(s) }));
      const nonEmpty = rows.filter((r) => r.trimmed > 0);
      if (!nonEmpty.length) return 'Every line is blank. Add some text so there is something to measure.';
      const topN = clamp(Math.round(num(v.top, 5)), 1, 20);
      const byLen = nonEmpty.slice().sort((a, b) => b.chars - a.chars || a.no - b.no);
      const longest = byLen[0];
      const shortest = byLen[byLen.length - 1];
      const totalChars = nonEmpty.reduce((a, r) => a + r.chars, 0);
      const avg = safeDiv(totalChars, nonEmpty.length, 0);
      const out = [head('Longest Line Report'), ''];
      out.push(kv('Lines', int(arr.length) + ' total, ' + int(nonEmpty.length) + ' with content'));
      out.push(kv('Characters', int(totalChars) + ' across non-empty lines'));
      out.push(kv('Average line', fx(avg, 1) + ' characters'));
      out.push(kv('Longest line', 'line ' + longest.no + ', ' + int(longest.chars) + ' characters, ' + int(longest.words) + ' words'));
      out.push(kv('Shortest line', 'line ' + shortest.no + ', ' + int(shortest.chars) + ' characters'));
      out.push(kv('Lines over 80 chars', int(nonEmpty.filter((r) => r.chars > 80).length)));
      out.push('');
      out.push(sub('Longest line, in full'));
      out.push(wrap(longest.text, 78).join('\n'));
      out.push('');
      out.push(sub('Top ' + Math.min(topN, byLen.length) + ' longest lines'));
      byLen.slice(0, topN).forEach((r) => {
        out.push(String(r.no).padStart(4) + '  ' + String(r.chars).padStart(4) + ' chars  ' + clip(r.text, 70));
      });
      out.push('');
      out.push(sub('Reading notes'));
      const longLines = nonEmpty.filter((r) => r.chars > 100);
      if (longLines.length) {
        out.push(longLines.length + ' line(s) run past 100 characters. For code review or subtitle work, wrap them near 80-100 characters.');
        out.push('Longest offender is line ' + longLines[0].no + ' at ' + longLines[0].chars + ' characters.');
      } else {
        out.push('No line exceeds 100 characters, so the block is easy to read in a fixed-width editor.');
      }
      out.push('Line numbers count blank lines too, matching what an editor shows.');
      return out.join('\n');
    }
  });

  add({
    id: 'handwriting-practice-sheets',
    name: 'Handwriting Practice Sheets',
    group: 'Other Text Tools',
    desc: 'Lay out a printable handwriting practice sheet with guide rules, repeated model text and blank writing lines.',
    fields: [
      { k: 'text', l: 'Model sentence', t: 'textarea', v: 'The quick brown fox jumps over the lazy dog.' },
      { k: 'lines', l: 'Practice lines', t: 'number', v: 6 },
      { k: 'repeat', l: 'Copies per line', t: 'number', v: 2 },
      { k: 'guide', l: 'Guide style', t: 'select', opts: ['dotted', 'baseline', 'grid'], o: ['dotted midline', 'plain baseline', 'grid boxes'], v: 'dotted' }
    ],
    run(v) {
      const model = String(v.text == null ? '' : v.text).replace(/\s+/g, ' ').trim();
      if (!model) return 'Type the sentence or letters to practise, for example: The quick brown fox jumps over the lazy dog.';
      const lineCount = clamp(Math.round(num(v.lines, 6)), 1, 20);
      const copies = clamp(Math.round(num(v.repeat, 2)), 1, 4);
      const guide = ['dotted', 'baseline', 'grid'].indexOf(String(v.guide)) >= 0 ? String(v.guide) : 'dotted';
      const width = 60;
      const wrapped = wrap((model + ' ').repeat(copies).trim(), width).slice(0, 3);
      const out = [head('Handwriting Practice Sheet'), ''];
      out.push('Name: ______________________________        Date: ______________');
      out.push(kv('Model text', model));
      out.push(kv('Writing lines', int(lineCount) + ' lines, about ' + width + ' characters each'));
      out.push(kv('Guide', guide === 'dotted' ? 'dotted midline between top and baseline' : guide === 'grid' ? 'grid boxes, one letter per cell' : 'plain baseline'));
      out.push(kv('Letters to practise', int(model.replace(/[^A-Za-z]/g, '').length) + ' letters in the model'));
      out.push('');
      out.push(sub('Trace the model'));
      for (let i = 0; i < Math.min(2, lineCount); i++) {
        const row = ('  ' + wrapped[i % wrapped.length]).padEnd(width + 2).slice(0, width + 2);
        out.push(guide === 'grid' ? row.split('').map((c) => c + '|').join('') : '  ' + row + '  ');
        out.push(guide === 'dotted' ? '  ' + repeatChar('-', width + 2).replace(/(-{3})/g, '$1') : '  ' + repeatChar('_', width + 2));
        if (guide === 'dotted') out.push('  ' + repeatChar('.', width + 2));
      }
      out.push('');
      out.push(sub('Write it yourself'));
      for (let i = 0; i < Math.max(1, lineCount - 2); i++) {
        if (guide === 'grid') {
          out.push('  ' + repeatChar('□', Math.min(30, width)));
          out.push('  ' + repeatChar('□', Math.min(30, width)));
        } else {
          out.push('  ' + repeatChar('_', width + 2));
          if (guide === 'dotted') out.push('  ' + repeatChar('.', width + 2));
        }
      }
      out.push('');
      out.push(sub('Teacher notes'));
      out.push('- Start with the two traced lines, then move to the blank lines without looking at the model.');
      out.push('- Keep letter height consistent: tall letters touch the top rule, descenders cross the baseline.');
      out.push('- Print at 100% scale; scaling shrinks the writing space and changes letter size.');
      out.push('- Practise the hardest letters first: a, g, d, q, s and the letter pairs th, ea, ou.');
      return out.join('\n');
    }
  });

  add({
    id: 'image-to-base64-converter',
    name: 'Image to Base64 Converter',
    group: 'Other Text Tools',
    desc: 'Validate a base64 image string or data URI, sniff the real file type from its header bytes and produce a clean data URI.',
    fields: [
      { k: 'source', l: 'Base64 text or data URI', t: 'textarea', v: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/AH/9tC7WQAAAABJRU5ErkJggg==' },
      { k: 'mime', l: 'MIME type for the data URI', t: 'select', opts: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'], o: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'], v: 'image/png' },
      { k: 'wrap', l: 'Wrap output at (characters, 0 = none)', t: 'number', v: 76 }
    ],
    run(v) {
      const raw = String(v.source == null ? '' : v.source).trim();
      if (!raw) return 'Paste base64 image data or a data: URI. Example header: data:image/png;base64,iVBORw0KGgo...';
      const declaredMime = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'].indexOf(String(v.mime)) >= 0 ? String(v.mime) : 'image/png';
      const wrapAt = clamp(Math.round(num(v.wrap, 76)), 0, 120);
      let payload = raw;
      let headerMime = '';
      const m = raw.match(/^data:([^;,]+)(;[^,]*)?,(.*)$/is);
      if (m) { headerMime = m[1]; payload = m[3]; }
      const dec = b64decode(payload);
      const out = [head('Base64 Image Check'), ''];
      if (dec.bad.length) {
        const first = dec.bad.slice(0, 5).map((b) => '"' + b.ch + '" at character ' + (b.at + 1)).join(', ');
        out.push('This is not valid base64: ' + dec.bad.length + ' character(s) are outside the base64 alphabet.');
        out.push('First problems: ' + first);
        out.push('');
        out.push('Base64 uses A-Z, a-z, 0-9, +, / and = padding only. Whitespace is ignored here, but other punctuation is not.');
        return out.join('\n');
      }
      if (!dec.bytes.length) return 'The base64 text decodes to zero bytes, so there is no image data to inspect.';
      const sniff = sniffImage(dec.bytes);
      const kind = sniff || (headerMime && headerMime.indexOf('svg') >= 0 ? 'SVG' : 'unknown');
      const headerB64Len = payload.replace(/\s+/g, '').length;
      const expectedLen = Math.ceil(dec.bytes.length / 3) * 4;
      const dataUri = 'data:' + declaredMime + ';base64,' + (payload.replace(/\s+/g, ''));
      out.push(kv('Input characters', int(raw.length)));
      out.push(kv('Base64 payload', int(headerB64Len) + ' characters' + (dec.padding ? ', ' + dec.padding + ' padding =' : '')));
      out.push(kv('Decoded size', int(dec.bytes.length) + ' bytes (' + fx(dec.bytes.length / 1024, 1) + ' KB)'));
      out.push(kv('Expected base64 length', int(expectedLen) + (expectedLen === headerB64Len ? '  matches' : '  differs by ' + int(Math.abs(expectedLen - headerB64Len)))));
      out.push(kv('Detected format', kind === 'unknown' ? 'not recognised from the first bytes' : kind));
      if (headerMime) out.push(kv('Data URI declares', headerMime));
      out.push(kv('First bytes (hex)', bytesToHex(dec.bytes.slice(0, 8)).toUpperCase().replace(/(..)(?=.)/g, '$1 ')));
      out.push(kv('Size increase from base64', '+' + fx(safeDiv(headerB64Len - dec.bytes.length, Math.max(1, dec.bytes.length), 0) * 100, 1) + '% over raw bytes'));
      out.push('');
      out.push(sub('Checks'));
      if (sniff && declaredMime.toUpperCase().indexOf(sniff) < 0) {
        out.push('- The bytes look like ' + sniff + ' but the selected MIME type is ' + declaredMime + '. Browsers trust the header, so fix one of them.');
      } else if (sniff) {
        out.push('- File signature and MIME type agree (' + sniff + ').');
      } else {
        out.push('- Could not confirm a known image signature; SVG is text-based and has no binary magic number.');
      }
      if (expectedLen !== headerB64Len) out.push('- Length mismatch usually means the string was truncated when copied.');
      if (dec.padding > 2) out.push('- More than two = characters at the end is invalid padding.');
      out.push('');
      out.push(sub('Clean data URI' + (wrapAt ? ' (wrapped at ' + wrapAt + ')' : '')));
      const uri = wrapAt ? dataUri.replace(new RegExp('.{1,' + wrapAt + '}', 'g'), '$&\n').trim() : dataUri;
      out.push(uri.length > 1200 ? uri.slice(0, 600) + '\n...\n' + uri.slice(-300) : uri);
      out.push('');
      out.push(sub('Use notes'));
      out.push('- Paste this URI into an img src="..." attribute for small icons only; base64 inflates payload size by about 33%.');
      out.push('- For photos, keep a real file and a URL: browsers cache them and the HTML stays readable.');
      out.push('- This tool inspects the encoded bytes; it does not render or resample the image.');
      return out.join('\n');
    }
  });

  add({
    id: 'json-compare',
    name: 'JSON Compare',
    group: 'Other Text Tools',
    desc: 'Compare two JSON documents key by key and list added, removed, changed and type-changed paths with their values.',
    fields: [
      { k: 'a', l: 'First JSON', t: 'textarea', v: '{"id": 42, "name": "Airtap", "plan": "pro", "seats": 5, "tags": ["api", "docs"]}' },
      { k: 'b', l: 'Second JSON', t: 'textarea', v: '{"id": 42, "name": "Airtap", "plan": "team", "seats": 8, "tags": ["api", "docs", "billing"], "trial": false}' },
      { k: 'limit', l: 'Maximum differences to list', t: 'number', v: 40 }
    ],
    run(v) {
      const parse = (label, s) => {
        const t = String(s == null ? '' : s).trim();
        if (!t) return { err: label + ' is empty. Paste a JSON document, for example {"id": 1}.' };
        try { return { val: JSON.parse(t) }; }
        catch (e) { return { err: label + ' is not valid JSON: ' + e.message }; }
      };
      const A = parse('First JSON', v.a);
      if (A.err) return A.err;
      const B = parse('Second JSON', v.b);
      if (B.err) return B.err;
      const limit = clamp(Math.round(num(v.limit, 40)), 1, 300);
      const diffs = [];
      const typeofOf = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
      const short = (x) => {
        const t = JSON.stringify(x);
        if (t === undefined) return 'undefined';
        return t.length > 80 ? t.slice(0, 77) + '...' : t;
      };
      const walk = (a, b, path) => {
        if (diffs.length > 400) return;
        const ta = typeofOf(a);
        const tb = typeofOf(b);
        if (ta !== tb) {
          diffs.push({ k: 'type', path, from: ta + ' ' + short(a), to: tb + ' ' + short(b) });
          return;
        }
        if (ta === 'object' || ta === 'array') {
          const keys = ta === 'array' ? Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i) : Array.from(new Set(Object.keys(a).concat(Object.keys(b))));
          keys.forEach((key) => {
            const p = ta === 'array' ? path + '[' + key + ']' : path + (path ? '.' : '') + key;
            const hasA = ta === 'array' ? key < a.length : Object.prototype.hasOwnProperty.call(a, key);
            const hasB = ta === 'array' ? key < b.length : Object.prototype.hasOwnProperty.call(b, key);
            if (!hasA && hasB) diffs.push({ k: 'added', path: p, to: short(b[key]) });
            else if (hasA && !hasB) diffs.push({ k: 'removed', path: p, from: short(a[key]) });
            else walk(a[key], b[key], p);
          });
          return;
        }
        if (a !== b) diffs.push({ k: 'changed', path: path || '(root)', from: short(a), to: short(b) });
      };
      walk(A.val, B.val, '');
      const depthOf = (x) => {
        if (x === null || typeof x !== 'object') return 0;
        return 1 + Math.max.apply(null, Object.keys(x).map((k) => depthOf(x[k])).concat([0]));
      };
      const countOf = (x) => {
        if (x === null || typeof x !== 'object') return 0;
        return Object.keys(x).reduce((acc, k) => acc + 1 + countOf(x[k]), 0);
      };
      const out = [head('JSON Comparison'), ''];
      out.push(kv('First document', typeofOf(A.val) + ', ' + int(countOf(A.val)) + ' nested keys, depth ' + depthOf(A.val)));
      out.push(kv('Second document', typeofOf(B.val) + ', ' + int(countOf(B.val)) + ' nested keys, depth ' + depthOf(B.val)));
      out.push(kv('Added paths', int(diffs.filter((d) => d.k === 'added').length)));
      out.push(kv('Removed paths', int(diffs.filter((d) => d.k === 'removed').length)));
      out.push(kv('Changed values', int(diffs.filter((d) => d.k === 'changed').length)));
      out.push(kv('Type changes', int(diffs.filter((d) => d.k === 'type').length)));
      out.push('');
      if (!diffs.length) {
        out.push('The two documents are equivalent: every key and value matches.');
        out.push('Key order does not matter here, but array order does.');
        return out.join('\n');
      }
      out.push(sub('Differences'));
      diffs.slice(0, limit).forEach((d) => {
        if (d.k === 'added') out.push('+ ' + d.path + ' = ' + d.to);
        else if (d.k === 'removed') out.push('- ' + d.path + ' was ' + d.from);
        else if (d.k === 'type') out.push('~ ' + d.path + ': ' + d.from + ' -> ' + d.to);
        else out.push('~ ' + d.path + ': ' + d.from + ' -> ' + d.to);
      });
      if (diffs.length > limit) out.push('... ' + (diffs.length - limit) + ' more differences not listed');
      out.push('');
      out.push(sub('Reading the paths'));
      out.push('Dots separate object keys and [n] marks an array index, for example tags[2].');
      out.push('A removed array element shifts later indexes, so array edits can produce several paths at once.');
      return out.join('\n');
    }
  });

  add({
    id: 'letter-of-recommendation-generator',
    name: 'Letter of Recommendation Generator',
    group: 'Other Text Tools',
    desc: 'Draft a recommendation letter from a name, role and a few highlights, with tone and length options and a word count.',
    fields: [
      { k: 'candidate', l: 'Candidate name', t: 'text', v: 'Priya Raman' },
      { k: 'role', l: 'Role or position recommended for', t: 'text', v: 'Product Design Intern' },
      { k: 'org', l: 'Organisation or course', t: 'text', v: 'Northwind Labs' },
      { k: 'relation', l: 'Your relationship', t: 'select', opts: ['professor', 'manager', 'mentor', 'colleague'], o: ['professor', 'manager', 'mentor', 'colleague'], v: 'manager' },
      { k: 'highlights', l: 'Highlights (one per line)', t: 'textarea', v: 'Rebuilt our checkout flow and cut drop-off by 18%\nRan weekly usability tests with real customers\nDocumented the design system for the whole team' },
      { k: 'tone', l: 'Tone', t: 'select', opts: ['warm', 'formal'], o: ['warm', 'formal'], v: 'warm' },
      { k: 'length', l: 'Length', t: 'select', opts: ['short', 'standard'], o: ['short, three short paragraphs', 'standard, with an added fit paragraph'], v: 'standard' }
    ],
    run(v) {
      const candidate = String(v.candidate == null ? '' : v.candidate).trim();
      if (!candidate) return 'Enter the candidate name. Everything else can stay as it is while you experiment with tone and length.';
      const role = String(v.role || '').trim() || 'the role';
      const org = String(v.org || '').trim() || 'our organisation';
      const relation = ['professor', 'manager', 'mentor', 'colleague'].indexOf(String(v.relation)) >= 0 ? String(v.relation) : 'manager';
      const tone = String(v.tone) === 'formal' ? 'formal' : 'warm';
      const long = String(v.length) !== 'short';
      const points = itemsList(String(v.highlights == null ? '' : v.highlights)).filter((x) => x.length > 3);
      const io = {
        professor: { me: 'As ' + candidate.split(' ')[0] + '\'s professor at ' },
        manager: { me: 'As ' + candidate.split(' ')[0] + '\'s manager at ' },
        mentor: { me: 'As ' + candidate.split(' ')[0] + '\'s mentor at ' },
        colleague: { me: 'I worked alongside ' + candidate.split(' ')[0] + ' at ' }
      }[relation];
      const open = (tone === 'formal' ? 'I am writing to recommend ' : 'I am delighted to recommend ') + candidate + ' for ' + role + '.';
      const intro = io.me.replace('at ', 'at ') + org + ', I have seen their work up close' + (relation === 'manager' ? ' over the past year' : '') + '.';
      const first = candidate.split(' ')[0];
      const body = [];
      const CONNECT = ['One example stands out: ', 'Another example: ', 'A third point: ', 'Also worth noting: '];
      if (points.length) {
        points.slice(0, long ? 4 : 2).forEach((p, i) => {
          const clean = p.replace(/\.$/, '');
          const detail = first + ' ' + clean.replace(/^[A-Z]/, (c) => c.toLowerCase());
          body.push(tone === 'formal'
            ? (i === 0 ? 'In particular, ' : 'Furthermore, ') + detail + '.'
            : CONNECT[i % CONNECT.length] + detail + ', and the result was visible to everyone on the team.');
        });
      } else {
        body.push(first + ' consistently delivered careful, well-documented work and needed very little supervision.');
        body.push('Colleagues trusted ' + first + ' with the parts of the project that had the least room for error.');
      }
      const close = tone === 'formal'
        ? 'I recommend ' + candidate + ' without reservation and am happy to provide further detail if useful.'
        : 'I would hire ' + first + ' again without hesitation. If a quick call would help, I am glad to talk.';
      const sign = 'Sincerely,\n[Your name]\n[Your title], ' + org;
      const letter = [
        '[Your organisation letterhead]',
        '',
        'Dear Hiring Manager,',
        '',
        open,
        intro,
        '',
        body.join('\n\n'),
        '',
        '',
        long ? 'Beyond these results, ' + first + ' communicates clearly in writing, keeps notes others can follow, and raises problems early rather than late. That combination is rarer than it sounds and it made ' + first + ' easy to rely on.' : '',
        '',
        long ? 'On fit: ' + first + ' would step into ' + role + ' with very little ramp-up, and would make the rest of the team better at the parts of the work that are easy to postpone.' : '',
        close,
        '',
        sign
      ].filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
      const w = wc(letter.replace(/\[[^\]]*\]/g, ''));
      const out = [head('Recommendation Letter Draft'), ''];
      out.push(kv('Candidate', candidate));
      out.push(kv('Recommended for', role));
      out.push(kv('Relation', relation + ' at ' + org));
      out.push(kv('Tone', tone + ', ' + (long ? 'standard length' : 'short')));
      out.push(kv('Highlights used', int(Math.min(points.length, long ? 4 : 2)) + ' of ' + int(points.length) + ' supplied'));
      out.push(kv('Word count', int(w) + ' words (placeholders excluded)'));
      out.push('');
      out.push(sub('Draft'));
      out.push(letter);
      out.push('');
      out.push(sub('Before you send'));
      out.push('- Replace every [bracketed] placeholder and the letterhead line.');
      out.push('- Keep only claims you can evidence; a specific number beats three adjectives.');
      out.push('- Name the role and, if known, the person receiving the letter.');
      if (!points.length) out.push('- Add real highlights: the draft is using generic wording because the highlights box was empty.');
      return out.join('\n');
    }
  });

  add({
    id: 'lipogram-checker',
    name: 'Lipogram Checker',
    group: 'Other Text Tools',
    desc: 'Check whether a text avoids a chosen letter, count any breaches with context and find the longest word that avoids it.',
    fields: [
      { k: 'text', l: 'Text to check', t: 'textarea', v: 'A quick brown fox jumps over the lazy dog while the band plays softly.' },
      { k: 'letter', l: 'Letter to avoid', t: 'text', v: 'z' },
      { k: 'caseSensitive', l: 'Case sensitivity', t: 'select', opts: ['ignore case', 'exact case'], o: ['ignore case', 'exact case'], v: 'ignore case' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste the text and the letter it should avoid. A lipogram is writing that deliberately leaves a letter out.';
      const rawLetter = String(v.letter == null ? '' : v.letter).trim();
      if (!rawLetter.length) return 'Enter one letter to avoid, for example e (the most common lipogram target) or z.';
      const letter = rawLetter[0];
      if (!/[A-Za-z]/.test(letter)) return 'The avoided character must be a letter. "' + rawLetter + '" is not a letter.';
      const cs = String(v.caseSensitive) === 'exact case';
      const needle = cs ? letter : letter.toLowerCase();
      const hay = cs ? src : src.toLowerCase();
      const hits = [];
      for (let i = 0; i < hay.length; i++) if (hay[i] === needle) hits.push(i);
      const context = hits.slice(0, 8).map((pos) => {
        const start = Math.max(0, pos - 18);
        const end = Math.min(src.length, pos + 19);
        const tag = (start > 0 ? '...' : '') + src.slice(start, pos) + '[' + src[pos] + ']' + src.slice(pos + 1, end) + (end < src.length ? '...' : '');
        return tag.replace(/\s+/g, ' ');
      });
      const tokenWords = String(src).split(/[^A-Za-z']+/).filter(Boolean);
      const avoiding = tokenWords.filter((w) => (cs ? w : w.toLowerCase()).indexOf(needle) < 0);
      const longest = avoiding.slice().sort((a, b) => b.length - a.length)[0] || '';
      const letters = src.replace(/[^A-Za-z]/g, '');
      const out = [head('Lipogram Check'), ''];
      out.push(kv('Letter avoided', '"' + letter + '" (' + (cs ? 'exact case' : 'any case') + ')'));
      out.push(kv('Words checked', int(tokenWords.length)));
      out.push(kv('Letters checked', int(letters.length)));
      out.push(kv('Occurrences found', int(hits.length)));
      out.push(kv('Verdict', hits.length === 0 ? 'valid lipogram - the letter never appears' : 'not a lipogram - the letter appears ' + int(hits.length) + ' time(s)'));
      out.push('');
      if (hits.length) {
        out.push(sub('First occurrences with context'));
        context.forEach((c) => out.push('  ' + c));
        if (hits.length > context.length) out.push('  ... ' + int(hits.length - context.length) + ' more');
        const density = safeDiv(hits.length * 100, Math.max(1, letters.length), 0);
        out.push('');
        out.push('Density: ' + fx(density, 2) + ' of every 100 letters. Removing this letter needs rewording, not just deletion.');
        const offenders = tokenWords.filter((w) => (cs ? w : w.toLowerCase()).indexOf(needle) >= 0);
        out.push('Words to rework: ' + clip(Array.from(new Set(offenders)).slice(0, 12).join(', '), 200));
      } else {
        out.push(sub('Longest word that avoids the letter'));
        out.push('  ' + (longest || '(none)') + (longest ? ' (' + longest.length + ' letters)' : ''));
        out.push('');
        out.push('This text is a "lipogram" for ' + letter + '. The same idea is used in constrained writing exercises and puzzle answers.');
      }
      out.push('');
      out.push('Note: names, numbers and punctuation are ignored; only letters count as breaches.');
      return out.join('\n');
    }
  });

  add({
    id: 'online-notepad',
    name: 'Online Notepad',
    group: 'Other Text Tools',
    desc: 'Keep notes in the box and get live counts, task status, links, repeated words and reading time for the draft.',
    fields: [
      { k: 'notes', l: 'Your notes', t: 'textarea', v: 'Meeting notes - 2 Jan\n- [x] Send invoice to Northwind\n- [ ] Draft Q1 plan\nCall Priya about the launch date (Thursday).\nLinks: https://airtap.ai and https://example.com/docs\nNumbers to check: 1200, 4500' },
      { k: 'label', l: 'Note label', t: 'text', v: 'Team sync' }
    ],
    run(v) {
      const s = String(v.notes == null ? '' : v.notes);
      const label = String(v.label || '').trim() || 'Untitled note';
      const out = [head('Notepad: ' + label), ''];
      if (!s.trim()) {
        out.push('The page is empty. Type anything - notes, a draft, a checklist - and the counts appear here.');
        return out.join('\n');
      }
      const arr = linesList(s);
      const tokens = words(s);
      const letters = s.replace(/[^A-Za-z0-9]/g, '');
      const sentences = s.split(/[.!?]+(?=\s|$)/).map((x) => x.trim()).filter((x) => x.length > 1);
      const paras = s.split(/\n\s*\n/).filter((x) => x.trim().length);
      const tasks = arr.filter((l) => /^\s*[-*]\s*\[[ xX]\]/.test(l));
      const done = tasks.filter((l) => /\[[xX]\]/.test(l)).length;
      const links = s.match(/https?:\/\/[^\s)>\]]+/g) || [];
      const freq = {};
      tokens.map((t) => t.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')).filter((t) => t.length > 2 && !STOP_SET[t]).forEach((t) => { freq[t] = (freq[t] || 0) + 1; });
      const top = Object.keys(freq).filter((k) => freq[k] > 1).sort((a, b) => freq[b] - freq[a]).slice(0, 8);
      const dupLines = arr.map((l) => l.trim()).filter((l, i, a) => l.length > 0 && a.indexOf(l) !== i);
      const trailing = arr.filter((l) => l.length && /\s$/.test(l)).length;
      out.push(sub('Counts'));
      out.push(kv('Characters', int(s.length) + ' (' + int(s.replace(/\s/g, '').length) + ' without spaces)'));
      out.push(kv('Words', int(tokens.length) + ' (' + int(new Set(tokens.map((t) => t.toLowerCase())).size) + ' unique)'));
      out.push(kv('Lines', int(arr.length) + ', ' + int(arr.filter((l) => l.trim()).length) + ' with content'));
      out.push(kv('Paragraphs', int(paras.length)));
      out.push(kv('Sentences', int(sentences.length)));
      out.push(kv('Letters and digits', int(letters.length)));
      out.push(kv('Reading time', fx(Math.max(1, safeDiv(tokens.length, 220, 0)), 1) + ' min at 220 words/min'));
      out.push(kv('Speaking time', fx(Math.max(1, safeDiv(tokens.length, 130, 0)), 1) + ' min at 130 words/min'));
      out.push('');
      out.push(sub('Structure'));
      out.push(kv('Checklist items', tasks.length ? int(tasks.length) + ', ' + int(done) + ' done, ' + int(tasks.length - done) + ' open' : 'none'));
      out.push(kv('Links', links.length ? int(links.length) : 'none'));
      links.slice(0, 5).forEach((l) => out.push('  - ' + clip(l, 70)));
      out.push(kv('Numbers mentioned', int((s.match(/\b\d[\d,.]*\b/g) || []).length)));
      if (trailing) out.push(kv('Lines with trailing spaces', int(trailing)));
      if (dupLines.length) out.push(kv('Repeated lines', int(dupLines.length) + ' (' + clip(Array.from(new Set(dupLines))[0], 40) + ')'));
      out.push('');
      out.push(sub('Most repeated words'));
      if (top.length) top.forEach((t) => out.push('  ' + t.padEnd(16) + int(freq[t]) + ' times'));
      else out.push('  No word (outside common stop words) appears more than once.');
      out.push('');
      out.push(sub('Next actions found'));
      const actions = arr.filter((l) => /^\s*[-*]\s*\[[ xX]\]/.test(l) || /\b(need to|todo|to do|call|send|draft|check|follow up)\b/i.test(l));
      if (actions.length) actions.slice(0, 8).forEach((a) => out.push('  - ' + clip(a.replace(/^\s*[-*]\s*/, ''), 90)));
      else out.push('  Nothing that looks like an action item.');
      out.push('');
      out.push('Notes stay in this box: nothing is uploaded or saved between visits, so copy anything you need to keep.');
      return out.join('\n');
    }
  });

  add({
    id: 'out-of-office-message-generator',
    name: 'Out of Office Message Generator',
    group: 'Other Text Tools',
    desc: 'Write a dated out-of-office reply with an alternate contact, subject line and coverage note in the tone you pick.',
    fields: [
      { k: 'name', l: 'Your name', t: 'text', v: 'Priya Raman' },
      { k: 'start', l: 'First day away (YYYY-MM-DD)', t: 'text', v: '2027-01-05' },
      { k: 'end', l: 'Last day away (YYYY-MM-DD)', t: 'text', v: '2027-01-12' },
      { k: 'contact', l: 'Alternate contact and email', t: 'text', v: 'Rahul Menon, rahul@example.com' },
      { k: 'reason', l: 'Reason', t: 'select', opts: ['annual leave', 'business travel', 'training', 'personal'], o: ['annual leave', 'business travel', 'training', 'personal'], v: 'annual leave' },
      { k: 'tone', l: 'Tone', t: 'select', opts: ['friendly', 'formal'], o: ['friendly', 'formal'], v: 'friendly' }
    ],
    run(v) {
      const name = String(v.name || '').trim() || 'Your name';
      const parseDay = (s) => {
        const t = String(s == null ? '' : s).trim();
        const m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (!m) return null;
        const y = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const d = parseInt(m[3], 10);
        if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
        const dt = new Date(Date.UTC(y, mo - 1, d));
        if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
        return dt;
      };
      const d1 = parseDay(v.start);
      const d2 = parseDay(v.end);
      if (!d1) return 'Enter the first day away as YYYY-MM-DD, for example 2027-01-05.';
      if (!d2) return 'Enter the last day away as YYYY-MM-DD, for example 2027-01-12.';
      if (d2 < d1) return 'The last day (' + String(v.end) + ') is before the first day (' + String(v.start) + '). Swap the dates and try again.';
      const days = Math.round((d2 - d1) / 86400000) + 1;
      const wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const mo = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const fmtDay = (d) => wd[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + mo[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
      const back = new Date(d2.getTime() + 86400000);
      const contact = String(v.contact || '').trim();
      const reason = String(v.reason || 'annual leave');
      const friendly = String(v.tone) !== 'formal';
      const short = (d) => d.getUTCDate() + ' ' + mo[d.getUTCMonth()].slice(0, 3);
      const subject = 'Out of office: ' + short(d1) + ' to ' + short(d2) + ' ' + d2.getUTCFullYear() + ', back ' + short(back);
      const greet = friendly ? 'Hi,' : 'Dear sender,';
      const lines = [greet, ''];
      lines.push(friendly
        ? 'Thanks for your message. I am away on ' + reason + ' from ' + fmtDay(d1) + ' to ' + fmtDay(d2) + ' and will not be reading email regularly.'
        : 'Thank you for your email. I am away on ' + reason + ' from ' + fmtDay(d1) + ' until ' + fmtDay(d2) + '.');
      if (contact) {
        lines.push('');
        lines.push(friendly
          ? 'For anything urgent, please contact ' + contact + '. They can reach me if it truly cannot wait.'
          : 'For urgent matters, please contact ' + contact + ', who will escalate if required.');
      } else {
        lines.push('');
        lines.push('I will reply to messages in the order they arrived once I am back.');
      }
      lines.push('');
      lines.push('I am back on ' + fmtDay(back) + ' and will reply to everything then.');
      lines.push('');
      lines.push(friendly ? 'Thanks for your patience,' : 'Kind regards,');
      lines.push(name);
      const out = [head('Out of Office Reply'), ''];
      out.push(kv('Away from', fmtDay(d1)));
      out.push(kv('Away until', fmtDay(d2)));
      out.push(kv('Calendar days', int(days) + ' (including weekends)'));
      out.push(kv('Back at work', fmtDay(back)));
      out.push(kv('Alternate contact', contact || 'none given'));
      out.push('');
      out.push(sub('Subject line'));
      out.push(subject);
      out.push('');
      out.push(sub('Message'));
      out.push(lines.join('\n'));
      out.push('');
      out.push(sub('Short version (for chat status)'));
      out.push('Away ' + fmtDay(d1) + ' to ' + fmtDay(d2) + (contact ? '; urgent: ' + contact.split(',')[0] : '') + '. Back ' + fmtDay(back) + '.');
      out.push('');
      out.push(sub('Checklist'));
      out.push('- Turn the autoresponder on the day before you leave and off on your first day back.');
      out.push('- Mention real coverage, not just the dates; senders care who can help today.');
      out.push(days > 10 ? '- ' + days + ' days is a long absence: add a line about delayed replies to non-urgent threads.' : '- Keep the reply short; long out-of-office messages get skipped.');
      return out.join('\n');
    }
  });

  add({
    id: 'pangram-checker',
    name: 'Pangram Checker',
    group: 'Other Text Tools',
    desc: 'Check whether a sentence uses every letter of the alphabet, show missing letters and count each letter once.',
    fields: [
      { k: 'text', l: 'Text to check', t: 'textarea', v: 'The quick brown fox jumps over the lazy dog' },
      { k: 'accents', l: 'Accented letters', t: 'select', opts: ['treat as base letter', 'ignore'], o: ['treat as base letter (é as e)', 'ignore'], v: 'treat as base letter' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste a sentence. A pangram uses all 26 letters at least once, like "The quick brown fox jumps over the lazy dog".';
      const strip = String(v.accents) === 'ignore';
      let work = src;
      if (!strip && typeof work.normalize === 'function') work = work.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const counts = {};
      'abcdefghijklmnopqrstuvwxyz'.split('').forEach((c) => { counts[c] = 0; });
      let letters = 0;
      for (let i = 0; i < work.length; i++) {
        const c = work[i].toLowerCase();
        if (c >= 'a' && c <= 'z') { counts[c]++; letters++; }
      }
      const missing = Object.keys(counts).filter((c) => counts[c] === 0);
      const used = 26 - missing.length;
      const out = [head('Pangram Check'), ''];
      out.push(kv('Letters in text', int(letters)));
      out.push(kv('Distinct letters', int(used) + ' of 26'));
      out.push(kv('Verdict', used === 26 ? 'pangram - every letter appears' : 'not a pangram - ' + missing.length + ' letter(s) missing'));
      if (used === 26 && letters === 26) out.push(kv('Extra note', 'exactly 26 letters: a perfect pangram, which is very hard to write'));
      else if (used === 26) out.push(kv('Extra note', 'pangram with ' + int(letters - 26) + ' repeated letter(s)'));
      out.push('');
      out.push(sub('Letter counts'));
      const rows = [];
      for (let i = 0; i < 26; i += 2) {
        const a = String.fromCharCode(97 + i);
        const b = String.fromCharCode(98 + i);
        rows.push(kv(a.toUpperCase() + ' ' + String(counts[a]).padStart(2), scaleBar(counts[a], 8, 10), 10) + '   ' + kv(b.toUpperCase() + ' ' + String(counts[b]).padStart(2), scaleBar(counts[b], 8, 10), 10));
      }
      rows.forEach((r) => out.push('  ' + r));
      out.push('');
      if (missing.length) {
        out.push(sub('Missing letters'));
        out.push('  ' + missing.map((c) => c.toUpperCase()).join(' '));
        out.push('');
        out.push('Add words that contain those letters; the rarest in English are q, z, j and x, so they decide most attempts.');
      } else {
        out.push('Every letter is present. Check the wording still reads naturally before you use it as a font sample.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'pronunciation-ipa-converter',
    name: 'Pronunciation IPA Converter',
    group: 'Other Text Tools',
    desc: 'Show an approximate IPA transcription for English words with British or American vowels, plus syllable counts.',
    fields: [
      { k: 'text', l: 'English text', t: 'textarea', v: 'Schedule and receipt please' },
      { k: 'dialect', l: 'Dialect', t: 'select', opts: ['British', 'American'], o: ['British (RP)', 'American (General)'], v: 'British' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Type a word or short sentence. Common words come from a built-in dictionary; the rest get a rule-based approximation.';
      const us = String(v.dialect) === 'American';
      const DICT = {
        schedule: ['ˈʃedjuːl', 'ˈskedʒuːl'], and: ['ænd', 'ænd'], receipt: ['rɪˈsiːt', 'rɪˈsiːt'], please: ['pliːz', 'pliːz'],
        water: ['ˈwɔːtə', 'ˈwɔːtɚ'], better: ['ˈbetə', 'ˈbetɚ'], tomato: ['təˈmɑːtəʊ', 'təˈmeɪtoʊ'], dance: ['dɑːns', 'dæns'],
        can: ['kæn', 'kæn'], cannot: ['ˈkænɒt', 'ˈkænɑːt'], either: ['ˈaɪðə', 'ˈiːðɚ'], privacy: ['ˈprɪvəsi', 'ˈpraɪvəsi'],
        data: ['ˈdeɪtə', 'ˈdætə'], route: ['ruːt', 'raʊt'], advertisement: ['ədˈvɜːtɪsmənt', 'ˌædvɚˈtaɪzmənt'],
        vitamin: ['ˈvɪtəmɪn', 'ˈvaɪtəmɪn'], leisure: ['ˈleʒə', 'ˈliːʒɚ'], mobile: ['ˈməʊbaɪl', 'ˈmoʊbl'],
        hello: ['həˈləʊ', 'həˈloʊ'], world: ['wɜːld', 'wɝːld'], airtap: ['ˈeəˌtæp', 'ˈerˌtæp'], thank: ['θæŋk', 'θæŋk'],
        you: ['juː', 'juː'], the: ['ðə', 'ðə'], a: ['ə', 'ə'], of: ['əv', 'əv'], to: ['tə', 'tə'],
        is: ['ɪz', 'ɪz'], are: ['ɑː', 'ɑːr'], was: ['wɒz', 'wʌz'], were: ['wɜː', 'wɝː'], says: ['sez', 'sez'],
        said: ['sed', 'sed'], one: ['wʌn', 'wʌn'], once: ['wʌns', 'wʌns'], two: ['tuː', 'tuː'], three: ['θriː', 'θriː'],
        four: ['fɔː', 'fɔːr'], five: ['faɪv', 'faɪv'], eight: ['eɪt', 'eɪt'], knowledge: ['ˈnɒlɪdʒ', 'ˈnɑːlɪdʒ'],
        luxury: ['ˈlʌkʃəri', 'ˈlʌɡʒɚi'], herb: ['hɜːb', 'ɝːb'], clerk: ['klɑːk', 'klɝːk'], schedule2: ['', ''],
        recipe: ['ˈresəpi', 'ˈresəpi'], comfortable: ['ˈkʌmftəbl', 'ˈkʌmfɚtəbl'], wednesday: ['ˈwenzdeɪ', 'ˈwenzdeɪ'],
        february: ['ˈfebruəri', 'ˈfebrueri'], government: ['ˈɡʌvənmənt', 'ˈɡʌvɚnmənt'], interesting: ['ˈɪntrəstɪŋ', 'ˈɪntrəstɪŋ'],
        pronunciation: ['prəˌnʌnsiˈeɪʃn', 'prəˌnʌnsiˈeɪʃn'], chocolate: ['ˈtʃɒklət', 'ˈtʃɑːklət'], beautiful: ['ˈbjuːtɪfl', 'ˈbjuːtɪfl'],
        launch: ['lɔːntʃ', 'lɔːntʃ'], product: ['ˈprɒdʌkt', 'ˈprɑːdʌkt'], process: ['ˈprəʊses', 'ˈprɑːses'], detail: ['ˈdiːteɪl', 'dɪˈteɪl'],
        address: ['əˈdres', 'ˈædres'], adult: ['ˈædʌlt', 'əˈdʌlt'], often: ['ˈɒfn', 'ˈɔːfn'], tomato2: ['', '']
      };
      const syll = (w) => {
        const t = w.toLowerCase().replace(/[^a-z]/g, '');
        if (!t.length) return 0;
        const groups = t.replace(/e$/, '').match(/[aeiouy]+/g);
        return Math.max(1, groups ? groups.length : 1);
      };
      const rule = (w) => {
        let s = w.toLowerCase();
        const marks = [];
        const swap = [
          [/tion\b/g, 'ʃən'], [/sion\b/g, 'ʒən'], [/ough\b/g, 'ʌf'], [/igh/g, 'aɪ'], [/tch/g, 'tʃ'],
          [/sh/g, 'ʃ'], [/ch/g, 'tʃ'], [/th/g, 'θ'], [/ph/g, 'f'], [/wh/g, 'w'], [/ck/g, 'k'], [/ng\b/g, 'ŋ'],
          [/qu/g, 'kw'], [/oo/g, us ? 'uː' : 'uː'], [/ee/g, 'iː'], [/ea/g, 'iː'], [/ai/g, 'eɪ'], [/ay\b/g, 'eɪ'],
          [/oi/g, 'ɔɪ'], [/oy/g, 'ɔɪ'], [/ou/g, 'aʊ'], [/ow\b/g, 'aʊ'], [/ar\b/g, us ? 'ɑːr' : 'ɑː'], [/er\b/g, us ? 'ɚ' : 'ə'],
          [/or\b/g, us ? 'ɔːr' : 'ɔː'], [/ir\b/g, us ? 'ɝː' : 'ɜː'], [/c(?=[eiy])/g, 's'], [/c/g, 'k'], [/x/g, 'ks'],
          [/y\b/g, 'i'], [/e\b/g, ''], [/a/g, 'æ'], [/i/g, 'ɪ'], [/o/g, us ? 'ɑː' : 'ɒ'], [/u/g, 'ʌ']
        ];
        swap.forEach(([re, rep]) => { s = s.replace(re, rep); });
        if (/^[^aeiou]/.test(w.toLowerCase())) marks.push('stress on first syllable');
        return { ipa: '/' + s + '/', note: marks.join(', ') };
      };
      const out = [head('IPA Transcription (' + (us ? 'American' : 'British') + ')'), ''];
      const toks = src.split(/\s+/).filter(Boolean);
      const rows = [];
      let known = 0;
      toks.slice(0, 60).forEach((tok) => {
        const core = tok.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
        if (!core) return;
        const key = core.toLowerCase().replace(/[^a-z]/g, '');
        const hit = DICT[key];
        if (hit) {
          known++;
          rows.push([core, '/' + (us ? hit[1] : hit[0]) + '/', String(syll(key)), 'dictionary']);
        } else {
          const r = rule(key);
          rows.push([core, r.ipa, String(syll(key)), 'rule-based']);
        }
      });
      if (!rows.length) return 'No English words found. Use letters only, for example: Schedule and receipt please.';
      const w1 = Math.max(4, Math.min(16, Math.max.apply(null, rows.map((r) => r[0].length))));
      const w2 = Math.max(4, Math.min(26, Math.max.apply(null, rows.map((r) => r[1].length))));
      out.push('  ' + 'WORD'.padEnd(w1) + '  ' + 'IPA'.padEnd(w2) + '  SYL  SOURCE');
      out.push('  ' + '-'.repeat(w1 + w2 + 14));
      rows.forEach((r) => out.push('  ' + r[0].padEnd(w1) + '  ' + r[1].padEnd(w2) + '  ' + r[2].padEnd(4) + ' ' + r[3]));
      const totalSyl = rows.reduce((a, r) => a + (parseInt(r[2], 10) || 0), 0);
      out.push('');
      out.push(kv('Words transcribed', int(rows.length)));
      out.push(kv('From dictionary', int(known) + ' of ' + int(rows.length)));
      out.push(kv('Syllables in total', int(totalSyl)));
      out.push(kv('Approximate speaking time', fx(Math.max(0.4, totalSyl / 4.5), 1) + ' seconds at a natural pace'));
      out.push('');
      out.push(sub('How to read the symbols'));
      out.push('  ˈ marks primary stress, ː lengthens the vowel before it, ə is the weak "uh" in about.');
      out.push('  θ is the th in think, ð is the th in this, ʃ is sh, tʃ is ch, ŋ is the ng in sing.');
      if (us) out.push('  American transcription uses r-coloured vowels (ɚ, ɝː) and flatter a sounds.');
      else out.push('  British transcription is non-rhotic: r at the end of a syllable is not pronounced.');
      out.push('');
      out.push('Dictionary entries are hand-checked; rule-based rows are approximations and can be wrong for irregular spellings.');
      return out.join('\n');
    }
  });

  add({
    id: 'regex-tester',
    name: 'Regex Tester',
    group: 'Other Text Tools',
    desc: 'Test a JavaScript regular expression against sample text: matches, positions, capture groups and an optional replacement.',
    fields: [
      { k: 'pattern', l: 'Regular expression', t: 'text', v: '\\b[\\w.+-]+@[\\w-]+\\.[\\w.]{2,}\\b' },
      { k: 'flags', l: 'Flags', t: 'text', v: 'gi' },
      { k: 'text', l: 'Test text', t: 'textarea', v: 'Contact priya@example.com or sales@airtap.ai for details.\nBroken addresses such as user@ and @site.com are ignored.' },
      { k: 'replace', l: 'Replacement (optional)', t: 'text', v: '[email]' }
    ],
    run(v) {
      const pattern = String(v.pattern == null ? '' : v.pattern);
      if (!pattern.length) return 'Enter a regular expression, for example \\b\\w+@\\w+\\.\\w{2,}\\b for email addresses.';
      const text = String(v.text == null ? '' : v.text);
      if (!text.length) return 'Add some test text. The tester highlights what the pattern matches and lists each capture group.';
      let flags = String(v.flags == null ? '' : v.flags).replace(/[^gimsuy]/g, '');
      if (flags.indexOf('g') < 0) flags += 'g';
      let re;
      try { re = new RegExp(pattern, flags); }
      catch (e) { return 'The regular expression could not be compiled: ' + e.message + '\nCheck brackets, quantifiers and escapes, then try again.'; }
      const matches = [];
      let m;
      let guard = 0;
      const g = /g/.test(flags);
      while ((m = re.exec(text)) !== null) {
        matches.push({ text: m[0], index: m.index, groups: m.slice(1), named: m.groups || null });
        if (!g) break;
        if (m[0] === '') re.lastIndex++;
        if (++guard > 500) break;
      }
      const out = [head('Regular Expression Test'), ''];
      out.push(kv('Pattern', '/' + pattern + '/' + flags));
      out.push(kv('Test text', int(text.length) + ' characters, ' + int(linesList(text).length) + ' lines'));
      out.push(kv('Matches', int(matches.length) + (guard > 500 ? ' (stopped after 500)' : '')));
      if (/^\(\?/.test(pattern)) out.push(kv('Group names', matches[0] && matches[0].named ? Object.keys(matches[0].named).join(', ') : 'none captured'));
      out.push('');
      if (!matches.length) {
        out.push(sub('No match'));
        out.push('The pattern is valid but nothing in the text fits.');
        out.push('- Remove anchors (^ $) if you only wanted a substring.');
        out.push('- Check the g flag is not hiding later matches (it is added automatically here).');
        out.push('- Test a single line first, then widen to the whole text.');
        return out.join('\n');
      }
      out.push(sub('Matches'));
      matches.slice(0, 40).forEach((mm, i) => {
        out.push(String(i + 1).padStart(2) + '. at index ' + String(mm.index).padStart(4) + '  ' + JSON.stringify(clip(mm.text, 60)));
        if (mm.groups.length) {
          out.push('    groups: ' + mm.groups.map((g2, gi) => '$' + (gi + 1) + '=' + JSON.stringify(clip(g2 == null ? 'undefined' : g2, 30))).join('  '));
        }
        if (mm.named) out.push('    named:  ' + Object.keys(mm.named).map((k) => k + '=' + JSON.stringify(clip(mm.named[k], 30))).join('  '));
      });
      if (matches.length > 40) out.push('... ' + (matches.length - 40) + ' more matches');
      out.push('');
      const line = text.split('\n')[0];
      let marked = '';
      let cursor = 0;
      matches.filter((mm) => mm.index < line.length).slice(0, 12).forEach((mm) => {
        if (mm.index < cursor) return;
        marked += line.slice(cursor, mm.index) + '«' + line.slice(mm.index, mm.index + mm.text.length) + '»';
        cursor = mm.index + mm.text.length;
      });
      marked += line.slice(cursor);
      out.push(sub('Highlighted first line'));
      out.push(marked);
      const replacement = String(v.replace == null ? '' : v.replace);
      if (replacement.length) {
        let replaced;
        try { replaced = text.replace(re, replacement); }
        catch (e) { replaced = '(replacement failed: ' + e.message + ')'; }
        out.push('');
        out.push(sub('After replacement'));
        out.push(replaced.length > 900 ? replaced.slice(0, 900) + '\n...' : replaced);
        out.push('');
        out.push('Replacement tokens: $& whole match, $1 first group, $<name> named group, $$ a literal dollar sign.');
      }
      out.push('');
      out.push(sub('Pattern notes'));
      out.push('\\b is a word boundary, \\w a word character, \\d a digit, \\s whitespace; [^...] negates a class.');
      out.push('Lazy quantifiers (*?, +?) stop at the first chance; greedy ones run to the last.');
      out.push('This tester uses JavaScript regex rules, which differ from PCRE and Python in lookbehind and named-group syntax.');
      return out.join('\n');
    }
  });

  add({
    id: 'sight-words-flashcards',
    name: 'Sight Words Flashcards',
    group: 'Other Text Tools',
    desc: 'Build a sight-word flashcard drill or checklist from the Dolch lists, in order or shuffled by a repeatable seed.',
    fields: [
      { k: 'list', l: 'Word list', t: 'select', opts: ['pre-primer', 'primer', 'grade 1', 'grade 2'], o: ['Dolch pre-primer', 'Dolch primer', 'Dolch grade 1', 'Dolch grade 2'], v: 'primer' },
      { k: 'count', l: 'Cards to print', t: 'number', v: 8 },
      { k: 'order', l: 'Order', t: 'select', opts: ['shuffled', 'list order'], o: ['shuffled (with seed)', 'list order'], v: 'shuffled' },
      { k: 'seed', l: 'Shuffle seed', t: 'number', v: 3 }
    ],
    run(v) {
      const listKey = String(v.list);
      const deck = listKey === 'pre-primer' ? DOLCH_PRE : listKey === 'grade 1' ? DOLCH_GRADE1 : listKey === 'grade 2' ? DOLCH_GRADE2 : DOLCH_PRIMER;
      const nameMap = { 'pre-primer': 'Dolch pre-primer', primer: 'Dolch primer', 'grade 1': 'Dolch grade 1', 'grade 2': 'Dolch grade 2' };
      const label = nameMap[listKey] || 'Dolch primer';
      const count = clamp(Math.round(num(v.count, 8)), 1, deck.length);
      const seed = Math.round(num(v.seed, 3)) || 1;
      let picked = deck.slice();
      if (String(v.order) !== 'list order') {
        const rand = rng(seed * 104729 + deck.length);
        for (let i = picked.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          const t = picked[i]; picked[i] = picked[j]; picked[j] = t;
        }
      }
      picked = picked.slice(0, count);
      const out = [head('Sight Word Flashcards'), ''];
      out.push(kv('List', label + ' (' + deck.length + ' words)'));
      out.push(kv('Cards', int(picked.length)));
      out.push(kv('Order', String(v.order) === 'list order' ? 'as published' : 'shuffled with seed ' + seed));
      out.push('');
      out.push(sub('Card faces'));
      picked.forEach((w, i) => {
        out.push(String(i + 1).padStart(2) + '.   ' + w.toUpperCase());
        out.push('      say it  ->  spell it  ->  say it again');
      });
      out.push('');
      out.push(sub('Checklist'));
      picked.forEach((w) => out.push('  [ ] ' + w));
      out.push('');
      out.push(sub('Quick drills'));
      const prompts = ['Read it aloud: ___', 'Spell it out loud: ___', 'Cover it and write it: ___'];
      picked.slice(0, 6).forEach((w, i) => out.push('  ' + (i + 1) + '. ' + prompts[i % prompts.length].replace('___', w)));
      out.push('');
      out.push(sub('How to run the drill'));
      out.push('- Show one card for two seconds; the goal is instant recognition, not decoding.');
      out.push('- Keep a "known" pile and a "practice" pile; review only the practice pile next time.');
      out.push('- Two short sessions beat one long one, and stop while the child is still succeeding.');
      out.push('Same seed and card count always give the same deck, so you can reprint a lost set.');
      return out.join('\n');
    }
  });

  add({
    id: 'sql-to-mongodb-query-converter',
    name: 'SQL to MongoDB Query Converter',
    group: 'Other Text Tools',
    desc: 'Convert a simple SELECT statement into a MongoDB find query with filter, projection, sort and limit, plus shell code.',
    fields: [
      { k: 'sql', l: 'SQL SELECT statement', t: 'textarea', v: 'SELECT name, age FROM users WHERE age > 30 AND city = "Pune" ORDER BY age DESC LIMIT 10' }
    ],
    run(v) {
      const raw = String(v.sql == null ? '' : v.sql).replace(/\s+/g, ' ').trim();
      if (!raw) return 'Enter a SELECT statement, for example: SELECT name, age FROM users WHERE age > 30 ORDER BY age DESC LIMIT 10';
      if (!/^select\b/i.test(raw)) return 'Only SELECT statements can be converted. Start with SELECT columns FROM collection.';
      if (/\bjoin\b/i.test(raw)) return 'JOIN is not supported. MongoDB handles related data with $lookup in an aggregation pipeline; run one query per collection instead.';
      if (/\bgroup\s+by\b/i.test(raw)) return 'GROUP BY is not supported here. That becomes an aggregation with $group, for example:\ndb.sales.aggregate([{ $group: { _id: "$region", total: { $sum: "$amount" } } }])';
      const m = raw.match(/^select\s+(.+?)\s+from\s+([`"\w.]+)(?:\s+(.*))?$/i);
      if (!m) return 'Could not find the FROM clause. Use: SELECT columns FROM collection [WHERE ...] [ORDER BY ...] [LIMIT n]';
      const colPart = m[1].trim();
      const collRaw = m[2];
      const rest = (m[3] || '').trim();
      const coll = collRaw.replace(/[`"]/g, '').split('.').pop();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(coll)) return 'Collection name "' + coll + '" is not a simple identifier. Quote it or rename it first.';
      const whereM = rest.match(/where\s+([\s\S]+?)(?=\s+order\s+by\b|\s+limit\b|$)/i);
      const orderM = rest.match(/order\s+by\s+([\s\S]+?)(?=\s+limit\b|$)/i);
      const limitM = rest.match(/limit\s+(\d+)/i);
      const warns = [];
      if (/\boffset\b/i.test(rest)) warns.push('OFFSET maps to .skip(n); add it by hand after the limit call.');
      if (/\bdistinct\b/i.test(raw)) warns.push('DISTINCT maps to db.' + coll + '.distinct("field") when a single field is selected.');
      const jsVal = (s) => {
        const t = s.trim();
        if (/^'.*'$/.test(t) || /^".*"$/.test(t)) return JSON.stringify(t.slice(1, -1));
        if (/^-?\d+(\.\d+)?$/.test(t)) return t;
        if (/^(true|false)$/i.test(t)) return t.toLowerCase();
        if (/^null$/i.test(t)) return 'null';
        return JSON.stringify(t);
      };
      const condToFilter = (cond) => {
        const c = cond.trim();
        let mm;
        if ((mm = c.match(/^(\w+)\s+is\s+not\s+null$/i))) return { key: mm[1], value: '{ $ne: null }' };
        if ((mm = c.match(/^(\w+)\s+is\s+null$/i))) return { key: mm[1], value: 'null' };
        if ((mm = c.match(/^(\w+)\s+not\s+in\s*\(([^)]*)\)$/i))) {
          const vals = mm[2].split(',').map((x) => jsVal(x)).join(', ');
          return { key: mm[1], value: '{ $nin: [' + vals + '] }' };
        }
        if ((mm = c.match(/^(\w+)\s+in\s*\(([^)]*)\)$/i))) {
          const vals = mm[2].split(',').map((x) => jsVal(x)).join(', ');
          return { key: mm[1], value: '{ $in: [' + vals + '] }' };
        }
        if ((mm = c.match(/^(\w+)\s+between\s+(.+?)\s+and\s+(.+)$/i))) {
          return { key: mm[1], value: '{ $gte: ' + jsVal(mm[2]) + ', $lte: ' + jsVal(mm[3]) + ' }' };
        }
        if ((mm = c.match(/^(\w+)\s+like\s+(['"])(.*?)\2$/i))) {
          const pat = mm[3];
          if (/^%/.test(pat) && /%$/.test(pat)) return { key: mm[1], value: '{ $regex: ' + JSON.stringify(pat.slice(1, -1)) + ', $options: "i" }' };
          if (/^%/.test(pat)) return { key: mm[1], value: '{ $regex: ' + JSON.stringify(pat.slice(1, -1) + '$') + ', $options: "i" }' };
          if (/%$/.test(pat)) return { key: mm[1], value: '{ $regex: ' + JSON.stringify('^' + pat.slice(0, -1)) + ', $options: "i" }' };
          return { key: mm[1], value: '{ $regex: ' + JSON.stringify('^' + pat + '$') + ', $options: "i" }' };
        }
        if ((mm = c.match(/^(\w+)\s*(>=|<=|<>|!=|=|>|<)\s*(.+)$/))) {
          const op = mm[2];
          const val = jsVal(mm[3]);
          if (op === '=') return { key: mm[1], value: val };
          if (op === '!=' || op === '<>') return { key: mm[1], value: '{ $ne: ' + val + ' }' };
          const map = { '>': '$gt', '<': '$lt', '>=': '$gte', '<=': '$lte' };
          return { key: mm[1], value: '{ ' + map[op] + ': ' + val + ' }' };
        }
        return null;
      };
      let filter = '{}';
      let logic = 'and';
      if (whereM) {
        const wtext = whereM[1].trim();
        logic = /\bor\b/i.test(wtext) ? 'or' : 'and';
        const parts = [];
        const chunks = [];
        let buf = '';
        const toks = wtext.split(/\s+/);
        for (let i = 0; i < toks.length; i++) {
          const t = toks[i];
          if (/^between$/i.test(t)) { buf += ' ' + t + ' ' + (toks[i + 1] || '') + ' ' + (toks[i + 2] || '') + ' ' + (toks[i + 3] || ''); i += 3; continue; }
          if (/^(and|or)$/i.test(t) && buf.trim()) { chunks.push(buf.trim()); buf = ''; continue; }
          buf += ' ' + t;
        }
        if (buf.trim()) chunks.push(buf.trim());
        const bad = [];
        chunks.forEach((c) => {
          const f = condToFilter(c);
          if (f) parts.push(f);
          else bad.push(c);
        });
        if (bad.length) warns.push('Could not read condition(s): ' + bad.slice(0, 3).join(' | '));
        if (parts.length === 1) filter = '{ ' + parts[0].key + ': ' + parts[0].value + ' }';
        else if (parts.length > 1) filter = '{ $' + logic + ': [ ' + parts.map((p) => '{ ' + p.key + ': ' + p.value + ' }').join(', ') + ' ] }';
      }
      let projection = '';
      if (colPart !== '*') {
        const cols = colPart.split(',').map((c) => c.trim()).filter(Boolean);
        const cleaned = cols.filter((c) => !/^count\s*\(/i.test(c));
        if (cleaned.length < cols.length) warns.push('COUNT(*) is an aggregation ($sum: 1), not a projection.');
        if (cleaned.length) projection = '{ ' + cleaned.map((c) => c.replace(/^.*\bas\s+/i, '').replace(/[`"]/g, '') + ': 1').join(', ') + ' }';
      }
      let sort = '';
      if (orderM) {
        const fields = orderM[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
          const mm = s.match(/^(\w+)(?:\s+(asc|desc))?$/i);
          if (!mm) { warns.push('Sort term "' + s + '" is not a plain column and was dropped.'); return null; }
          return mm[1] + ': ' + (/desc/i.test(mm[2] || '') ? -1 : 1);
        }).filter(Boolean);
        if (fields.length) sort = '{ ' + fields.join(', ') + ' }';
      }
      const limit = limitM ? parseInt(limitM[1], 10) : 0;
      let line = 'db.' + coll + '.find(' + filter;
      if (projection) line += ', ' + projection;
      const findCall = line + ')';
      let chain = findCall;
      if (sort) chain += '.sort(' + sort + ')';
      if (limit) chain += '.limit(' + limit + ')';
      const out = [head('MongoDB Query'), ''];
      out.push(kv('Collection', coll));
      out.push(kv('Filter', filter));
      out.push(kv('Projection', projection || '(all fields)'));
      out.push(kv('Sort', sort || '(natural order)'));
      out.push(kv('Limit', limit ? String(limit) : '(none)'));
      out.push(kv('Boolean logic', logic.toUpperCase()));
      out.push('');
      out.push(sub('MongoDB shell'));
      out.push(chain + ';');
      out.push('');
      out.push(sub('As a JSON query document'));
      out.push('{');
      out.push('  "collection": ' + JSON.stringify(coll) + ',');
      out.push('  "filter": ' + filter + ',');
      out.push('  "projection": ' + (projection || 'null') + ',');
      out.push('  "sort": ' + (sort || 'null') + ',');
      out.push('  "limit": ' + (limit || 0));
      out.push('}');
      out.push('');
      out.push(sub('Mapping notes'));
      out.push('= and != become equality and $ne; > < >= <= become $gt $lt $gte $lte.');
      out.push('LIKE \'%text%\' becomes a case-insensitive $regex; IN becomes $in and BETWEEN becomes $gte/$lte.');
      if (warns.length) {
        out.push('');
        out.push(sub('Watch out'));
        bullets(warns).forEach((l) => out.push(l));
      }
      out.push('');
      out.push('MongoDB is case sensitive on field names, so keep them exactly as they appear in the documents.');
      return out.join('\n');
    }
  });

  add({
    id: 'telling-time-worksheet-generator',
    name: 'Telling Time Worksheet Generator',
    group: 'Other Text Tools',
    desc: 'Create a telling-time worksheet - read a clock, draw the hands or work out elapsed time - with answers in words and 24-hour form.',
    fields: [
      { k: 'count', l: 'Number of problems', t: 'number', v: 8 },
      { k: 'style', l: 'Worksheet style', t: 'select', opts: ['read', 'draw', 'elapsed'], o: ['read the clock', 'draw the hands', 'elapsed time'], v: 'read' },
      { k: 'minutes', l: 'Minute steps', t: 'select', opts: ['5', '15', 'mixed'], o: ['every 5 minutes', 'quarter hours only', 'mixed'], v: '5' },
      { k: 'seed', l: 'Seed (same seed, same sheet)', t: 'number', v: 11 }
    ],
    run(v) {
      const n = clamp(Math.round(num(v.count, 8)), 1, 24);
      const style = ['read', 'draw', 'elapsed'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'read';
      const stepMode = ['5', '15', 'mixed'].indexOf(String(v.minutes)) >= 0 ? String(v.minutes) : '5';
      const seed = Math.round(num(v.seed, 11)) || 1;
      const rand = rng(seed * 2654435761 + n * 97);
      const pick = (a) => a[Math.floor(rand() * a.length) % a.length];
      const mins = stepMode === '15' ? [0, 15, 30, 45] : stepMode === '5' ? [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] : [0, 5, 15, 20, 30, 40, 45, 50];
      const inWords = (h, m) => {
        const hourNames = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
        const next = hourNames[(h + 1) % 12];
        const cur = hourNames[h % 12];
        if (m === 0) return cur + ' o\'clock';
        if (m === 15) return 'quarter past ' + cur;
        if (m === 30) return 'half past ' + cur;
        if (m === 45) return 'quarter to ' + next;
        if (m === 5) return 'five past ' + cur;
        if (m === 10) return 'ten past ' + cur;
        if (m === 20) return 'twenty past ' + cur;
        if (m === 25) return 'twenty-five past ' + cur;
        if (m === 35) return 'twenty-five to ' + next;
        if (m === 40) return 'twenty to ' + next;
        if (m === 50) return 'ten to ' + next;
        if (m === 55) return 'five to ' + next;
        return m + ' minutes past ' + cur;
      };
      const to24 = (h, m) => pad2(h) + ':' + pad2(m);
      const rows = [];
      for (let i = 0; i < n; i++) {
        if (style === 'elapsed') {
          const h = 1 + Math.floor(rand() * 11);
          const m = pick(mins);
          const add = pick([15, 20, 30, 45, 60, 90]);
          const total = h * 60 + m + add;
          const eh = Math.floor(total / 60) % 24;
          const em = total % 60;
          const eH = eh === 0 ? 12 : eh > 12 ? eh - 12 : eh;
          rows.push({
            q: 'A lesson starts at ' + h + ':' + pad2(m) + '. It lasts ' + add + ' minutes. What time does it finish?',
            a: eH + ':' + pad2(em) + '  (' + inWords(eH, em) + '), ' + to24(eh, em) + ' in 24-hour time'
          });
        } else {
          const h = 1 + Math.floor(rand() * 12);
          const m = pick(mins);
          if (style === 'draw') {
            rows.push({
              q: 'Draw the hands to show ' + inWords(h, m) + '.',
              a: h + ':' + pad2(m) + ' (' + to24(h, m) + ' in 24-hour time)'
            });
          } else {
            rows.push({
              q: 'The clock shows ' + h + ':' + pad2(m) + ' - write the time in words.',
              a: inWords(h, m) + ', and ' + to24(h, m) + ' in 24-hour time'
            });
          }
        }
      }
      const titles = { read: 'Telling Time: Read the Clock', draw: 'Telling Time: Draw the Hands', elapsed: 'Elapsed Time' };
      const out = [head(titles[style]), ''];
      out.push('Name: ____________________________     Date: ______________');
      out.push(kv('Problems', int(n) + ', minute steps: ' + (stepMode === '15' ? 'quarter hours' : stepMode === '5' ? 'every five minutes' : 'mixed')));
      out.push('');
      rows.forEach((r, i) => {
        out.push(String(i + 1).padStart(2) + '. ' + r.q);
        out.push('    Answer: ______________________________');
      });
      out.push('');
      out.push(sub('Answer key'));
      rows.forEach((r, i) => out.push(String(i + 1).padStart(2) + '. ' + r.a));
      out.push('');
      out.push(sub('Teaching notes'));
      out.push('- The short hand shows the hour, the long hand shows the minutes; the minute hand moves 6 degrees per minute.');
      out.push('- On an analog clock, 3:45 looks like "quarter to four": the hour hand sits just before the 4.');
      out.push('- 24-hour time adds 12 to any afternoon hour: 3:45 pm becomes 15:45.');
      out.push('Seed ' + seed + ' reproduces this exact sheet.');
      return out.join('\n');
    }
  });

  add({
    id: 'text-column-extractor',
    name: 'Text Column Extractor',
    group: 'Other Text Tools',
    desc: 'Split pasted rows by comma, tab, pipe or spaces and pull out chosen columns, with a report of ragged or skipped rows.',
    fields: [
      { k: 'text', l: 'Rows of data', t: 'textarea', v: 'id,name,city,amount\n1,Priya,Bhilwara,1200\n2,Rahul,Jaipur,850\n3,Meera,Udaipur,2400' },
      { k: 'delim', l: 'Delimiter', t: 'select', opts: ['auto', 'comma', 'tab', 'pipe', 'semicolon', 'spaces'], o: ['detect automatically', 'comma', 'tab', 'pipe', 'semicolon', 'spaces'], v: 'auto' },
      { k: 'cols', l: 'Columns to keep (e.g. 1,3)', t: 'text', v: '2,4' },
      { k: 'outSep', l: 'Output separator', t: 'select', opts: ['tab', 'comma', 'pipe', 'space'], o: ['tab', 'comma', 'pipe', 'space'], v: 'tab' },
      { k: 'header', l: 'First row is a header', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\r\n/g, '\n').trim();
      if (!src) return 'Paste rows of data, one record per line. Example:\nid,name,city\n1,Priya,Bhilwara';
      let delim = String(v.delim);
      const detect = { auto: ',', comma: ',', tab: '\t', pipe: '|', semicolon: ';', spaces: ' ' }[delim];
      if (delim === 'auto') {
        const firstLine = src.split('\n')[0];
        const cands = [[',', (firstLine.match(/,/g) || []).length], ['\t', (firstLine.match(/\t/g) || []).length], ['|', (firstLine.match(/\|/g) || []).length], [';', (firstLine.match(/;/g) || []).length]];
        cands.sort((a, b) => b[1] - a[1]);
        delim = cands[0][1] > 0 ? cands[0][0] : ' ';
      }
      const splitRow = (line) => {
        if (delim === ' ') return line.trim().split(/\s+/);
        const cells = [];
        let cur = '';
        let quoted = false;
        for (let i = 0; i < line.length; i++) {
          const c = line[i];
          if (c === '"') {
            if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
            else quoted = !quoted;
          } else if (c === delim && !quoted) { cells.push(cur.trim()); cur = ''; }
          else cur += c;
        }
        cells.push(cur.trim());
        return cells;
      };
      const lines = src.split('\n').filter((l) => l.trim().length);
      const rows = lines.map(splitRow);
      const want = String(v.cols == null ? '' : v.cols).split(',').map((x) => parseInt(x, 10)).filter((x) => Number.isFinite(x) && x > 0);
      const maxCols = Math.max.apply(null, rows.map((r) => r.length));
      const use = want.length ? want : rows[0].map((_, i) => i + 1);
      if (Math.max.apply(null, use) > maxCols) {
        return 'Column ' + Math.max.apply(null, use) + ' was requested but the rows only have ' + maxCols + ' columns.\nFirst row: ' + clip(rows[0].join(' | '), 80);
      }
      const isHeader = String(v.header) !== 'no';
      const outSep = { tab: '\t', comma: ',', pipe: ' | ', space: ' ' }[String(v.outSep)] || '\t';
      const picked = rows.map((r) => use.map((c) => (r[c - 1] == null ? '' : r[c - 1])));
      const ragged = rows.filter((r) => r.length !== rows[0].length).length;
      const blanks = picked.reduce((a, r) => a + r.filter((c) => c === '').length, 0);
      const out = [head('Extracted Columns'), ''];
      out.push(kv('Delimiter used', delim === '\t' ? 'tab' : delim === ' ' ? 'spaces' : '"' + delim + '"'));
      out.push(kv('Rows read', int(rows.length) + (isHeader ? ' (1 header + ' + int(rows.length - 1) + ' data rows)' : '')));
      out.push(kv('Columns available', int(maxCols)));
      out.push(kv('Columns kept', use.join(', ') + (isHeader ? '  (' + use.map((c) => rows[0][c - 1] || 'col ' + c).join(', ') + ')' : '')));
      out.push(kv('Ragged rows', ragged ? int(ragged) + ' rows have a different column count' : 'none'));
      out.push(kv('Empty cells kept', int(blanks)));
      out.push('');
      out.push(sub('Result'));
      picked.forEach((r) => out.push(r.join(outSep)));
      out.push('');
      if (delim === ' ') out.push('Splitting on spaces collapses repeated spaces; use comma or tab for data that contains spaces inside a cell.');
      out.push('Quoted cells with the delimiter inside are kept together, and doubled quotes are unescaped.');
      return out.join('\n');
    }
  });

  add({
    id: 'text-line-processor',
    name: 'Text Line Processor',
    group: 'Other Text Tools',
    desc: 'Sort, reverse, number or deduplicate the lines of a text block and report what changed.',
    fields: [
      { k: 'text', l: 'Lines to process', t: 'textarea', v: 'Banana\napple\nCherry\napple\n  date  \nElderberry\nfig' },
      { k: 'op', l: 'Operation', t: 'select', opts: ['sort-asc', 'sort-desc', 'reverse', 'dedupe', 'number'], o: ['sort A to Z', 'sort Z to A', 'reverse order', 'remove duplicates (keep first)', 'add line numbers'], v: 'sort-asc' },
      { k: 'caseInsensitive', l: 'Ignore case when sorting/deduping', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' },
      { k: 'trim', l: 'Trim spaces around lines', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste a list, one item per line. Then choose sort, reverse, dedupe or numbering.';
      const ci = String(v.caseInsensitive) !== 'no';
      const trim = String(v.trim) !== 'no';
      const op = ['sort-asc', 'sort-desc', 'reverse', 'dedupe', 'number'].indexOf(String(v.op)) >= 0 ? String(v.op) : 'sort-asc';
      const original = src.split('\n');
      let lines = original.map((l) => (trim ? l.trim() : l));
      if (lines.length && lines[lines.length - 1] === '' && src.endsWith('\n')) lines = lines.slice(0, -1);
      if (!lines.length) return 'No lines found. Add at least one line of content.';
      const keyOf = (l) => (ci ? l.toLowerCase() : l);
      let result = lines.slice();
      let removed = 0;
      if (op === 'sort-asc') result.sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : keyOf(a) > keyOf(b) ? 1 : 0));
      else if (op === 'sort-desc') result.sort((a, b) => (keyOf(a) > keyOf(b) ? -1 : keyOf(a) < keyOf(b) ? 1 : 0));
      else if (op === 'reverse') result.reverse();
      else if (op === 'dedupe') {
        const seen = {};
        result = result.filter((l) => {
          const k = keyOf(l);
          if (seen[k]) { removed++; return false; }
          seen[k] = 1;
          return true;
        });
      } else if (op === 'number') {
        const width = String(result.length).length;
        result = result.map((l, i) => String(i + 1).padStart(width) + '. ' + l);
      }
      const empties = result.filter((l) => !l.length).length;
      const names = { 'sort-asc': 'Sorted A to Z', 'sort-desc': 'Sorted Z to A', reverse: 'Reversed', dedupe: 'Duplicates removed', number: 'Numbered' };
      const out = [head(names[op]), ''];
      out.push(kv('Operation', names[op] + (ci && (op === 'sort-asc' || op === 'sort-desc' || op === 'dedupe') ? ' (case-insensitive)' : '')));
      out.push(kv('Lines in', int(original.length)));
      out.push(kv('Lines out', int(result.length)));
      if (op === 'dedupe') out.push(kv('Duplicates removed', int(removed)));
      out.push(kv('Empty lines', int(empties)));
      out.push(kv('Longest line', int(Math.max.apply(null, result.map((l) => l.length).concat([0]))) + ' characters'));
      out.push('');
      out.push(sub('Result'));
      out.push(result.join('\n'));
      if (op === 'sort-asc' || op === 'sort-desc') {
        out.push('');
        out.push('Sorting compares whole lines as text, so "item 10" comes before "item 2". Lenient natural sorting is not applied.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'text-to-handwriting-converter',
    name: 'Text to Handwriting Converter',
    group: 'Other Text Tools',
    desc: 'Turn typed text into cursive or printed Unicode lettering laid out on ruled lines for a handwriting-style worksheet.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Kind words cost nothing and travel far. Write them down today.' },
      { k: 'style', l: 'Lettering style', t: 'select', opts: ['cursive', 'bold script', 'print'], o: ['cursive script', 'bold script', 'neat print (monospace)'], v: 'cursive' },
      { k: 'width', l: 'Characters per line', t: 'number', v: 38 }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\s+/g, ' ').trim();
      if (!src) return 'Type the words to convert. The result keeps normal spaces so it still reads as handwriting when printed.';
      const style = ['cursive', 'bold script', 'print'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'cursive';
      const width = clamp(Math.round(num(v.width, 38)), 16, 90);
      const LOW = 'abcdefghijklmnopqrstuvwxyz';
      const UP = LOW.toUpperCase();
      const sets = {
        cursive: {
          lower: '𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏',
          upper: '𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵'
        },
        'bold script': {
          lower: '𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃',
          upper: '𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩'
        },
        print: {
          lower: '𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣',
          upper: '𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉'
        }
      }[style];
      const GLYPH = { lower: Array.from(sets.lower || ''), upper: Array.from(sets.upper || '') };
      let unsupported = 0;
      const convert = (s) => s.split('').map((c) => {
        const li = LOW.indexOf(c);
        if (li >= 0) return GLYPH.lower[li] || c;
        const ui = UP.indexOf(c);
        if (ui >= 0) return GLYPH.upper[ui] || c;
        if (/[0-9]/.test(c) || /[\s.,!?;:'"()\-]/.test(c)) return c;
        unsupported++;
        return c;
      }).join('');
      const styled = convert(src);
      const ruled = [];
      wrap(src, Math.floor(width * 0.9)).forEach((line) => {
        ruled.push('  ' + convert(line));
        ruled.push('  ' + repeatChar('-', width));
      });
      const out = [head('Handwriting Style Text'), ''];
      out.push(kv('Style', style === 'cursive' ? 'cursive script (Unicode)' : style === 'bold script' ? 'bold script (Unicode)' : 'monospace print'));
      out.push(kv('Characters', int(src.length) + ', ' + int(wc(src)) + ' words'));
      out.push(kv('Lines', int(wrap(src, Math.floor(width * 0.9)).length) + ' at about ' + width + ' characters'));
      if (unsupported) out.push(kv('Not styled', int(unsupported) + ' character(s) outside basic Latin were left as typed'));
      out.push('');
      out.push(sub('On ruled paper'));
      out.push(ruled.join('\n'));
      out.push('');
      out.push(sub('Plain text (for pasting into other apps)'));
      out.push(wrap(styled, width).join('\n'));
      out.push('');
      out.push(sub('Notes'));
      out.push('These are Unicode letters that look like handwriting, so the text stays copyable and searchable.');
      out.push('Some fonts draw these glyphs in their own style; install a script font if the shapes look inconsistent.');
      out.push('Screen readers may read these characters letter by letter, so keep the plain sentence alongside.');
      out.push('For a pen-and-paper worksheet, print the ruled version at 100% and use a light grey font if your printer supports it.');
      return out.join('\n');
    }
  });

  add({
    id: 'text-to-speech-reader',
    name: 'Text to Speech Reader',
    group: 'Other Text Tools',
    desc: 'Prepare text for speech: expand numbers and abbreviations, add pauses, build SSML and estimate how long it takes to read.',
    fields: [
      { k: 'text', l: 'Text to speak', t: 'textarea', v: 'Welcome to Airtap. Your report for Jan 2027 is ready: 3 approvals and 12 open items. Please review it by 5 pm.' },
      { k: 'rate', l: 'Speaking rate (words per minute)', t: 'number', v: 160 },
      { k: 'pause', l: 'Pause after each sentence (ms)', t: 'number', v: 350 },
      { k: 'format', l: 'Output', t: 'select', opts: ['ssml', 'plain'], o: ['SSML for a speech engine', 'plain script with pause marks'], v: 'ssml' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\s+/g, ' ').trim();
      if (!src) return 'Paste the text to be read aloud. Numbers, dates and abbreviations are expanded, then pauses are added.';
      const rate = clamp(Math.round(num(v.rate, 160)), 60, 400);
      const pause = clamp(Math.round(num(v.pause, 350)), 0, 3000);
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const small = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
      const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      const under100 = (n) => {
        if (n < 20) return small[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? '-' + small[n % 10] : '');
        if (n < 1000) return small[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + under100(n % 100) : '');
        if (n < 1000000) return under100(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + under100(n % 1000) : '');
        return String(n);
      };
      let expanded = src;
      const notes = [];
      const sayYear = (y) => {
        const n = parseInt(y, 10);
        if (!Number.isFinite(n) || n < 1100 || n > 2999) return under100(n);
        if (n % 100 === 0) return under100(Math.floor(n / 100)) + ' hundred';
        if (n >= 2000 && n < 2010) return 'two thousand ' + under100(n - 2000);
        return under100(Math.floor(n / 100)) + ' ' + under100(n % 100);
      };
      const monthAlt = months.map((m) => m.slice(0, 3)).join('|');
      expanded = expanded.replace(new RegExp('\\b(' + monthAlt + ')[a-z]*\\s+(\\d{4})\\b', 'g'), (mm, m0, y) => months[months.indexOf(m0) >= 0 ? months.indexOf(m0) : months.findIndex((x) => x.slice(0, 3) === m0)] + ' ' + sayYear(y));
      expanded = expanded.replace(/\b(\d{1,2}):(\d{2})\s*(am|pm)\b/gi, (mm, h, m2, ap) => under100(parseInt(h, 10)) + (parseInt(m2, 10) ? ' ' + under100(parseInt(m2, 10)) : " o'clock") + ' ' + ap.toUpperCase().split('').join('.').replace(/\.$/, ''));
      expanded = expanded.replace(/\b(\d{1,2})\s*(am|pm)\b/gi, (mm, h, ap) => under100(parseInt(h, 10)) + " o'clock " + ap.toUpperCase().split('').join('.').replace(/\.$/, ''));
      expanded = expanded.replace(/\b\d{1,3}(,\d{3})+\b/g, (mm) => under100(parseInt(mm.replace(/,/g, ''), 10)));
      expanded = expanded.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (mm) => months[months.findIndex((x) => x.slice(0, 3) === mm)] || mm);
      const abbr = { 'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'et cetera', 'vs.': 'versus', 'approx.': 'approximately', 'dept.': 'department', 'govt.': 'government', 'Rs.': 'rupees', 'Dr.': 'Doctor', 'Mr.': 'Mister', 'Ms.': 'Miss', 'No.': 'number' };
      Object.keys(abbr).forEach((k) => { expanded = expanded.split(k).join(abbr[k]); });
      expanded = expanded.replace(/\b(\d+)%/g, '$1 percent');
      expanded = expanded.replace(/(^|[^\d.])(\d{1,4})(?![\d.])/g, (mm, pre, d) => pre + under100(parseInt(d, 10)));
      expanded = expanded.replace(/\bURL\b/g, 'U R L').replace(/\bAPI\b/g, 'A P I').replace(/\bID\b/g, 'I D');
      if (expanded !== src) notes.push('Numbers, dates, times and abbreviations were rewritten as words so the engine reads them naturally.');
      const sentences = expanded.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length);
      const tokens = wc(expanded);
      const minutes = safeDiv(tokens, rate, 0);
      const totalSec = minutes * 60 + sentences.length * (pause / 1000);
      const longSentences = sentences.filter((s) => wc(s) > 30);
      const escXml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const ssml = '<speak>\n  <prosody rate="' + rate + '">\n' + sentences.map((s) => '    ' + escXml(s) + '\n    <break time="' + pause + 'ms"/>').join('\n') + '\n  </prosody>\n</speak>';
      const plain = sentences.join('\n…\n');
      const out = [head('Speech Script'), ''];
      out.push(kv('Words to speak', int(tokens)));
      out.push(kv('Sentences', int(sentences.length)));
      out.push(kv('Speaking rate', rate + ' words per minute'));
      out.push(kv('Estimated duration', Math.floor(totalSec / 60) + ' min ' + Math.round(totalSec % 60) + ' sec'));
      out.push(kv('Average sentence', fx(safeDiv(tokens, Math.max(1, sentences.length), 0), 1) + ' words'));
      out.push(kv('Longest sentence', int(Math.max.apply(null, sentences.map((s) => wc(s)).concat([0]))) + ' words'));
      out.push('');
      out.push(sub(String(v.format) === 'plain' ? 'Plain script' : 'SSML'));
      out.push((String(v.format) === 'plain' ? plain : ssml).slice(0, 2600));
      out.push('');
      out.push(sub('Read-aloud notes'));
      notes.forEach((n) => out.push('  - ' + n));
      if (longSentences.length) out.push('  - ' + longSentences.length + ' sentence(s) run past 30 words; split them so listeners can follow.');
      if (/\b[A-Z]{3,}\b/.test(src)) out.push('  - Acronyms are spelled out where common (API, URL); all-caps words may be read as letters.');
      if (tokens / Math.max(1, sentences.length) > 22) out.push('  - Sentences average more than 22 words, which is long for audio.');
      out.push('');
      out.push('The browser speech engine is not started here; this prepares the script and timings you can hand to it.');
      out.push('SSML support varies: Chrome ignores some prosody values, so test the output in the target engine.');
      return out.join('\n');
    }
  });

  add({
    id: 'toml-to-json-converter',
    name: 'TOML to JSON Converter',
    group: 'Other Text Tools',
    desc: 'Convert TOML configuration - tables, arrays of tables, inline tables and typed values - into formatted JSON.',
    fields: [
      { k: 'toml', l: 'TOML input', t: 'textarea', v: '# Site configuration\ntitle = "Airtap SplitCraft"\nversion = 2\ndebug = false\ntags = ["text", "tools", "browser"]\n\n[owner]\nname = "Priya Raman"\nemail = "priya@example.com"\n\n[[routes]]\npath = "/tools"\nmethods = ["GET"]\nweight = 1.5' },
      { k: 'indent', l: 'JSON indent spaces', t: 'number', v: 2 }
    ],
    run(v) {
      const src = String(v.toml == null ? '' : v.toml).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste TOML, for example:\ntitle = "My app"\n[owner]\nname = "Priya"';
      const indent = clamp(Math.round(num(v.indent, 2)), 0, 8);
      const root = {};
      let cur = root;
      const path = [];
      const setAt = (obj, keyParts, val) => {
        let o = obj;
        for (let i = 0; i < keyParts.length - 1; i++) {
          const k = keyParts[i];
          if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {};
          o = o[k];
        }
        o[keyParts[keyParts.length - 1]] = val;
      };
      const splitKey = (s) => {
        const parts = [];
        let cur2 = '';
        let q = null;
        for (let i = 0; i < s.length; i++) {
          const c = s[i];
          if (q) { if (c === q) q = null; else cur2 += c; }
          else if (c === '"' || c === "'") q = c;
          else if (c === '.') { parts.push(cur2.trim()); cur2 = ''; }
          else cur2 += c;
        }
        if (cur2.trim().length) parts.push(cur2.trim());
        return parts.filter((p) => p.length);
      };
      const parseValue = (str, start) => {
        let i = start;
        const skip = () => { while (i < str.length && /\s/.test(str[i])) i++; };
        skip();
        const c = str[i];
        if (c === '"' || c === "'") {
          const quote = c;
          let out2 = '';
          i++;
          while (i < str.length) {
            if (str[i] === '\\' && quote === '"') {
              const n = str[i + 1];
              out2 += n === 'n' ? '\n' : n === 't' ? '\t' : n === '"' ? '"' : n === '\\' ? '\\' : '\\' + n;
              i += 2;
              continue;
            }
            if (str[i] === quote) { i++; break; }
            out2 += str[i++];
          }
          return { val: out2, next: i };
        }
        if (c === '[') {
          i++;
          const arr = [];
          skip();
          while (i < str.length && str[i] !== ']') {
            const r = parseValue(str, i);
            arr.push(r.val);
            i = r.next;
            skip();
            if (str[i] === ',') { i++; skip(); }
          }
          return { val: arr, next: i + 1 };
        }
        if (c === '{') {
          i++;
          const obj = {};
          skip();
          while (i < str.length && str[i] !== '}') {
            const keyStart = i;
            while (i < str.length && str[i] !== '=') i++;
            const key = splitKey(str.slice(keyStart, i).trim());
            i++;
            const r = parseValue(str, i);
            setAt(obj, key, r.val);
            i = r.next;
            skip();
            if (str[i] === ',') { i++; skip(); }
          }
          return { val: obj, next: i + 1 };
        }
        const startTok = i;
        while (i < str.length && !/[,}\]\n]/.test(str[i])) i++;
        const tok = str.slice(startTok, i).trim();
        if (/^true$/.test(tok)) return { val: true, next: i };
        if (/^false$/.test(tok)) return { val: false, next: i };
        if (/^[+-]?\d+$/.test(tok)) return { val: parseInt(tok, 10), next: i };
        if (/^[+-]?(\d+\.\d+|\d+e[+-]?\d+)$/i.test(tok)) return { val: parseFloat(tok), next: i };
        if (/^\d{4}-\d{2}-\d{2}/.test(tok)) return { val: tok, next: i };
        if (/^\d{2}:\d{2}/.test(tok)) return { val: tok, next: i };
        return { val: tok, next: i };
      };
      const lines = src.split('\n');
      const tables = [];
      let err = null;
      for (let ln = 0; ln < lines.length && !err; ln++) {
        let line = lines[ln];
        const trimmed = line.trim();
        if (!trimmed || trimmed[0] === '#') continue;
        if (trimmed[0] === '[') {
          const isArray = /^\[\[/.test(trimmed);
          const inner = trimmed.replace(/^\[\[?/, '').replace(/\]\]?\s*(#.*)?$/, '').trim();
          const parts = splitKey(inner);
          if (!parts.length) { err = 'Line ' + (ln + 1) + ': empty table name.'; break; }
          if (isArray) {
            let o = root;
            for (let i = 0; i < parts.length - 1; i++) {
              if (!o[parts[i]] || typeof o[parts[i]] !== 'object') o[parts[i]] = {};
              o = o[parts[i]];
            }
            const leaf = parts[parts.length - 1];
            if (!Array.isArray(o[leaf])) o[leaf] = [];
            const t = {};
            o[leaf].push(t);
            cur = t;
            tables.push('[[' + parts.join('.') + ']]');
          } else {
            cur = root;
            for (let i = 0; i < parts.length; i++) {
              if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object' || Array.isArray(cur[parts[i]])) cur[parts[i]] = {};
              cur = cur[parts[i]];
            }
            tables.push('[' + parts.join('.') + ']');
          }
          continue;
        }
        const eq = trimmed.indexOf('=');
        if (eq < 0) { err = 'Line ' + (ln + 1) + ': expected key = value but found "' + clip(trimmed, 40) + '".'; break; }
        const keyPart = trimmed.slice(0, eq).trim();
        let rest = trimmed.slice(eq + 1);
        if (!/^\s*["'[{]/.test(rest)) rest = rest.replace(/\s+#.*$/, '');
        const parsed = parseValue(rest, 0);
        setAt(cur, splitKey(keyPart), parsed.val);
      }
      if (err) return 'TOML could not be read.\n' + err + '\nValues look like key = "text", key = 12, key = true, key = [1, 2] or [table] blocks.';
      const stats = { keys: 0, arrays: 0, tables: tables.length };
      const count = (o) => {
        if (o === null || typeof o !== 'object') return;
        Object.keys(o).forEach((k) => {
          stats.keys++;
          if (Array.isArray(o[k])) { stats.arrays++; o[k].forEach(count); }
          else if (typeof o[k] === 'object' && o[k] !== null) count(o[k]);
        });
      };
      count(root);
      let json;
      try { json = JSON.stringify(root, null, indent); } catch (e) { return 'The TOML produced a structure JSON cannot hold: ' + e.message; }
      if (!json || json === '{}') return 'No keys were found. TOML needs at least one key = value line.';
      const out = [head('TOML to JSON'), ''];
      out.push(kv('Lines read', int(lines.length)));
      out.push(kv('Tables', int(tables.length) + (tables.length ? ' (' + tables.slice(0, 6).join(', ') + (tables.length > 6 ? ', ...' : '') + ')' : '')));
      out.push(kv('Keys written', int(stats.keys)));
      out.push(kv('Arrays', int(stats.arrays)));
      out.push(kv('JSON size', int(json.length) + ' characters'));
      out.push('');
      out.push(sub('JSON output'));
      out.push(json.length > 4000 ? json.slice(0, 4000) + '\n... (truncated; the structure is complete in the TOML above)' : json);
      out.push('');
      out.push(sub('Notes'));
      out.push('Dates and times are kept as strings so the JSON stays valid and lossless.');
      out.push('Inline tables { a = 1 } become nested objects, and [[name]] blocks become arrays of objects.');
      out.push('Duplicate keys overwrite earlier ones; standard TOML would reject that file.');
      return out.join('\n');
    }
  });

  add({
    id: 'username-generator',
    name: 'Username Generator',
    group: 'Other Text Tools',
    desc: 'Generate repeatable username options from a name with style, separator and length rules, plus a safety check.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Aarav Sharma' },
      { k: 'count', l: 'How many options', t: 'number', v: 10 },
      { k: 'style', l: 'Style', t: 'select', opts: ['clean', 'playful', 'professional'], o: ['clean', 'playful', 'professional'], v: 'clean' },
      { k: 'sep', l: 'Separator', t: 'select', opts: ['none', 'underscore', 'dot', 'hyphen'], o: ['none', '_', '.', '-'], v: 'underscore' },
      { k: 'maxLen', l: 'Maximum length', t: 'number', v: 20 },
      { k: 'seed', l: 'Seed', t: 'number', v: 5 }
    ],
    run(v) {
      const full = String(v.name == null ? '' : v.name).trim();
      if (!full) return 'Enter a name, for example Aarav Sharma, to build usernames from it.';
      const parts = full.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      if (!parts.length) return 'The name has no letters or digits to work with. Try a name such as Aarav Sharma.';
      const first = parts[0];
      const last = parts.length > 1 ? parts[parts.length - 1] : '';
      const maxLen = clamp(Math.round(num(v.maxLen, 20)), 6, 32);
      const want = clamp(Math.round(num(v.count, 10)), 1, 40);
      const style = ['clean', 'playful', 'professional'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'clean';
      const sepMap = { none: '', underscore: '_', dot: '.', hyphen: '-' };
      const sep = sepMap[String(v.sep)] === undefined ? '_' : sepMap[String(v.sep)];
      const rand = rng((Math.round(num(v.seed, 5)) || 1) * 7907 + full.length * 31);
      const suffixes = ['', '01', '07', '11', '23', '42', '88', '99', '2027'];
      const playful = ['ninja', 'pixel', 'rocket', 'mango', 'tiger', 'comet', 'brew', 'echo', 'nova', 'quest', 'bolt', 'leaf'];
      const bases = [];
      if (last) {
        bases.push(first + sep + last, first[0] + sep + last, first + sep + last[0], last + sep + first, first + last, first[0] + last);
      } else {
        bases.push(first, first + sep + 'hq');
      }
      if (style === 'professional') bases.unshift(first + sep + last, first[0] + sep + last);
      if (style === 'playful') {
        bases.push(first + sep + playful[Math.floor(rand() * playful.length) % playful.length]);
        bases.push(first + sep + playful[Math.floor(rand() * playful.length) % playful.length]);
        bases.push('the' + sep + first);
      }
      const out = [head('Username Ideas'), ''];
      out.push(kv('Name', full));
      out.push(kv('Style', style + ', separator ' + (sep === '' ? 'none' : '"' + sep + '"')));
      out.push(kv('Length limit', 'up to ' + maxLen + ' characters'));
      const seen = {};
      const results = [];
      let tries = 0;
      while (results.length < want && tries < 400) {
        tries++;
        const base = bases[tries % bases.length];
        const suf = style === 'professional' && results.length < 2 ? '' : suffixes[Math.floor(rand() * suffixes.length) % suffixes.length];
        let cand = (base + suf).replace(/[^a-z0-9._-]/g, '');
        cand = cand.replace(new RegExp('\\' + (sep || '_') + '{2,}', 'g'), sep || '');
        if (sep === '') cand = cand.replace(/[._-]/g, '');
        if (cand.length < 3 || cand.length > maxLen) continue;
        if (/^[0-9]/.test(cand)) cand = 'u' + cand;
        if (/^(admin|root|support|system|null|undefined)$/.test(cand)) continue;
        if (seen[cand]) continue;
        seen[cand] = 1;
        results.push(cand);
      }
      if (!results.length) {
        out.push('No option fits a ' + maxLen + ' character limit. Raise the limit or shorten the name, then try again.');
        return out.join('\n');
      }
      out.push('');
      out.push(sub('Options'));
      results.forEach((r, i) => out.push('  ' + String(i + 1).padStart(2) + '. ' + r.padEnd(24) + r.length + ' chars'));
      out.push('');
      out.push(sub('Checks before you claim one'));
      out.push('  - Keep it readable when spoken aloud; avoid strings of similar letters such as l, I and 1.');
      out.push('  - Underscores and dots are allowed almost everywhere; hyphens are sometimes rejected.');
      out.push('  - Search the exact handle on the platforms you care about, then register the same one quickly.');
      out.push('  - Avoid birth years and phone digits if the handle will be public.');
      out.push('');
      out.push('These are generated locally from your name and seed: same inputs, same list.');
      return out.join('\n');
    }
  });

  add({
    id: 'webhook-tester',
    name: 'Webhook Tester',
    group: 'Other Text Tools',
    desc: 'Validate a webhook URL and JSON payload, then build the request, an HMAC-SHA256 signature header and retry checklist.',
    fields: [
      { k: 'url', l: 'Webhook URL', t: 'text', v: 'https://hooks.example.com/inbound/orders' },
      { k: 'event', l: 'Event name', t: 'text', v: 'order.created' },
      { k: 'payload', l: 'JSON payload', t: 'textarea', v: '{"orderId": 1042, "total": 2499, "currency": "INR"}' },
      { k: 'secret', l: 'Signing secret', t: 'text', v: 'whsec_demo_secret' }
    ],
    run(v) {
      const url = String(v.url == null ? '' : v.url).trim();
      const event = String(v.event || '').trim() || 'event.test';
      const payloadText = String(v.payload == null ? '' : v.payload).trim();
      const secret = String(v.secret == null ? '' : v.secret);
      const out = [head('Webhook Request'), ''];
      if (!url) return 'Enter the webhook endpoint URL you were given, for example https://hooks.example.com/inbound/orders';
      if (/\s/.test(url)) return 'The URL contains whitespace. Copy it again without spaces or line breaks.';
      const m = url.match(/^(https?):\/\/([^/?#]+)([^?#]*)/i);
      if (!m) return 'The URL must start with http:// or https:// and include a host.';
      const secure = m[1].toLowerCase() === 'https';
      let json = null;
      if (!payloadText.length) {
        out.push('The payload is empty; a webhook with no body is usually rejected. Add JSON such as {"orderId": 1042}.');
        out.push('');
      } else {
        try { json = JSON.parse(payloadText); }
        catch (e) {
          return 'The payload is not valid JSON: ' + e.message + '\nMost webhook receivers answer 400 for malformed bodies, so fix this before sending.';
        }
      }
      const body = payloadText.replace(/\s+/g, ' ');
      const sig = secret.length ? hmacSha256Hex(utf8(secret), utf8(body)) : '';
      const ts = Math.floor(Date.now() / 1000);
      const headers = [
        ['Content-Type', 'application/json'],
        ['X-Event-Type', event],
        ['X-Timestamp', String(ts)]
      ];
      if (sig) headers.push(['X-Signature', 'sha256=' + sig]);
      out.push(sub('Endpoint'));
      out.push(kv('URL', clip(url, 72)));
      out.push(kv('Scheme', secure ? 'https (encrypted)' : 'http (not encrypted - avoid for real data)'));
      out.push(kv('Host', m[2]));
      out.push(kv('Path', m[3] || '/'));
      out.push(kv('Event', event));
      out.push(kv('Payload size', int(utf8(payloadText).length) + ' bytes'));
      if (json !== null) out.push(kv('Payload shape', Array.isArray(json) ? 'array of ' + json.length : typeof json === 'object' ? 'object with ' + Object.keys(json).length + ' top-level keys' : typeof json));
      out.push('');
      out.push(sub('Headers to send'));
      headers.forEach((h) => out.push('  ' + h[0] + ': ' + h[1]));
      out.push('');
      out.push(sub('curl'));
      out.push('curl -X POST ' + JSON.stringify(url) + ' \\');
      headers.forEach((h) => out.push('  -H ' + JSON.stringify(h[0] + ': ' + h[1]) + ' \\'));
      out.push('  --data-raw ' + JSON.stringify(body));
      out.push('');
      out.push(sub('Signature check the receiver should run'));
      if (sig) {
        out.push('expected = HMAC_SHA256(secret, rawBody)');
        out.push('expected = ' + sig);
        out.push('Compare with the X-Signature header after stripping the "sha256=" prefix, using a constant-time comparison.');
        out.push('Sign the exact bytes you send: reformatting the JSON changes the signature.');
      } else {
        out.push('No signing secret given, so the request is unsigned. Add one if the receiver supports signature checks.');
      }
      out.push('');
      out.push(sub('What to expect back'));
      out.push('  2xx  accepted; most senders only retry on non-2xx or timeout.');
      out.push('  400  malformed body or missing required fields.');
      out.push('  401/403  signature or token rejected.');
      out.push('  429  rate limited; back off using the Retry-After header.');
      out.push('  5xx  receiver problem; retry with exponential backoff and a stable event id.');
      out.push('');
      out.push('Send it with the curl command above. This tool builds and checks the request; it does not POST from the browser.');
      out.push('Receivers should treat duplicate deliveries as normal, so include a unique id in the payload and make handling idempotent.');
      return out.join('\n');
    }
  });

  add({
    id: 'word-cloud-generator',
    name: 'Word Cloud Generator',
    group: 'Other Text Tools',
    desc: 'Count word frequencies in a text, drop stop words and lay the top terms out as a weighted text cloud with shares.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Airtap builds small browser tools. The tools run locally, so the browser keeps your data. Small tools, fast tools, tools that respect your data.' },
      { k: 'top', l: 'Words to keep', t: 'number', v: 20 },
      { k: 'minLen', l: 'Minimum word length', t: 'number', v: 3 },
      { k: 'stop', l: 'Remove stop words', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' },
      { k: 'width', l: 'Cloud line width', t: 'number', v: 58 }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste text to analyse. Repeated words stand out, which is the point of a word cloud.';
      const topN = clamp(Math.round(num(v.top, 20)), 3, 100);
      const minLen = clamp(Math.round(num(v.minLen, 3)), 1, 20);
      const dropStop = String(v.stop) !== 'no';
      const width = clamp(Math.round(num(v.width, 58)), 30, 120);
      const tokens = src.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
      const freq = {};
      let skipped = 0;
      tokens.forEach((t) => {
        const w = t.replace(/^['’-]+|['’-]+$/g, '');
        if (w.length < minLen) { skipped++; return; }
        if (dropStop && STOP_SET[w]) { skipped++; return; }
        freq[w] = (freq[w] || 0) + 1;
      });
      const ranked = Object.keys(freq).sort((a, b) => freq[b] - freq[a] || (a < b ? -1 : 1));
      if (!ranked.length) {
        return 'No words left after filtering.\nLower the minimum word length or turn off stop-word removal, then try again.';
      }
      const top = ranked.slice(0, topN);
      const max = freq[top[0]];
      const total = ranked.reduce((a, k) => a + freq[k], 0);
      const out = [head('Word Cloud'), ''];
      out.push(kv('Words counted', int(tokens.length)));
      out.push(kv('Distinct words kept', int(ranked.length)));
      out.push(kv('Skipped tokens', int(skipped) + (dropStop ? ' (short or stop words)' : ' (short)')));
      out.push(kv('Unique ratio', pctStr(ranked.length, Math.max(1, tokens.length))));
      out.push('');
      out.push(sub('Top words'));
      top.slice(0, 15).forEach((w, i) => {
        out.push('  ' + String(i + 1).padStart(2) + '. ' + w.padEnd(16) + String(freq[w]).padStart(4) + 'x  ' + scaleBar(freq[w], max, 20) + '  ' + pctStr(freq[w], total));
      });
      if (top.length > 15) out.push('  ... ' + (top.length - 15) + ' more in the cloud below');
      out.push('');
      out.push(sub('Cloud'));
      let line = '';
      top.forEach((w) => {
        const big = freq[w] === max || freq[w] >= max * 0.75;
        const mid = freq[w] >= max * 0.4;
        const display = big ? w.toUpperCase() : mid ? w.charAt(0).toUpperCase() + w.slice(1) : w;
        if ((line + ' ' + display).trim().length > width) { out.push('  ' + line.trim()); line = ''; }
        line += ' ' + display;
      });
      if (line.trim()) out.push('  ' + line.trim());
      out.push('');
      out.push(sub('Reading it'));
      out.push('Upper case marks the heaviest terms, then capitalised, then lower case.');
      out.push('A term appearing once carries little signal; look for words that repeat and for pairs that always sit together.');
      out.push('Stemming is not applied, so "tool" and "tools" count separately.');
      return out.join('\n');
    }
  });

  add({
    id: 'word-unscrambler',
    name: 'Word Unscrambler',
    group: 'Other Text Tools',
    desc: 'Find every word that can be built from a set of letters, optionally requiring a letter, grouped by length.',
    fields: [
      { k: 'letters', l: 'Letters available', t: 'text', v: 'trail' },
      { k: 'must', l: 'Must include', t: 'text', v: 'a' },
      { k: 'minLen', l: 'Shortest word', t: 'number', v: 2 },
      { k: 'sort', l: 'Order', t: 'select', opts: ['length', 'alpha'], o: ['longest first', 'alphabetical'], v: 'length' }
    ],
    run(v) {
      const raw = String(v.letters == null ? '' : v.letters).toLowerCase().replace(/[^a-z]/g, '');
      if (!raw.length) return 'Enter the tiles you have, for example trail or aeiou. Spaces and punctuation are ignored.';
      if (raw.length > 12) return 'That is ' + raw.length + ' letters. Keep it to 12 or fewer so the search stays quick.';
      const must = String(v.must || '').toLowerCase().replace(/[^a-z]/g, '');
      const minLen = clamp(Math.round(num(v.minLen, 2)), 2, Math.min(12, raw.length));
      const avail = {};
      raw.split('').forEach((c) => { avail[c] = (avail[c] || 0) + 1; });
      if (must.length && must.split('').some((c) => (avail[c] || 0) === 0)) {
        return 'The required letter "' + must.split('').find((c) => (avail[c] || 0) === 0) + '" is not in the tiles you gave. Remove it or add the tile.';
      }
      const fits = (w) => {
        if (w.length < minLen || w.length > raw.length) return false;
        if (must && w.indexOf(must) < 0) return false;
        const need = {};
        for (let i = 0; i < w.length; i++) {
          need[w[i]] = (need[w[i]] || 0) + 1;
          if (need[w[i]] > (avail[w[i]] || 0)) return false;
        }
        return true;
      };
      const found = ALL_WORDS.filter(fits).filter((w, i, a) => a.indexOf(w) === i);
      const ordered = String(v.sort) === 'alpha' ? found.slice().sort() : found.slice().sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
      const groups = {};
      ordered.forEach((w) => { groups[w.length] = (groups[w.length] || 0) + 1; });
      const out = [head('Unscrambled Words'), ''];
      out.push(kv('Tiles', raw.toUpperCase().split('').join(' ')));
      out.push(kv('Tile count', int(raw.length) + (must ? ', must include ' + must.toUpperCase() : '')));
      out.push(kv('Words found', int(ordered.length)));
      const lengths = Object.keys(groups).map(Number).sort((a, b) => b - a);
      out.push(kv('By length', lengths.map((l) => l + ':' + groups[l]).join(', ')));
      out.push('');
      if (!ordered.length) {
        out.push('No word in the built-in list uses only those tiles.');
        out.push('- Add the letter you think is missing.');
        out.push('- Lower the minimum length.');
        out.push('- Rarer words may exist outside this list.');
        return out.join('\n');
      }
      lengths.forEach((len) => {
        const ws = ordered.filter((w) => w.length === len);
        out.push(sub(len + '-letter words (' + ws.length + ')'));
        for (let i = 0; i < ws.length && i < 40; i += 6) out.push('  ' + ws.slice(i, i + 6).map((w) => w.toUpperCase()).join('  '));
        if (ws.length > 40) out.push('  ... ' + (ws.length - 40) + ' more');
      });
      const best = ordered[0];
      out.push('');
      out.push(sub('Best play'));
      out.push('  ' + best.toUpperCase() + ' (' + best.length + ' letters) scores about ' + int(best.length * (best.length > 6 ? 3 : 1)) + ' points in word games.');
      out.push('  Longest word uses ' + best.length + ' of your ' + raw.length + ' tiles; ' + (raw.length - best.length) + ' tile(s) unused.');
      return out.join('\n');
    }
  });

  add({
    id: 'xml-to-json-converter',
    name: 'XML to JSON Converter',
    group: 'Other Text Tools',
    desc: 'Parse XML into JSON with a choice of how attributes, repeated elements and text content are represented.',
    fields: [
      { k: 'xml', l: 'XML input', t: 'textarea', v: '<?xml version="1.0"?>\n<catalog>\n  <book id="b1" lang="en">\n    <title>Small Tools</title>\n    <price currency="INR">499</price>\n  </book>\n  <book id="b2" lang="en">\n    <title>Local First</title>\n    <price currency="INR">350</price>\n  </book>\n</catalog>' },
      { k: 'indent', l: 'JSON indent spaces', t: 'number', v: 2 },
      { k: 'attrs', l: 'Attributes', t: 'select', opts: ['@', 'merge', 'ignore'], o: ['keep as @name keys', 'merge into the object', 'ignore attributes'], v: '@' }
    ],
    run(v) {
      const src = String(v.xml == null ? '' : v.xml);
      if (!src.trim()) return 'Paste XML, for example <note id="1"><to>Priya</to><body>Hello</body></note>';
      const indent = clamp(Math.round(num(v.indent, 2)), 0, 8);
      const attrMode = ['@', 'merge', 'ignore'].indexOf(String(v.attrs)) >= 0 ? String(v.attrs) : '@';
      const cleaned = src
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<\?[\s\S]*?\?>/g, '')
        .replace(/<!DOCTYPE[^>]*>/gi, '')
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (mm, inner) => inner.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
      const tagRe = /<\/?([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
      const decodeEnt = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (mm, d) => String.fromCharCode(parseInt(d, 10))).replace(/&amp;/g, '&');
      const rootHolder = { children: [], text: '' };
      const stack = [rootHolder];
      let lastIndex = 0;
      let mt;
      let elements = 0;
      let attrs = 0;
      while ((mt = tagRe.exec(cleaned)) !== null) {
        const textSeg = cleaned.slice(lastIndex, mt.index);
        if (textSeg.trim()) stack[stack.length - 1].text += textSeg;
        lastIndex = tagRe.lastIndex;
        const closing = mt[0][1] === '/';
        const selfClose = mt[3] === '/';
        const name = mt[1];
        if (closing) {
          if (stack.length > 1 && stack[stack.length - 1].name === name) stack.pop();
          continue;
        }
        const node = { name, attrs: {}, children: [], text: '' };
        const attrSrc = mt[2] || '';
        const attrRe = /([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let am;
        while ((am = attrRe.exec(attrSrc)) !== null) {
          node.attrs[am[1]] = decodeEnt(am[2] !== undefined ? am[2] : am[3] || '');
          attrs++;
        }
        elements++;
        stack[stack.length - 1].children.push(node);
        if (!selfClose) stack.push(node);
      }
      const root = rootHolder.children[0];
      if (!root) return 'No element was found. XML needs at least one root element such as <root>...</root>.';
      const toJson = (node) => {
        const obj = {};
        if (attrMode === '@') Object.keys(node.attrs).forEach((k) => { obj['@' + k] = node.attrs[k]; });
        else if (attrMode === 'merge') Object.keys(node.attrs).forEach((k) => { obj[k] = node.attrs[k]; });
        const kids = node.children;
        const text = node.text.replace(/\s+/g, ' ').trim();
        if (!kids.length) {
          if (Object.keys(obj).length === 0) return text.length ? decodeEnt(text) : '';
          if (text.length) obj['#text'] = decodeEnt(text);
          return obj;
        }
        kids.forEach((child) => {
          const val = toJson(child);
          if (Object.prototype.hasOwnProperty.call(obj, child.name)) {
            if (!Array.isArray(obj[child.name])) obj[child.name] = [obj[child.name]];
            obj[child.name].push(val);
          } else {
            obj[child.name] = val;
          }
        });
        if (text.length) obj['#text'] = decodeEnt(text);
        return obj;
      };
      const result = {};
      result[root.name] = toJson(root);
      let json;
      try { json = JSON.stringify(result, null, indent); }
      catch (e) { return 'The XML structure could not be converted: ' + e.message; }
      if (!json) return 'Conversion produced nothing; check that the XML has content.';
      let depth = 0;
      const depthOf = (n) => (n.children.length ? 1 + Math.max.apply(null, n.children.map(depthOf)) : 0);
      depth = depthOf(root);
      const out = [head('XML to JSON'), ''];
      out.push(kv('Root element', '<' + root.name + '>'));
      out.push(kv('Elements', int(elements)));
      out.push(kv('Attributes', int(attrs) + (attrMode === 'ignore' ? ' (ignored in output)' : '')));
      out.push(kv('Maximum depth', int(depth) + ' levels'));
      out.push(kv('Repeated elements', 'turned into arrays'));
      out.push(kv('JSON size', int(json.length) + ' characters'));
      out.push('');
      out.push(sub('JSON'));
      out.push(json.length > 4000 ? json.slice(0, 4000) + '\n... (output truncated for display)' : json);
      out.push('');
      out.push(sub('Mapping rules'));
      out.push(attrMode === '@' ? 'Attributes become @name keys next to child elements.' : attrMode === 'merge' ? 'Attributes sit beside child elements and a name clash overwrites the attribute.' : 'Attributes are dropped, so anything stored only in an attribute is lost.');
      out.push('Two or more sibling elements with the same name become an array; one on its own stays an object or string.');
      out.push('Text inside an element that also has children is stored under #text.');
      return out.join('\n');
    }
  });

  add({
    id: 'xml-validator',
    name: 'XML Validator',
    group: 'Other Text Tools',
    desc: 'Check XML well-formedness: mismatched tags, unclosed elements, bad attributes and stray entities, with line positions.',
    fields: [
      { k: 'xml', l: 'XML to check', t: 'textarea', v: '<?xml version="1.0"?>\n<order id="1042">\n  <customer>Priya Raman</customer>\n  <item qty="2">Notebook</item>\n  <total currency="INR">498</total>\n</order>' }
    ],
    run(v) {
      const src = String(v.xml == null ? '' : v.xml);
      if (!src.trim()) return 'Paste XML to validate. The checker reports mismatched or unclosed tags with their line numbers.';
      const posOf = (idx) => {
        const before = src.slice(0, idx);
        const lines = before.split('\n');
        return { line: lines.length, col: lines[lines.length - 1].length + 1 };
      };
      const errors = [];
      const warnings = [];
      const stack = [];
      let elements = 0;
      let attrs = 0;
      let depth = 0;
      let maxDepth = 0;
      let textChars = 0;
      const blankOut = (mm) => mm.replace(/[^\n]/g, ' ');
      const cleaned = src
        .replace(/<!--[\s\S]*?-->/g, blankOut)
        .replace(/<\?[\s\S]*?\?>/g, blankOut)
        .replace(/<!DOCTYPE[^>]*>/gi, blankOut);
      const tagRe = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
      let mt;
      let last = 0;
      while ((mt = tagRe.exec(cleaned)) !== null) {
        const between = cleaned.slice(last, mt.index);
        if (between.indexOf('<') >= 0) {
          const p = posOf(last);
          warnings.push('Line ' + p.line + ': text between tags contains "<", which must be written as &lt;.');
        }
        last = tagRe.lastIndex;
        const closing = mt[1] === '/';
        const name = mt[2];
        const selfClose = mt[4] === '/';
        const pos = posOf(mt.index);
        if (closing) {
          if (!stack.length) {
            errors.push('Line ' + pos.line + ': closing tag </' + name + '> has no matching opening tag.');
          } else if (stack[stack.length - 1].name !== name) {
            const open = stack[stack.length - 1];
            errors.push('Line ' + pos.line + ': </' + name + '> closes while <' + open.name + '> is still open (opened on line ' + open.line + ').');
            const idx2 = stack.map((s) => s.name).lastIndexOf(name);
            if (idx2 >= 0) stack.length = idx2;
          } else {
            stack.pop();
          }
          depth = stack.length;
        } else {
          elements++;
          const attrSrc = mt[3] || '';
          const names = {};
          const attrRe = /([\w.:-]+)\s*=\s*(?:"[^"]*"|'[^']*')/g;
          let am;
          while ((am = attrRe.exec(attrSrc)) !== null) {
            attrs++;
            if (names[am[1]]) warnings.push('Line ' + pos.line + ': attribute "' + am[1] + '" appears twice on <' + name + '>.');
            names[am[1]] = 1;
            const val = am[0].slice(am[0].indexOf('=') + 1).trim();
            if (!/^"[^"]*"$/.test(val) && !/^'[^']*'$/.test(val)) {
              errors.push('Line ' + pos.line + ': attribute "' + am[1] + '" is not quoted with " or \'.');
            }
          }
          if (!selfClose) {
            stack.push({ name, line: pos.line });
            depth = stack.length;
            if (depth > maxDepth) maxDepth = depth;
          }
        }
      }
      const remainder = cleaned.slice(last);
      if (remainder.indexOf('<') >= 0) {
        const p = posOf(last);
        errors.push('Line ' + p.line + ': a "<" was found that does not start a valid tag.');
      }
      stack.forEach((s) => {
        errors.push('Line ' + s.line + ': <' + s.name + '> is never closed.');
      });
      const ampCheck = src.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, ' ');
      if (/&/.test(ampCheck)) {
        const idx = ampCheck.indexOf('&');
        errors.push('Line ' + posOf(idx).line + ': a bare "&" must be written as &amp;.');
      }
      const cdataOpen = (src.match(/<!\[CDATA\[/g) || []).length;
      const cdataClose = (src.match(/\]\]>/g) || []).length;
      if (cdataOpen !== cdataClose) errors.push('CDATA sections are unbalanced: ' + cdataOpen + ' opened, ' + cdataClose + ' closed.');
      const roots = src.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '').trim();
      const rootCount = (roots.match(/^<[A-Za-z_][\w.:-]*[^>]*>/g) || []).length;
      textChars = src.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length;
      const out = [head('XML Validation'), ''];
      out.push(kv('Elements', int(elements)));
      out.push(kv('Attributes', int(attrs)));
      out.push(kv('Maximum nesting', int(maxDepth) + ' levels'));
      out.push(kv('Text characters', int(textChars)));
      out.push(kv('Verdict', errors.length ? 'not well formed - ' + errors.length + ' error(s)' : 'well formed'));
      out.push('');
      if (errors.length) {
        out.push(sub('Errors'));
        errors.slice(0, 15).forEach((e) => out.push('  ' + e));
        if (errors.length > 15) out.push('  ... ' + (errors.length - 15) + ' more errors');
        out.push('');
        out.push('Fix the first error first: later errors are often caused by an unclosed tag earlier in the file.');
      } else {
        out.push(sub('Structure'));
        out.push('  Tags nest and close in order, attributes are quoted and every entity is escaped.');
        out.push('  Well-formed is not the same as valid: schema and DTD rules are not checked here.');
      }
      if (warnings.length) {
        out.push('');
        out.push(sub('Warnings'));
        warnings.slice(0, 10).forEach((w) => out.push('  ' + w));
      }
      return out.join('\n');
    }
  });

  /* ============================================================
     Subtitle tools
     ============================================================ */
  const timeToMs = (s) => {
    const m = String(s).trim().match(/^(\d{1,3}):(\d{1,2}):(\d{1,2})[.,](\d{1,3})$/);
    if (!m) return null;
    const ms = parseInt(m[4].padEnd(3, '0'), 10);
    return ((parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) * 60 + parseInt(m[3], 10)) * 1000 + ms;
  };
  const msToSrt = (ms) => {
    const t = Math.max(0, Math.round(ms));
    const h = Math.floor(t / 3600000);
    const m = Math.floor((t % 3600000) / 60000);
    const s = Math.floor((t % 60000) / 1000);
    const r = t % 1000;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s) + ',' + String(r).padStart(3, '0');
  };
  const parseSubs = (raw) => {
    const src = String(raw == null ? '' : raw).replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
    const cues = [];
    const bad = [];
    src.split(/\n{2,}/).forEach((block) => {
      const lines = block.split('\n').filter((l) => l.trim().length);
      if (!lines.length) return;
      if (/^WEBVTT/i.test(lines[0])) return;
      let idx = 0;
      while (idx < lines.length && !/\d{1,3}:\d{2}:\d{2}[.,]\d{1,3}\s*-->/.test(lines[idx])) idx++;
      if (idx >= lines.length) {
        if (lines.some((l) => l.trim())) bad.push(lines[0]);
        return;
      }
      const m = lines[idx].match(/(\d{1,3}:\d{2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,3}:\d{2}:\d{2}[.,]\d{1,3})/);
      if (!m) { bad.push(lines[idx]); return; }
      const start = timeToMs(m[1]);
      const end = timeToMs(m[2]);
      if (start === null || end === null) { bad.push(lines[idx]); return; }
      cues.push({ start, end, text: lines.slice(idx + 1).join('\n') });
    });
    return { cues, bad };
  };

  add({
    id: 'srt-merger',
    name: 'SRT Merger',
    group: 'Subtitle Tools',
    desc: 'Merge two SRT files, offset the second by any number of seconds, then renumber and report overlaps.',
    fields: [
      { k: 'a', l: 'First SRT', t: 'textarea', v: '1\n00:00:01,000 --> 00:00:03,500\nWelcome to the show.\n\n2\n00:00:04,000 --> 00:00:06,000\nToday we look at small tools.' },
      { k: 'b', l: 'Second SRT', t: 'textarea', v: '1\n00:00:00,500 --> 00:00:02,000\nPart two starts here.\n\n2\n00:00:02,500 --> 00:00:04,500\nThanks for staying.' },
      { k: 'offset', l: 'Shift second file by (seconds)', t: 'number', v: 6.5 },
      { k: 'mode', l: 'Merge mode', t: 'select', opts: ['append', 'interleave'], o: ['append after the first file', 'interleave by start time'], v: 'append' }
    ],
    run(v) {
      const A = parseSubs(v.a);
      const B = parseSubs(v.b);
      if (!A.cues.length && !B.cues.length) return 'Paste at least one SRT file. A cue looks like:\n1\n00:00:01,000 --> 00:00:03,000\nSubtitle text';
      const offsetSec = num(v.offset, 0);
      const offsetMs = Math.round(offsetSec * 1000);
      const shift = (cues) => cues.map((c) => ({ start: c.start + offsetMs, end: c.end + offsetMs, text: c.text }));
      const shifted = shift(B.cues);
      const clamped = shifted.filter((c) => c.start < 0 || c.end < 0);
      shifted.forEach((c) => { if (c.start < 0) c.start = 0; if (c.end < 0) c.end = 0; if (c.end <= c.start) c.end = c.start + 500; });
      const all = String(v.mode) === 'interleave' ? A.cues.concat(shifted).sort((x, y) => x.start - y.start) : A.cues.concat(shifted);
      const numbered = all.map((c, i) => (i + 1) + '\n' + msToSrt(c.start) + ' --> ' + msToSrt(c.end) + '\n' + c.text);
      let overlaps = 0;
      for (let i = 1; i < all.length; i++) if (all[i].start < all[i - 1].end) overlaps++;
      const longest = all.reduce((acc, c) => Math.max(acc, c.text.replace(/\n/g, ' ').length), 0);
      const out = [head('Merged Subtitles'), ''];
      out.push(kv('First file', int(A.cues.length) + ' cues' + (A.bad.length ? ', ' + A.bad.length + ' block(s) skipped' : '')));
      out.push(kv('Second file', int(B.cues.length) + ' cues' + (B.bad.length ? ', ' + B.bad.length + ' block(s) skipped' : '')));
      out.push(kv('Offset applied', fx(offsetSec, 3) + ' s (' + int(offsetMs) + ' ms) to the second file'));
      if (clamped.length) out.push(kv('Negative times fixed', int(clamped.length) + ' cue(s) started before 00:00:00 and were clamped to zero'));
      out.push(kv('Merge order', String(v.mode) === 'interleave' ? 'sorted by start time' : 'first file, then second file'));
      out.push(kv('Total cues', int(all.length)));
      if (all.length) {
        out.push(kv('Runtime covered', msToSrt(Math.max.apply(null, all.map((c) => c.end)))));
        out.push(kv('Overlapping cues', overlaps ? int(overlaps) + ' pair(s)' : 'none'));
        out.push(kv('Longest cue', int(longest) + ' characters'));
      }
      out.push('');
      out.push(sub('SRT output'));
      out.push(numbered.join('\n\n').slice(0, 6000));
      if (numbered.join('\n\n').length > 6000) out.push('\n... output truncated for display');
      out.push('');
      if (overlaps) out.push('Overlap note: timings where one cue starts before the previous ends display stacked in most players.');
      out.push('Cue numbers are rebuilt in order; the original numbering is not preserved.');
      out.push('Keep the offset consistent: 6.5 s means the second file starts six and a half seconds after the first.');
      return out.join('\n');
    }
  });

  add({
    id: 'srt-to-csv',
    name: 'SRT to CSV Converter',
    group: 'Subtitle Tools',
    desc: 'Turn SRT cues into CSV or TSV rows with index, start, end and text, timings as SRT stamps or decimal seconds.',
    fields: [
      { k: 'srt', l: 'SRT input', t: 'textarea', v: '1\n00:00:01,000 --> 00:00:03,500\nWelcome to the show.\n\n2\n00:00:04,000 --> 00:00:07,250\nToday we look at small tools\nthat run in your browser.' },
      { k: 'sep', l: 'Separator', t: 'select', opts: ['comma', 'tab', 'semicolon'], o: ['comma', 'tab', 'semicolon'], v: 'comma' },
      { k: 'time', l: 'Timestamp format', t: 'select', opts: ['srt', 'seconds'], o: ['00:00:01,000 style', 'decimal seconds'], v: 'srt' },
      { k: 'textSep', l: 'Join multi-line cues with', t: 'select', opts: ['space', 'pipe', 'newline escape'], o: ['a space', ' | ', '\\n'], v: 'space' }
    ],
    run(v) {
      const raw = String(v.srt == null ? '' : v.srt);
      if (!raw.trim()) return 'Paste SRT content. Example:\n1\n00:00:01,000 --> 00:00:03,000\nHello world';
      const parsed = parseSubs(raw);
      if (!parsed.cues.length) {
        return 'No subtitle cues were recognised. Each cue needs a line like 00:00:01,000 --> 00:00:03,000 followed by text.\nFirst unrecognised block started with: ' + clip(parsed.bad[0] || '(empty)', 60);
      }
      const sepCh = { comma: ',', tab: '\t', semicolon: ';' }[String(v.sep)] || ',';
      const asSeconds = String(v.time) === 'seconds';
      const joinWith = String(v.textSep) === 'pipe' ? ' | ' : String(v.textSep) === 'newline escape' ? '\\n' : ' ';
      const esc = (s) => {
        const t = String(s);
        if (sepCh === '\t') return t.replace(/\t/g, ' ').replace(/\r?\n/g, ' ');
        return /["\n\r]/.test(t) || t.indexOf(sepCh) >= 0 ? '"' + t.replace(/"/g, '""') + '"' : t;
      };
      const fmtTime = (ms) => (asSeconds ? (ms / 1000).toFixed(3) : msToSrt(ms));
      const rows = [['index', 'start', 'end', 'duration', 'text'].join(sepCh)];
      parsed.cues.forEach((c, i) => {
        rows.push([i + 1, fmtTime(c.start), fmtTime(c.end), asSeconds ? ((c.end - c.start) / 1000).toFixed(3) : ((c.end - c.start) / 1000).toFixed(2) + 's', c.text.replace(/\n/g, joinWith)].map(esc).join(sepCh));
      });
      const totalMs = parsed.cues.reduce((a, c) => a + (c.end - c.start), 0);
      const longest = parsed.cues.reduce((acc, c) => (c.text.length > acc.text.length ? c : acc), parsed.cues[0]);
      const out = [head('SRT to CSV'), ''];
      out.push(kv('Cues converted', int(parsed.cues.length)));
      out.push(kv('Skipped blocks', parsed.bad.length ? int(parsed.bad.length) : 'none'));
      out.push(kv('Separator', sepCh === '\t' ? 'tab' : sepCh === ';' ? 'semicolon' : 'comma'));
      out.push(kv('Timestamps', asSeconds ? 'decimal seconds' : 'SRT clock time'));
      out.push(kv('Total spoken time', fx(totalMs / 1000, 1) + ' s across ' + int(parsed.cues.length) + ' cues'));
      out.push(kv('Longest cue', '#' + int(parsed.cues.indexOf(longest) + 1) + ', ' + int(longest.text.length) + ' characters'));
      out.push('');
      out.push(sub('CSV'));
      out.push(rows.join('\n'));
      if (rows.join('\n').length > 6000) out.push('\n... output truncated for display');
      out.push('');
      out.push('Fields containing the separator, quotes or line breaks are wrapped in double quotes, and inner quotes are doubled.');
      out.push('Decimal seconds suit spreadsheets and charting; SRT clock times suit re-import into subtitle editors.');
      return out.join('\n');
    }
  });

  add({
    id: 'srt-to-txt',
    name: 'SRT to TXT Converter',
    group: 'Subtitle Tools',
    desc: 'Extract the spoken text from an SRT file as clean paragraphs or one line per cue, with timing and word counts.',
    fields: [
      { k: 'srt', l: 'SRT input', t: 'textarea', v: '1\n00:00:01,000 --> 00:00:03,500\nWelcome to the show.\n\n2\n00:00:04,000 --> 00:00:07,250\nToday we look at small tools\nthat run in your browser.' },
      { k: 'layout', l: 'Layout', t: 'select', opts: ['paragraph', 'per-line'], o: ['paragraph per cue', 'one line per cue'], v: 'paragraph' },
      { k: 'numbers', l: 'Include cue numbers', t: 'select', opts: ['no', 'yes'], o: ['no', 'yes'], v: 'no' }
    ],
    run(v) {
      const raw = String(v.srt == null ? '' : v.srt);
      if (!raw.trim()) return 'Paste SRT content to extract the spoken text. Numbers and timestamps are removed automatically.';
      const parsed = parseSubs(raw);
      if (!parsed.cues.length) {
        return 'No cues found. Check the timing line format: 00:00:01,000 --> 00:00:03,500\nFirst unrecognised block: ' + clip(parsed.bad[0] || '(empty)', 60);
      }
      const perLine = String(v.layout) === 'per-line';
      const withNumbers = String(v.numbers) === 'yes';
      const lines = parsed.cues.map((c, i) => {
        const txt = c.text.split('\n').map((l) => l.replace(/<[^>]*>/g, '').trim()).filter(Boolean).join(perLine ? ' ' : ' ');
        return (withNumbers ? '[' + (i + 1) + '] ' : '') + txt;
      });
      const body = perLine ? lines.join('\n') : lines.join('\n\n');
      const allText = parsed.cues.map((c) => c.text).join(' ');
      const out = [head('Subtitle Text'), ''];
      out.push(kv('Cues', int(parsed.cues.length)));
      out.push(kv('Words', int(wc(allText))));
      out.push(kv('Characters', int(allText.replace(/\s+/g, ' ').length)));
      out.push(kv('Reading time', fx(Math.max(1, safeDiv(wc(allText), 220, 0)), 1) + ' min'));
      out.push(kv('Last cue ends at', msToSrt(Math.max.apply(null, parsed.cues.map((c) => c.end)))));
      out.push('');
      out.push(sub('Text'));
      out.push(body.slice(0, 6000));
      if (body.length > 6000) out.push('\n... output truncated for display');
      out.push('');
      out.push('Timing lines, cue numbers and inline style tags were removed.');
      out.push('Paragraph layout keeps each cue separate, which is easier to read; one line per cue is easier to diff.');
      return out.join('\n');
    }
  });

  add({
    id: 'vtt-to-txt',
    name: 'VTT to TXT Converter',
    group: 'Subtitle Tools',
    desc: 'Extract clean text from WebVTT captions, stripping cue settings, style blocks and speaker tags.',
    fields: [
      { k: 'vtt', l: 'WebVTT input', t: 'textarea', v: 'WEBVTT\n\n00:00:01.000 --> 00:00:03.500 align:start position:10%\nWelcome to the show.\n\n00:00:04.000 --> 00:00:07.250\n<v Priya>Today we look at small tools.\n\nNOTE This is a comment' },
      { k: 'speakers', l: 'Speaker labels', t: 'select', opts: ['strip', 'keep'], o: ['remove <v Name> tags', 'keep names as prefixes'], v: 'strip' }
    ],
    run(v) {
      const src = String(v.vtt == null ? '' : v.vtt).replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
      if (!src.trim()) return 'Paste WebVTT content. It starts with WEBVTT, then cues with --> timing lines.';
      if (!/^\s*WEBVTT/.test(src)) {
        return 'This does not start with WEBVTT. If it is an SRT file, use the SRT to TXT converter instead.';
      }
      const keepSpeakers = String(v.speakers) === 'keep';
      const blocks = src.split(/\n{2,}/);
      const cues = [];
      let notes = 0;
      blocks.forEach((block) => {
        const lines = block.split('\n').filter((l) => l.trim().length);
        if (!lines.length) return;
        if (/^WEBVTT/.test(lines[0])) return;
        if (/^(NOTE|STYLE|REGION)\b/.test(lines[0])) { notes++; return; }
        const tIdx = lines.findIndex((l) => l.indexOf('-->') >= 0);
        if (tIdx < 0) return;
        const times = lines[tIdx].match(/(\d{1,3}:)?\d{2}:\d{2}\.\d{3}\s*-->\s*(\d{1,3}:)?\d{2}:\d{2}\.\d{3}/);
        if (!times) return;
        const textLines = lines.slice(tIdx + 1).map((l) => {
          let t = l;
          if (!keepSpeakers) t = t.replace(/<\/?v(\s[^>]*)?>/g, '');
          else t = t.replace(/<v\s+([^>]+)>/g, '$1: ').replace(/<\/v>/g, '');
          return t.replace(/<\/?[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').trim();
        }).filter(Boolean);
        if (textLines.length) cues.push(textLines.join(' '));
      });
      if (!cues.length) return 'No caption cues found. Each cue needs a timing line such as 00:00:01.000 --> 00:00:03.500 followed by text.';
      const body = cues.join('\n');
      const out = [head('WebVTT Text'), ''];
      out.push(kv('Cues', int(cues.length)));
      out.push(kv('Words', int(wc(body))));
      out.push(kv('Characters', int(body.length)));
      out.push(kv('Non-cue blocks', int(notes) + ' (NOTE, STYLE or REGION)'));
      out.push(kv('Speaker tags', keepSpeakers ? 'kept as name prefixes' : 'removed'));
      out.push('');
      out.push(sub('Text'));
      out.push(body.slice(0, 6000));
      if (body.length > 6000) out.push('\n... output truncated for display');
      out.push('');
      out.push('Cue settings (align, position, line) and inline markup such as <c.classname> were stripped.');
      out.push('VTT timestamps are not shown: this output is for transcripts, not for re-timing.');
      return out.join('\n');
    }
  });

  add({
    id: 'email-extractor',
    name: 'Email Extractor',
    group: 'Text Extraction Tools',
    desc: 'Pull email addresses out of any text, remove duplicates, group them by domain and flag near-misses.',
    fields: [
      { k: 'text', l: 'Text to search', t: 'textarea', v: 'Write to priya@example.com or sales@airtap.ai for pricing.\nSupport: support@airtap.ai, SUPPORT@airtap.ai\nIgnore these: user@, @site.com, hello at example.com' },
      { k: 'dedupe', l: 'Duplicates', t: 'select', opts: ['remove', 'keep'], o: ['remove (ignore case)', 'keep every occurrence'], v: 'remove' },
      { k: 'sort', l: 'Order', t: 'select', opts: ['found', 'alpha', 'domain'], o: ['order found', 'alphabetical', 'grouped by domain'], v: 'found' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste text that contains email addresses. They are found with a strict pattern and checked for basic validity.';
      const re = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}/g;
      const found = [];
      let m;
      while ((m = re.exec(src)) !== null) {
        const addr = m[0].replace(/^[._-]+|[._-]+$/g, '');
        found.push({ addr, at: m.index });
      }
      const nearMiss = [];
      const nearRe = /[A-Za-z0-9._%+-]+\s?(?:@|\(at\)|\[at\]|\sat\s)\s?[A-Za-z0-9.-]+/g;
      let nm;
      while ((nm = nearRe.exec(src)) !== null) {
        const t = nm[0].trim();
        if (t.indexOf('@') < 0 || !/\.[A-Za-z]{2,}$/.test(t.replace(/\s/g, ''))) nearMiss.push(t);
      }
      if (!found.length) {
        const out = [head('Email Extraction'), ''];
        out.push('No valid email address was found.');
        if (nearMiss.length) {
          out.push('');
          out.push(sub('Possible partial addresses'));
          nearMiss.slice(0, 8).forEach((n) => out.push('  ' + clip(n, 60)));
          out.push('');
          out.push('These are missing a domain, a dot or the @ sign. Clean them before use.');
        } else {
          out.push('Addresses need a name part, an @ and a domain with a dot, for example name@example.com.');
        }
        return out.join('\n');
      }
      const dedupe = String(v.dedupe) !== 'keep';
      let list = found.slice();
      if (dedupe) {
        const seen = {};
        list = list.filter((f) => {
          const k = f.addr.toLowerCase();
          if (seen[k]) return false;
          seen[k] = 1;
          return true;
        });
      }
      const sortMode = String(v.sort);
      if (sortMode === 'alpha') list.sort((a, b) => a.addr.toLowerCase().localeCompare(b.addr.toLowerCase()));
      else if (sortMode === 'domain') list.sort((a, b) => a.addr.split('@')[1].toLowerCase().localeCompare(b.addr.split('@')[1].toLowerCase()) || a.addr.toLowerCase().localeCompare(b.addr.toLowerCase()));
      const domains = {};
      found.forEach((f) => {
        const d = f.addr.split('@')[1].toLowerCase();
        domains[d] = (domains[d] || 0) + 1;
      });
      const domainList = Object.keys(domains).sort((a, b) => domains[b] - domains[a]);
      const generic = { 'gmail.com': 1, 'yahoo.com': 1, 'hotmail.com': 1, 'outlook.com': 1, 'example.com': 1 };
      const out = [head('Email Extraction'), ''];
      out.push(kv('Matches', int(found.length)));
      out.push(kv('Unique addresses', int(dedupe ? list.length : new Set(found.map((f) => f.addr.toLowerCase())).size)));
      out.push(kv('Domains', int(domainList.length)));
      out.push(kv('Order', sortMode === 'alpha' ? 'alphabetical' : sortMode === 'domain' ? 'grouped by domain' : 'as found'));
      if (nearMiss.length) out.push(kv('Near-misses skipped', int(nearMiss.length)));
      out.push('');
      out.push(sub('Addresses'));
      list.slice(0, 80).forEach((f, i) => out.push('  ' + String(i + 1).padStart(2) + '. ' + f.addr));
      if (list.length > 80) out.push('  ... ' + (list.length - 80) + ' more');
      out.push('');
      out.push(sub('Domains'));
      domainList.slice(0, 12).forEach((d) => out.push('  ' + d.padEnd(28) + int(domains[d]) + ' address(es)' + (generic[d] && generic[d] === 1 && d !== 'example.com' ? '  (consumer mailbox)' : '')));
      out.push('');
      out.push(sub('Quality notes'));
      const bad = found.filter((f) => /\.(png|jpg|gif|webp|css|js)$/i.test(f.addr));
      if (bad.length) out.push('  - ' + bad.length + ' match(es) look like file names rather than addresses.');
      const single = found.filter((f) => f.addr.split('@')[0].length < 3);
      if (single.length) out.push('  - ' + single.length + ' address(es) have a very short name part; check them by hand.');
      const dupes = found.length - new Set(found.map((f) => f.addr.toLowerCase())).size;
      if (dupes > 0) out.push('  - ' + dupes + ' duplicate occurrence(s) found in the text.');
      out.push('  - Only addresses typed in full are found; "name at domain dot com" is not guessed.');
      out.push('');
      out.push('Before mailing this list, confirm you have permission to contact each address.');
      return out.join('\n');
    }
  });

  /* ============================================================
     Text modification tools
     ============================================================ */
  add({
    id: 'active-to-passive-voice-converter',
    name: 'Active to Passive Voice Converter',
    group: 'Text Modification Tools',
    desc: 'Rewrite simple active sentences in the passive voice, keeping tense and moving time phrases to the end.',
    fields: [
      { k: 'text', l: 'Active sentences', t: 'textarea', v: 'The team shipped the release on Friday. Maria wrote the report. The client approved the new design.' },
      { k: 'keepBy', l: 'Keep the "by ..." phrase', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\s+/g, ' ').trim();
      if (!src) return 'Type one or more active sentences, for example: The team shipped the release on Friday.';
      const keepBy = String(v.keepBy) !== 'no';
      const IRR = {
        writes: 'written', write: 'written', wrote: 'written', written: 'written',
        makes: 'made', make: 'made', made: 'made', sends: 'sent', send: 'sent', sent: 'sent',
        builds: 'built', build: 'built', built: 'built', takes: 'taken', take: 'taken', took: 'taken',
        gives: 'given', give: 'given', gave: 'given', shows: 'shown', show: 'shown', showed: 'shown',
        tells: 'told', tell: 'told', told: 'told', finds: 'found', find: 'found', found: 'found',
        keeps: 'kept', keep: 'kept', kept: 'kept', leaves: 'left', leave: 'left', left: 'left',
        meets: 'met', meet: 'met', met: 'met', pays: 'paid', pay: 'paid', paid: 'paid',
        sells: 'sold', sell: 'sold', sold: 'sold', reads: 'read', read: 'read',
        brings: 'brought', bring: 'brought', brought: 'brought', teaches: 'taught', teach: 'taught', taught: 'taught',
        chooses: 'chosen', choose: 'chosen', chose: 'chosen', speaks: 'spoken', speak: 'spoken', spoke: 'spoken',
        breaks: 'broken', break: 'broken', broke: 'broken', drives: 'driven', drive: 'driven', drove: 'driven',
        sees: 'seen', see: 'seen', saw: 'seen', knows: 'known', know: 'known', knew: 'known'
      };
      const REG = ['shipped', 'ship', 'ships', 'wrote', 'write', 'writes', 'approved', 'approve', 'approves', 'created', 'create', 'creates',
        'fixed', 'fix', 'fixes', 'reviewed', 'review', 'reviews', 'updated', 'update', 'updates', 'tested', 'test', 'tests',
        'launched', 'launch', 'launches', 'deployed', 'deploy', 'deploys', 'closed', 'close', 'closes', 'opened', 'open', 'opens',
        'cleaned', 'clean', 'cleans', 'designed', 'design', 'designs', 'checked', 'check', 'checks', 'called', 'call', 'calls',
        'emailed', 'email', 'emails', 'prepared', 'prepare', 'prepares', 'finished', 'finish', 'finishes', 'delivered', 'deliver', 'delivers',
        'signed', 'sign', 'signs', 'paid', 'pay', 'pays', 'planned', 'plan', 'plans', 'bought', 'buy', 'buys', 'sold', 'sell', 'sells'];
      const VERBS = {};
      REG.forEach((w) => {
        if (/ed$/.test(w)) VERBS[w] = { pp: w, tense: 'past' };
        else if (IRR[w]) VERBS[w] = { pp: IRR[w], tense: /^(wrote|made|sent|built|took|gave|showed|told|found|kept|left|met|paid|sold|read|brought|taught|chose|spoke|broke|drove|saw|knew)$/.test(w) ? 'past' : 'present' };
        else if (/s$/.test(w)) VERBS[w] = { pp: w.slice(0, -1) + (/[sxz]$/.test(w.slice(0, -1)) ? 'ed' : /[^aeiou]y$/.test(w.slice(0, -1)) ? 'ied' : 'ed'), tense: 'present' };
        else VERBS[w] = { pp: w + (/e$/.test(w) ? 'd' : 'ed'), tense: 'present' };
      });
      const PREPS = ['on', 'in', 'at', 'for', 'with', 'from', 'to', 'by', 'about', 'after', 'before', 'during', 'near', 'under', 'over'];
      const cap = (s) => (s.length ? s[0].toUpperCase() + s.slice(1) : s);
      const sentences = src.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length);
      const results = [];
      sentences.forEach((sentRaw) => {
        const sent = sentRaw.trim();
        const endPunct = /[.!?]$/.test(sent) ? sent.slice(-1) : '.';
        const body = sent.replace(/[.!?]+$/, '');
        const toks = body.split(/\s+/);
        if (toks.length < 3) { results.push({ from: sent, to: '', note: 'too short to restructure' }); return; }
        if (/^(is|are|was|were|be|been|being)\s+\w+(ed|en)\b/i.test(body)) { results.push({ from: sent, to: '', note: 'already passive' }); return; }
        let vi = -1;
        for (let i = 1; i < toks.length; i++) {
          const clean = toks[i].toLowerCase().replace(/[^a-z]/g, '');
          if (VERBS[clean]) { vi = i; break; }
        }
        if (vi < 0) { results.push({ from: sent, to: '', note: 'no verb from the supported list' }); return; }
        const verb = toks[vi].toLowerCase().replace(/[^a-z]/g, '');
        const info = VERBS[verb];
        const subj = toks.slice(0, vi).join(' ');
        let objToks = toks.slice(vi + 1);
        if (objToks.length < 1) { results.push({ from: sent, to: '', note: 'no object to promote' }); return; }
        let tail = '';
        for (let i = 1; i < objToks.length; i++) {
          const t = objToks[i].toLowerCase().replace(/[^a-z]/g, '');
          if (PREPS.indexOf(t) >= 0) { tail = objToks.slice(i).join(' '); objToks = objToks.slice(0, i); break; }
        }
        if (!objToks.length) { results.push({ from: sent, to: '', note: 'object missing before the phrase' }); return; }
        const obj = objToks.join(' ');
        const plural = /\b(and|people|they|we|i|you|several|many|two|three|four|five)\b/i.test(subj) || /\s(s|es)$/.test(subj.trim());
        const be = info.tense === 'past' ? (plural ? 'were' : 'was') : (plural ? 'are' : 'is');
        let rebuilt = cap(obj) + ' ' + be + ' ' + info.pp + (keepBy ? ' by ' + subj : '') + (tail ? ' ' + tail : '') + endPunct;
        rebuilt = rebuilt.replace(/\s+/g, ' ');
        results.push({ from: sent, to: rebuilt, note: info.tense + ' tense, ' + (plural ? 'plural' : 'singular') + ' subject' });
      });
      const converted = results.filter((r) => r.to).length;
      const out = [head('Passive Voice Rewrite'), ''];
      out.push(kv('Sentences in', int(results.length)));
      out.push(kv('Rewritten', int(converted)));
      out.push(kv('Left unchanged', int(results.length - converted)));
      out.push(kv('"by" phrase', keepBy ? 'kept' : 'dropped'));
      out.push('');
      out.push(sub('Passive version'));
      out.push(results.map((r) => r.to || r.from).join(' '));
      out.push('');
      out.push(sub('Sentence by sentence'));
      results.forEach((r, i) => {
        out.push(String(i + 1) + '. ' + r.from);
        if (r.to) out.push('   -> ' + r.to);
        else out.push('   -> unchanged (' + r.note + ')');
        if (r.to) out.push('   (' + r.note + ')');
      });
      out.push('');
      out.push(sub('Limits of this rewrite'));
      out.push('- Only sentences with a clear subject, a verb from the supported list and an object can be flipped safely.');
      out.push('- Tense and number are inferred from word endings, so irregular plurals can be misjudged.');
      out.push('- Passive voice hides who acted. Prefer active voice unless the doer is unknown or unimportant.');
      return out.join('\n');
    }
  });

  add({
    id: 'add-line-breaks',
    name: 'Add Line Breaks',
    group: 'Text Modification Tools',
    desc: 'Wrap a paragraph at a chosen width, put every word on its own line, or break after each sentence.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Airtap builds small browser tools that run locally. Your data stays on your device, which is the whole point. Everything here works offline after the page loads.' },
      { k: 'mode', l: 'Break style', t: 'select', opts: ['wrap', 'words', 'sentences'], o: ['wrap at a width', 'one word per line', 'after each sentence'], v: 'wrap' },
      { k: 'width', l: 'Wrap width (characters)', t: 'number', v: 50 },
      { k: 'marker', l: 'Line break marker', t: 'select', opts: ['newline', 'br', 'blank'], o: ['newline', '<br>', 'blank line between'], v: 'newline' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste the text that needs line breaks, then choose a width or a break style.';
      const mode = ['wrap', 'words', 'sentences'].indexOf(String(v.mode)) >= 0 ? String(v.mode) : 'wrap';
      const width = clamp(Math.round(num(v.width, 50)), 10, 200);
      const marker = String(v.marker) === 'br' ? ' <br>' : String(v.marker) === 'blank' ? '\n\n' : '\n';
      const joined = src.replace(/\s+/g, ' ').trim();
      let lines;
      if (mode === 'words') lines = joined.split(/\s+/);
      else if (mode === 'sentences') lines = joined.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
      else lines = wrap(joined, width);
      const output = lines.join(marker);
      const before = src.split('\n').length;
      const out = [head('Text With Line Breaks'), ''];
      out.push(kv('Style', mode === 'wrap' ? 'wrapped at ' + width + ' characters' : mode === 'words' ? 'one word per line' : 'one sentence per line'));
      out.push(kv('Break marker', marker === '\n' ? 'newline' : marker === '\n\n' ? 'blank line' : '<br>'));
      out.push(kv('Lines before', int(before)));
      out.push(kv('Lines after', int(lines.length)));
      out.push(kv('Breaks added', int(Math.max(0, lines.length - before))));
      out.push(kv('Longest new line', int(Math.max.apply(null, lines.map((l) => l.length).concat([0]))) + ' characters'));
      out.push(kv('Characters', int(output.length)));
      out.push('');
      out.push(sub('Output'));
      out.push(output.slice(0, 5000));
      if (output.length > 5000) out.push('\n... output truncated for display');
      out.push('');
      if (mode === 'wrap') {
        const uneven = lines.filter((l) => l.length > width).length;
        out.push(uneven ? uneven + ' line(s) are still longer than ' + width + ' characters because a single word cannot be split.' : 'Every line fits inside ' + width + ' characters.');
        out.push('Wrapping happens at spaces, so words are never split in the middle.');
      }
      if (marker === ' <br>') out.push('The <br> markers suit HTML email and CMS fields; use newlines for plain text files.');
      return out.join('\n');
    }
  });

  add({
    id: 'caesar-cipher-tool',
    name: 'Caesar Cipher Tool',
    group: 'Text Modification Tools',
    desc: 'Shift letters with a Caesar cipher, decrypt a known shift, or brute force all 26 shifts and rank them by English likelihood.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Phhw ph dw wkh iruw dw gdzq.' },
      { k: 'mode', l: 'Mode', t: 'select', opts: ['decrypt', 'encrypt', 'bruteforce'], o: ['decrypt with a shift', 'encrypt with a shift', 'try all 26 shifts'], v: 'decrypt' },
      { k: 'shift', l: 'Shift (1-25)', t: 'number', v: 3 },
      { k: 'case', l: 'Keep original case', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Type the text to shift. A Caesar cipher moves every letter the same number of places through the alphabet.';
      const mode = ['decrypt', 'encrypt', 'bruteforce'].indexOf(String(v.mode)) >= 0 ? String(v.mode) : 'decrypt';
      const shift0 = clamp(Math.round(num(v.shift, 3)), 1, 25);
      const keepCase = String(v.case) !== 'no';
      const shiftText = (s, k) => s.replace(/[A-Za-z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        const idx = c.charCodeAt(0) - base;
        const moved = (((idx + k) % 26) + 26) % 26;
        const outCh = String.fromCharCode(base + moved);
        return keepCase ? outCh : outCh.toLowerCase();
      });
      const FREQ = [8.167, 1.492, 2.782, 4.253, 12.702, 2.228, 2.015, 6.094, 6.966, 0.153, 0.772, 4.025, 2.406, 6.749, 7.507, 1.929, 0.095, 5.987, 6.327, 9.056, 2.758, 0.978, 2.36, 0.15, 1.974, 0.074];
      const score = (s) => {
        const counts = new Array(26).fill(0);
        let n = 0;
        s.toLowerCase().replace(/[a-z]/g, (c) => { counts[c.charCodeAt(0) - 97]++; n++; return c; });
        if (!n) return 0;
        let chi = 0;
        for (let i = 0; i < 26; i++) {
          const exp = FREQ[i] / 100 * n;
          if (exp > 0) chi += ((counts[i] - exp) * (counts[i] - exp)) / exp;
        }
        return chi;
      };
      const out = [head('Caesar Cipher'), ''];
      if (mode !== 'bruteforce') {
        const k = mode === 'decrypt' ? -shift0 : shift0;
        const res = shiftText(src, k);
        out.push(kv('Mode', mode === 'decrypt' ? 'decrypt' : 'encrypt'));
        out.push(kv('Shift', shift0 + ' place(s) ' + (mode === 'decrypt' ? 'back' : 'forward')));
        out.push(kv('Letters changed', int((src.match(/[A-Za-z]/g) || []).length)));
        out.push(kv('Non-letters', 'digits, spaces and punctuation left untouched'));
        out.push('');
        out.push(sub('Result'));
        out.push(res);
        out.push('');
        out.push('To reverse it, run the same text in the opposite direction with the same shift.');
        out.push('A Caesar cipher is a puzzle, not encryption: 25 keys can be tried by hand in a minute.');
      } else {
        const scored = [];
        for (let k = 0; k < 26; k++) scored.push({ k, text: shiftText(src, k), chi: score(shiftText(src, k)) });
        scored.sort((a, b) => a.chi - b.chi);
        out.push(kv('Shifts tried', '26'));
        out.push(kv('Ranking', 'lower chi-square means closer to normal English frequency'));
        out.push('');
        out.push(sub('Most likely plaintext'));
        out.push(scored[0].text);
        out.push('');
        out.push(sub('Best five shifts'));
        scored.slice(0, 5).forEach((s, i) => {
          out.push('  ' + (i + 1) + '. shift -' + s.k + '  (chi-square ' + fx(s.chi, 1) + ')  ' + clip(s.text.replace(/\s+/g, ' '), 64));
        });
        out.push('');
        out.push(sub('All shifts'));
        scored.slice().sort((a, b) => a.k - b.k).forEach((s) => out.push('  -' + String(s.k).padStart(2, '0') + '  ' + clip(s.text.replace(/\s+/g, ' '), 66)));
        out.push('');
        out.push('Short texts are hard to rank: letter statistics need at least 40-60 characters to be reliable.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'chinese-to-pinyin-converter',
    name: 'Chinese to Pinyin Converter',
    group: 'Text Modification Tools',
    desc: 'Convert common Chinese characters to Hanyu Pinyin with tone marks or tone numbers, flagging characters it does not know.',
    fields: [
      { k: 'text', l: 'Chinese text', t: 'textarea', v: '你好世界，今天学习中文。' },
      { k: 'tone', l: 'Tone display', t: 'select', opts: ['marks', 'numbers', 'none'], o: ['tone marks (nǐ)', 'tone numbers (ni3)', 'no tones'], v: 'marks' },
      { k: 'sep', l: 'Syllable separator', t: 'select', opts: ['space', 'none'], o: ['space between syllables', 'no separator'], v: 'space' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste Chinese text. Common characters are converted; anything unknown is listed so you can add it by hand.';
      const TABLE = '你nǐ|ni3 好hǎo|hao3 世shì|shi4 界jiè|jie4 今jīn|jin1 天tiān|tian1 学xué|xue2 习xí|xi2 中zhōng|zhong1 文wén|wen2 我wǒ|wo3 们men|men5 他tā|ta1 她tā|ta1 它tā|ta1 是shì|shi4 的de|de5 不bù|bu4 了le|le5 在zài|zai4 有yǒu|you3 和hé|he2 人rén|ren2 大dà|da4 小xiǎo|xiao3 上shàng|shang4 下xià|xia4 来lái|lai2 去qù|qu4 说shuō|shuo1 看kàn|kan4 听tīng|ting1 读dú|du2 写xiě|xie3 书shū|shu1 字zì|zi4 语yǔ|yu3 话huà|hua4 中zhōng|zhong1 国guó|guo2 家jiā|jia1 民mín|min2 工gōng|gong1 作zuò|zuo4 事shì|shi4 时shí|shi2 间jiān|jian1 年nián|nian2 月yuè|yue4 日rì|ri4 号hào|hao4 早zǎo|zao3 晚wǎn|wan3 午wǔ|wu3 饭fàn|fan4 水shuǐ|shui3 茶chá|cha2 吃chī|chi1 喝hē|he1 买mǎi|mai3 卖mài|mai4 钱qián|qian2 元yuán|yuan2 块kuài|kuai4 贵guì|gui4 便pián|pian2 宜yí|yi2 新xīn|xin1 旧jiù|jiu4 快kuài|kuai4 慢màn|man4 多duō|duo1 少shǎo|shao3 很hěn|hen3 太tài|tai4 最zuì|zui4 更gèng|geng4 也yě|ye3 都dōu|dou1 就jiù|jiu4 还hái|hai2 只zhǐ|zhi3 能néng|neng2 会huì|hui4 想xiǎng|xiang3 要yào|yao4 需xū|xu1 可kě|ke3 以yǐ|yi3 对duì|dui4 错cuò|cuo4 好hǎo|hao3 坏huài|huai4 高gāo|gao1 低dī|di1 长cháng|chang2 短duǎn|duan3 远yuǎn|yuan3 近jìn|jin4 前qián|qian2 后hòu|hou4 左zuǒ|zuo3 右yòu|you4 东dōng|dong1 南nán|nan2 西xī|xi1 北běi|bei3 京jīng|jing1 海hǎi|hai3 山shān|shan1 河hé|he2 湖hú|hu2 路lù|lu4 车chē|che1 飞fēi|fei1 机jī|ji1 船chuán|chuan2 站zhàn|zhan4 走zǒu|zou3 跑pǎo|pao3 坐zuò|zuo4 开kāi|kai1 关guān|guan1 门mén|men2 窗chuāng|chuang1 房fáng|fang2 屋wū|wu1 桌zhuō|zhuo1 椅yǐ|yi3 床chuáng|chuang2 灯dēng|deng1 电diàn|dian4 脑nǎo|nao3 手shǒu|shou3 机jī|ji1 网wǎng|wang3 线xiàn|xian4 号hào|hao4 码mǎ|ma3 信xìn|xin4 件jiàn|jian4 名míng|ming2 字zì|zi4 朋péng|peng2 友yǒu|you3 老lǎo|lao3 师shī|shi1 生shēng|sheng1 同tóng|tong2 公gōng|gong1 司sī|si1 店diàn|dian4 医yī|yi1 院yuàn|yuan4 药yào|yao4 病bìng|bing4 身shēn|shen1 体tǐ|ti3 心xīn|xin1 头tóu|tou2 眼yǎn|yan3 耳ěr|er3 口kǒu|kou3 鼻bí|bi2 花huā|hua1 草cǎo|cao3 树shù|shu4 木mù|mu4 鸟niǎo|niao3 鱼yú|yu2 猫māo|mao1 狗gǒu|gou3 马mǎ|ma3 牛niú|niu2 羊yáng|yang2 猪zhū|zhu1 雨yǔ|yu3 雪xuě|xue3 风fēng|feng1 云yún|yun2 火huǒ|huo3 土tǔ|tu3 金jīn|jin1 石shí|shi2 红hóng|hong2 黄huáng|huang2 蓝lán|lan2 绿lǜ|lv4 白bái|bai2 黑hēi|hei1';
      const map = {};
      TABLE.split(' ').forEach((entry) => {
        const parts = entry.split('|');
        if (parts.length < 2) return;
        const ch = parts[0].slice(0, 1);
        map[ch] = { mark: parts[0].slice(1), num: parts[1] };
      });
      const tone = ['marks', 'numbers', 'none'].indexOf(String(v.tone)) >= 0 ? String(v.tone) : 'marks';
      const sep = String(v.sep) === 'none' ? '' : ' ';
      const punct = { '，': ',', '。': '.', '、': ',', '！': '!', '？': '?', '：': ':', '；': ';', '（': '(', '）': ')', '《': '"', '》': '"', '“': '"', '”': '"', '‘': "'", '’': "'", '—': '-' };
      const outTokens = [];
      const unknown = [];
      let converted = 0;
      let punctCount = 0;
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (map[c]) {
          const item = map[c];
          outTokens.push(tone === 'marks' ? item.mark : tone === 'numbers' ? item.num : item.mark.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
          converted++;
        } else if (punct[c]) {
          outTokens.push(punct[c]);
          punctCount++;
        } else if (/[\u4e00-\u9fff]/.test(c)) {
          outTokens.push(c);
          if (unknown.indexOf(c) < 0) unknown.push(c);
        } else if (/\s/.test(c)) {
          outTokens.push(' ');
        } else {
          outTokens.push(c);
        }
      }
      let result = outTokens.join(sep).replace(/\s+([,.!?;:)])/g, '$1').replace(/([(\[])\s+/g, '$1').replace(/\s+/g, ' ').trim();
      if (sep === '') result = result.replace(/\s+/g, ' ');
      const out = [head('Chinese to Pinyin'), ''];
      out.push(kv('Characters scanned', int(src.length)));
      out.push(kv('Converted', int(converted)));
      out.push(kv('Punctuation mapped', int(punctCount)));
      out.push(kv('Unknown characters', int(unknown.length)));
      out.push(kv('Tone display', tone === 'marks' ? 'diacritics' : tone === 'numbers' ? 'numbered syllables' : 'no tones'));
      out.push('');
      out.push(sub('Pinyin'));
      out.push(result);
      out.push('');
      if (unknown.length) {
        out.push(sub('Characters left as Chinese'));
        out.push('  ' + unknown.slice(0, 20).join(' ') + (unknown.length > 20 ? ' ...' : ''));
        out.push('');
        out.push('These are outside the built-in table. Check each one with a dictionary: many have several readings depending on the word.');
      }
      out.push(sub('Notes'));
      out.push('- Characters are converted one by one, so polyphonic characters keep their most common reading.');
      out.push('- Tone marks show the actual tone; tone numbers 1-4 and neutral 5 suit databases and flashcards.');
      out.push('- Pinyin is a pronunciation guide, not a translation.');
      return out.join('\n');
    }
  });

  add({
    id: 'css-beautifier',
    name: 'CSS Beautifier',
    group: 'Text Modification Tools',
    desc: 'Format or minify CSS with consistent indentation, one declaration per line, while respecting strings and comments.',
    fields: [
      { k: 'css', l: 'CSS', t: 'textarea', v: '.card{color:#111;background:#fff;padding:12px 16px;border:1px solid #ddd}\n.card h2{font-size:20px;margin:0 0 8px}\n@media (max-width:640px){.card{padding:8px}}' },
      { k: 'mode', l: 'Mode', t: 'select', opts: ['beautify', 'minify'], o: ['beautify', 'minify'], v: 'beautify' },
      { k: 'indent', l: 'Indent spaces', t: 'number', v: 2 }
    ],
    run(v) {
      const src = String(v.css == null ? '' : v.css);
      if (!src.trim()) return 'Paste CSS to format. The formatter keeps strings and comments intact and reports brace balance.';
      const mode = String(v.mode) === 'minify' ? 'minify' : 'beautify';
      const indentSize = clamp(Math.round(num(v.indent, 2)), 0, 8);
      const tokens = [];
      let i = 0;
      while (i < src.length) {
        const c = src[i];
        if (c === '/' && src[i + 1] === '*') {
          const end = src.indexOf('*/', i + 2);
          const stop = end < 0 ? src.length : end + 2;
          tokens.push({ t: 'comment', v: src.slice(i, stop) });
          i = stop;
          continue;
        }
        if (c === '"' || c === "'") {
          let j = i + 1;
          while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
          tokens.push({ t: 'string', v: src.slice(i, Math.min(src.length, j + 1)) });
          i = j + 1;
          continue;
        }
        if (c === '{' || c === '}' || c === ';') {
          tokens.push({ t: c, v: c });
          i++;
          continue;
        }
        let j = i;
        while (j < src.length && '{};"\''.indexOf(src[j]) < 0 && !(src[j] === '/' && src[j + 1] === '*')) j++;
        const chunk = src.slice(i, j);
        if (chunk.trim().length) tokens.push({ t: 'text', v: chunk });
        i = j;
      }
      let unmatched = 0;
      const depthCheck = tokens.reduce((acc, tk) => {
        if (tk.t === '{') acc++;
        if (tk.t === '}') { acc--; if (acc < 0) { unmatched++; acc = 0; } }
        return acc;
      }, 0);
      const rules = tokens.filter((t) => t.t === '{').length;
      const decls = tokens.filter((t) => t.t === ';').length + (mode === 'beautify' ? 0 : 0);
      let output;
      if (mode === 'minify') {
        output = src
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\s+/g, ' ')
          .replace(/\s*([{}:;,>~+])\s*/g, '$1')
          .replace(/;}/g, '}')
          .replace(/\)\s*\{/g, '){')
          .replace(/\s*!\s*important/gi, '!important')
          .trim();
      } else {
        const lines = [];
        let buf = '';
        let depth = 0;
        const pad = () => repeatChar(' ', depth * indentSize);
        tokens.forEach((tk) => {
          if (tk.t === 'comment') {
            if (buf.trim()) { lines.push(pad() + buf.trim()); buf = ''; }
            lines.push(pad() + tk.v.replace(/\s+/g, ' ').trim());
            return;
          }
          if (tk.t === 'text') { buf += tk.v; return; }
          if (tk.t === 'string') { buf += tk.v; return; }
          if (tk.t === '{') {
            const sel = buf.trim().replace(/\s+/g, ' ') || '/* empty selector */';
            lines.push(pad() + sel + ' {');
            buf = '';
            depth++;
            return;
          }
          if (tk.t === ';') {
            const decl = buf.trim().replace(/\s+/g, ' ').replace(/^([A-Za-z-]+)\s*:\s*/, '$1: ');
            if (decl) lines.push(pad() + decl + ';');
            buf = '';
            return;
          }
          if (tk.t === '}') {
            const leftover = buf.trim().replace(/\s+/g, ' ').replace(/^([A-Za-z-]+)\s*:\s*/, '$1: ');
            if (leftover) lines.push(pad() + leftover + ';');
            buf = '';
            depth = Math.max(0, depth - 1);
            lines.push(pad() + '}');
            lines.push('');
          }
        });
        if (buf.trim()) lines.push(pad() + buf.trim());
        output = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n\n(\s*\})/g, '\n$1').trim();
      }
      const before = utf8(src).length;
      const after = utf8(output).length;
      const out = [head('CSS ' + (mode === 'minify' ? 'Minified' : 'Beautified')), ''];
      out.push(kv('Mode', mode));
      out.push(kv('Rules opened', int(rules)));
      out.push(kv('Declarations', int(decls)));
      out.push(kv('Size before', int(before) + ' bytes'));
      out.push(kv('Size after', int(after) + ' bytes'));
      out.push(kv('Change', after === before ? 'no change in size' : (after < before ? '-' : '+') + int(Math.abs(after - before)) + ' bytes (' + fx(Math.abs(safeDiv(after - before, Math.max(1, before), 0)) * 100, 1) + '%)'));
      out.push(kv('Brace balance', unmatched || depthCheck ? 'unbalanced: ' + (unmatched + depthCheck) + ' unmatched' : 'balanced'));
      out.push('');
      out.push(sub('Output'));
      out.push(output.length > 5000 ? output.slice(0, 5000) + '\n... truncated for display' : output);
      out.push('');
      if (mode === 'beautify') out.push('Comments and quoted strings are preserved; selectors keep their descendant combinators.');
      else out.push('Minifying removes comments and collapses whitespace; keep the original file for editing.');
      if (unmatched || depthCheck) out.push('Warning: the braces do not balance, so some rules below the break may be misindented.');
      return out.join('\n');
    }
  });

  add({
    id: 'fancy-text-generator',
    name: 'Fancy Text Generator',
    group: 'Text Modification Tools',
    desc: 'Restyle plain text into Unicode bold, italic, script, double-struck, monospace, small-caps, circled or fullwidth letters.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Hello world 2027' },
      { k: 'style', l: 'Style', t: 'select', opts: ['bold', 'italic', 'script', 'boldscript', 'doublestruck', 'mono', 'smallcaps', 'circled', 'wide'], o: ['bold', 'italic', 'script', 'bold script', 'double-struck', 'monospace', 'small caps', 'circled', 'fullwidth'], v: 'bold' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Type something to restyle, for example Hello world 2027.';
      const style = ['bold', 'italic', 'script', 'boldscript', 'doublestruck', 'mono', 'smallcaps', 'circled', 'wide'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'bold';
      const SPECS = {
        bold: { up: 0x1d400, lo: 0x1d41a, dig: 0x1d7ce, patch: {} },
        italic: { up: 0x1d434, lo: 0x1d44e, dig: 0, patch: { h: 0x210e } },
        script: { up: 0x1d49c, lo: 0x1d4b6, dig: 0, patch: { B: 0x212c, E: 0x2130, F: 0x2131, H: 0x210b, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211b, e: 0x212f, g: 0x210a, o: 0x2134 } },
        boldscript: { up: 0x1d4d0, lo: 0x1d4ea, dig: 0, patch: {} },
        doublestruck: { up: 0x1d538, lo: 0x1d552, dig: 0x1d7d8, patch: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 } },
        mono: { up: 0x1d670, lo: 0x1d68a, dig: 0x1d7f6, patch: {} }
      };
      const SMALL = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
      const CIRC_UP = 'ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ';
      const CIRC_LO = 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ';
      const CIRC_D = '⓪①②③④⑤⑥⑦⑧⑨';
      const applyMath = (spec, s) => s.split('').map((c) => {
        if (c >= 'A' && c <= 'Z') {
          if (spec.patch[c]) return String.fromCodePoint(spec.patch[c]);
          return String.fromCodePoint(spec.up + (c.charCodeAt(0) - 65));
        }
        if (c >= 'a' && c <= 'z') {
          if (spec.patch[c]) return String.fromCodePoint(spec.patch[c]);
          return String.fromCodePoint(spec.lo + (c.charCodeAt(0) - 97));
        }
        if (c >= '0' && c <= '9' && spec.dig) return String.fromCodePoint(spec.dig + (c.charCodeAt(0) - 48));
        return c;
      }).join('');
      const styles = {
        bold: (s) => applyMath(SPECS.bold, s),
        italic: (s) => applyMath(SPECS.italic, s),
        script: (s) => applyMath(SPECS.script, s),
        boldscript: (s) => applyMath(SPECS.boldscript, s),
        doublestruck: (s) => applyMath(SPECS.doublestruck, s),
        mono: (s) => applyMath(SPECS.mono, s),
        smallcaps: (s) => s.split('').map((c) => {
          if (c >= 'a' && c <= 'z') return SMALL[c.charCodeAt(0) - 97];
          if (c >= 'A' && c <= 'Z') return SMALL[c.charCodeAt(0) - 65];
          return c;
        }).join(''),
        circled: (s) => s.split('').map((c) => {
          if (c >= 'A' && c <= 'Z') return CIRC_UP[c.charCodeAt(0) - 65];
          if (c >= 'a' && c <= 'z') return CIRC_LO[c.charCodeAt(0) - 97];
          if (c >= '0' && c <= '9') return CIRC_D[c.charCodeAt(0) - 48];
          return c;
        }).join(''),
        wide: (s) => s.split('').map((c) => {
          const code = c.charCodeAt(0);
          if (code >= 33 && code <= 126) return String.fromCharCode(code + 0xfee0);
          if (c === ' ') return '　';
          return c;
        }).join('')
      };
      const names = { bold: 'Bold', italic: 'Italic', script: 'Script', boldscript: 'Bold script', doublestruck: 'Double-struck', mono: 'Monospace', smallcaps: 'Small caps', circled: 'Circled', wide: 'Fullwidth' };
      const main = styles[style](src);
      const unsupported = src.split('').filter((c) => /[^\x20-\x7e\n]/.test(c)).length;
      const out = [head('Fancy Text: ' + names[style]), ''];
      out.push(kv('Input length', int(src.length) + ' characters'));
      out.push(kv('Style', names[style]));
      out.push(kv('Accented or non-ASCII input', int(unsupported) + ' character(s) kept as typed'));
      out.push('');
      out.push(sub('Result'));
      out.push(main);
      out.push('');
      out.push(sub('Every style'));
      Object.keys(styles).forEach((k) => out.push('  ' + names[k].padEnd(16) + styles[k](clip(src, 60))));
      out.push('');
      out.push(sub('Where it works'));
      out.push('- These are real Unicode letters, so any app that accepts text will show them.');
      out.push('- Screen readers and search may not match the styled text to the plain word.');
      out.push('- Some fonts lack certain glyphs and show empty boxes; fall back to bold if that happens.');
      out.push('- Usernames, domains and passwords should stay plain ASCII.');
      return out.join('\n');
    }
  });

  add({
    id: 'find-replace-text',
    name: 'Find and Replace Text',
    group: 'Text Modification Tools',
    desc: 'Replace text across a document with whole-word, case-sensitive or regular-expression matching, and count every change.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'The cat sat on the mat. The CAT watched the cat.\nCatalogue entries mention cats too.' },
      { k: 'find', l: 'Find', t: 'text', v: 'cat' },
      { k: 'replace', l: 'Replace with', t: 'text', v: 'dog' },
      { k: 'mode', l: 'Match mode', t: 'select', opts: ['whole word', 'any occurrence', 'case sensitive', 'regex'], o: ['whole words, ignore case', 'any occurrence, ignore case', 'case sensitive', 'regular expression'], v: 'whole word' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      const find = String(v.find == null ? '' : v.find);
      if (!src.length) return 'Paste the text to edit, then set what to find and what to put in its place.';
      if (!find.length) return 'Enter the text to find. An empty search would match everywhere.';
      const replacement = String(v.replace == null ? '' : v.replace);
      const mode = ['whole word', 'any occurrence', 'case sensitive', 'regex'].indexOf(String(v.mode)) >= 0 ? String(v.mode) : 'whole word';
      const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let pattern;
      let flags = 'g';
      if (mode === 'regex') pattern = find;
      else if (mode === 'whole word') { pattern = '\\b' + escRe(find) + '\\b'; flags += 'i'; }
      else if (mode === 'any occurrence') { pattern = escRe(find); flags += 'i'; }
      else { pattern = escRe(find); }
      let re;
      try { re = new RegExp(pattern, flags); }
      catch (e) { return 'The search pattern is not valid: ' + e.message + '\nFor regex mode, escape special characters such as . ( ) [ ] with a backslash.'; }
      let count = 0;
      const replaced = src.replace(re, (m0) => { count++; return replacement; });
      const perLine = [];
      linesList(src).forEach((line, i) => {
        const found = (line.match(new RegExp(pattern, flags.replace('g', 'g'))) || []).length;
        if (found) perLine.push({ no: i + 1, n: found, text: line });
      });
      const out = [head('Find and Replace'), ''];
      out.push(kv('Search', '"' + clip(find, 50) + '"'));
      out.push(kv('Replacement', replacement.length ? '"' + clip(replacement, 50) + '"' : '(delete the match)'));
      out.push(kv('Mode', mode));
      out.push(kv('Replacements made', int(count)));
      out.push(kv('Lines affected', int(perLine.length) + ' of ' + int(linesList(src).length)));
      out.push(kv('Characters', int(src.length) + ' -> ' + int(replaced.length)));
      out.push('');
      if (!count) {
        out.push(sub('Nothing replaced'));
        out.push('The search matched no text. Check case, whole-word boundaries and stray spaces.');
        if (mode === 'whole word') out.push('Whole-word mode will not match "cat" inside "catalogue".');
        return out.join('\n');
      }
      out.push(sub('Result'));
      out.push(replaced.slice(0, 5000));
      if (replaced.length > 5000) out.push('... output truncated for display');
      out.push('');
      out.push(sub('Changes by line'));
      perLine.slice(0, 20).forEach((l) => out.push('  line ' + String(l.no).padStart(3) + ': ' + int(l.n) + 'x  ' + clip(l.text, 60)));
      if (perLine.length > 20) out.push('  ... ' + (perLine.length - 20) + ' more lines');
      out.push('');
      out.push('Replacement text is literal, so $ signs and backslashes are inserted as typed.');
      return out.join('\n');
    }
  });

  add({
    id: 'html-beautifier',
    name: 'HTML Beautifier',
    group: 'Text Modification Tools',
    desc: 'Indent HTML for readability or minify it, treating void elements, comments, scripts and pre blocks correctly.',
    fields: [
      { k: 'html', l: 'HTML', t: 'textarea', v: '<!DOCTYPE html><html><head><title>Airtap</title></head><body><section class="card"><h1>Small tools</h1><p>Run locally. <strong>No uploads.</strong><br>Ever.</p><ul><li>Fast</li><li>Private</li></ul></section><script>const x = 1 < 2;</script></body></html>' },
      { k: 'mode', l: 'Mode', t: 'select', opts: ['beautify', 'minify'], o: ['beautify', 'minify'], v: 'beautify' },
      { k: 'indent', l: 'Indent spaces', t: 'number', v: 2 }
    ],
    run(v) {
      const src = String(v.html == null ? '' : v.html);
      if (!src.trim()) return 'Paste HTML to format. Void elements, comments and script or style blocks are handled.';
      const mode = String(v.mode) === 'minify' ? 'minify' : 'beautify';
      const indentSize = clamp(Math.round(num(v.indent, 2)), 0, 8);
      const VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, param: 1, source: 1, track: 1, wbr: 1 };
      const RAW = { script: 1, style: 1, pre: 1, textarea: 1 };
      const tokens = [];
      let i = 0;
      while (i < src.length) {
        if (src.startsWith('<!--', i)) {
          const end = src.indexOf('-->', i + 4);
          const stop = end < 0 ? src.length : end + 3;
          tokens.push({ t: 'comment', v: src.slice(i, stop) });
          i = stop;
          continue;
        }
        if (src[i] === '<') {
          const end = src.indexOf('>', i + 1);
          if (end < 0) { tokens.push({ t: 'text', v: src.slice(i) }); break; }
          const tag = src.slice(i, end + 1);
          const m = tag.match(/^<(\/?)([A-Za-z][\w:-]*)/);
          if (!m) { tokens.push({ t: 'text', v: tag }); i = end + 1; continue; }
          const name = m[2].toLowerCase();
          tokens.push({ t: m[1] ? 'close' : /\/>$/.test(tag) ? 'self' : 'open', v: tag, name });
          i = end + 1;
          if (!m[1] && RAW[name] && !/\/>$/.test(tag)) {
            const closeTag = '</' + name + '>';
            const closeAt = src.toLowerCase().indexOf(closeTag, i);
            const stop = closeAt < 0 ? src.length : closeAt;
            const inner = src.slice(i, stop);
            if (inner.length) tokens.push({ t: 'raw', v: inner, name });
            if (closeAt >= 0) { tokens.push({ t: 'close', v: src.slice(closeAt, closeAt + closeTag.length), name }); i = closeAt + closeTag.length; }
            else i = src.length;
          }
          continue;
        }
        const nextLt = src.indexOf('<', i);
        const stop = nextLt < 0 ? src.length : nextLt;
        tokens.push({ t: 'text', v: src.slice(i, stop) });
        i = stop;
      }
      const counts = { open: 0, close: 0, self: 0, comments: 0, raw: 0 };
      tokens.forEach((tk) => {
        if (tk.t === 'open' && !VOID[tk.name]) counts.open++;
        if (tk.t === 'close') counts.close++;
        if (tk.t === 'self' || (tk.t === 'open' && VOID[tk.name])) counts.self++;
        if (tk.t === 'comment') counts.comments++;
        if (tk.t === 'raw') counts.raw++;
      });
      let output;
      if (mode === 'minify') {
        output = tokens.map((tk) => {
          if (tk.t === 'comment') return '';
          if (tk.t === 'raw') return tk.v.trim();
          if (tk.t === 'text') {
            const flat = tk.v.replace(/\s+/g, ' ');
            if (!flat.trim()) return ' ';
            return (/^\s/.test(flat) ? '\u0001' : '') + flat.trim() + (/\s$/.test(flat) ? '\u0002' : '');
          }
          return tk.v;
        }).join('')
          .replace(/\u0002</g, ' <')
          .replace(/>\u0001/g, '> ')
          .replace(/[\u0001\u0002]/g, '')
          .trim();
      } else {
        const lines = [];
        let depth = 0;
        const pad = () => repeatChar(' ', clamp(depth, 0, 30) * indentSize);
        tokens.forEach((tk) => {
          if (tk.t === 'text') {
            const text = tk.v.replace(/\s+/g, ' ').trim();
            if (text) lines.push(pad() + text);
            return;
          }
          if (tk.t === 'raw') {
            const body = tk.v.replace(/^\s+|\s+$/g, '');
            body.split('\n').slice(0, 30).forEach((l) => lines.push(pad() + '  ' + l.trim()));
            return;
          }
          if (tk.t === 'comment') { lines.push(pad() + tk.v.replace(/\s+/g, ' ').trim()); return; }
          if (tk.t === 'self' || (tk.t === 'open' && VOID[tk.name])) { lines.push(pad() + tk.v); return; }
          if (tk.t === 'close') {
            depth = Math.max(0, depth - 1);
            lines.push(pad() + tk.v);
            return;
          }
          lines.push(pad() + tk.v);
          depth++;
        });
        const raw = lines.join('\n').replace(/\n{3,}/g, '\n\n');
        output = raw.split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').trim();
      }
      const before = utf8(src).length;
      const after = utf8(output).length;
      const out = [head('HTML ' + (mode === 'minify' ? 'Minified' : 'Beautified')), ''];
      out.push(kv('Mode', mode));
      out.push(kv('Elements', int(counts.open + counts.self) + ' total, ' + int(counts.self) + ' void or self-closing'));
      out.push(kv('Closing tags', int(counts.close)));
      out.push(kv('Comments', int(counts.comments)));
      out.push(kv('Raw blocks', int(counts.raw) + ' (script, style, pre or textarea)'));
      out.push(kv('Size before', int(before) + ' bytes'));
      out.push(kv('Size after', int(after) + ' bytes'));
      out.push(kv('Change', after === before ? 'no change in size' : (after < before ? '-' : '+') + int(Math.abs(after - before)) + ' bytes (' + fx(Math.abs(safeDiv(after - before, Math.max(1, before), 0)) * 100, 1) + '%)'));
      out.push(kv('Tag balance', counts.open - counts.close === 0 ? 'open and close counts match' : 'off by ' + (counts.open - counts.close) + ' - check for unclosed elements'));
      out.push('');
      out.push(sub('Output'));
      out.push(output.length > 5000 ? output.slice(0, 5000) + '\n... truncated for display' : output);
      out.push('');
      out.push(mode === 'beautify' ? 'Whitespace inside pre, textarea, script and style is left alone so their content keeps working.' : 'Minifying drops comments and collapses whitespace between tags; keep the original for editing.');
      return out.join('\n');
    }
  });

  add({
    id: 'html-to-markdown-converter',
    name: 'HTML to Markdown Converter',
    group: 'Text Modification Tools',
    desc: 'Convert HTML headings, lists, links, images, tables, quotes and code blocks into clean Markdown, with a change report.',
    fields: [
      { k: 'html', l: 'HTML input', t: 'textarea', v: '<h1>Airtap tools</h1>\n<p>Small tools that run <strong>locally</strong> in your <em>browser</em>.</p>\n<ul><li>Fast</li><li>Private</li></ul>\n<p>Read the <a href="https://airtap.ai">docs</a> or email <a href="mailto:support@airtap.ai">support</a>.</p>\n<blockquote>Your data stays on your device.</blockquote>\n<h2>Example</h2>\n<pre><code>curl https://airtap.ai</code></pre>' },
      { k: 'heading', l: 'Heading style', t: 'select', opts: ['atx', 'setext'], o: ['# ATX style', 'underlined (setext) for levels 1-2'], v: 'atx' },
      { k: 'bullet', l: 'List bullet', t: 'select', opts: ['-', '*'], o: ['- dash', '* asterisk'], v: '-' }
    ],
    run(v) {
      const src = String(v.html == null ? '' : v.html);
      if (!src.trim()) return 'Paste HTML to convert. Headings, lists, links, images, quotes, code and simple tables are handled.';
      const atx = String(v.heading) !== 'setext';
      const bullet = String(v.bullet) === '*' ? '*' : '-';
      const counts = { h: 0, p: 0, li: 0, a: 0, img: 0, strong: 0, em: 0, code: 0, pre: 0, blockquote: 0, table: 0, hr: 0 };
      let work = src.replace(/\r\n/g, '\n');
      const stash = [];
      const keep = (html) => {
        stash.push(html);
        return '\u0000' + (stash.length - 1) + '\u0000';
      };
      work = work.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (mm, inner) => {
        counts.pre++;
        const code = inner.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        return keep('```\n' + code.replace(/^\n+|\n+$/g, '') + '\n```\n');
      });
      work = work.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (mm, inner) => {
        counts.table++;
        const rows = [];
        inner.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (mm2, rowHtml) => {
          const cells = [];
          rowHtml.replace(/<(td|th)[^>]*>([\s\S]*?)<\/\1>/gi, (mm3, tag, cell) => {
            cells.push(cell.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|'));
            return '';
          });
          if (cells.length) rows.push(cells);
          return '';
        });
        if (!rows.length) return '';
        const width = Math.max.apply(null, rows.map((r) => r.length));
        const pad = rows.map((r) => r.concat(new Array(width - r.length).fill('')));
        const lines = ['| ' + pad[0].join(' | ') + ' |', '| ' + new Array(width).fill('---').join(' | ') + ' |'];
        pad.slice(1).forEach((r) => lines.push('| ' + r.join(' | ') + ' |'));
        return keep(lines.join('\n') + '\n');
      });
      work = work.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '');
      work = work.replace(/<!--[\s\S]*?-->/g, '');
      work = work.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (mm, lvl, inner) => {
        counts.h++;
        const text = inner.replace(/<[^>]+>/g, '').trim();
        if (!atx && Number(lvl) <= 2) return keep('\n' + text + '\n' + (lvl === '1' ? '=' : '-').repeat(Math.max(3, text.length)) + '\n');
        return keep('\n' + '#'.repeat(Number(lvl)) + ' ' + text + '\n');
      });
      work = work.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (mm, inner) => {
        counts.blockquote++;
        const text = inner.replace(/<[^>]+>/g, '').trim().replace(/\n+/g, '\n> ');
        return keep('\n> ' + text + '\n');
      });
      work = work.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, (mm, tag, inner) => { counts.strong++; return '**' + inner.trim() + '**'; });
      work = work.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, (mm, tag, inner) => { counts.em++; return '*' + inner.trim() + '*'; });
      work = work.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (mm, inner) => { counts.code++; return '`' + inner.trim() + '`'; });
      work = work.replace(/<a\s[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi, (mm, h1, h2, inner) => {
        counts.a++;
        const href = (h1 || h2 || '').trim();
        const text = inner.replace(/<[^>]+>/g, '').trim();
        return '[' + text + '](' + href + ')';
      });
      work = work.replace(/<img\s[^>]*?(?:src\s*=\s*(?:"([^"]*)"|'([^']*)'))[^>]*?>/gi, (mm, s1, s2) => {
        counts.img++;
        const altM = mm.match(/alt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        return '![' + ((altM && (altM[1] || altM[2])) || '') + '](' + (s1 || s2 || '').trim() + ')';
      });
      work = work.replace(/<hr\s*\/?>/gi, () => { counts.hr++; return '\n---\n'; });
      work = work.replace(/<br\s*\/?>/gi, '  \n');
      work = work.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (mm, inner) => {
        counts.li++;
        return '\n' + bullet + ' ' + inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      });
      work = work.replace(/<\/?(ul|ol)[^>]*>/gi, '\n');
      work = work.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (mm, inner) => { counts.p++; return '\n\n' + inner.trim() + '\n\n'; });
      work = work.replace(/<[^>]+>/g, '');
      work = work.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      work = work.replace(/\u0000(\d+)\u0000/g, (mm, idx) => stash[Number(idx)] || '');
      work = work.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      const out = [head('HTML to Markdown'), ''];
      out.push(kv('Headings', int(counts.h)));
      out.push(kv('Paragraphs', int(counts.p)));
      out.push(kv('List items', int(counts.li)));
      out.push(kv('Links', int(counts.a)));
      out.push(kv('Images', int(counts.img)));
      out.push(kv('Bold / italic', int(counts.strong) + ' / ' + int(counts.em)));
      out.push(kv('Code spans and blocks', int(counts.code) + ' / ' + int(counts.pre)));
      out.push(kv('Blockquotes / tables / rules', int(counts.blockquote) + ' / ' + int(counts.table) + ' / ' + int(counts.hr)));
      out.push('');
      out.push(sub('Markdown'));
      out.push(work.slice(0, 5000) || '(no text content found)');
      if (work.length > 5000) out.push('... output truncated for display');
      out.push('');
      out.push(sub('Conversion notes'));
      out.push('Nested lists are flattened to one level; re-indent them by hand if the structure matters.');
      out.push('Script, style and comment blocks are removed entirely.');
      out.push('Unknown inline tags are stripped but their text is kept, so no words are lost.');
      return out.join('\n');
    }
  });

  add({
    id: 'invisible-character-remover',
    name: 'Invisible Character Remover',
    group: 'Text Modification Tools',
    desc: 'Find and remove zero-width spaces, soft hyphens, direction marks and byte-order marks, and show where each one hid.',
    fields: [
      { k: 'text', l: 'Text with invisible characters', t: 'textarea', v: 'Hello\u200bWorld, this is a\u00a0test.\ufeff\nA soft\u00adhyphen and a zero\u200dwidth joiner.\nRight\u200eto-left mark here.' },
      { k: 'nbsp', l: 'Also replace non-breaking spaces', t: 'select', opts: ['yes', 'no'], o: ['yes, replace with a normal space', 'no, keep them'], v: 'yes' },
      { k: 'tabs', l: 'Also expand tabs', t: 'select', opts: ['no', 'yes'], o: ['no, keep tabs', 'yes, four spaces'], v: 'no' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.length) return 'Paste text that looks right but behaves oddly. Hidden characters are listed here with their positions.';
      const doNbsp = String(v.nbsp) !== 'no';
      const doTabs = String(v.tabs) === 'yes';
      const NAMES = {
        '\u200b': 'zero width space',
        '\u200c': 'zero width non-joiner',
        '\u200d': 'zero width joiner',
        '\u2060': 'word joiner',
        '\ufeff': 'byte order mark',
        '\u00ad': 'soft hyphen',
        '\u200e': 'left-to-right mark',
        '\u200f': 'right-to-left mark',
        '\u202a': 'left-to-right embedding',
        '\u202b': 'right-to-left embedding',
        '\u202c': 'pop directional formatting',
        '\u202d': 'left-to-right override',
        '\u202e': 'right-to-left override',
        '\u2063': 'invisible separator',
        '\u180e': 'mongolian vowel separator',
        '\u00a0': 'non-breaking space',
        '\u3000': 'ideographic space',
        '\u2028': 'line separator',
        '\u2029': 'paragraph separator',
        '\u0009': 'tab'
      };
      const found = {};
      let total = 0;
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (NAMES[c]) {
          if (c === '\u00a0' && !doNbsp) continue;
          if (c === '\u0009' && !doTabs) continue;
          if (!found[c]) found[c] = { name: NAMES[c], count: 0, first: [] };
          found[c].count++;
          if (found[c].first.length < 5) found[c].first.push(i);
          total++;
        }
      }
      const escapeAll = (s) => s.replace(/[\u200b-\u200f\u202a-\u202e\u2060\u2063\ufeff\u00ad\u180e]/g, (c) => '{' + (NAMES[c] || 'invisible') + '}');
      let cleaned = src.replace(/[\u200b-\u200f\u202a-\u202e\u2060\u2063\ufeff\u00ad\u180e]/g, '');
      if (doNbsp) cleaned = cleaned.replace(/\u00a0/g, ' ');
      if (doTabs) cleaned = cleaned.replace(/\t/g, '    ');
      const before = utf8(src).length;
      const after = utf8(cleaned).length;
      const out = [head('Invisible Characters'), ''];
      out.push(kv('Characters scanned', int(src.length)));
      out.push(kv('Invisible characters found', int(total)));
      out.push(kv('Bytes before / after', int(before) + ' / ' + int(after)));
      out.push(kv('Bytes saved', int(before - after) + (before ? ' (' + pctStr(before - after, before) + ')' : '')));
      out.push('');
      if (!total) {
        out.push('No invisible characters were found in this text.');
        out.push('');
        out.push('If a form still rejects it, the problem is likely a smart quote, a mixed alphabet or a length limit rather than hidden characters.');
        out.push('');
        out.push(sub('Text as received'));
        out.push(src.slice(0, 800));
        return out.join('\n');
      }
      out.push(sub('What was found'));
      Object.keys(found).forEach((c) => {
        const info = found[c];
        out.push('  ' + info.name.padEnd(28) + 'U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') + '  x' + info.count + '  at ' + info.first.join(', '));
      });
      out.push('');
      out.push(sub('Where they sit'));
      out.push(clip(escapeAll(src), 900));
      out.push('');
      out.push(sub('Cleaned text'));
      out.push(cleaned.slice(0, 1500));
      if (cleaned.length > 1500) out.push('... output truncated for display');
      out.push('');
      out.push(sub('Why they matter'));
      out.push('- Zero-width characters break exact-match lookups, so two identical-looking strings compare as different.');
      out.push('- A zero-width space inside a word stops search, spell check and word count from recognising it.');
      out.push('- Soft hyphens and byte order marks are common when copying from PDFs and web pages.');
      out.push('- Direction marks can reorder the visible text around them.');
      out.push('Cleaning is local: the text never leaves this page.');
      return out.join('\n');
    }
  });

  add({
    id: 'javascript-minifier-beautifier',
    name: 'JavaScript Minifier/Beautifier',
    group: 'Text Modification Tools',
    desc: 'Re-indent JavaScript for readability or strip comments and extra whitespace, with a size report and safety notes.',
    fields: [
      { k: 'js', l: 'JavaScript', t: 'textarea', v: 'function total(items){let sum=0;for(const it of items){if(it&&it.price){sum+=it.price}}return sum}\n// helper below\nconst label="Total: ";' },
      { k: 'mode', l: 'Mode', t: 'select', opts: ['beautify', 'minify'], o: ['beautify (indent, one statement per line)', 'minify (strip comments and whitespace)'], v: 'beautify' },
      { k: 'indent', l: 'Indent spaces', t: 'number', v: 2 }
    ],
    run(v) {
      const src = String(v.js == null ? '' : v.js);
      if (!src.trim()) return 'Paste JavaScript to format. Strings, template literals and comments are kept intact.';
      const mode = String(v.mode) === 'minify' ? 'minify' : 'beautify';
      const indentSize = clamp(Math.round(num(v.indent, 2)), 0, 8);
      const tokens = [];
      let i = 0;
      while (i < src.length) {
        const c = src[i];
        if (c === '/' && src[i + 1] === '/') {
          const end = src.indexOf('\n', i);
          const stop = end < 0 ? src.length : end;
          tokens.push({ t: 'comment', v: src.slice(i, stop) });
          i = stop;
          continue;
        }
        if (c === '/' && src[i + 1] === '*') {
          const end = src.indexOf('*/', i + 2);
          const stop = end < 0 ? src.length : end + 2;
          tokens.push({ t: 'comment', v: src.slice(i, stop) });
          i = stop;
          continue;
        }
        if (c === '"' || c === "'" || c === '`') {
          let j = i + 1;
          while (j < src.length) {
            if (src[j] === '\\') { j += 2; continue; }
            if (src[j] === c) { j++; break; }
            j++;
          }
          tokens.push({ t: 'string', v: src.slice(i, Math.min(j, src.length)) });
          i = j;
          continue;
        }
        if ('{};'.indexOf(c) >= 0) { tokens.push({ t: c, v: c }); i++; continue; }
        let j = i;
        while (j < src.length && '{};"\'`'.indexOf(src[j]) < 0 && !(src[j] === '/' && (src[j + 1] === '/' || src[j + 1] === '*'))) j++;
        const chunk = src.slice(i, j);
        if (chunk.length) tokens.push({ t: 'text', v: chunk });
        i = j;
      }
      const comments = tokens.filter((t) => t.t === 'comment').length;
      const strings = tokens.filter((t) => t.t === 'string').length;
      let output;
      if (mode === 'minify') {
        let buf = '';
        tokens.forEach((tk) => {
          if (tk.t === 'comment') { buf += ' '; return; }
          if (tk.t === 'string') { buf += tk.v; return; }
          if (tk.t === 'text') { buf += tk.v.replace(/\s+/g, ' '); return; }
          buf += tk.v;
        });
        output = buf
          .replace(/ ?([{};,=:+\-*/<>!&|()\[\]]) ?/g, (mm, op) => (/[+\-]/.test(op) ? ' ' + op + ' ' : op))
          .replace(/\s{2,}/g, ' ')
          .replace(/;}/g, '}')
          .trim();
        output = output.replace(/ ([+\-]) /g, '$1');
      } else {
        const lines = [];
        let buf = '';
        let depth = 0;
        const pad = () => repeatChar(' ', clamp(depth, 0, 20) * indentSize);
        const flush = () => {
          const t = buf.trim();
          if (t) lines.push(pad() + t);
          buf = '';
        };
        tokens.forEach((tk) => {
          if (tk.t === 'comment') { flush(); lines.push(pad() + tk.v.replace(/\s+/g, ' ').trim()); return; }
          if (tk.t === 'string') { buf += tk.v; return; }
          if (tk.t === 'text') { buf += tk.v.replace(/\s+/g, ' '); return; }
          if (tk.t === '{') {
            const headText = buf.trim();
            lines.push(pad() + (headText ? headText + ' {' : '{'));
            buf = '';
            depth++;
            return;
          }
          if (tk.t === '}') {
            flush();
            depth = Math.max(0, depth - 1);
            lines.push(pad() + '}');
            return;
          }
          if (tk.t === ';') {
            const stmt = buf.trim();
            if (stmt) lines.push(pad() + stmt + ';');
            buf = '';
          }
        });
        flush();
        output = lines.join('\n').replace(/\n{3,}/g, '\n\n');
      }
      const before = utf8(src).length;
      const after = utf8(output).length;
      const out = [head('JavaScript ' + (mode === 'minify' ? 'Minified' : 'Beautified')), ''];
      out.push(kv('Mode', mode));
      out.push(kv('Lines before / after', int(linesList(src).length) + ' / ' + int(linesList(output).length)));
      out.push(kv('Strings preserved', int(strings)));
      out.push(kv('Comments', int(comments) + (mode === 'minify' ? ' removed' : ' kept')));
      out.push(kv('Size before', int(before) + ' bytes'));
      out.push(kv('Size after', int(after) + ' bytes'));
      out.push(kv('Change', after === before ? 'no change in size' : (after < before ? '-' : '+') + int(Math.abs(after - before)) + ' bytes (' + fx(Math.abs(safeDiv(after - before, Math.max(1, before), 0)) * 100, 1) + '%)'));
      out.push('');
      out.push(sub('Output'));
      out.push(output.length > 5000 ? output.slice(0, 5000) + '\n... truncated for display' : output);
      out.push('');
      out.push(sub('Read this before shipping'));
      out.push('This is a formatting aid, not a production minifier: it does not rename variables, fold constants or guarantee automatic semicolon safety.');
      out.push('Automatic semicolon insertion means removing a newline can join two statements; keep semicolons in the source.');
      out.push('Regular expression literals are treated as text, which is usually fine for formatting but check any that contain braces.');
      out.push('Use a real build tool (esbuild, terser, swc) for anything that runs in production.');
      return out.join('\n');
    }
  });

  add({
    id: 'list-cleaner',
    name: 'List Cleaner',
    group: 'Text Modification Tools',
    desc: 'Clean a pasted list: strip bullets and spaces, drop blanks and duplicates, sort it and normalise letter case.',
    fields: [
      { k: 'list', l: 'List (one item per line)', t: 'textarea', v: '-  Priya Raman\n- rahul menon\n  Meera Shah  \n\npriya raman\n- Priya Raman\n  aisha khan' },
      { k: 'op', l: 'Operation', t: 'select', opts: ['dedupe', 'sort', 'sort-dedupe', 'reverse'], o: ['remove duplicates', 'sort A to Z', 'sort and remove duplicates', 'reverse the order'], v: 'sort-dedupe' },
      { k: 'caseMode', l: 'Letter case', t: 'select', opts: ['keep', 'lower', 'title'], o: ['keep as typed', 'lowercase', 'Title Case'], v: 'title' },
      { k: 'stripBullets', l: 'Remove bullets and numbering', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' },
      { k: 'ignoreCase', l: 'Ignore case when deduping', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.list == null ? '' : v.list).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste a list, one item per line. Bullets, extra spaces and duplicates are removed according to the options.';
      const stripBullets = String(v.stripBullets) !== 'no';
      const caseMode = ['keep', 'lower', 'title'].indexOf(String(v.caseMode)) >= 0 ? String(v.caseMode) : 'keep';
      const ignoreCase = String(v.ignoreCase) !== 'no';
      const op = ['dedupe', 'sort', 'sort-dedupe', 'reverse'].indexOf(String(v.op)) >= 0 ? String(v.op) : 'dedupe';
      const rawLines = src.split('\n');
      let blanks = 0;
      let bullets = 0;
      let items = rawLines.map((l) => l.replace(/^\s+|\s+$/g, '')).filter((l) => {
        if (!l.length) { blanks++; return false; }
        return true;
      }).map((l) => {
        let t = l;
        if (stripBullets) {
          const before = t;
          t = t.replace(/^(?:[-*•>]+|\d+[.)]|[a-z][.)])\s+/i, '');
          if (t !== before) bullets++;
        }
        t = t.replace(/\s{2,}/g, ' ').trim();
        if (caseMode === 'lower') t = t.toLowerCase();
        else if (caseMode === 'title') t = t.replace(/\S+/g, (w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w.toLowerCase()));
        return t;
      }).filter((l) => l.length);
      const before = items.length;
      let result = items.slice();
      if (op === 'dedupe' || op === 'sort-dedupe') {
        const seen = {};
        result = result.filter((l) => {
          const k = ignoreCase ? l.toLowerCase() : l;
          if (seen[k]) return false;
          seen[k] = 1;
          return true;
        });
      }
      if (op === 'sort' || op === 'sort-dedupe') {
        result.sort((a, b) => {
          const ka = ignoreCase ? a.toLowerCase() : a;
          const kb = ignoreCase ? b.toLowerCase() : b;
          return ka < kb ? -1 : ka > kb ? 1 : 0;
        });
      }
      if (op === 'reverse') result.reverse();
      const out = [head('Cleaned List'), ''];
      out.push(kv('Lines read', int(rawLines.length)));
      out.push(kv('Blank lines dropped', int(blanks)));
      out.push(kv('Bullets stripped', stripBullets ? int(bullets) : 'disabled'));
      out.push(kv('Items before cleanup', int(before)));
      out.push(kv('Items after cleanup', int(result.length)));
      out.push(kv('Duplicates removed', int(before - result.length)));
      out.push(kv('Operation', op === 'sort-dedupe' ? 'sorted and deduplicated' : op));
      out.push(kv('Letter case', caseMode === 'title' ? 'Title Case' : caseMode === 'lower' ? 'lowercase' : 'unchanged'));
      out.push('');
      if (!result.length) {
        out.push(sub('Result'));
        out.push('Every line was blank or a duplicate, so nothing is left.');
        out.push('Check that the list box still has content and that the bullet pattern matches your items.');
        return out.join('\n');
      }
      out.push(sub('Result'));
      out.push(result.slice(0, 300).join('\n'));
      if (result.length > 300) out.push('... ' + (result.length - 300) + ' more items');
      out.push('');
      out.push('Sorting is alphabetical and case-insensitive by default; numbers sort as text, so "10" comes before "2".');
      return out.join('\n');
    }
  });

  add({
    id: 'list-difference-calculator',
    name: 'List Difference Calculator',
    group: 'Text Modification Tools',
    desc: 'Compare two lists to get the items only in one, the shared items, the symmetric difference or the union.',
    fields: [
      { k: 'a', l: 'List A', t: 'textarea', v: 'priya@example.com\nrahul@example.com\nmeera@example.com\nsales@airtap.ai' },
      { k: 'b', l: 'List B', t: 'textarea', v: 'rahul@example.com\nmeera@example.com\nnewlead@example.com' },
      { k: 'op', l: 'Operation', t: 'select', opts: ['a-b', 'b-a', 'both', 'intersection', 'union'], o: ['only in A', 'only in B', 'both sides (symmetric difference)', 'shared by both', 'everything (union)'], v: 'a-b' },
      { k: 'ignoreCase', l: 'Ignore case', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const parse = (s) => String(s == null ? '' : s).replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter((l) => l.length);
      const A = parse(v.a);
      const B = parse(v.b);
      if (!A.length && !B.length) return 'Paste two lists, one item per line, to see what they share and what only one side has.';
      const ci = String(v.ignoreCase) !== 'no';
      const key = (s) => (ci ? s.toLowerCase() : s);
      const mapA = {};
      const mapB = {};
      A.forEach((x) => { mapA[key(x)] = (mapA[key(x)] || 0) + 1; });
      B.forEach((x) => { mapB[key(x)] = (mapB[key(x)] || 0) + 1; });
      const uniqA = Object.keys(mapA);
      const uniqB = Object.keys(mapB);
      const onlyA = A.filter((x) => !mapB[key(x)]).filter((x, i, arr) => arr.findIndex((y) => key(y) === key(x)) === i);
      const onlyB = B.filter((x) => !mapA[key(x)]).filter((x, i, arr) => arr.findIndex((y) => key(y) === key(x)) === i);
      const shared = A.filter((x) => mapB[key(x)]).filter((x, i, arr) => arr.findIndex((y) => key(y) === key(x)) === i);
      const union = uniqA.concat(uniqB.filter((k) => !mapA[k]));
      const op = ['a-b', 'b-a', 'both', 'intersection', 'union'].indexOf(String(v.op)) >= 0 ? String(v.op) : 'a-b';
      const jaccard = safeDiv(shared.length, union.length, 0) * 100;
      const out = [head('List Difference'), ''];
      out.push(kv('List A', int(A.length) + ' lines, ' + int(uniqA.length) + ' unique'));
      out.push(kv('List B', int(B.length) + ' lines, ' + int(uniqB.length) + ' unique'));
      out.push(kv('Only in A', int(onlyA.length)));
      out.push(kv('Only in B', int(onlyB.length)));
      out.push(kv('In both', int(shared.length)));
      out.push(kv('Union', int(union.length)));
      out.push(kv('Overlap (Jaccard)', fx(jaccard, 1) + '% of the union'));
      out.push(kv('Comparison', ci ? 'case-insensitive' : 'case-sensitive'));
      out.push('');
      const section = (title, arr) => {
        out.push(sub(title + ' (' + arr.length + ')'));
        if (!arr.length) out.push('  (none)');
        arr.slice(0, 60).forEach((x) => out.push('  ' + x));
        if (arr.length > 60) out.push('  ... ' + (arr.length - 60) + ' more');
        out.push('');
      };
      if (op === 'a-b' || op === 'both') section('Only in A', onlyA);
      if (op === 'b-a' || op === 'both') section('Only in B', onlyB);
      if (op === 'intersection') section('In both lists', shared);
      if (op === 'union') section('Everything, A first', union.map((k) => A.find((x) => key(x) === k) || B.find((x) => key(x) === k) || k));
      out.push(sub('Counts by side'));
      out.push('  A only: ' + int(onlyA.length) + '   B only: ' + int(onlyB.length) + '   both: ' + int(shared.length));
      const dupA = A.length - uniqA.length;
      const dupB = B.length - uniqB.length;
      if (dupA || dupB) out.push('  Duplicates inside a list: A has ' + int(dupA) + ', B has ' + int(dupB) + ' (counted once here).');
      out.push('');
      out.push('Blank lines are ignored and each item is compared whole, so trailing spaces were already trimmed.');
      return out.join('\n');
    }
  });

  add({
    id: 'lowercase-uppercase-letters',
    name: 'Text Case Converter',
    group: 'Text Modification Tools',
    desc: 'Switch text between upper, lower, title, sentence, camel, snake, kebab and alternating case, with a comparison table.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'the quick brown fox jumps over the lazy dog' },
      { k: 'mode', l: 'Output case', t: 'select', opts: ['upper', 'lower', 'title', 'sentence', 'camel', 'snake', 'kebab', 'alternating'], o: ['UPPERCASE', 'lowercase', 'Title Case', 'Sentence case', 'camelCase', 'snake_case', 'kebab-case', 'aLtErNaTiNg'], v: 'title' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Type or paste text. Every conversion style is shown, so you can pick the one you need.';
      const wordsOf = (s) => s.trim().split(/\s+/).filter(Boolean);
      const styles = {
        upper: (s) => s.toUpperCase(),
        lower: (s) => s.toLowerCase(),
        title: (s) => s.replace(/\S+/g, (w) => (w.length && /[A-Za-z]/.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w)),
        sentence: (s) => s.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (mm) => mm.toUpperCase()),
        camel: (s) => {
          const w = wordsOf(s.toLowerCase());
          return w.map((x, i) => (i === 0 ? x : x[0].toUpperCase() + x.slice(1))).join('');
        },
        snake: (s) => wordsOf(s.toLowerCase()).join('_').replace(/[^a-z0-9_]/g, ''),
        kebab: (s) => wordsOf(s.toLowerCase()).join('-').replace(/[^a-z0-9-]/g, ''),
        alternating: (s) => s.split('').map((c, i) => (/[A-Za-z]/.test(c) ? (i % 2 ? c.toLowerCase() : c.toUpperCase()) : c)).join('')
      };
      const mode = styles[String(v.mode)] ? String(v.mode) : 'title';
      const labels = { upper: 'UPPERCASE', lower: 'lowercase', title: 'Title Case', sentence: 'Sentence case', camel: 'camelCase', snake: 'snake_case', kebab: 'kebab-case', alternating: 'aLtErNaTiNg' };
      const out = [head('Text Case Converter'), ''];
      out.push(kv('Characters', int(src.length) + ', ' + int(wordsOf(src).length) + ' words'));
      out.push(kv('Selected case', labels[mode]));
      out.push('');
      out.push(sub('Result'));
      out.push(styles[mode](src));
      out.push('');
      out.push(sub('All styles'));
      Object.keys(styles).forEach((k) => {
        out.push('  ' + labels[k].padEnd(14) + styles[k](clip(src.replace(/\s+/g, ' '), 66)));
      });
      out.push('');
      out.push(sub('Notes'));
      out.push('- Title case capitalises every word, including short ones; most style guides keep small words lowercase mid-sentence.');
      out.push('- camel, snake and kebab strip punctuation, which suits identifiers but not prose.');
      out.push('- Changing case never changes the text content, but it does break case-sensitive comparisons.');
      return out.join('\n');
    }
  });

  add({
    id: 'markdown-editor',
    name: 'Markdown Editor',
    group: 'Text Modification Tools',
    desc: 'Preview Markdown as clean plain text, list its heading outline and count links, code blocks and task items.',
    fields: [
      { k: 'md', l: 'Markdown', t: 'textarea', v: '# Release notes\n\nSmall tools that run **locally** in your browser.\n\n## What changed\n\n- Faster diff checker\n- New [subtitle tools](https://airtap.ai/tools)\n- [x] Ship the docs\n- [ ] Add screenshots\n\n> Your data stays on your device.\n\n```\ncurl https://airtap.ai\n```' }
    ],
    run(v) {
      const src = String(v.md == null ? '' : v.md).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste Markdown to see a plain-text preview, the heading outline and its structure counts.';
      const lines = src.split('\n');
      const outline = [];
      const counts = { h: 0, list: 0, task: 0, taskDone: 0, links: 0, images: 0, code: 0, quote: 0, hr: 0, table: 0 };
      let inCode = false;
      const preview = [];
      lines.forEach((line) => {
        if (/^\s*(```|~~~)/.test(line)) { inCode = !inCode; if (inCode) counts.code++; preview.push(inCode ? '  [code block]' : '  [end code]'); return; }
        if (inCode) { preview.push('  ' + line); return; }
        (line.match(/!?\[[^\]]*\]\([^)]*\)/g) || []).forEach((l) => { if (l[0] === '!') counts.images++; else counts.links++; });
        let out2 = line;
        const h = out2.match(/^(#{1,6})\s+(.*)$/);
        if (h) { counts.h++; outline.push({ level: h[1].length, text: h[2].trim() }); preview.push(h[2].trim().toUpperCase()); return; }
        if (/^\s*([-*_])\1{2,}\s*$/.test(out2)) { counts.hr++; preview.push('----------------------------------------'); return; }
        const task = out2.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
        if (task) {
          counts.task++;
          if (/[xX]/.test(task[1])) counts.taskDone++;
          preview.push((/[xX]/.test(task[1]) ? '  - [x] ' : '  - [ ] ') + task[2].replace(/[*_`]/g, ''));
          counts.list++;
          return;
        }
        const li = out2.match(/^\s*[-*+]\s+(.*)$/);
        if (li) { counts.list++; preview.push('  - ' + li[1].replace(/\[([^\]]*)\]\(([^)]*)\)/g, '$1 ($2)').replace(/[*_`]/g, '')); return; }
        const ol = out2.match(/^\s*\d+[.)]\s+(.*)$/);
        if (ol) { counts.list++; preview.push('  ' + out2.trim().replace(/[*_`]/g, '')); return; }
        if (/^\s*>/.test(out2)) { counts.quote++; preview.push('  | ' + out2.replace(/^\s*>\s?/, '')); return; }
        if (/^\s*\|.*\|\s*$/.test(out2)) { counts.table++; preview.push('  ' + out2.trim()); return; }
        out2 = out2.replace(/!\[([^\]]*)\]\(([^)]*)\)/g, '[image: $1]').replace(/\[([^\]]*)\]\(([^)]*)\)/g, '$1 ($2)');
        out2 = out2.replace(/`([^`]*)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/[*_]([^*_]+)[*_]/g, '$1');
        preview.push(out2);
      });
      const bodyText = preview.join('\n');
      const out = [head('Markdown Preview'), ''];
      out.push(kv('Words', int(wc(src))));
      out.push(kv('Headings', int(counts.h)));
      out.push(kv('List items', int(counts.list) + (counts.task ? ' (' + int(counts.task) + ' tasks, ' + int(counts.taskDone) + ' done)' : '')));
      out.push(kv('Links / images', int(counts.links) + ' / ' + int(counts.images)));
      out.push(kv('Code blocks', int(counts.code)));
      out.push(kv('Quotes / tables / rules', int(counts.quote) + ' / ' + int(counts.table) + ' / ' + int(counts.hr)));
      out.push(kv('Reading time', fx(Math.max(1, safeDiv(wc(src), 220, 0)), 1) + ' min'));
      out.push('');
      out.push(sub('Heading outline'));
      if (outline.length) outline.forEach((h) => out.push('  ' + repeatChar('  ', h.level - 1) + h.text));
      else out.push('  No headings. Start a line with # for a top-level heading.');
      out.push('');
      out.push(sub('Plain-text preview'));
      out.push(bodyText.replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000));
      out.push('');
      if (counts.task && counts.taskDone < counts.task) out.push((counts.task - counts.taskDone) + ' task(s) still open.');
      if (!counts.links) out.push('No links found. Markdown links look like [text](https://example.com).');
      out.push('Markup is stripped for reading; the original Markdown above is unchanged.');
      return out.join('\n');
    }
  });

  add({
    id: 'remove-accent',
    name: 'Remove Accent',
    group: 'Text Modification Tools',
    desc: 'Strip diacritics from accented letters, turning crème brûlée into creme brulee, and list every substitution.',
    fields: [
      { k: 'text', l: 'Text with accents', t: 'textarea', v: 'Crème brûlée à São Paulo, naïve façade, jalapeño, smørrebrød and Łódź.' },
      { k: 'mode', l: 'Accent handling', t: 'select', opts: ['strip', 'replace'], o: ['replace with the base letter', 'replace with a plain ASCII guess'], v: 'strip' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste text with accents and they will be reduced to plain letters, keeping the meaning of the words.';
      const SPECIAL = { 'ß': 'ss', 'æ': 'ae', 'Æ': 'AE', 'œ': 'oe', 'Œ': 'OE', 'ø': 'o', 'Ø': 'O', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ð': 'd', 'Ð': 'D', 'þ': 'th', 'Þ': 'Th', 'ħ': 'h', 'Ħ': 'H', 'ı': 'i', 'ŋ': 'n', 'Ŋ': 'N', '₹': 'Rs', '€': 'EUR', '£': 'GBP', '©': '(c)', '®': '(r)', '™': 'TM' };
      const stripCombining = (s) => (typeof s.normalize === 'function' ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s);
      const substitutions = [];
      let result = '';
      for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (SPECIAL[ch]) {
          substitutions.push({ from: ch, to: SPECIAL[ch] });
          result += SPECIAL[ch];
          continue;
        }
        if (ch.charCodeAt(0) < 128) { result += ch; continue; }
        const base = stripCombining(ch);
        if (base !== ch && base.length && /[A-Za-z]/.test(base)) {
          substitutions.push({ from: ch, to: base });
          result += base;
        } else {
          result += ch;
        }
      }
      const before = utf8(src).length;
      const after = utf8(result).length;
      const counts = {};
      substitutions.forEach((s) => {
        const k = s.from + ' -> ' + s.to;
        counts[k] = (counts[k] || 0) + 1;
      });
      const stillNonAscii = (result.match(/[^\x00-\x7f]/g) || []);
      const out = [head('Accents Removed'), ''];
      out.push(kv('Characters', int(src.length) + ' -> ' + int(result.length)));
      out.push(kv('Bytes', int(before) + ' -> ' + int(after)));
      out.push(kv('Accented characters changed', int(substitutions.length)));
      out.push(kv('Distinct substitutions', int(Object.keys(counts).length)));
      out.push(kv('Non-ASCII left', stillNonAscii.length ? int(stillNonAscii.length) + ' (' + Array.from(new Set(stillNonAscii)).slice(0, 8).join(' ') + ')' : 'none'));
      out.push('');
      out.push(sub('Result'));
      out.push(result);
      out.push('');
      if (Object.keys(counts).length) {
        out.push(sub('Substitutions'));
        Object.keys(counts).sort().slice(0, 30).forEach((k) => out.push('  ' + k.padEnd(12) + ' x' + counts[k]));
        if (Object.keys(counts).length > 30) out.push('  ... ' + (Object.keys(counts).length - 30) + ' more');
      } else {
        out.push('No accented characters were found, so the text is unchanged.');
      }
      out.push('');
      out.push('Letters with combining marks are decomposed first, then the mark is dropped, so é becomes e.');
      out.push('Standalone symbols such as ß and æ need a mapping because they are separate letters, not accented versions.');
      out.push('Keep the accented original for names: removing accents can change how a name is spelled legally.');
      return out.join('\n');
    }
  });

  add({
    id: 'remove-empty-lines',
    name: 'Remove Empty Lines',
    group: 'Text Modification Tools',
    desc: 'Delete blank lines from a text block, optionally trimming spaces and collapsing whitespace-only lines.',
    fields: [
      { k: 'text', l: 'Text with blank lines', t: 'textarea', v: 'First paragraph.\n\n\nSecond paragraph after two blanks.\n\n   \nThird paragraph after a spaces-only line.\n\nEnd.' },
      { k: 'keep', l: 'Blank lines to keep between paragraphs', t: 'number', v: 0 },
      { k: 'trim', l: 'Trim spaces around lines', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\r\n/g, '\n');
      if (!src.length) return 'Paste text with blank lines. They are removed and the rest closes up.';
      const keep = clamp(Math.round(num(v.keep, 0)), 0, 5);
      const trim = String(v.trim) !== 'no';
      const lines = src.split('\n');
      const kept = [];
      let removed = 0;
      let whitespaceOnly = 0;
      lines.forEach((l) => {
        const isEmpty = trim ? l.trim().length === 0 : l.length === 0;
        if (isEmpty) {
          removed++;
          if (l.length > 0) whitespaceOnly++;
          if (keep > 0 && kept.length && kept[kept.length - 1] !== '') {
            for (let k = 0; k < keep; k++) kept.push('');
          }
          return;
        }
        kept.push(trim ? l.trim() : l);
      });
      while (kept.length && kept[kept.length - 1] === '') kept.pop();
      const result = kept.join('\n');
      const out = [head('Blank Lines Removed'), ''];
      out.push(kv('Lines in', int(lines.length)));
      out.push(kv('Blank lines removed', int(removed) + (whitespaceOnly ? ' (' + int(whitespaceOnly) + ' contained only spaces)' : '')));
      out.push(kv('Lines out', int(kept.length)));
      out.push(kv('Blank lines kept between blocks', int(keep)));
      out.push(kv('Line trimming', trim ? 'on' : 'off'));
      out.push(kv('Characters', int(src.length) + ' -> ' + int(result.length)));
      out.push('');
      out.push(sub('Result'));
      out.push(result.slice(0, 4000) || '(the text was entirely blank lines)');
      if (result.length > 4000) out.push('... output truncated for display');
      out.push('');
      if (!result.length) out.push('Nothing is left because every line was empty. Paste content, or set blank lines to keep above zero.');
      else out.push('Paragraph breaks are lost when blank lines are removed; keep one blank line if the text should stay readable.');
      return out.join('\n');
    }
  });

  add({
    id: 'remove-line-breaks',
    name: 'Remove Line Breaks',
    group: 'Text Modification Tools',
    desc: 'Join wrapped lines into flowing paragraphs, with a choice of separator and paragraph-preserving mode.',
    fields: [
      { k: 'text', l: 'Text with line breaks', t: 'textarea', v: 'Airtap builds small tools\nthat run in the browser.\nNothing is uploaded.\n\nThis second paragraph was\nalso wrapped by hand.' },
      { k: 'replace', l: 'Replace breaks with', t: 'select', opts: ['space', 'none', 'comma', 'semicolon'], o: ['a space', 'nothing', 'a comma and space', 'a semicolon and space'], v: 'space' },
      { k: 'paragraphs', l: 'Keep paragraph breaks', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste text with hard line breaks; they will be joined into paragraphs.';
      const joiner = { space: ' ', none: '', comma: ', ', semicolon: '; ' }[String(v.replace)];
      const sep = joiner === undefined ? ' ' : joiner;
      const keepParas = String(v.paragraphs) !== 'no';
      const blocks = keepParas ? src.split(/\n\s*\n/) : [src];
      const joined = blocks.map((b) => b.split('\n').map((l) => l.trim()).filter((l) => l.length).join(sep)).filter((b) => b.length).join('\n\n');
      const breaks = (src.match(/\n/g) || []).length;
      const out = [head('Line Breaks Removed'), ''];
      out.push(kv('Line breaks in', int(breaks)));
      out.push(kv('Paragraphs', int(blocks.filter((b) => b.trim().length).length)));
      out.push(kv('Joined with', sep === ' ' ? 'a space' : sep === '' ? 'nothing' : '"' + sep + '"'));
      out.push(kv('Characters', int(src.length) + ' -> ' + int(joined.length)));
      out.push(kv('Lines out', int(joined.split('\n').length)));
      out.push('');
      out.push(sub('Result'));
      out.push(joined.slice(0, 4000));
      if (joined.length > 4000) out.push('... output truncated for display');
      out.push('');
      const longest = Math.max.apply(null, joined.split('\n').map((l) => l.length).concat([0]));
      out.push(kv('Longest line', int(longest) + ' characters' + (longest > 120 ? ' - wrap it for readability' : '')));
      out.push('Joining with nothing suits URLs and code; joining with a space suits prose.');
      if (!keepParas) out.push('Paragraph breaks were removed too, so the whole text is one block.');
      return out.join('\n');
    }
  });

  add({
    id: 'remove-line-numbers',
    name: 'Remove Line Numbers',
    group: 'Text Modification Tools',
    desc: 'Strip leading line numbers, list numbers, bullets and trailing time stamps from copied text, with a change count.',
    fields: [
      { k: 'text', l: 'Numbered text', t: 'textarea', v: '1. First line of the copied code\n2. Second line without a dot\n3) Third line with a bracket\n4: Fourth line with a colon\n- Fifth line that is a bullet\nplain line with no numbering' },
      { k: 'pattern', l: 'What to strip', t: 'select', opts: ['auto', 'dot', 'bracket', 'colon', 'bullets'], o: ['auto (numbers, dots, brackets, bullets)', 'number + dot', 'number + bracket', 'number + colon', 'bullets only'], v: 'auto' },
      { k: 'trim', l: 'Trim spaces after removing', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text).replace(/\r\n/g, '\n');
      if (!src.trim()) return 'Paste numbered or bulleted text; the leading numbers and markers are removed from each line.';
      const mode = ['auto', 'dot', 'bracket', 'colon', 'bullets'].indexOf(String(v.pattern)) >= 0 ? String(v.pattern) : 'auto';
      const trim = String(v.trim) !== 'no';
      const RES = {
        auto: /^\s*(?:\d+\s*[.):]\s*|[-*•>]\s+|\d+\s+)/,
        dot: /^\s*\d+\s*\.\s*/,
        bracket: /^\s*\d+\s*\)\s*/,
        colon: /^\s*\d+\s*:\s*/,
        bullets: /^\s*[-*•>]\s+/
      };
      const re = RES[mode];
      const lines = src.split('\n');
      let changed = 0;
      const removedExamples = [];
      const kept = lines.map((l) => {
        const before = l;
        let out2 = l.replace(re, '');
        if (trim) out2 = out2.replace(/^\s+|\s+$/g, '');
        if (out2 !== before) {
          changed++;
          if (removedExamples.length < 8) removedExamples.push(before.trim() + '  ->  ' + out2);
        }
        return out2;
      });
      const result = kept.join('\n');
      const out = [head('Line Numbers Removed'), ''];
      out.push(kv('Lines read', int(lines.length)));
      out.push(kv('Lines changed', int(changed)));
      out.push(kv('Lines unchanged', int(lines.length - changed)));
      out.push(kv('Pattern', mode === 'auto' ? 'numbers, dots, brackets and bullets' : mode));
      out.push(kv('Characters', int(src.length) + ' -> ' + int(result.length)));
      out.push('');
      if (removedExamples.length) {
        out.push(sub('What was stripped'));
        removedExamples.forEach((e) => out.push('  ' + clip(e, 90)));
        out.push('');
      }
      out.push(sub('Result'));
      out.push(result.slice(0, 4000) || '(every line was only a number)');
      if (result.length > 4000) out.push('... output truncated for display');
      out.push('');
      if (!changed) out.push('No line started with a number or bullet, so nothing needed removing.');
      out.push('Only leading markers are removed; numbers inside a line, such as years or amounts, are untouched.');
      return out.join('\n');
    }
  });

  add({
    id: 'remove-punctuation',
    name: 'Remove Punctuation',
    group: 'Text Modification Tools',
    desc: 'Strip punctuation from text, optionally keeping chosen characters, and count what was removed by category.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Hello, world! This (short) sentence has: commas, dots... and "quotes" - plus a hyphen-word.' },
      { k: 'keep', l: 'Characters to keep', t: 'text', v: '.' },
      { k: 'mode', l: 'Spacing after removal', t: 'select', opts: ['collapse', 'leave'], o: ['collapse double spaces', 'leave spacing as is'], v: 'collapse' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.length) return 'Paste text and punctuation will be removed, keeping letters, digits and the characters you list.';
      const keepRaw = String(v.keep == null ? '' : v.keep);
      const keepSet = {};
      keepRaw.split('').forEach((c) => { if (c.trim().length) keepSet[c] = 1; });
      const categories = { comma: ',', period: '.', exclamation: '!', question: '?', colon: ':', semicolon: ';', quote: '"\'', bracket: '()[]{}', dash: '-–—', slash: '/\\', symbol: '@#$%^&*_+=~`|<>' };
      const counts = {};
      let removed = 0;
      const keptOut = [];
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        const isLetterDigit = /[A-Za-z0-9\u00c0-\u024f]/.test(c);
        const isSpace = /\s/.test(c);
        if (isLetterDigit || isSpace || keepSet[c]) { keptOut.push(c); continue; }
        removed++;
        let hit = 'other';
        Object.keys(categories).forEach((k) => { if (categories[k].indexOf(c) >= 0) hit = k; });
        counts[hit] = (counts[hit] || 0) + 1;
      }
      let result = keptOut.join('');
      if (String(v.mode) !== 'leave') result = result.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:!?])/g, '$1');
      result = result.replace(/\s+\n/g, '\n').trim();
      const keptChars = Object.keys(keepSet).join(' ') || 'none';
      const out = [head('Punctuation Removed'), ''];
      out.push(kv('Characters in', int(src.length)));
      out.push(kv('Punctuation removed', int(removed)));
      out.push(kv('Characters kept', int(result.length)));
      out.push(kv('Kept on purpose', keptChars));
      out.push(kv('Spacing', String(v.mode) === 'leave' ? 'left as is' : 'double spaces collapsed'));
      out.push('');
      out.push(sub('Removal breakdown'));
      Object.keys(counts).sort((a, b) => counts[b] - counts[a]).forEach((k) => out.push('  ' + k.padEnd(12) + int(counts[k])));
      if (!removed) out.push('  nothing - the text had no punctuation');
      out.push('');
      out.push(sub('Result'));
      out.push(result.slice(0, 4000) || '(nothing left after removing punctuation)');
      if (result.length > 4000) out.push('... output truncated for display');
      out.push('');
      out.push('Letters from extended Latin, such as é, are kept. Emoji and symbols are treated as punctuation.');
      out.push('Keeping a period is useful for decimals; keeping a hyphen matters for compound words.');
      return out.join('\n');
    }
  });

  add({
    id: 'schema-markup-generator',
    name: 'Schema Markup Generator',
    group: 'Text Modification Tools',
    desc: 'Build valid JSON-LD schema markup for an article, FAQ, local business, product, event or breadcrumb trail, with a required-field check.',
    fields: [
      { k: 'type', l: 'Schema type', t: 'select', opts: ['Article', 'FAQPage', 'LocalBusiness', 'Product', 'Event', 'BreadcrumbList'], o: ['Article', 'FAQPage', 'LocalBusiness', 'Product', 'Event', 'BreadcrumbList'], v: 'Article' },
      { k: 'title', l: 'Title or name', t: 'text', v: 'Small browser tools that respect your data' },
      { k: 'url', l: 'Page URL', t: 'text', v: 'https://airtap.ai/tools' },
      { k: 'description', l: 'Description', t: 'textarea', v: 'A set of small tools that run locally in the browser, so your text never leaves the device.' },
      { k: 'author', l: 'Author or organisation', t: 'text', v: 'Airtap' },
      { k: 'extra', l: 'Extra details (key: value or Q:/A: lines)', t: 'textarea', v: 'datePublished: 2027-01-02\nimage: https://airtap.ai/og.png' }
    ],
    run(v) {
      const type = ['Article', 'FAQPage', 'LocalBusiness', 'Product', 'Event', 'BreadcrumbList'].indexOf(String(v.type)) >= 0 ? String(v.type) : 'Article';
      const title = String(v.title || '').trim();
      if (!title) return 'Enter the title or name for the schema. Search engines require it and use it as the visible headline.';
      const url = String(v.url || '').trim();
      const description = String(v.description || '').replace(/\s+/g, ' ').trim();
      const author = String(v.author || '').trim() || 'Airtap';
      const extras = {};
      const qa = [];
      String(v.extra == null ? '' : v.extra).replace(/\r\n/g, '\n').split('\n').forEach((line) => {
        const t = line.trim();
        if (!t) return;
        const qm = t.match(/^Q:\s*(.+)$/i);
        if (qm) { qa.push({ q: qm[1].trim(), a: '' }); return; }
        const am = t.match(/^A:\s*(.+)$/i);
        if (am && qa.length) { qa[qa.length - 1].a = am[1].trim(); return; }
        const kv2 = t.split(/[:=]/);
        if (kv2.length >= 2) extras[kv2[0].trim().toLowerCase()] = kv2.slice(1).join(':').trim();
        else if (t.indexOf('|') > 0) extras['crumb' + (Object.keys(extras).length)] = t;
      });
      const data = { '@context': 'https://schema.org', '@type': type };
      const required = { Article: ['headline', 'author', 'datePublished'], FAQPage: ['mainEntity'], LocalBusiness: ['name', 'address'], Product: ['name', 'offers'], Event: ['name', 'startDate', 'location'], BreadcrumbList: ['itemListElement'] }[type];
      if (type === 'Article') {
        data.headline = title;
        if (description) data.description = description;
        if (url) data.url = url;
        data.author = { '@type': 'Person', name: author };
        data.datePublished = extras.datepublished || extras.date || '';
        if (extras.image) data.image = extras.image;
        if (extras.datepublished || extras.date) data.datePublished = extras.datepublished || extras.date;
        if (extras.datemodified) data.dateModified = extras.datemodified;
      } else if (type === 'FAQPage') {
        const pairs = qa.filter((p) => p.q && p.a);
        data.mainEntity = pairs.length ? pairs.map((p) => ({ '@type': 'Question', name: p.q, acceptedAnswer: { '@type': 'Answer', text: p.a } })) : [];
        if (description) data.description = description;
      } else if (type === 'LocalBusiness') {
        data.name = title;
        if (description) data.description = description;
        if (url) data.url = url;
        data.address = {
          '@type': 'PostalAddress',
          streetAddress: extras.street || extras.streetaddress || '',
          addressLocality: extras.city || extras.addresslocality || '',
          addressRegion: extras.region || extras.stateregion || '',
          postalCode: extras.postalcode || extras.pincode || '',
          addressCountry: extras.country || 'IN'
        };
        if (extras.phone || extras.telephone) data.telephone = extras.phone || extras.telephone;
        if (extras.openinghours) data.openingHours = extras.openinghours;
      } else if (type === 'Product') {
        data.name = title;
        if (description) data.description = description;
        if (url) data.url = url;
        if (extras.brand) data.brand = { '@type': 'Brand', name: extras.brand };
        data.offers = {
          '@type': 'Offer',
          price: extras.price || '',
          priceCurrency: extras.currency || 'INR',
          availability: 'https://schema.org/' + (extras.availability || 'InStock'),
          url: extras.offerurl || url
        };
        if (extras.image) data.image = extras.image;
        if (extras.rating) data.aggregateRating = { '@type': 'AggregateRating', ratingValue: extras.rating, reviewCount: extras.reviews || '1' };
      } else if (type === 'Event') {
        data.name = title;
        if (description) data.description = description;
        if (url) data.url = url;
        data.startDate = extras.startdate || extras.start || '';
        if (extras.enddate) data.endDate = extras.enddate;
        data.location = { '@type': 'Place', name: extras.venue || extras.location || '', address: extras.address || '' };
        data.eventStatus = 'https://schema.org/' + (extras.status || 'EventScheduled');
      } else {
        const crumbs = [];
        Object.keys(extras).forEach((k) => {
          if (k.indexOf('crumb') === 0 && extras[k].indexOf('|') > 0) crumbs.push(extras[k]);
        });
        if (!crumbs.length && url) crumbs.push(title + ' | ' + url);
        data.itemListElement = crumbs.map((c, i) => {
          const parts = c.split('|');
          return { '@type': 'ListItem', position: i + 1, name: parts[0].trim(), item: (parts[1] || '').trim() };
        });
      }
      const missingRequired = required.filter((k) => {
        const val = data[k];
        if (val === undefined || val === null) return true;
        if (typeof val === 'string' && !val.trim()) return true;
        if (Array.isArray(val) && !val.length) return true;
        if (typeof val === 'object' && !Array.isArray(val)) {
          return Object.keys(val).filter((kk) => kk !== '@type').every((kk) => !String(val[kk] || '').trim());
        }
        return false;
      });
      const extraMissing = [];
      if (type === 'Product' && !(data.offers && String(data.offers.price).trim())) extraMissing.push('offers.price (add "price: 2499" and "currency: INR")');
      if (type === 'LocalBusiness' && !data.address.streetAddress && !data.address.addressLocality) extraMissing.push('address.streetAddress or address.addressLocality');
      if (type === 'Event' && !String(data.location.name || '').trim()) extraMissing.push('location.name (add "venue: ...")');
      if (type === 'Article' && !/^\d{4}-\d{2}-\d{2}/.test(String(data.datePublished))) extraMissing.push('datePublished as YYYY-MM-DD');
      if (type === 'BreadcrumbList' && !data.itemListElement.length) extraMissing.push('at least one "Label | URL" line');
      const missing = missingRequired.concat(extraMissing);
      let json;
      try { json = JSON.stringify(data, null, 2); }
      catch (e) { return 'The schema could not be serialised: ' + e.message; }
      const block = '<script type="application/ld+json">\n' + json + '\n</script>';
      const out = [head('Schema Markup: ' + type), ''];
      out.push(kv('Type', type));
      out.push(kv('Properties set', String(Object.keys(data).length - 2)));
      out.push(kv('Required properties', required.join(', ')));
      out.push(kv('Status', missing.length ? 'incomplete - missing ' + missing.join(', ') : 'all required properties present'));
      out.push('');
      out.push(sub('Paste this into <head> or <body>'));
      out.push(block.length > 4000 ? block.slice(0, 4000) + '\n... truncated for display' : block);
      out.push('');
      if (missing.length) {
        out.push(sub('Fix before publishing'));
        missingRequired.forEach((m) => out.push('  - ' + m + ' is empty or absent'));
        extraMissing.forEach((m) => out.push('  - ' + m));
        out.push('  Fill the matching box above, or add the value to the extra details box as "key: value".');
        if (type === 'FAQPage') out.push('  Add at least one pair of lines starting with Q: and A: in the extra details box.');
        out.push('');
      }
      out.push(sub('Validation tips'));
      out.push('- Only one JSON-LD block per page and per type; repeated blocks with the same type can be ignored.');
      out.push('- The marked-up content must be visible on the page; hidden markup is against search guidelines.');
      out.push('- Dates use ISO 8601: 2027-01-02 or 2027-01-02T10:00:00+05:30.');
      out.push('- Test with a structured-data validator before and after publishing.');
      return out.join('\n');
    }
  });

  add({
    id: 'simplified-to-traditional-chinese-converter',
    name: 'Simplified to Traditional Chinese Converter',
    group: 'Text Modification Tools',
    desc: 'Convert common Simplified Chinese characters to Traditional forms (or back), listing each substitution made.',
    fields: [
      { k: 'text', l: 'Chinese text', t: 'textarea', v: '我们学习中文，发展经济。这个软件帮助人们处理文字。' },
      { k: 'direction', l: 'Direction', t: 'select', opts: ['s2t', 't2s'], o: ['Simplified to Traditional', 'Traditional to Simplified'], v: 's2t' },
      { k: 'mark', l: 'Mark changed characters', t: 'select', opts: ['no', 'yes'], o: ['no', 'plain output'], v: 'no' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Paste Chinese text. Characters with a different traditional form are converted and listed.';
      const PAIRS = '们們 学學 习習 发發 经經 济濟 这這 个個 软軟 帮幫 处處 电電 脑腦 机機 网網 络絡 时時 间間 现現 后後 里裡 么麼 应應 该該 说說 话話 语語 读讀 写寫 书書 车車 门門 马馬 鸟鳥 鱼魚 龙龍 见見 贝貝 页頁 风風 飞飛 长長 关關 开開 会會 为為 无無 万萬 与與 专專 业業 东東 丝絲 两兩 严嚴 丰豐 临臨 义義 乐樂 乡鄉 买買 乱亂 争爭 产產 亲親 亿億 仅僅 从從 仓倉 仪儀 价價 众眾 优優 伟偉 传傳 伤傷 伦倫 体體 余餘 侠俠 侦偵 侧側 侨僑 债債 倾傾 偿償 储儲 儿兒 党黨 兰蘭 养養 兽獸 军軍 农農 冲沖 决決 况況 冻凍 净淨 凉涼 减減 几幾 凤鳳 击擊 划劃 刘劉 则則 刚剛 创創 别別 剂劑 剑劍 剧劇 劝勸 办辦 务務 动動 励勵 劲勁 劳勞 势勢 医醫 华華 协協 单單 卖賣 卫衛 厂廠 厅廳 历歷 压壓 厌厭 县縣 参參 双雙 变變 叶葉 号號 叹嘆 吗嗎 听聽 启啟 员員 响響 哑啞 唤喚 团團 园園 围圍 图圖 圆圓 圣聖 场場 坏壞 块塊 坚堅 坛壇 坝壩 坟墳 垄壟 垒壘 垦墾 执執 扩擴 扫掃 扬揚 扰擾 抚撫 抛拋 报報 担擔 拟擬 拣揀 拥擁 拦攔 拨撥 择擇 挂掛 挤擠 挥揮 损損 换換 据據 掷擲 揽攬 携攜 摄攝 摆擺 摇搖 撑撐 敌敵 敛斂 数數 斋齋 斗鬥 斩斬 断斷 无無 旧舊 时時 显顯 晓曉 晕暈 暂暫 术術 朴樸 机機 杀殺 杂雜 权權 条條 来來 杨楊 极極 构構 枪槍 柜櫃 标標 栋棟 栏欄 树樹 样樣 档檔 桥橋 梦夢 检檢 楼樓 栋棟 槁槁 欢歡 欧歐 残殘 毁毀 母母 毒毒 比比 气氣 汇匯 汉漢 汤湯 沟溝 没沒 沥瀝 沦淪 沪滬 泪淚 泼潑 泽澤 洁潔 洒灑 浃浹 浅淺 浆漿 浇澆 浊濁 测測 济濟 浏瀏 浑渾 浓濃 涂塗 涛濤 涝澇 润潤 涨漲 渐漸 渔漁 渗滲 温溫 湾灣 湿濕 溃潰 满滿 滤濾 滨濱 滩灘 滚滾 滞滯 满滿 滤濾 滥濫 滦灤 灭滅 灯燈 灵靈 灾災 炉爐 点點 炼煉 烂爛 烛燭 烟煙 烦煩 烧燒 热熱 焕煥 爱愛 爷爺 牍牘 牵牽 牺犧 犹猶 狈狽 狮獅 独獨 狭狹 狱獄 狭狹 猪豬 猫貓 献獻 玛瑪 环環 现現 玺璽 珐琺 珑瓏 琼瓊 瑶瑤 璜璜 毕畢 画畫 异異 当當 畴疇 疖癤 疗療 疟瘧 疮瘡 疯瘋 痒癢 痪瘓 痴癡 瘪癟 瘫癱 皑皚 皱皺 盐鹽 监監 盖蓋 盘盤 眍瞘 睁睜 睐睞 睑瞼 瞒瞞 矫矯 矶磯 矿礦 码碼 砖磚 砚硯 碍礙 碱鹼 礼禮 祸禍 禄祿 离離 秃禿 秆稈 积積 称稱 秽穢 稳穩 穷窮 窃竊 窍竅 窑窯 窜竄 窝窩 窥窺 竖豎 竞競 笋筍 笔筆 笺箋 笼籠 筑築 筛篩 筹籌 签簽 简簡 箩籮 篮籃 篱籬 类類 粮糧 糁糝 紧緊 絷縶 纟糹 纠糾 红紅 纤纖 纫紉 约約 级級 纪紀 纯純 纱紗 纲綱 纳納 纵縱 纷紛 纸紙 纹紋 纺紡 纽紐 线線 练練 组組 细細 织織 终終 绊絆 绍紹 绎繹 经經 绑綁 绒絨 结結 绕繞 绘繪 给給 绚絢 络絡 绝絕 绞絞 统統 绢絹 绣繡 继繼 绪緒 续續 综綜 绿綠 缀綴 缄緘 缅緬 缆纜 缉緝 缎緞 缓緩 缔締 编編 缘緣 缚縛 缝縫 缠纏 缤繽 缨纓 缩縮 缪繆 缫繅 缬纈 缭繚 缮繕 缯繒 缰韁 缱繾 缴繳 缲繰 缳繯 罗羅 罚罰 罢罷 罴羆 羁羈 翘翹 耸聳 耻恥 聂聶 聋聾 职職 联聯 聪聰 肃肅 肠腸 肤膚 肾腎 肿腫 胀脹 胁脅 胆膽 胜勝 胧朧 胪臚 胶膠 脉脈 脍膾 脏臟 脐臍 脑腦 脓膿 脚腳 脱脫 脸臉 腊臘 腭齶 腻膩 腼靦 腽膃 腾騰 膀膀 膑臏 舆輿 舰艦 舱艙 艰艱 艳艷 艺藝 节節 芦蘆 苍蒼 苏蘇 苹蘋 茎莖 茏蘢 茧繭 荆荊 荐薦 荚莢 荞蕎 荟薈 荠薺 荡蕩 荣榮 荤葷 荥滎 荦犖 荧熒 药藥 莱萊 莲蓮 获獲 莸蕕 莺鶯 莼蒓 莹瑩 萧蕭 萨薩 葱蔥 蒋蔣 蓝藍 蓟薊 蓠蘺 蓣蕷 蓥鎣 蓦驀 蔷薔 蔹蘞 蔺藺 蔼藹 蕲蘄 薮藪 藓蘚 蘖蘗 虏虜 虑慮 虚虛 虫蟲 虬虯 虮蟣 虽雖 虾蝦 虿蠆 蚀蝕 蚁蟻 蚂螞 蚕蠶 蚬蜆 蛊蠱 蛎蠣 蛏蟶 蛮蠻 蛰蟄 蛱蛺 蛲蟯 蛳螄 蛴蠐 蜕蛻 蜗蝸 蝇蠅 蝈蟈 蝉蟬 蝎蠍 蝼螻 蝾蠑 螨蟎 蟏蠨 衅釁 衔銜 补補 衬襯 衮袞 袄襖 袜襪 袭襲 袯襏 装裝 裆襠 裥襇 褛褸 褴襤 见見 观觀 规規 觅覓 视視 觇覘 览覽 觉覺 觊覬 觋覡 觌覿 觎覦 觏覯 觐覲 觑覷 觞觴 触觸 觯觶 訚誾 詟讋 誉譽 誊謄 讠訁 计計 订訂 讣訃 认認 讥譏 讦訐 讧訌 讨討 让讓 讪訕 讫訖 训訓 议議 讯訊 记記 讲講 讳諱 讴謳 讵詎 讶訝 讷訥 许許 讹訛 论論 讼訟 讽諷 设設 访訪 诀訣 证證 诂詁 诃訶 评評 诅詛 识識 诈詐 诉訴 诊診 诋詆 诌謅 词詞 诎詘 诏詔 译譯 诒詒 诓誆 诔誄 试試 诖詿 诗詩 诘詰 诙詼 诚誠 诛誅 诜詵 话話 诞誕 诟詬 诠詮 诡詭 询詢 诣詣 诤諍 该該 详詳 诧詫 诨諢 诩詡 诫誡 诬誣 语語 诮誚 误誤 诰誥 诱誘 诲誨 诳誑 说說 诵誦 诶誒 请請 诸諸 诹諏 诺諾 读讀 诼諑 诽誹 课課 诿諉 谀諛 谁誰 谂諗 调調 谄諂 谅諒 谆諄 谇誶 谈談 谊誼 谋謀 谌諶 谍諜 谎謊 谏諫 谐諧 谑謔 谒謁 谓謂 谔諤 谕諭 谖諼 谗讒 谘諮 谙諳 谚諺 谛諦 谜謎 谝諞 谟謨 谠讜 谡謖 谢謝 谣謠 谤謗 谥謚 谦謙 谧謐 谨謹 谩謾 谪謫 谫譾 谬謬 谭譚 谮譖 谯譙 谰讕 谱譜 谲譎 谳讞 谴譴 谵譫 谶讖 谷穀 豮豶 贝貝 贞貞 负負 贠貟 贡貢 财財 责責 贤賢 败敗 账賬 货貨 质質 贩販 贪貪 贫貧 贬貶 购購 贮貯 贯貫 贰貳 贱賤 贲賁 贴貼 贵貴 贷貸 贸貿 费費 贺賀 贻貽 贼賊 贽贄 贾賈 贿賄 赀貲 赁賃 赂賂 赃贓 资資 赅賅 赈賑 赊賒 宾賓 赋賦 赌賭 赎贖 赏賞 赐賜 赓賡 赔賠 赕賧 赖賴 赘贅 赙賻 赚賺 赛賽 赜賾 赝贗 赞贊 赠贈 赡贍 赢贏 赣贛 赵趙 赶趕 趋趨 趱趲 趸躉 跃躍 跄蹌 跞躒 践踐 跷蹺 跸蹕 跹躚 跻躋 踊踴 踌躊 踪蹤 踬躓 踯躑 蹑躡 蹒蹣 蹰躕 蹿躥 躏躪 躜躦 躯軀 车車 轧軋 轨軌 轩軒 轫軔 转轉 轭軛 轮輪 软軟 轰轟 轱軲 轲軻 轳轤 轴軸 轵軹 轶軼 轷軤 轸軫 轹轢 轺軺 轻輕 轼軾 载載 轾輊 轿轎 辀輈 辁輇 辂輅 较較 辄輒 辅輔 辆輛 辇輦 辈輩 辉輝 辊輥 辋輞 辍輟 辎輜 辏輳 辐輻 辑輯 辒轀 输輸 辔轡 辕轅 辖轄 辗輾 辘轆 辙轍 辚轔 辞辭 辩辯 辫辮 边邊 辽遼 达達 迁遷 过過 迈邁 运運 还還 这這 进進 远遠 违違 连連 迟遲 迩邇 迳逕 迹跡 适適 选選 逊遜 递遞 邬鄔 邮郵 邹鄒 邺鄴 邻鄰 郁鬱 郏郟 郑鄭 郓鄆 郦酈 郧鄖 郸鄲 酝醞 酱醬 酽釅 酾釃 酿釀 释釋 里裡 鉴鑒 銮鑾 錾鏨 镶鑲 长長 门門 闩閂 闪閃 闫閆 闭閉 问問 闯闖 闰閏 闱闈 闲閒 闳閎 间間 闵閔 闶閌 闷悶 闸閘 闹鬧 闺閨 闻聞 闼闥 闽閩 闾閭 闿闓 阀閥 阁閣 阂閡 阃閫 阄鬮 阅閱 阆閬 阈閾 阉閹 阊閶 阋鬩 阌閿 阍閽 阎閻 阏閼 阐闡 阑闌 阒闃 阔闊 阕闋 阖闔 阗闐 阙闕 阚闞 队隊 阳陽 阴陰 阵陣 阶階 际際 陆陸 陇隴 陈陳 陉陘 陕陝 陧隉 陨隕 险險 随隨 隐隱 隶隸 难難 雏雛 雠讎 雳靂 雾霧 霁霽 霉黴 霭靄 靓靚 静靜 靥靨 鞑韃 鞒鞽 鞯韉 韦韋 韧韌 韩韓 韪韙 韫韞 韬韜 韵韻 页頁 顶頂 顷頃 顸頇 项項 顺順 须須 顼頊 顽頑 顾顧 顿頓 颀頎 颁頒 颂頌 颃頏 预預 颅顱 领領 颇頗 颈頸 颉頡 颊頰 颋頲 颌頜 颍潁 颎熲 颏頦 颐頤 频頻 颓頹 颔頷 颖穎 颗顆 题題 颚顎 颛顓 颜顏 额額 颞顳 颟顢 颠顛 颡顙 颢顥 颤顫 颥顬 颦顰 颧顴 风風 飏颺 飐颮 飒颯 飓颶 飕颼 飘飄 飙飆 飞飛 飨饗 饥飢 饧餳 饨飩 饩餼 饪飪 饫飫 饬飭 饭飯 饮飲 饯餞 饰飾 饱飽 饲飼 饴飴 饵餌 饶饒 饷餉 饺餃 饼餅 饽餑 饿餓 馁餒 馃餜 馄餛 馅餡 馆館 馇餷 馈饋 馊餿 馋饞 馍饃 馏餾 馐饈 馑饉 馒饅 馓饊 馔饌 馕饢 马馬 驭馭 驮馱 驯馴 驰馳 驱驅 驳駁 驴驢 驶駛 驷駟 驸駙 驹駒 驺騶 驻駐 驼駝 驽駑 驾駕 驿驛 骀駘 骁驍 骂罵 骃駰 骄驕 骅驊 骆駱 骇駭 骈駢 骊驪 骋騁 验驗 骏駿 骐騏 骑騎 骒騍 骓騅 骖驂 骗騙 骘騭 骚騷 骛騖 骜驁 骝騮 骞騫 骟騸 骠驃 骡騾 骢驄 骣驏 骤驟 骥驥 骧驤 髅髏 髋髖 髌髕 鬓鬢 魇魘 魉魎 鱼魚 鱿魷 鲁魯 鲂魴 鲅鮁 鲆鮃 鲇鯰 鲈鱸 鲋鮒 鲍鮑 鲎鱟 鲐鮐 鲑鮭 鲒鮚 鲔鮪 鲕鮞 鲚鱭 鲛鮫 鲜鮮 鲞鯗 鲟鱘 鲠鯁 鲡鱺 鲢鰱 鲣鰹 鲤鯉 鲥鰣 鲦鰷 鲧鯀 鲨鯊 鲩鯇 鲫鯽 鲭鯖 鲮鯪 鲰鯫 鲱鯡 鲲鯤 鲳鯧 鲴鯝 鲵鯢 鲶鯰 鲷鯛 鲸鯨 鲺鯴 鲻鯔 鳃鰓 鳄鱷 鳅鰍 鳆鰒 鳇鰉 鳊鯿 鳋鰠 鳌鰲 鳍鰭 鳎鰨 鳏鰥 鳐鰩 鳓鰳 鳔鰾 鳕鱈 鳖鱉 鳗鰻 鳙鱅 鳜鱖 鳝鱔 鳞鱗 鳟鱒 鳢鱧 鸟鳥 鸠鳩 鸡雞 鸢鳶 鸣鳴 鸥鷗 鸦鴉 鸨鴇 鸩鴆 鸪鴣 鸫鶇 鸬鸕 鸭鴨 鸮鴞 鸯鴦 鸰鴒 鸱鴟 鸲鴝 鸳鴛 鸵鴕 鸶鷥 鸷鷙 鸸鴯 鸹鴰 鸺鵂 鸽鴿 鸾鸞 鸿鴻 鹁鵓 鹂鸝 鹃鵑 鹄鵠 鹅鵝 鹆鵒 鹇鷳 鹈鵜 鹉鵡 鹊鵲 鹋鶓 鹌鵪 鹍鵾 鹎鵯 鹏鵬 鹐鵮 鹑鶉 鹒鶊 鹓鵷 鹔鷫 鹕鶘 鹖鶡 鹗鶚 鹘鶻 鹙鶖 鹚鶿 鹛鶥 鹜鶩 鹞鷂 鹣鶼 鹤鶴 鹦鸚 鹧鷓 鹨鷚 鹩鷯 鹪鷦 鹫鷲 鹬鷸 鹭鷺 鹰鷹 鹱鸌 鹳鸛 鹾鹺 麦麥 麸麩 黄黃 黉黌 黡黶 黩黷 黪黲 黾黽 鼋黿 鼍鼉 鼹鼴 齐齊 齑齏 齿齒 龀齔 龃齟 龄齡 龅齙 龆齠 龇齜 龈齦 龉齬 龊齪 龋齲 龌齷 龙龍 龚龔 龛龕 龟龜';
      const mapST = {};
      const mapTS = {};
      PAIRS.split(' ').forEach((pair) => {
        if (pair.length !== 2) return;
        mapST[pair[0]] = pair[1];
        mapTS[pair[1]] = pair[0];
      });
      const dir = String(v.direction) === 't2s' ? 't2s' : 's2t';
      const map = dir === 's2t' ? mapST : mapTS;
      const mark = String(v.mark) === 'yes';
      let changed = 0;
      const changes = {};
      let result = '';
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        const to = map[c];
        if (to) {
          changed++;
          changes[c + ' -> ' + to] = (changes[c + ' -> ' + to] || 0) + 1;
          result += mark ? '[' + to + ']' : to;
        } else {
          result += c;
        }
      }
      const otherMap = dir === 's2t' ? mapTS : mapST;
      const sameChars = {};
      const mixedChars = {};
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (!/[\u4e00-\u9fff]/.test(c) || map[c]) continue;
        if (otherMap[c]) mixedChars[c] = 1;
        else sameChars[c] = 1;
      }
      const mixed = Object.keys(mixedChars);
      const same = Object.keys(sameChars);
      const out = [head('Chinese Conversion'), ''];
      out.push(kv('Direction', dir === 's2t' ? 'Simplified to Traditional' : 'Traditional to Simplified'));
      out.push(kv('Characters scanned', int(src.length)));
      out.push(kv('Characters converted', int(changed)));
      out.push(kv('Distinct substitutions', int(Object.keys(changes).length)));
      out.push(kv('Mapping size', int(Object.keys(map).length) + ' characters'));
      out.push(kv('Identical in both scripts', int(same.length) + ' distinct, left untouched'));
      out.push('');
      out.push(sub('Result'));
      out.push(result);
      out.push('');
      if (Object.keys(changes).length) {
        out.push(sub('Substitutions'));
        Object.keys(changes).slice(0, 40).forEach((k) => out.push('  ' + k + '  x' + changes[k]));
        if (Object.keys(changes).length > 40) out.push('  ... ' + (Object.keys(changes).length - 40) + ' more');
      } else {
        out.push('No character needed changing for this direction; the text already matches the target script.');
      }
      out.push('');
      if (mixed.length) {
        out.push(sub('Characters already in the other script'));
        out.push('  ' + mixed.slice(0, 24).join(' ') + (mixed.length > 24 ? ' ...' : ''));
        out.push('The text looks mixed: it contains forms from both scripts. Convert each part separately if that was not intended.');
      }
      out.push('');
      out.push(sub('Notes'));
      out.push('This is a character table, not a phrase translator: one-to-many mappings (发 to 發 or 髮) use the common reading.');
      out.push('Regional vocabulary differs too: 软件 and 軟體 are the same product in different places, which no character map can fix.');
      out.push('For legal or published text, have the conversion checked by a native reader.');
      return out.join('\n');
    }
  });

  add({
    id: 'small-text-generator',
    name: 'Small Text Generator ⁽ᶜᵒᵖʸ ⁿ ᵖᵃˢᵗᵉ⁾',
    group: 'Text Modification Tools',
    desc: 'Render text as superscript, subscript or small capitals, with a per-character report of what could not be styled.',
    fields: [
      { k: 'text', l: 'Text', t: 'text', v: 'Small text 2027' },
      { k: 'style', l: 'Style', t: 'select', opts: ['superscript', 'subscript', 'smallcaps'], o: ['superscript', 'subscript', 'small capitals'], v: 'superscript' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Type the text to make small, for example Small text 2027.';
      const SUP = { a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', q: 'q', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ', A: 'ᴬ', B: 'ᴮ', C: 'ᶜ', D: 'ᴰ', E: 'ᴱ', F: 'ᶠ', G: 'ᴳ', H: 'ᴴ', I: 'ᴵ', J: 'ᴶ', K: 'ᴷ', L: 'ᴸ', M: 'ᴹ', N: 'ᴺ', O: 'ᴼ', P: 'ᴾ', Q: 'Q', R: 'ᴿ', S: 'ˢ', T: 'ᵀ', U: 'ᵁ', V: 'ⱽ', W: 'ᵂ', X: 'ˣ', Y: 'ʸ', Z: 'ᶻ', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾' };
      const SUB = { a: 'ₐ', b: 'b', c: 'c', d: 'd', e: 'ₑ', f: 'f', g: 'g', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', q: 'q', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', w: 'w', x: 'ₓ', y: 'y', z: 'z', 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' };
      const SMALL = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
      const style = ['superscript', 'subscript', 'smallcaps'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'superscript';
      const convert = (s, which) => {
        let unsupported = 0;
        const result = s.split('').map((c) => {
          if (which === 'smallcaps') {
            const lower = c.toLowerCase();
            const i = lower.charCodeAt(0) - 97;
            if (lower >= 'a' && lower <= 'z' && lower.length === 1) return SMALL[i] || c;
            if (/\s/.test(c)) return c;
            unsupported++;
            return c;
          }
          const set = which === 'superscript' ? SUP : SUB;
          if (set[c]) return set[c];
          if (/\s/.test(c)) return c;
          unsupported++;
          return c;
        }).join('');
        return { result, unsupported };
      };
      const main = convert(src, style);
      const labels = { superscript: 'Superscript', subscript: 'Subscript', smallcaps: 'Small caps' };
      const out = [head('Small Text: ' + labels[style]), ''];
      out.push(kv('Input', src));
      out.push(kv('Characters', int(src.length)));
      out.push(kv('Characters without a small form', int(main.unsupported)));
      out.push('');
      out.push(sub('Result'));
      out.push(main.result);
      out.push('');
      out.push(sub('All styles'));
      ['superscript', 'subscript', 'smallcaps'].forEach((k) => {
        const r = convert(src, k);
        out.push('  ' + labels[k].padEnd(12) + r.result + (r.unsupported ? '   (' + r.unsupported + ' left as typed)' : ''));
      });
      out.push('');
      out.push(sub('Notes'));
      out.push('- Superscript and subscript cover most Latin letters and digits, but not every one: q, w and y have no true subscript.');
      out.push('- Small caps uses the International Phonetic Alphabet look-alikes, so a and e lose their usual shape.');
      out.push('- Screenshots, slide titles and watermarks are the good use cases; body text becomes hard to read.');
      out.push('- Screen readers may spell these characters out one by one, so keep the plain version handy.');
      return out.join('\n');
    }
  });

  add({
    id: 'strikethrough-text-generator',
    name: 'Strikethrough Text Generator',
    group: 'Text Modification Tools',
    desc: 'Add a strikethrough, slash or underline line through each character, plus Markdown and plain-text alternatives.',
    fields: [
      { k: 'text', l: 'Text', t: 'text', v: 'Cross this out' },
      { k: 'style', l: 'Style', t: 'select', opts: ['strikethrough', 'slash', 'underline', 'markdown'], o: ['strikethrough line', 'slash through', 'underline', 'Markdown ~~text~~'], v: 'strikethrough' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.trim()) return 'Type the words to cross out, for example Cross this out.';
      const style = ['strikethrough', 'slash', 'underline', 'markdown'].indexOf(String(v.style)) >= 0 ? String(v.style) : 'strikethrough';
      const COMB = { strikethrough: '\u0336', slash: '\u0338', underline: '\u0332' };
      const apply = (s, ch) => s.split('').map((c) => (c === '\n' ? c : c + ch)).join('');
      const strike = apply(src, COMB[style] || COMB.strikethrough);
      const markdown = '~~' + src + '~~';
      const main = style === 'markdown' ? markdown : strike;
      const out = [head('Strikethrough Text'), ''];
      out.push(kv('Style', style));
      out.push(kv('Characters', int(src.length) + ' -> ' + int(main.length) + ' code units'));
      out.push(kv('Line character', style === 'slash' ? 'U+0338 combining long solidus overlay' : style === 'underline' ? 'U+0332 combining low line' : style === 'markdown' ? 'none (Markdown syntax)' : 'U+0336 combining long stroke overlay'));
      out.push('');
      out.push(sub('Result'));
      out.push(main);
      out.push('');
      out.push(sub('Every variant'));
      out.push('  strikethrough  ' + strike);
      out.push('  slash          ' + apply(src, COMB.slash));
      out.push('  underline      ' + apply(src, COMB.underline));
      out.push('  markdown       ' + markdown);
      out.push('  plain          ' + src + ' (deleted)');
      out.push('');
      out.push(sub('Where it works'));
      out.push('- Combining marks are part of the text, so they survive copy and paste into chat, docs and social posts.');
      out.push('- Some fonts and terminals render them as separate boxes; fall back to Markdown there.');
      out.push('- Combining characters add length: a 17-character phrase becomes about 34 code units and may hit post limits sooner.');
      out.push('- Screen readers may ignore the line entirely and read the words as normal text.');
      return out.join('\n');
    }
  });

  add({
    id: 'string-repeat',
    name: 'String Repeat',
    group: 'Text Modification Tools',
    desc: 'Repeat a piece of text a set number of times with a separator, optional numbering and an exact length report.',
    fields: [
      { k: 'text', l: 'Text to repeat', t: 'text', v: 'Airtap ' },
      { k: 'count', l: 'How many times', t: 'number', v: 5 },
      { k: 'sep', l: 'Separator', t: 'select', opts: ['newline', 'none', 'space', 'comma'], o: ['newline', 'none', 'space', 'comma + space'], v: 'newline' },
      { k: 'numbering', l: 'Number each copy', t: 'select', opts: ['no', 'yes'], o: ['no', 'yes'], v: 'no' },
      { k: 'trimEnd', l: 'Trim trailing spaces in each copy', t: 'select', opts: ['yes', 'no'], o: ['yes', 'no'], v: 'yes' }
    ],
    run(v) {
      const src = String(v.text == null ? '' : v.text);
      if (!src.length) return 'Enter the text to repeat. A count between 1 and 500 is allowed.';
      const count = clamp(Math.round(num(v.count, 5)), 0, 500);
      if (count === 0) return 'A repeat count of zero produces an empty result. Set the count to at least 1.';
      const sep = { newline: '\n', none: '', space: ' ', comma: ', ' }[String(v.sep)];
      const joiner = sep === undefined ? '\n' : sep;
      const trim = String(v.trimEnd) !== 'no';
      const numbered = String(v.numbering) === 'yes';
      const piece = trim ? src.replace(/[ \t]+$/, '') : src;
      const width = String(count).length;
      const parts = [];
      for (let i = 0; i < count; i++) parts.push((numbered ? String(i + 1).padStart(width) + '. ' : '') + piece);
      const result = parts.join(joiner);
      const limit = 6000;
      const shown = result.length > limit ? result.slice(0, limit) + '\n... output truncated for display (' + int(result.length - limit) + ' more characters)' : result;
      const out = [head('Repeated String'), ''];
      out.push(kv('Unit', JSON.stringify(clip(src, 40))));
      out.push(kv('Repeats', int(count)));
      out.push(kv('Separator', joiner === '\n' ? 'newline' : joiner === '' ? 'none' : JSON.stringify(joiner)));
      out.push(kv('Numbering', numbered ? 'yes' : 'no'));
      out.push(kv('Characters out', int(result.length)));
      out.push(kv('Lines out', int(result.split('\n').length)));
      out.push(kv('Tail spaces', trim ? 'trimmed from each copy' : 'kept'));
      out.push('');
      out.push(sub('Result'));
      out.push(shown);
      out.push('');
      out.push('Repeating with no separator is how padding strings are built: "-".repeat(20) gives a 20-dash rule.');
      out.push('The count is capped at 500 so the page stays responsive; build longer strings in code.');
      return out.join('\n');
    }
  });
})();
