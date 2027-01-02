/* b18-av.js — SplitCraft Studio, Batch 18 audio + video calculator pack.
 * Pure browser-side maths: bitrates, sizes, timing, filter coefficients,
 * subtitle/lyric parsing and copy-ready FFmpeg command strings.
 * No network, no DOM, no stored state.
 */
(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const GA = 'Audio Studio Calc & Specs (B18)';
  const GV = 'Video Studio Calc & Specs (B18)';

  /* ------------------------------------------------------------------ */
  /* number + text formatting                                            */
  /* ------------------------------------------------------------------ */
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  const nf = (x, d) => {
    const dd = d == null ? 3 : d;
    if (!fin(x)) return 'n/a';
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e7 || a < 1e-4)) return x.toExponential(3);
    return String(Number(x.toFixed(dd)));
  };
  const pct = (x, d) => (fin(x) ? nf(x, d == null ? 1 : d) + '%' : 'n/a');
  const txt = (s, d) => {
    const t = s == null ? '' : String(s).trim();
    return t || (d == null ? '' : d);
  };
  const items = (s) => {
    const raw = itemsList(String(s == null ? '' : s));
    const arr = Array.isArray(raw) ? raw : String(s == null ? '' : s).split(/[,;\n]+/);
    return arr.map((x) => String(x).trim()).filter((x) => x.length > 0);
  };
  const tokens = (s) => String(s == null ? '' : s).split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
  const lines = (s) => {
    const raw = linesList(String(s == null ? '' : s));
    const arr = Array.isArray(raw) ? raw : String(s == null ? '' : s).split(/\n+/);
    return arr.map((x) => String(x).trim()).filter((x) => x.length > 0);
  };
  const nums = (s) => {
    if (Array.isArray(s)) return s.map(Number).filter(fin);
    const parts = String(s == null ? '' : s).split(/[^0-9+\-.eE]+/).filter(Boolean);
    const out = parts.map((x) => Number(x)).filter(fin);
    if (out.length) return out;
    const alt = numList(String(s == null ? '' : s));
    return Array.isArray(alt) ? alt.map(Number).filter(fin) : [];
  };
  const padR = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : t + ' '.repeat(n - t.length);
  };
  const padL = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : ' '.repeat(n - t.length) + t;
  };
  const rows = (s) => lines(s).map((l) => nums(l)).filter((r) => r.length > 0);
  const hms = (t, dp) => {
    const d = dp == null ? 2 : dp;
    if (!fin(t)) return 'n/a';
    const neg = t < 0;
    const a = Math.abs(t);
    const h = Math.floor(a / 3600);
    const m = Math.floor((a % 3600) / 60);
    const s = a - h * 3600 - m * 60;
    const ss = (s < 10 ? '0' : '') + nf(s, d);
    const body = h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
    return (neg ? '-' : '') + body;
  };
  const bytes = (b) => {
    if (!fin(b)) return 'n/a';
    const a = Math.abs(b);
    if (a < 1000) return nf(b, 0) + ' B';
    if (a < 1e6) return nf(b / 1000, 1) + ' kB';
    if (a < 1e9) return nf(b / 1e6, 2) + ' MB';
    return nf(b / 1e9, 2) + ' GB';
  };
  const samples = (sec, rate) => Math.round((fin(sec) ? sec : 0) * (fin(rate) ? rate : 48000));
  const dbToLin = (db) => Math.pow(10, (fin(db) ? db : 0) / 20);
  const linToDb = (x) => (fin(x) && x > 0 ? 20 * Math.log10(x) : -Infinity);
  const dbfs = (x) => (fin(x) && x > 0 ? nf(20 * Math.log10(x), 2) + ' dBFS' : '-inf dBFS');
  const center = (s, w) => {
    const t = String(s);
    if (t.length >= w) return t;
    const left = Math.floor((w - t.length) / 2);
    return ' '.repeat(left) + t + ' '.repeat(w - t.length - left);
  };

  /* ------------------------------------------------------------------ */
  /* shared tables + parsers                                             */
  /* ------------------------------------------------------------------ */
  const ACODEC = {
    mp3: { enc: 'libmp3lame', ext: 'mp3', lossy: true, rates: [320, 256, 192, 160, 128, 96, 64, 48, 32] },
    aac: { enc: 'aac', ext: 'm4a', lossy: true, rates: [320, 256, 192, 160, 128, 96, 64] },
    opus: { enc: 'libopus', ext: 'opus', lossy: true, rates: [256, 192, 160, 128, 96, 64, 48, 32] },
    vorbis: { enc: 'libvorbis', ext: 'ogg', lossy: true, rates: [256, 224, 192, 160, 128, 112, 96, 64] },
    flac: { enc: 'flac', ext: 'flac', lossy: false, rates: [] },
    wav: { enc: 'pcm_s16le', ext: 'wav', lossy: false, rates: [] },
    alac: { enc: 'alac', ext: 'm4a', lossy: false, rates: [] }
  };
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const noteName = (midi) => {
    const m = Math.round(fin(midi) ? midi : 69);
    return NOTE_NAMES[((m % 12) + 12) % 12] + String(Math.floor(m / 12) - 1);
  };
  const midiToFreq = (m, ref) => (fin(m) ? (fin(ref) ? ref : 440) * Math.pow(2, (m - 69) / 12) : 0);
  const NAMED = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const parseNote = (s) => {
    const m = String(s == null ? '' : s).trim().match(/^([A-Ga-g])([#b♯♭]?)(-?\d{1,2})?$/);
    if (!m) return null;
    let pc = NAMED[m[1].toUpperCase()];
    if (m[2] === '#' || m[2] === '♯') pc += 1;
    if (m[2] === 'b' || m[2] === '♭') pc -= 1;
    const oct = m[3] == null ? 4 : parseInt(m[3], 10);
    return (oct + 1) * 12 + pc;
  };
  const tsec = (s) => {
    const m = String(s == null ? '' : s).match(/(\d+):(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?/);
    if (!m) return null;
    const frac = m[4] ? Number((m[4] + '00').slice(0, 3)) / 1000 : 0;
    return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) + frac;
  };
  const tsrt = (t) => {
    const ms = Math.max(0, Math.round((fin(t) ? t : 0) * 1000));
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const r = ms % 1000;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ',' + String(r).padStart(3, '0');
  };
  const parseSrt = (text) => {
    const out = [];
    const blocks = String(text == null ? '' : text).replace(/\r/g, '').split(/\n{2,}/);
    blocks.forEach((b) => {
      const ls = b.split('\n').filter((x) => x.trim() !== '');
      if (!ls.length) return;
      let i = 0;
      if (/^\d+$/.test(ls[0].trim()) && ls.length > 1) i = 1;
      const arrow = ls[i] && ls[i].indexOf('-->');
      if (arrow == null || arrow < 0) return;
      const seg = ls[i];
      const a = tsec(seg.slice(0, arrow));
      const bPart = seg.slice(arrow + 3).replace(/X1:.*$/i, '').replace(/position:.*$/i, '');
      const e = tsec(bPart);
      if (a == null || e == null) return;
      const body = ls.slice(i + 1).join('\n').trim();
      if (!body) return;
      out.push({ s: a, e: e > a ? e : a + 0.5, t: body });
    });
    return out;
  };
  const buildSrt = (cues) => {
    const sorted = cues.slice().sort((a, b) => a.s - b.s);
    return sorted.map((c, i) => (i + 1) + '\n' + tsrt(c.s) + ' --> ' + tsrt(c.e) + '\n' + c.t).join('\n\n') + '\n';
  };
  const cmd = (arr) => arr.filter(Boolean).join(' \\\n  ');

  /* ================================================================== */
  /* AUDIO                                                              */
  /* ================================================================== */

  add({
    id: 'b18-qt-audio-convert',
    group: GA,
    cat: 'audio',
    name: 'Audio Format Converter Planner',
    desc: 'Pick a target codec and bitrate, see the exact sample-rate check, expected file size and the FFmpeg transcode line.',
    fields: [
      { k: 'src', l: 'Source file', t: 'text', v: 'take-01.wav' },
      { k: 'dst', l: 'Output file', t: 'text', v: 'take-01.mp3' },
      { k: 'codec', l: 'Target codec', opts: ['mp3', 'aac', 'opus', 'vorbis', 'flac', 'wav', 'alac'], t: 'select', v: 'mp3' },
      { k: 'br', l: 'Target bitrate (kbps, lossy only)', t: 'number', v: 192 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 44100 },
      { k: 'ch', l: 'Channels', t: 'select', opts: ['1', '2'], v: '2' },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 195 },
      { k: 'depth', l: 'Bit depth for lossless PCM (16/24)', t: 'number', v: 16 }
    ],
    run: (v) => {
      const c = ACODEC[txt(v.codec, 'mp3')] || ACODEC.mp3;
      const br = clamp(num(v.br, 192), 8, 512);
      const rate = clamp(num(v.rate, 44100), 8000, 192000);
      const ch = clamp(num(v.ch, 2), 1, 2);
      const dur = clamp(num(v.dur, 0), 0, 86400);
      const depth = num(v.depth, 16) >= 24 ? 24 : 16;
      const nearest = c.lossy ? c.rates.reduce((p, x) => (Math.abs(x - br) < Math.abs(p - br) ? x : p), c.rates[0]) : 0;
      const effBr = c.lossy ? nearest : (rate * depth * ch) / 1000;
      const payload = (effBr * 1000 * dur) / 8;
      const overhead = c.ext === 'wav' ? 44 : c.ext === 'flac' ? 0.02 : 0.01;
      const total = payload * (1 + overhead);
      const src = txt(v.src, 'input.wav');
      const dst = txt(v.dst, 'output.' + c.ext);
      const linesOut = [
        'Transcode plan: ' + src + '  ->  ' + dst,
        '',
        'Codec            : ' + (c.lossy ? c.enc + ' (lossy)' : c.enc + ' (lossless)'),
        'Bitrate          : ' + nf(effBr, 0) + ' kbps' + (c.lossy && nearest !== br ? '  (nearest supported to ' + nf(br, 0) + ')' : ''),
        'Sample rate      : ' + nf(rate, 0) + ' Hz' + (rate % 44100 === 0 || rate === 48000 ? '' : '  (unusual - many players resample)'),
        'Channels         : ' + nf(ch, 0) + (ch === 1 ? ' (mono, often 6 dB quieter than a stereo fold)' : ' (stereo)'),
        'Duration         : ' + hms(dur),
        'Payload          : ' + bytes(payload),
        'With container   : ' + bytes(total) + '  (' + nf(effBr * dur / 8000, 2) + ' MB at 1 MB = 1,000,000 B)',
        'Bandwidth needed : ' + nf(effBr, 0) + ' kbps sustained, ~' + nf(effBr * 1.25, 0) + ' kbps for headroom',
        '',
        'ffmpeg arguments:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          (c.lossy ? '-c:a ' + c.enc + ' -b:a ' + nearest + 'k' : '-c:a ' + c.enc + (c.ext === 'wav' ? ' -sample_fmt s' + depth : '')),
          '-ar ' + rate + ' -ac ' + ch,
          (c.ext === 'm4a' ? '-movflags +faststart' : ''),
          '"' + dst + '"'
        ]),
        '',
        c.lossy
          ? 'Tip: keep the first lossy encode from the highest-quality master you own; every extra lossy generation stacks codec noise.'
          : 'Tip: ' + (c.ext === 'wav' ? '16-bit PCM is the safest interchange format; 24-bit only helps if the source really carries that resolution.' : 'Lossless keeps the waveform intact, so archive once and derive all lossy copies from it.')
      ];
      return linesOut.join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-normalize',
    group: GA,
    cat: 'audio',
    name: 'Peak / Loudness Gain Solver',
    desc: 'Compare measured peak and integrated loudness with a target, catch true-peak overshoot, and get a volume or loudnorm command.',
    fields: [
      { k: 'mode', l: 'Normalise to', t: 'select', opts: ['Loudness (LUFS)', 'Peak (dBFS)'], v: 'Loudness (LUFS)' },
      { k: 'srcLufs', l: 'Measured integrated loudness (LUFS)', t: 'number', v: -18.6 },
      { k: 'srcPeak', l: 'Measured sample peak (dBFS)', t: 'number', v: -2.1 },
      { k: 'srcTp', l: 'Measured true peak (dBTP)', t: 'number', v: -1.4 },
      { k: 'target', l: 'Target value (LUFS or dBFS)', t: 'number', v: -14 },
      { k: 'ceiling', l: 'True peak ceiling (dBTP)', t: 'number', v: -1 },
      { k: 'lra', l: 'Measured loudness range (LU)', t: 'number', v: 6.8 },
      { k: 'dur', l: 'Length (s)', t: 'number', v: 185 },
      { k: 'src', l: 'Input file', t: 'text', v: 'master.wav' }
    ],
    run: (v) => {
      const lufs = num(v.srcLufs, -18);
      const pk = num(v.srcPeak, -3);
      const tp = num(v.srcTp, pk + 0.7);
      const target = num(v.target, -14);
      const ceil = Math.min(num(v.ceiling, -1), -0.1);
      const lra = Math.max(0, num(v.lra, 7));
      const dur = Math.max(0, num(v.dur, 0));
      const mode = txt(v.mode, 'Loudness (LUFS)');
      const rawGain = mode === 'Peak (dBFS)' ? target - pk : target - lufs;
      const peakAfter = pk + rawGain;
      const tpAfter = tp + rawGain;
      const cappedGain = Math.min(rawGain, ceil - tp);
      const capped = cappedGain < rawGain - 0.05;
      const finalPeak = pk + cappedGain;
      const finalTp = tp + cappedGain;
      const finalLufs = lufs + cappedGain;
      const crest = pk - lufs;
      const src = txt(v.src, 'input.wav');
      const out = [
        mode === 'Peak (dBFS)' ? 'Peak normalisation to ' + nf(target, 1) + ' dBFS' : 'Loudness normalisation to ' + nf(target, 1) + ' LUFS',
        '',
        'Measured integrated : ' + nf(lufs, 1) + ' LUFS',
        'Measured sample peak: ' + nf(pk, 1) + ' dBFS',
        'Measured true peak  : ' + nf(tp, 1) + ' dBTP',
        'Crest factor        : ' + nf(crest, 1) + ' dB  (peak minus integrated loudness)',
        'Loudness range      : ' + nf(lra, 1) + ' LU' + (lra > 12 ? '  (wide - quiet and loud passages will not agree)' : lra > 7 ? '  (typical for mixed music)' : '  (tight, easy to normalise)'),
        '',
        'Raw gain needed     : ' + (rawGain >= 0 ? '+' : '') + nf(rawGain, 2) + ' dB',
        'Peak after raw gain : ' + nf(peakAfter, 2) + ' dBFS' + (peakAfter > -0.1 ? '  -> clips, must be reduced' : ''),
        'True peak after gain: ' + nf(tpAfter, 2) + ' dBTP (ceiling ' + nf(ceil, 1) + ')',
        capped
          ? 'Ceiling-limited gain: ' + (cappedGain >= 0 ? '+' : '') + nf(cappedGain, 2) + ' dB -> ' + nf(finalLufs, 1) + ' LUFS, ' + nf(finalTp, 1) + ' dBTP'
          : 'No ceiling conflict: apply the full ' + (rawGain >= 0 ? '+' : '') + nf(rawGain, 2) + ' dB',
        '',
        'Result             : ' + nf(finalLufs, 1) + ' LUFS, sample peak ' + nf(finalPeak, 2) + ' dBFS, true peak ' + nf(finalTp, 2) + ' dBTP',
        'Programme energy   : ' + (dur > 0 ? nf((Math.pow(10, finalLufs / 10)) * dur, 2) + ' LU-seconds over ' + hms(dur) : 'no length given, so energy cannot be quoted'),
        '',
        'Simple gain (no limiting):',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-af "volume=' + nf(rawGain, 2) + 'dB" -c:a pcm_s24le "' + src.replace(/\.[^.]+$/, '') + '-norm.wav"']),
        '',
        'Two-pass EBU R128 loudnorm (recommended):',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-af loudnorm=I=' + nf(target, 1) + ':TP=' + nf(ceil, 1) + ':LRA=' + nf(clamp(lra, 1, 20), 1) + ':print_format=json', '-f null -']),
        cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-af "loudnorm=I=' + nf(target, 1) + ':TP=' + nf(ceil, 1) + ':LRA=' + nf(clamp(lra, 1, 20), 1),
          'measured_I=' + nf(lufs, 2) + ':measured_TP=' + nf(tp, 2) + ':measured_LRA=' + nf(lra, 2) + ':measured_thresh=-32:offset=0:linear=true"',
          '-c:a pcm_s24le "' + src.replace(/\.[^.]+$/, '') + '-loud.wav"'
        ]),
        '',
        'Streaming reference targets: Spotify/YouTube -14 LUFS, Apple Music -16 LUFS, podcast -16 LUFS mono, EBU R128 broadcast -23 LUFS, ATSC A/85 -24 LKFS.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-mix',
    group: GA,
    cat: 'audio',
    name: 'Multi-Track Mix Headroom Calculator',
    desc: 'Sum track levels, predict the worst-case peak of a summed mix and get the trim plus limiter settings that keep it clean.',
    fields: [
      { k: 'levels', l: 'Track peak levels (dBFS, one per line)', t: 'textarea', v: '-6\n-9\n-12\n-15', rows: 5 },
      { k: 'target', l: 'Wanted master peak (dBFS)', t: 'number', v: -1 },
      { k: 'normalize', l: 'Mixer mode', t: 'select', opts: ['Keep absolute levels', 'Auto-normalise (amix default)'], v: 'Keep absolute levels' },
      { k: 'dither', l: 'Export bit depth', t: 'select', opts: ['16', '24'], v: '24' }
    ],
    run: (v) => {
      const lv = nums(v.levels).slice(0, 8);
      const list = lv.length ? lv : [-6, -9, -12, -15];
      const n = list.length;
      const lin = list.map((x) => dbToLin(x));
      const coherent = lin.reduce((s, x) => s + x, 0);
      const incoherent = Math.sqrt(lin.reduce((s, x) => s + x * x, 0));
      const peakDb = linToDb(coherent);
      const rmsDb = linToDb(incoherent);
      const target = num(v.target, -1);
      const trim = target - peakDb;
      const perTrack = -10 * Math.log10(n);
      const autoNorm = txt(v.normalize, '').indexOf('Auto') === 0;
      const depth = num(v.dither, 24) >= 24 ? 24 : 16;
      const snr = 6.02 * depth + 1.76;
      const rowsOut = list.map((x, i) => padR('  T' + (i + 1), 6) + padL(nf(x, 1), 7) + ' dBFS' + padL(nf(lin[i], 3), 9) + ' linear' + padL(nf(x + trim, 1), 9) + ' dB trimmed');
      return [
        'Track count: ' + n,
        '',
        'Level table',
        '  track    input   linear     output (after trim)',
        rowsOut.join('\n'),
        '',
        'Worst case (all tracks peak together): ' + nf(peakDb, 2) + ' dBFS',
        'Statistical sum (incoherent sources) : ' + nf(rmsDb, 2) + ' dBFS',
        'Crest between the two cases           : ' + nf(peakDb - rmsDb, 2) + ' dB',
        '',
        'Trim for ' + nf(target, 1) + ' dBFS master : ' + nf(trim, 2) + ' dB per track (or on the bus)',
        'Equal-track rule of thumb               : ' + nf(perTrack, 2) + ' dB each (1/sqrt(n) power sum)',
        autoNorm ? 'amix normalisation would divide by ' + n + ' (' + nf(-20 * Math.log10(n), 2) + ' dB), which is ' + nf(Math.abs(-20 * Math.log10(n) - perTrack), 2) + ' dB too quiet for uncorrelated material.' : 'Manual trims keep the balance you already set.',
        '',
        'Summing bus at ' + depth + '-bit: theoretical SNR ' + nf(snr, 1) + ' dB, noise floor about ' + nf(-snr, 1) + ' dBFS.',
        '',
        'FFmpeg mix with explicit trims and a safety limiter:',
        cmd([
          'ffmpeg -hide_banner -y ' + list.map((x, i) => '-i track' + (i + 1) + '.wav').join(' '),
          '-filter_complex "' + list.map((x, i) => '[' + i + ':a]volume=' + nf(x + trim, 2) + 'dB[a' + i + ']').join(';') + ';' + list.map((x, i) => '[a' + i + ']').join('') + 'amix=inputs=' + n + ':normalize=0:dropout_transition=0[m]' + ';[m]alimiter=limit=' + nf(dbToLin(target), 3) + ':level=false[out]"',
          '-map "[out]" -c:a pcm_s' + depth + 'le mix.wav'
        ]),
        '',
        'Leave at least ' + nf(Math.max(1, 3 - (peakDb - rmsDb)), 1) + ' dB between the loudest transient and 0 dBFS; a limiter is a safety net, not a mixing tool.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-pitch',
    group: GA,
    cat: 'audio',
    name: 'Pitch Shift & Tempo Planner',
    desc: 'Convert semitones to a frequency ratio, keep duration with a tempo correction, and build a rubberband or asetrate chain.',
    fields: [
      { k: 'semi', l: 'Shift (semitones, -24 to +24)', t: 'number', v: -3 },
      { k: 'freq', l: 'Reference frequency (Hz)', t: 'number', v: 440 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'dur', l: 'Original duration (s)', t: 'number', v: 180 },
      { k: 'method', l: 'Method', t: 'select', opts: ['rubberband (clean, keeps duration)', 'asetrate + atempo (fast, formant shift)', 'aresample only (varispeed)'], v: 'rubberband (clean, keeps duration)' },
      { k: 'src', l: 'Input file', t: 'text', v: 'vocal.wav' }
    ],
    run: (v) => {
      const semi = clamp(num(v.semi, 0), -48, 48);
      const f = Math.max(1, num(v.freq, 440));
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const dur = Math.max(0, num(v.dur, 0));
      const ratio = Math.pow(2, semi / 12);
      const newF = f * ratio;
      const cents = semi * 100;
      const method = txt(v.method, 'rubberband');
      const speedRatio = Math.pow(2, -semi / 12);
      const durNoComp = dur * speedRatio;
      const tempoCorr = Math.pow(2, semi / 12);
      const src = txt(v.src, 'input.wav');
      const cmds = [];
      if (method.indexOf('rubberband') === 0) {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-af "rubberband=pitch=' + nf(ratio, 5) + ':formant=preserved:tempo=1.0:pitchq=quality"',
          '-ar ' + rate + ' -c:a pcm_s24le pitched.wav'
        ]));
      } else if (method.indexOf('asetrate') === 0) {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-af "asetrate=' + nf(rate * ratio, 0) + ',aresample=' + rate + ',atempo=' + nf(clamp(tempoCorr, 0.5, 2), 4) + '"',
          '-c:a pcm_s24le pitched.wav'
        ]));
        cmds.push('For shifts beyond +-12 semitones chain atempo twice: atempo=' + nf(clamp(Math.sqrt(tempoCorr), 0.5, 2), 4) + ',atempo=' + nf(clamp(Math.sqrt(tempoCorr), 0.5, 2), 4) + '.');
      } else {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-af "asetrate=' + nf(rate * ratio, 0) + ',aresample=' + rate + '"',
          '-c:a pcm_s24le varispeed.wav'
        ]));
      }
      return [
        'Shift            : ' + (semi >= 0 ? '+' : '') + nf(semi, 2) + ' semitones = ' + (semi >= 0 ? '+' : '') + nf(cents, 0) + ' cents',
        'Frequency ratio  : ' + nf(ratio, 6) + ' x',
        'Reference        : ' + nf(f, 2) + ' Hz  ->  ' + nf(newF, 2) + ' Hz',
        'Octave equivalent: ' + nf(semi / 12, 3) + ' octaves',
        '',
        method.indexOf('varispeed') === 0
          ? 'Varispeed keeps the ratio between pitch and speed: ' + nf(dur, 2) + ' s becomes ' + nf(durNoComp, 2) + ' s (' + nf(speedRatio, 4) + 'x).'
          : 'Duration preserved. A naive resample would have run ' + nf(durNoComp, 2) + ' s and needed tempo ' + nf(tempoCorr, 4) + 'x to fit.',
        '',
        'Note relation    : ' + noteName(Math.round(69 + 12 * Math.log2(newF / 440))) + ' at ' + nf(newF, 1) + ' Hz',
        'Formant drift    : ' + (Math.abs(semi) > 4 ? 'audible - prefer formant-preserving tools for voices over 4 semitones' : 'small enough to stay natural for most voices'),
        '',
        'Command:',
        cmds.join('\n'),
        '',
        'Check: +' + nf(semi === 0 ? 12 : Math.abs(semi), 0) + ' semitones multiplies frequency by ' + nf(Math.pow(2, Math.abs(semi === 0 ? 12 : semi) / 12), 4) + ', a change of ' + nf(1200 * Math.log2(Math.pow(2, Math.abs(semi === 0 ? 12 : semi) / 12)), 0) + ' cents.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-silence',
    group: GA,
    cat: 'audio',
    name: 'Silence Detect & Trim Estimator',
    desc: 'Set a noise floor and minimum gap, estimate how much runtime silence removal saves, and emit silencedetect or silenceremove filters.',
    fields: [
      { k: 'noise', l: 'Noise floor (dB, e.g. -35)', t: 'number', v: -35 },
      { k: 'gap', l: 'Minimum silence (s)', t: 'number', v: 0.6 },
      { k: 'dur', l: 'Total duration (s)', t: 'number', v: 1800 },
      { k: 'ratio', l: 'Estimated silent share (%)', t: 'number', v: 18 },
      { k: 'keep', l: 'Padding kept per cut (s)', t: 'number', v: 0.25 },
      { k: 'gaps', l: 'Number of gaps', t: 'number', v: 60 },
      { k: 'src', l: 'Input file', t: 'text', v: 'interview.wav' }
    ],
    run: (v) => {
      const noise = clamp(num(v.noise, -35), -90, -5);
      const gap = clamp(num(v.gap, 0.6), 0.05, 30);
      const dur = Math.max(0, num(v.dur, 0));
      const share = clamp(num(v.ratio, 18), 0, 95);
      const keep = Math.max(0, num(v.keep, 0.25));
      const gaps = Math.max(1, Math.round(num(v.gaps, 60)));
      const silentTotal = dur * share / 100;
      const avgGap = silentTotal / gaps;
      const perGapCut = Math.max(0, avgGap - keep * 2);
      const removed = Math.min(silentTotal, perGapCut * gaps);
      const newDur = dur - removed;
      const src = txt(v.src, 'input.wav');
      const gain = Math.pow(10, noise / 20);
      return [
        'Detection settings: threshold ' + nf(noise, 0) + ' dB (' + nf(gain, 5) + ' linear), minimum ' + nf(gap, 2) + ' s',
        '',
        'Gaps found (est.)      : ' + gaps,
        'Average gap length     : ' + nf(avgGap, 2) + ' s',
        'Silent runtime (est.)  : ' + hms(silentTotal),
        'Padding kept per cut   : ' + nf(keep, 2) + ' s (' + nf(keep * 2, 2) + ' s per gap)',
        'Removed                : ' + hms(removed) + '  (' + pct(safeDiv(removed, dur) * 100, 1) + ' of runtime)',
        'New duration           : ' + hms(newDur) + '  (from ' + hms(dur) + ')',
        'Data saved at 128 kbps : ' + bytes(128000 * removed / 8),
        '',
        'Detect only:',
        cmd(['ffmpeg -hide_banner -i "' + src + '"', '-af "silencedetect=noise=' + nf(noise, 0) + 'dB:d=' + nf(gap, 2) + '" -f null -']),
        '',
        'Remove (keep ' + nf(keep, 2) + ' s tails, gentle 30 ms fades to avoid clicks):',
        cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-af "silenceremove=start_periods=1:start_duration=0:start_threshold=' + nf(gain, 5) + ':stop_periods=-1:stop_duration=' + nf(keep, 2) + ':stop_threshold=' + nf(gain, 5) + ':detection=peak"',
          '-c:a pcm_s24le trimmed.wav'
        ]),
        '',
        'Threshold guide: -20 dB catches room tone in quiet studios, -35 dB suits untreated rooms, -50 dB only removes digital silence. Detection below the room tone will never fire.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-equalizer',
    group: GA,
    cat: 'audio',
    name: 'Parametric EQ Coefficient Designer',
    desc: 'Turn a frequency, gain and Q into biquad coefficients, show the response, and print the matching FFmpeg equalizer filter.',
    fields: [
      { k: 'f', l: 'Centre frequency (Hz)', t: 'number', v: 1000 },
      { k: 'g', l: 'Gain (dB, -20 to +20)', t: 'number', v: 4.5 },
      { k: 'q', l: 'Q (0.1 to 10)', t: 'number', v: 1.41 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'type', l: 'Filter shape', t: 'select', opts: ['peaking', 'low shelf', 'high shelf', 'high pass', 'low pass', 'band pass'], v: 'peaking' }
    ],
    run: (v) => {
      const fs = clamp(num(v.rate, 48000), 8000, 192000);
      const f0 = clamp(num(v.f, 1000), 10, fs * 0.49);
      const G = clamp(num(v.g, 0), -24, 24);
      const Q = clamp(num(v.q, 1.41), 0.05, 20);
      const shape = txt(v.type, 'peaking');
      const A = Math.pow(10, G / 40);
      const w0 = 2 * Math.PI * f0 / fs;
      const cw = Math.cos(w0);
      const sw = Math.sin(w0);
      const alpha = sw / (2 * Q);
      let b = [1, 0, 0];
      let a = [1, 0, 0];
      if (shape === 'peaking') {
        b = [1 + alpha * A, -2 * cw, 1 - alpha * A];
        a = [1 + alpha / A, -2 * cw, 1 - alpha / A];
      } else if (shape === 'low shelf' || shape === 'high shelf') {
        const alphaS = sw / (2 * Q);
        const k = 2 * Math.sqrt(A) * alphaS;
        if (shape === 'low shelf') {
          b = [A * ((A + 1) - (A - 1) * cw + k), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - k)];
          a = [(A + 1) + (A - 1) * cw + k, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - k];
        } else {
          b = [A * ((A + 1) + (A - 1) * cw + k), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - k)];
          a = [(A + 1) - (A - 1) * cw + k, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - k];
        }
      } else if (shape === 'high pass') {
        b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2];
        a = [1 + alpha, -2 * cw, 1 - alpha];
      } else if (shape === 'low pass') {
        b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2];
        a = [1 + alpha, -2 * cw, 1 - alpha];
      } else {
        b = [alpha, 0, -alpha];
        a = [1 + alpha, -2 * cw, 1 - alpha];
      }
      const a0 = a[0] === 0 ? 1 : a[0];
      const bn = b.map((x) => x / a0);
      const an = a.map((x) => x / a0);
      const magAt = (hz) => {
        const w = 2 * Math.PI * clamp(hz, 1, fs * 0.499) / fs;
        const re = bn[0] + bn[1] * Math.cos(w) + bn[2] * Math.cos(2 * w);
        const im = -(bn[1] * Math.sin(w) + bn[2] * Math.sin(2 * w));
        const dre = an[0] + an[1] * Math.cos(w) + an[2] * Math.cos(2 * w);
        const dim = -(an[1] * Math.sin(w) + an[2] * Math.sin(2 * w));
        const d = Math.hypot(dre, dim);
        return d > 1e-12 ? Math.hypot(re, im) / d : 1;
      };
      const bwOct = Q > 0.1 ? Math.log2((1 + 1 / (2 * Q * Q)) + Math.sqrt(Math.pow(1 + 1 / (2 * Q * Q), 2) - 1)) : 0;
      const hz = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].filter((x) => x < fs / 2);
      const curve = hz.map((x) => center(String(x), 6) + padL(nf(20 * Math.log10(magAt(x)), 2), 8) + ' dB');
      const tVal = shape === 'peaking' ? 'q' : shape === 'high shelf' || shape === 'low shelf' ? 'q' : 'q';
      const gArg = shape === 'high pass' || shape === 'low pass' || shape === 'band pass' ? '' : ':g=' + nf(G, 2);
      const ffType = { peaking: 'equalizer', 'low shelf': 'bass', 'high shelf': 'treble', 'high pass': 'highpass', 'low pass': 'lowpass', 'band pass': 'bandpass' }[shape] || 'equalizer';
      return [
        shape.toUpperCase() + ' biquad at ' + nf(f0, 1) + ' Hz, gain ' + nf(G, 2) + ' dB, Q ' + nf(Q, 2) + ', fs ' + nf(fs, 0) + ' Hz',
        '',
        'Angular frequency w0 : ' + nf(w0, 5) + ' rad/sample',
        'alpha = sin(w0)/2Q   : ' + nf(alpha, 6),
        'A = 10^(G/40)        : ' + nf(A, 5),
        'Bandwidth            : ' + nf(bwOct, 3) + ' octaves  (Q / bandwidth are two views of the same skirt)',
        '',
        'Normalised coefficients (a0 = 1):',
        '  b0 = ' + padL(nf(bn[0], 6), 11) + '   a0 = ' + nf(an[0], 6),
        '  b1 = ' + padL(nf(bn[1], 6), 11) + '   a1 = ' + nf(an[1], 6),
        '  b2 = ' + padL(nf(bn[2], 6), 11) + '   a2 = ' + nf(an[2], 6),
        '',
        'Response preview (dB):',
        '  Hz      gain',
        curve.map((x) => '  ' + x).join('\n'),
        '',
        'FFmpeg filter:',
        '  ' + ffType + '=f=' + nf(f0, 1) + ':t=' + tVal + ':w=' + nf(Q, 3) + gArg,
        cmd(['ffmpeg -hide_banner -y -i input.wav', '-af "' + ffType + '=f=' + nf(f0, 1) + ':t=' + tVal + ':w=' + nf(Q, 3) + gArg + '" -c:a pcm_s24le eq.wav']),
        '',
        'Q guide: 0.5-0.7 broad tone shaping, 1.0-1.4 musical bell, 3-6 surgical notch, above 8 for hum or resonances only.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-record',
    group: GA,
    cat: 'audio',
    name: 'Recording Size & Input Planner',
    desc: 'Size a recording session before you hit record: per-minute cost for WAV, FLAC and compressed formats plus capture commands.',
    fields: [
      { k: 'dur', l: 'Session length (minutes)', t: 'number', v: 45 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'depth', l: 'Bit depth', t: 'select', opts: ['16', '24', '32'], v: '24' },
      { k: 'ch', l: 'Channels', t: 'select', opts: ['1', '2', '4'], v: '2' },
      { k: 'os', l: 'Capture platform', t: 'select', opts: ['Linux (ALSA)', 'Windows (dshow)', 'macOS (avfoundation)'], v: 'Linux (ALSA)' },
      { k: 'dev', l: 'Device name', t: 'text', v: 'hw:1,0' }
    ],
    run: (v) => {
      const mins = clamp(num(v.dur, 45), 0, 100000);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const depth = [16, 24, 32].indexOf(num(v.depth, 24)) >= 0 ? num(v.depth, 24) : 24;
      const ch = clamp(num(v.ch, 2), 1, 8);
      const bytesPerSec = (rate * (depth / 8) * ch);
      const wav = bytesPerSec * mins * 60;
      const perMin = bytesPerSec * 60;
      const flac = wav * 0.55;
      const mp3 = (192000 / 8) * mins * 60;
      const os = txt(v.os, 'Linux');
      const dev = txt(v.dev, 'hw:1,0');
      const fmtArg = os.indexOf('Windows') === 0 ? '-f dshow -i audio="' + dev + '"' : os.indexOf('macOS') === 0 ? '-f avfoundation -i ":' + dev + '"' : '-f alsa -i ' + dev;
      const play = os.indexOf('Windows') === 0 ? '-f dshow -i audio="' + dev + '"' : os.indexOf('macOS') === 0 ? '-f avfoundation -i ":' + dev + '"' : '-f alsa -i ' + dev;
      const sampleFmt = depth === 16 ? 's16' : depth === 24 ? 's32' : 's32';
      return [
        'Session: ' + nf(mins, 1) + ' min, ' + nf(rate, 0) + ' Hz, ' + depth + '-bit, ' + nf(ch, 0) + ' channel(s)',
        '',
        'Bitrate (PCM)      : ' + nf(bytesPerSec * 8 / 1000, 0) + ' kbps',
        'Per minute         : ' + bytes(perMin),
        'Per hour           : ' + bytes(perMin * 60),
        'Whole session WAV  : ' + bytes(wav),
        'Same as FLAC (55%) : ' + bytes(flac),
        'Same as MP3 192    : ' + bytes(mp3),
        'Disk for 2 copies  : ' + bytes(wav * 2) + '  (work file + backup)',
        '',
        'Headroom check     : 64 GB card holds ' + nf(64 * 1073741824 / perMin, 0) + ' min of this format',
        'Nyquist limit      : ' + nf(rate / 2, 0) + ' Hz - keep the useful band below that',
        '',
        'Capture command (WAV, ' + depth + '-bit):',
        cmd(['ffmpeg -hide_banner -y ' + fmtArg, '-c:a pcm_s' + depth + 'le -ar ' + rate + ' -ac ' + ch + ' session.wav']),
        '',
        'Same capture, FLAC archive copy:',
        cmd(['ffmpeg -hide_banner -y ' + fmtArg, '-c:a flac -ar ' + rate + ' -ac ' + ch + ' session.flac']),
        '',
        'Live meter while recording (spot clipping before it reaches the file):',
        cmd(['ffmpeg -hide_banner ' + play, '-af "astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.Peak_level" -t ' + nf(mins * 60, 0) + ' -f null -']),
        '',
        'Set input gain so peaks sit near -12 dBFS. ' + (depth === 16 ? '16-bit leaves 96 dB of range - aim for -6 dBFS peaks.' : '24-bit leaves 144 dB, so -18 dBFS peaks are still very clean.')
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-bpm',
    group: GA,
    cat: 'audio',
    name: 'BPM, Beat Grid & Delay Times',
    desc: 'BPM to note values, bar length, delay and pre-delay in milliseconds and samples, plus tap-tempo averaging.',
    fields: [
      { k: 'bpm', l: 'Tempo (BPM)', t: 'number', v: 124 },
      { k: 'beats', l: 'Beats per bar', t: 'select', opts: ['4', '3', '6', '7'], v: '4' },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'tap', l: 'Tap intervals (ms, comma separated)', t: 'text', v: '483, 486, 481, 484' },
      { k: 'target', l: 'Target BPM for a stretch', t: 'number', v: 128 }
    ],
    run: (v) => {
      const bpm = clamp(num(v.bpm, 120), 20, 400);
      const beats = clamp(num(v.beats, 4), 1, 16);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const beatMs = 60000 / bpm;
      const barMs = beatMs * beats;
      const vals = [
        ['whole note (4 beats)', 4 * beatMs],
        ['half note (2 beats)', 2 * beatMs],
        ['quarter note (1 beat)', beatMs],
        ['dotted quarter', beatMs * 1.5],
        ['eighth note', beatMs / 2],
        ['dotted eighth', beatMs * 0.75],
        ['triplet eighth', beatMs / 3],
        ['sixteenth note', beatMs / 4],
        ['thirty-second', beatMs / 8]
      ];
      const table = vals.map((r) => '  ' + padR(r[0], 24) + padL(nf(r[1], 2), 10) + ' ms' + padL(nf(r[1] * rate / 1000, 0), 10) + ' samples');
      const tap = nums(v.tap);
      let tapOut = 'Tap tempo: no intervals supplied.';
      if (tap.length >= 2) {
        const avg = tap.reduce((s, x) => s + x, 0) / tap.length;
        const sorted = tap.slice().sort((a, b) => a - b);
        const spread = sorted[sorted.length - 1] - sorted[0];
        const tapBpm = safeDiv(60000, avg, 0);
        tapOut = 'Tap tempo: ' + tap.length + ' intervals, average ' + nf(avg, 1) + ' ms -> ' + nf(tapBpm, 2) + ' BPM (spread ' + nf(spread, 1) + ' ms, stability ' + (spread < 15 ? 'good' : spread < 40 ? 'loose' : 'unsteady') + ')';
      }
      const target = clamp(num(v.target, bpm), 20, 400);
      const rateFactor = target / bpm;
      return [
        'Tempo ' + nf(bpm, 2) + ' BPM in ' + nf(beats, 0) + '/4',
        '',
        'Beat length  : ' + nf(beatMs, 3) + ' ms  (' + nf(beatMs * rate / 1000, 0) + ' samples)',
        'Bar length   : ' + nf(barMs, 3) + ' ms  (' + nf(barMs * rate / 1000, 0) + ' samples)',
        'Bars/minute  : ' + nf(safeDiv(60000, barMs), 3),
        'Bars in 3 min: ' + nf(180000 / barMs, 1),
        '',
        'Note values:',
        table.join('\n'),
        '',
        tapOut,
        '',
        'Stretch to ' + nf(target, 2) + ' BPM: playback ratio ' + nf(rateFactor, 4) + 'x (' + nf(1200 * Math.log2(rateFactor), 1) + ' cents). ',
        cmd(['ffmpeg -hide_banner -y -i loop.wav', '-af "atempo=' + nf(clamp(rateFactor, 0.5, 2), 4) + '" -c:a pcm_s24le loop-' + nf(target, 0) + 'bpm.wav']),
        '',
        'Delay maths: a quarter-note echo is ' + nf(beatMs, 1) + ' ms, a dotted eighth is the classic ' + nf(beatMs * 0.75, 1) + ' ms, and a ping-pong tap wants ' + nf(beatMs * 0.75, 1) + ' ms per side. Half-time feel = ' + nf(bpm / 2, 2) + ' BPM, double-time = ' + nf(bpm * 2, 2) + ' BPM.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-vocal-remover',
    group: GA,
    cat: 'audio',
    name: 'Centre-Vocal Canceller',
    desc: 'Build a mid/side or phase-inversion karaoke pass, see what it does to the centre image, and get the exact pan filter.',
    fields: [
      { k: 'mode', l: 'Method', t: 'select', opts: ['Phase inversion (L-R)', 'Mid/side extract', 'Mono centre subtract + bass keep'], v: 'Phase inversion (L-R)' },
      { k: 'low', l: 'Bass protection (Hz)', t: 'number', v: 120 },
      { k: 'trim', l: 'Output trim (dB)', t: 'number', v: -3 },
      { k: 'dur', l: 'Song length (s)', t: 'number', v: 210 },
      { k: 'src', l: 'Input file', t: 'text', v: 'song.flac' }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'Phase inversion');
      const low = clamp(num(v.low, 120), 0, 800);
      const trim = clamp(num(v.trim, -3), -24, 12);
      const dur = Math.max(0, num(v.dur, 0));
      const src = txt(v.src, 'song.wav');
      const commonDb = nf(-6.02, 2);
      const sideDb = nf(3.01, 2);
      const out = [
        'Method: ' + mode,
        '',
        'What the maths does',
        '  L and R both carry centre content c with identical sign; sides s and -s differ.',
        '  L = c + s,  R = c - s.',
        '  L - R = 2s, so the centre vocal cancels completely in theory (' + commonDb + ' dB where L and R match).',
        '  Uncorrelated content survives at +' + sideDb + ' dB because two copies add in power, not amplitude.',
        '',
        'Reality check: any vocal reverb, stereo doubling, or panning offset leaves residue. Expect 6-12 dB of vocal reduction, not silence.',
        'Mono fold-down of the result is near-zero (the two channels are polarity inverted), so keep the karaoke file stereo.',
        '',
        'Output level  : ' + nf(trim, 2) + ' dB trim after cancellation',
        'Bass keep     : below ' + nf(low, 0) + ' Hz the original centre is re-added, because kick and bass usually sit dead centre',
        'Length        : ' + hms(dur) + ', size at 256 kbps ' + bytes(256000 * dur / 8),
        '',
        'Command:',
        mode.indexOf('Phase') === 0
          ? cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-af "pan=stereo|c0=c0-c1|c1=c1-c0,highpass=f=' + nf(low, 0) + ',volume=' + nf(trim, 2) + 'dB" -c:a pcm_s24le karaoke.wav'])
          : mode.indexOf('Mid') === 0
            ? cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-af "pan=stereo|c0=0.5*c0-0.5*c1|c1=0.5*c1-0.5*c0,volume=' + nf(trim + 3, 2) + 'dB" -c:a pcm_s24le side.wav'])
            : cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-filter_complex "[0:a]pan=stereo|c0=c0-c1|c1=c1-c0[s];[0:a]lowpass=f=' + nf(low, 0) + '[b];[s][b]amix=inputs=2:normalize=0,volume=' + nf(trim, 2) + 'dB[out]"', '-map "[out]" -c:a pcm_s24le karaoke.wav']),
        '',
        'Sweeter version: narrow the cut with a band-limited side extract, for example',
        '  pan=stereo|c0=c0-c1|c1=c1-c0,highpass=f=' + nf(low, 0) + ',lowpass=f=12000,stereotools=mlev=0.9',
        'and accept that a true stem separation model will always beat phase tricks on dense mixes.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-ringtone',
    group: GA,
    cat: 'audio',
    name: 'Ringtone Cutter',
    desc: 'Clip a hook into a legal ringtone or notification: length limits, fades, loudness and the exact trim command.',
    fields: [
      { k: 'start', l: 'Hook start in the song (s)', t: 'number', v: 62.5 },
      { k: 'len', l: 'Ringtone length (s)', t: 'number', v: 30 },
      { k: 'target', l: 'Platform', t: 'select', opts: ['iPhone ringtone (m4r, 40 s)', 'Android ringtone (ogg, 40 s)', 'Notification (2 s)', 'Alarm (30 s)'], v: 'iPhone ringtone (m4r, 40 s)' },
      { k: 'fadeIn', l: 'Fade in (s)', t: 'number', v: 0.4 },
      { k: 'fadeOut', l: 'Fade out (s)', t: 'number', v: 1.2 },
      { k: 'gain', l: 'Peak target (dBFS)', t: 'number', v: -1.5 },
      { k: 'src', l: 'Input file', t: 'text', v: 'song.mp3' }
    ],
    run: (v) => {
      const targetName = txt(v.target, 'iPhone');
      const limit = targetName.indexOf('iPhone') === 0 ? 40 : targetName.indexOf('Notification') === 0 ? 2 : 40;
      const start = Math.max(0, num(v.start, 0));
      const lenRaw = clamp(num(v.len, 30), 0.5, 300);
      const len = Math.min(lenRaw, limit);
      const fi = clamp(num(v.fadeIn, 0.4), 0, len / 2);
      const fo = clamp(num(v.fadeOut, 1.2), 0, len / 2);
      const gain = clamp(num(v.gain, -1.5), -30, 0);
      const ext = targetName.indexOf('iPhone') === 0 ? 'm4r' : targetName.indexOf('Android') === 0 ? 'ogg' : 'm4a';
      const codec = targetName.indexOf('Android') === 0 ? 'libvorbis' : 'aac';
      const br = targetName.indexOf('Android') === 0 ? 160 : 192;
      const src = txt(v.src, 'song.mp3');
      const fadeOutStart = Math.max(0, len - fo);
      const size = br * 1000 * len / 8;
      return [
        'Ringtone plan: ' + targetName,
        '',
        'Source window   : ' + hms(start) + ' to ' + hms(start + len) + '  (length ' + nf(len, 2) + ' s)',
        'Platform limit  : ' + nf(limit, 0) + ' s' + (lenRaw > limit ? '  - your length was cut to fit' : '  - within limit'),
        'Fades           : ' + nf(fi, 2) + ' s in, ' + nf(fo, 2) + ' s out starting at ' + nf(fadeOutStart, 2) + ' s',
        'Loudness        : peak at ' + nf(gain, 1) + ' dBFS, roughly ' + nf(gain - 9, 1) + ' LUFS for this kind of material',
        'Encoding        : ' + codec + ' ' + br + ' kbps, ' + (ext === 'm4r' ? 'M4R is AAC in an MP4 container' : ext === 'ogg' ? 'Ogg Vorbis for Android' : 'M4A'),
        'File size       : ' + bytes(size) + ' (fits any phone; limits are on duration, not size)',
        '',
        cmd([
          'ffmpeg -hide_banner -y -ss ' + nf(start, 3) + ' -t ' + nf(len, 3) + ' -i "' + src + '"',
          '-af "afade=t=in:st=0:d=' + nf(fi, 2) + ',afade=t=out:st=' + nf(fadeOutStart, 2) + ':d=' + nf(fo, 2) + ',volume=' + nf(gain, 2) + 'dB"',
          '-c:a ' + codec + ' -b:a ' + br + 'k -ar 44100 -ac 2' + (ext === 'm4r' ? ' -f ipod' : ''),
          '"ringtone.' + ext + '"'
        ]),
        '',
        'Seek before -i for speed; the audio is decoded only from ' + nf(start, 2) + ' s, so a two-hour file is just as fast as a short one.',
        'iPhone: rename to .m4r and drag into the Tones section of Finder - anything longer than 40 s is rejected silently.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-spectrogram',
    group: GA,
    cat: 'audio',
    name: 'Spectrogram Resolution Designer',
    desc: 'Balance time against frequency resolution: FFT size, bin width, hop, column count and a showspectrumpic command.',
    fields: [
      { k: 'fft', l: 'FFT / window size (samples)', t: 'select', opts: ['256', '512', '1024', '2048', '4096', '8192'], v: '2048' },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'overlap', l: 'Overlap between frames (%)', t: 'number', v: 75 },
      { k: 'dur', l: 'Audio length (s)', t: 'number', v: 12 },
      { k: 'height', l: 'Image height (px)', t: 'number', v: 720 },
      { k: 'dyn', l: 'Dynamic range shown (dB)', t: 'number', v: 90 },
      { k: 'src', l: 'Input file', t: 'text', v: 'mix.wav' }
    ],
    run: (v) => {
      const N = clamp(num(v.fft, 2048), 64, 65536);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const ov = clamp(num(v.overlap, 75), 0, 95);
      const dur = Math.max(0, num(v.dur, 0));
      const height = clamp(num(v.height, 720), 120, 4320);
      const dyn = clamp(num(v.dyn, 90), 30, 200);
      const hop = Math.max(1, Math.round(N * (1 - ov / 100)));
      const binHz = rate / N;
      const timeStep = hop / rate;
      const cols = Math.ceil(dur / timeStep);
      const hann = 1.5 * binHz;
      const src = txt(v.src, 'mix.wav');
      return [
        'FFT ' + nf(N, 0) + ' at ' + nf(rate, 0) + ' Hz with ' + nf(ov, 0) + '% overlap',
        '',
        'Frequency resolution : ' + nf(binHz, 4) + ' Hz per bin',
        'Hann effective width : ' + nf(hann, 4) + ' Hz (window main lobe, 1.5 bins)',
        'Highest usable bin   : ' + nf(rate / 2, 0) + ' Hz (Nyquist)',
        'Time step            : ' + nf(timeStep * 1000, 3) + ' ms per column (' + nf(hop, 0) + ' sample hop)',
        'Columns for ' + nf(dur, 2) + ' s : ' + nf(cols, 0),
        'Pixels per Hz        : ' + nf(height / (rate / 2), 4) + '  (vertical scale is log in the FFmpeg filter, so low bins get more room)',
        '',
        'Trade-off rule: time resolution is roughly N/rate' + ' s (' + nf(N / rate * 1000, 2) + ' ms here) and frequency resolution is rate/N (' + nf(binHz, 2) + ' Hz). Doubling N halves the frequency error and doubles the temporal smear.',
        'To resolve a ' + nf(binHz * 4, 0) + ' Hz pitch difference you need at least 4 bins of separation; below that, peaks merge.',
        '',
        'Image:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-lavfi "showspectrumpic=s=1280x' + nf(height, 0) + ':mode=combined:scale=log:legend=1:color=intensity:drange=' + nf(dyn, 0) + ':win_size=' + nf(N, 0) + '"',
          '-frames:v 1 spectrogram.png'
        ]),
        '',
        'Scrolling video version (good for reels):',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-lavfi "showspectrum=s=1280x720:mode=combined:slide=scroll:scale=log:color=intensity" -c:v libx264 -crf 18 -pix_fmt yuv420p spectrogram.mp4']),
        '',
        'Reading it: horizontal lines = steady tones or mains hum, vertical stripes = clicks and transients, a diffuse wash = noise, evenly spaced harmonics = a pitched instrument or distortion.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-8d',
    group: GA,
    cat: 'audio',
    name: '8D Orbit Auto-Pan Designer',
    desc: 'Compute equal-power rotation gains around the head, pick an orbit period and generate the apulsator or pan expression.',
    fields: [
      { k: 'period', l: 'Full rotation (s)', t: 'number', v: 8 },
      { k: 'amount', l: 'Pan depth (%)', t: 'number', v: 90 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'dur', l: 'Track length (s)', t: 'number', v: 180 },
      { k: 'stops', l: 'Table rows', t: 'number', v: 8 },
      { k: 'src', l: 'Input file', t: 'text', v: 'song.wav' }
    ],
    run: (v) => {
      const T = clamp(num(v.period, 8), 0.5, 120);
      const amount = clamp(num(v.amount, 90), 0, 100) / 100;
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const dur = Math.max(0, num(v.dur, 0));
      const n = clamp(Math.round(num(v.stops, 8)), 4, 16);
      const hz = 1 / T;
      const rowsOut = [];
      for (let i = 0; i < n; i += 1) {
        const t = (i / n) * T;
        const ang = 2 * Math.PI * (i / n);
        const gl = Math.cos(ang) * 0.5 + 0.5;
        const gr = Math.sin(ang) * 0.5 + 0.5;
        const gainL = 1 - amount + amount * Math.sqrt(gl);
        const gainR = 1 - amount + amount * Math.sqrt(gr);
        const pos = Math.round((gainR - gainL) * 100);
        const side = pos === 0 ? 'centre' : pos < 0 ? nf(Math.abs(pos), 0) + '% left' : nf(pos, 0) + '% right';
        rowsOut.push('  t=' + padL(nf(t, 2), 6) + ' s   angle ' + padL(nf(i * 360 / n, 0), 4) + 'deg   L ' + padL(nf(gainL * 100, 1), 5) + '%   R ' + padL(nf(gainR * 100, 1), 5) + '%   ' + side);
      }
      const src = txt(v.src, 'song.wav');
      const cycles = dur / T;
      return [
        'Orbit: one full turn every ' + nf(T, 2) + ' s = ' + nf(hz, 3) + ' Hz LFO',
        '',
        'Equal-power law: L = cos(a), R = sin(a) keeps total power constant while the image rotates (a constant-amplitude law would dip 3 dB at the sides).',
        'Depth applied: ' + nf(amount * 100, 0) + '% of the way from centred to full orbit.',
        '',
        'Gain table:',
        rowsOut.join('\n'),
        '',
        'Cycles in ' + hms(dur) + ': ' + nf(cycles, 2),
        'Sample-accurate period: ' + nf(T * rate, 0) + ' samples per rotation',
        '',
        'FFmpeg clean version (smooth sine orbit):',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-af "apulsator=hz=' + nf(hz, 4) + ':amount=' + nf(amount, 2) + ':width=1:mode=sine:offset_l=0:offset_r=0.25" -c:a pcm_s24le orbit.wav']),
        '',
        'Wider, more theatrical version with a touch of stereo widening:',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-af "apulsator=hz=' + nf(hz, 4) + ':amount=1:mode=triangle,stereotools=mlev=1:slev=1.4,highpass=f=25" -c:a pcm_s24le orbit-wide.wav']),
        '',
        'Headphone mix only: fold this to mono and the panning collapses to a level wobble. Keep the original stereo master untouched.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-effects',
    group: GA,
    cat: 'audio',
    name: 'Effects Chain Calculator',
    desc: 'Predict echo repeats, reverb tail and drive gain, then chain aecho, chorus and compression into one command.',
    fields: [
      { k: 'delay', l: 'Echo delay (ms)', t: 'number', v: 375 },
      { k: 'fb', l: 'Feedback (0-0.95)', t: 'number', v: 0.45 },
      { k: 'mix', l: 'Dry/wet (0 = dry, 1 = wet)', t: 'number', v: 0.35 },
      { k: 'rt60', l: 'Reverb RT60 (s)', t: 'number', v: 1.8 },
      { k: 'drive', l: 'Drive (dB)', t: 'number', v: 6 },
      { k: 'dur', l: 'Source length (s)', t: 'number', v: 180 },
      { k: 'src', l: 'Input file', t: 'text', v: 'vocal.wav' }
    ],
    run: (v) => {
      const delay = clamp(num(v.delay, 375), 1, 2000);
      const fb = clamp(num(v.fb, 0.45), 0, 0.95);
      const mix = clamp(num(v.mix, 0.35), 0, 1);
      const rt60 = clamp(num(v.rt60, 1.8), 0.1, 12);
      const drive = clamp(num(v.drive, 6), 0, 40);
      const dur = Math.max(0, num(v.dur, 0));
      const perRepeat = fb > 0 ? Math.abs(20 * Math.log10(fb)) : 60;
      const repeats = fb > 0 ? Math.floor(60 / perRepeat) : 0;
      const tail = delay * repeats / 1000;
      const driveGain = dbToLin(drive);
      const rmsOut = Math.min(1, Math.tanh(driveGain) / Math.tanh(1));
      const preDelay = Math.round(rt60 * 1000 * 0.02);
      const dryGain = Math.cos(mix * Math.PI / 2);
      const wetGain = Math.sin(mix * Math.PI / 2);
      const totalDur = dur + tail;
      const src = txt(v.src, 'vocal.wav');
      return [
        'Echo: ' + nf(delay, 0) + ' ms, feedback ' + nf(fb, 2) + ', wet ' + nf(mix * 100, 0) + '%',
        '  Each repeat drops ' + nf(perRepeat, 2) + ' dB',
        '  Audible repeats to -60 dB: ' + repeats,
        '  Echo tail after the last note: ' + nf(tail, 2) + ' s',
        '  Tempo match: ' + nf(60000 / delay, 2) + ' BPM quarter note, ' + nf(60000 / (delay * 0.75), 2) + ' BPM dotted eighth',
        '',
        'Reverb: RT60 ' + nf(rt60, 2) + ' s',
        '  Pre-delay suggestion: ' + preDelay + ' ms (2% of RT60 keeps the direct sound clear)',
        '  Critical distance feel: ' + (rt60 > 2.5 ? 'large hall' : rt60 > 1.2 ? 'medium room' : 'small booth'),
        '  Decay per 100 ms: ' + nf(-60 * 100 / (rt60 * 1000), 2) + ' dB',
        '',
        'Drive: ' + nf(drive, 1) + ' dB input gain = ' + nf(driveGain, 3) + 'x linear',
        '  tanh saturation output peak: ' + nf(rmsOut, 3) + ' (soft clip, no hard edge)',
        '  Makeup trim to compensate: ' + nf(-drive * 0.6, 1) + ' dB',
        '',
        'Dry/wet equal-power split: dry ' + nf(dryGain, 3) + ', wet ' + nf(wetGain, 3) + ' (sums to 1.0 power)',
        'New length with tail: ' + hms(totalDur),
        '',
        'Chain:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-af "aecho=0.85:' + nf(mix, 2) + ':' + nf(delay, 0) + ':' + nf(fb, 2) + ',chorus=0.6:0.9:50|60:0.4|0.32:0.25|0.4:2|1.3,highpass=f=90,acompressor=threshold=0.1:ratio=3:attack=8:release=180:makeup=2"',
          '-c:a pcm_s24le fx.wav'
        ]),
        '',
        'Order matters: filter before drive, delay before reverb, compression last so it hears the finished balance.',
        delay * repeats / 1000 > dur ? 'Warning: the echo tail is longer than the source - add -t ' + nf(totalDur, 1) + ' so the tail is not cut.'
          : 'Tail fits inside the source length; no extra padding needed.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-ambient',
    group: GA,
    cat: 'audio',
    name: 'Ambient Bed Generator',
    desc: 'Layer drone intervals and coloured noise, compute beat frequencies and loop length, and emit an anoisesrc/sine mix.',
    fields: [
      { k: 'root', l: 'Root drone (Hz)', t: 'number', v: 55 },
      { k: 'interval', l: 'Interval (semitones)', t: 'number', v: 7 },
      { k: 'detune', l: 'Detune (cents)', t: 'number', v: 6 },
      { k: 'noise', l: 'Noise colour', t: 'select', opts: ['pink', 'brown', 'white'], v: 'pink' },
      { k: 'nlevel', l: 'Noise level (dBFS)', t: 'number', v: -28 },
      { k: 'len', l: 'Loop length (s)', t: 'number', v: 120 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 }
    ],
    run: (v) => {
      const root = clamp(num(v.root, 55), 20, 2000);
      const semi = clamp(num(v.interval, 7), -24, 24);
      const cents = clamp(num(v.detune, 6), 0, 50);
      const colour = txt(v.noise, 'pink');
      const nlevel = clamp(num(v.nlevel, -28), -60, 0);
      const len = clamp(num(v.len, 120), 1, 3600);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const f2 = root * Math.pow(2, semi / 12);
      const f2d = f2 * Math.pow(2, cents / 1200);
      const beat = Math.abs(f2d - f2);
      const beatPeriod = beat > 0 ? 1 / beat : 0;
      const noiseLin = dbToLin(nlevel);
      const slope = colour === 'pink' ? -3 : colour === 'brown' ? -6 : 0;
      return [
        'Drone bed',
        '  Root          : ' + nf(root, 2) + ' Hz (' + noteName(Math.round(69 + 12 * Math.log2(root / 440))) + ')',
        '  Interval      : ' + (semi >= 0 ? '+' : '') + nf(semi, 0) + ' semitones -> ' + nf(f2, 2) + ' Hz',
        '  Detuned layer : ' + nf(f2d, 2) + ' Hz (+' + nf(cents, 0) + ' cents)',
        '  Beat frequency: ' + nf(beat, 3) + ' Hz, one swell every ' + nf(beatPeriod, 2) + ' s',
        '  Fifth check   : root x 1.5 = ' + nf(root * 1.5, 2) + ' Hz (just intonation) vs equal-tempered ' + nf(root * Math.pow(2, 7 / 12), 2) + ' Hz',
        '',
        'Noise layer',
        '  Colour        : ' + colour + ' (' + nf(slope, 0) + ' dB/octave slope, ' + (colour === 'pink' ? 'equal energy per octave' : colour === 'brown' ? 'equal energy per octave squared, very dark' : 'flat spectrum, hissy') + ')',
        '  Level         : ' + nf(nlevel, 1) + ' dBFS = ' + nf(noiseLin, 4) + ' linear amplitude',
        '  Effective RMS : about ' + nf(20 * Math.log10(noiseLin / Math.sqrt(3)), 1) + ' dBFS after uniform distribution',
        '',
        'Loop bed: ' + nf(len, 1) + ' s = ' + nf(len * rate, 0) + ' samples, ' + nf(len * rate / 1024, 0) + ' kSamples',
        'Disk at 24-bit stereo: ' + bytes(rate * 3 * 2 * len),
        '',
        cmd([
          'ffmpeg -hide_banner -y',
          '-f lavfi -i "sine=frequency=' + nf(root, 2) + ':sample_rate=' + nf(rate, 0) + ':duration=' + nf(len, 2) + '"',
          '-f lavfi -i "sine=frequency=' + nf(f2d, 2) + ':sample_rate=' + nf(rate, 0) + ':duration=' + nf(len, 2) + '"',
          '-f lavfi -i "anoisesrc=color=' + colour + ':amplitude=' + nf(noiseLin, 4) + ':sample_rate=' + nf(rate, 0) + ':duration=' + nf(len, 2) + '"',
          '-filter_complex "[0:a]volume=0.35[a];[1:a]volume=0.22[b];[2:a]lowpass=f=4000,highpass=f=60[c];[a][b][c]amix=inputs=3:normalize=0,afade=t=in:d=4,afade=t=out:st=' + nf(Math.max(0, len - 4), 2) + ':d=4,alimiter=limit=0.7[out]"',
          '-map "[out]" -c:a pcm_s24le ambient-bed.wav'
        ]),
        '',
        'For a seamless loop, keep the length a multiple of the beat period (' + nf(beatPeriod, 2) + ' s) so the detune swell finishes where it started.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-piano',
    group: GA,
    cat: 'audio',
    name: 'Piano Note Synth Planner',
    desc: 'Map keys to MIDI numbers and frequencies, set a tuning reference and render a playable sine/FM tone sequence.',
    fields: [
      { k: 'notes', l: 'Notes (space or comma separated)', t: 'text', v: 'C4 E4 G4 B4 C5' },
      { k: 'ref', l: 'Tuning reference A4 (Hz)', t: 'number', v: 440 },
      { k: 'len', l: 'Note length (s)', t: 'number', v: 0.8 },
      { k: 'gap', l: 'Gap between notes (s)', t: 'number', v: 0.1 },
      { k: 'release', l: 'Release tail (s)', t: 'number', v: 0.6 },
      { k: 'stretch', l: 'Octave stretching (cents/octave)', t: 'number', v: 0 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 44100 }
    ],
    run: (v) => {
      const list = tokens(v.notes).length ? tokens(v.notes) : ['C4', 'E4', 'G4'];
      const ref = clamp(num(v.ref, 440), 380, 480);
      const len = clamp(num(v.len, 0.8), 0.05, 30);
      const gap = clamp(num(v.gap, 0.1), 0, 5);
      const rel = clamp(num(v.release, 0.6), 0, 10);
      const stretch = clamp(num(v.stretch, 0), -40, 40);
      const rate = clamp(num(v.rate, 44100), 8000, 192000);
      const parsed = [];
      list.slice(0, 12).forEach((tok) => {
        const m = parseNote(tok);
        if (m != null) parsed.push({ label: tok, midi: m });
      });
      if (!parsed.length) {
        nums(list).forEach((n, i) => {
          if (fin(n) && n >= 0 && n <= 127) parsed.push({ label: 'MIDI ' + nf(n, 0), midi: Math.round(n) });
        });
      }
      if (!parsed.length) parsed.push({ label: 'A4', midi: 69 });
      const rowOut = parsed.map((p, i) => {
        const octFromA4 = Math.round((p.midi - 69) / 12);
        const cents = stretch * octFromA4;
        const f = midiToFreq(p.midi, ref) * Math.pow(2, cents / 1200);
        const start = i * (len + gap);
        return '  ' + padR(p.label, 7) + padL(nf(p.midi, 0), 5) + padL(nf(f, 3), 11) + ' Hz' + padL(nf(start, 2), 8) + ' s start' + padL(nf(cents, 1), 8) + ' ct';
      });
      const total = parsed.length * len + (parsed.length - 1) * gap + rel;
      const freq0 = midiToFreq(parsed[0].midi, ref);
      const cmds = parsed.slice(0, 8).map((p, i) => {
        const f = midiToFreq(p.midi, ref) * Math.pow(2, (stretch * Math.round((p.midi - 69) / 12)) / 1200);
        const start = i * (len + gap);
        return '-f lavfi -i "sine=frequency=' + nf(f, 3) + ':sample_rate=' + nf(rate, 0) + ':duration=' + nf(len + rel, 3) + '"';
      });
      const mixIn = parsed.slice(0, 8).map((p, i) => {
        const start = i * (len + gap);
        return '[' + i + ':a]afade=t=in:d=0.01,afade=t=out:st=' + nf(len, 3) + ':d=' + nf(rel, 3) + ',adelay=' + nf(start * 1000, 0) + '|' + nf(start * 1000, 0) + '[n' + i + ']';
      }).join(';');
      return [
        'Piano / tone sequence: ' + parsed.length + ' note(s), A4 = ' + nf(ref, 2) + ' Hz',
        '',
        '  note    MIDI    freq        start    stretch',
        rowOut.join('\n'),
        '',
        'Range check   : ' + (parsed.every((p) => p.midi >= 21 && p.midi <= 108) ? 'inside the 88-key piano (A0-C8)' : 'outside A0-C8 - some notes are unplayable on a real piano'),
        'Total time    : ' + nf(total, 2) + ' s (' + hms(total) + ')',
        'Lowest note   : ' + noteName(parsed.reduce((a, p) => (p.midi < a ? p.midi : a), 127)) + ' at ' + nf(midiToFreq(parsed.reduce((a, p) => (p.midi < a ? p.midi : a), 127), ref), 2) + ' Hz',
        'Cents per Hz  : at ' + nf(freq0, 2) + ' Hz one cent is ' + nf(freq0 * (Math.pow(2, 1 / 1200) - 1), 3) + ' Hz',
        '',
        stretch !== 0 ? 'Octave stretching: ' + nf(stretch, 1) + ' cents per octave from A4 is a real piano tuning trait (bass flat, treble sharp).' : 'No octave stretching: equal temperament across the keyboard.',
        '',
        'Render (first ' + Math.min(8, parsed.length) + ' notes as sine tones, gated and delayed):',
        cmd(['ffmpeg -hide_banner -y'].concat(cmds.reduce((a, x) => a.concat([x]), [])).concat([
          '-filter_complex "' + mixIn + ';' + parsed.slice(0, 8).map((p, i) => '[n' + i + ']').join('') + 'amix=inputs=' + Math.min(8, parsed.length) + ':normalize=0:dropout_transition=0[out]"',
          '-map "[out]" -c:a pcm_s24le notes.wav'
        ])),
        '',
        'A sine has no hammer noise: for a piano-like attack, layer a short filtered noise burst (anoisesrc, 15 ms, bandpass around ' + nf(freq0 * 3, 0) + ' Hz) at -24 dB.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-channels',
    group: GA,
    cat: 'audio',
    name: 'Channel Layout & Downmix Maths',
    desc: 'Check mono/stereo/5.1 downmix coefficients, pan-law losses and the peak that a fold-down can produce.',
    fields: [
      { k: 'src', l: 'Source layout', t: 'select', opts: ['stereo', 'mono', '5.1', '7.1'], v: 'stereo' },
      { k: 'dst', l: 'Target layout', t: 'select', opts: ['mono', 'stereo'], v: 'mono' },
      { k: 'law', l: 'Pan law', t: 'select', opts: ['-3 dB (equal power)', '-6 dB (equal gain)', '0 dB (sum)'], v: '-3 dB (equal power)' },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'dur', l: 'Length (s)', t: 'number', v: 60 }
    ],
    run: (v) => {
      const src = txt(v.src, 'stereo');
      const dst = txt(v.dst, 'mono');
      const law = txt(v.law, '-3 dB');
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const dur = Math.max(0, num(v.dur, 0));
      const panDb = law.indexOf('-6') === 0 ? -6.02 : law.indexOf('0') === 0 ? 0 : -3.01;
      const panGain = dbToLin(panDb);
      const out = [];
      out.push('Layout: ' + src + '  ->  ' + dst + '   pan law ' + law);
      out.push('');
      if (dst === 'mono') {
        if (src === 'stereo') {
          const coef = panGain / 2;
          out.push('Mono fold: M = (L + R) / 2 with the law applied');
          out.push('  Coefficient per channel : ' + nf(coef, 4) + ' (' + nf(20 * Math.log10(coef), 2) + ' dB)');
          out.push('  Correlated peak (L = R)  : ' + nf(2 * coef, 4) + ' = ' + nf(20 * Math.log10(2 * coef), 2) + ' dBFS');
          out.push('  Uncorrelated RMS change  : ' + nf(20 * Math.log10(Math.sqrt(2) * coef), 2) + ' dB');
          out.push('  Side content (L = -R)    : cancels to zero - check the mono mix for lost guitars and reverb');
        } else {
          out.push('Source and target are both mono: a null operation apart from gain.');
        }
        out.push('');
        out.push('Mono compatibility verdict: ' + (panDb <= -3 ? 'safe with a small loudness drop' : 'peaks can exceed 0 dBFS on correlated content, trim first'));
      } else {
        const coef = panGain;
        if (src === 'mono') {
          out.push('Mono upmix: L = R = M x ' + nf(coef, 4) + ' (' + nf(20 * Math.log10(coef), 2) + ' dB)');
          out.push('Result is dual mono: identical channels, no stereo image, 3 dB louder than the mono source at equal fader.');
        } else if (src === '5.1') {
          const c = 0.70710678;
          out.push('ITU-R BS.775 downmix:');
          out.push('  L\' = L + ' + nf(c, 4) + ' C + ' + nf(c, 4) + ' Ls');
          out.push('  R\' = R + ' + nf(c, 4) + ' C + ' + nf(c, 4) + ' Rs');
          out.push('  LFE dropped (or added at -10 dB by choice)');
          out.push('  Worst-case peak: 1 + ' + nf(c, 4) + ' + ' + nf(c, 4) + ' = ' + nf(1 + 2 * c, 3) + ' = +' + nf(20 * Math.log10(1 + 2 * c), 2) + ' dBFS');
          out.push('  Safe attenuation: ' + nf(-20 * Math.log10(1 + 2 * c), 2) + ' dB before the fold');
        } else if (src === '7.1') {
          out.push('7.1 -> stereo uses the same ITU coefficients with the side/rear pair summed at -3 dB each:');
          out.push('  L\' = L + 0.707 C + 0.5 Ls + 0.5 Lb');
          out.push('  Worst-case peak: ' + nf(1 + 0.707 + 0.5 + 0.5, 3) + ' = +' + nf(20 * Math.log10(1 + 0.707 + 0.5 + 0.5), 2) + ' dBFS');
        } else {
          out.push('Stereo to stereo: gain staging only, no matrix.');
        }
      }
      out.push('');
      out.push('Samples in ' + hms(dur) + ' at ' + nf(rate, 0) + ' Hz: ' + nf(dur * rate, 0));
      out.push('Data per minute mono 24-bit: ' + bytes(rate * 3 * 60) + ', stereo: ' + bytes(rate * 6 * 60));
      out.push('');
      out.push('Commands:');
      if (dst === 'mono') {
        out.push(cmd(['ffmpeg -hide_banner -y -i in.wav', '-af "pan=mono|c0=' + nf((src === 'stereo' ? 0.5 : 1) * panGain, 4) + '*c0' + (src === 'stereo' ? '+' + nf(0.5 * panGain, 4) + '*c1' : '') + '" -c:a pcm_s24le mono.wav']));
        out.push('Quick alternative: -ac 1 applies FFmpeg\'s own matrix, which averages the pair and ignores a pan law.');
      } else {
        out.push(cmd(['ffmpeg -hide_banner -y -i in.wav', '-af "pan=stereo|c0=c0|c1=c1,volume=' + nf(panDb, 2) + 'dB" -c:a pcm_s24le stereo.wav']));
        out.push('Channel layout metadata: -channel_layout stereo (or 5.1) tells players how to interpret the samples.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-loudness',
    group: GA,
    cat: 'audio',
    name: 'LUFS Target & Limiter Planner',
    desc: 'Translate between LUFS, dBFS and streamer targets, then size the gain and limiter ceiling for a clean master.',
    fields: [
      { k: 'lufs', l: 'Measured integrated (LUFS)', t: 'number', v: -16.2 },
      { k: 'peak', l: 'Sample peak (dBFS)', t: 'number', v: -1.8 },
      { k: 'target', l: 'Target (LUFS)', t: 'number', v: -14 },
      { k: 'ceil', l: 'Limiter ceiling (dBTP)', t: 'number', v: -1 },
      { k: 'trueOver', l: 'True-peak overshoot above sample peak (dB)', t: 'number', v: 0.8 },
      { k: 'dur', l: 'Length (s)', t: 'number', v: 210 }
    ],
    run: (v) => {
      const lufs = clamp(num(v.lufs, -16), -70, 0);
      const peak = clamp(num(v.peak, -2), -70, 0);
      const target = clamp(num(v.target, -14), -40, -5);
      const ceil = clamp(num(v.ceil, -1), -12, -0.1);
      const over = clamp(num(v.trueOver, 0.8), 0, 6);
      const dur = Math.max(0, num(v.dur, 0));
      const tpNow = peak + over;
      const need = target - lufs;
      const headroom = ceil - tpNow;
      const crest0 = peak - lufs;
      const limitBudget = Math.max(0, crest0 - 6);
      const maxLufs = lufs + Math.max(0, headroom) + limitBudget;
      const achievable = need <= Math.max(0, headroom) + limitBudget;
      const finalLufs = achievable ? target : maxLufs;
      const gain = finalLufs - lufs;
      const limitNeeded = Math.max(0, gain - Math.max(0, headroom));
      const finalTp = Math.min(ceil, tpNow + gain - limitNeeded);
      const crestAfter = crest0 - limitNeeded;
      return [
        'Measured: ' + nf(lufs, 1) + ' LUFS integrated, ' + nf(peak, 2) + ' dBFS sample peak, about ' + nf(tpNow, 2) + ' dBTP true peak',
        'Crest factor (peak - loudness): ' + nf(crest0, 1) + ' dB',
        '',
        'Target ' + nf(target, 1) + ' LUFS needs ' + (need >= 0 ? '+' : '') + nf(need, 2) + ' dB of gain',
        'Peak headroom to the ' + nf(ceil, 1) + ' dBTP ceiling: ' + nf(headroom, 2) + ' dB',
        'Limiting budget before transients suffer: ' + nf(limitBudget, 2) + ' dB (keeps at least 6 dB of crest)',
        'Highest loudness reachable here: ' + nf(maxLufs, 1) + ' LUFS',
        '',
        'Apply gain       : ' + (gain >= 0 ? '+' : '') + nf(gain, 2) + ' dB',
        'Limiter reduction: ' + nf(limitNeeded, 2) + ' dB',
        'Final loudness   : ' + nf(finalLufs, 1) + ' LUFS' + (achievable ? ' (target met)' : ' (short by ' + nf(target - finalLufs, 1) + ' LU - the material is too dynamic for this ceiling)'),
        'Final true peak  : ' + nf(finalTp, 2) + ' dBTP',
        'Crest after      : ' + nf(crestAfter, 1) + ' dB' + (limitNeeded > 3 ? '  - more than 3 dB of limiting starts to flatten drums and consonants' : ''),
        '',
        'Limiter release: 150-200 ms suits music, 30-50 ms suits speech (longer releases pump audibly).',
        'Programme level: ' + nf(finalLufs, 1) + ' LUFS = ' + nf(Math.pow(10, finalLufs / 20), 3) + ' linear RMS equivalent',
        '',
        'Delivery reference',
        '  Spotify / YouTube  -14 LUFS, -1 dBTP',
        '  Apple Music        -16 LUFS, -1 dBTP',
        '  Podcast (stereo)   -16 LUFS, -1 dBTP',
        '  Podcast (mono)     -19 LUFS, -1 dBTP',
        '  EBU R128 broadcast -23 LUFS, -1 dBTP',
        '  Cinema trailer     -24 to -22 LUFS, -2 dBTP',
        '',
        'Command (measure, then apply with the measured values):',
        cmd(['ffmpeg -hide_banner -i in.wav -af loudnorm=I=' + nf(target, 1) + ':TP=' + nf(ceil, 1) + ':print_format=json -f null -']),
        cmd([
          'ffmpeg -hide_banner -y -i in.wav',
          '-af "volume=' + nf(need, 2) + 'dB,alimiter=limit=' + nf(dbToLin(ceil), 3) + ':level=false,aresample=192000,alimiter=limit=' + nf(dbToLin(ceil), 3) + ':level=false,aresample=48000"',
          '-c:a pcm_s24le master.wav'
        ]),
        '',
        'True peak matters because inter-sample peaks run ' + nf(over, 1) + ' dB above the sample peak here; oversampling to 192 kHz for the limiter catches them.',
        dur > 0 ? 'Total energy: ' + nf(Math.pow(10, finalLufs / 10) * dur, 1) + ' LU-s over ' + hms(dur) + '.' : ''
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-drum-machine',
    group: GA,
    cat: 'audio',
    name: 'Drum Pattern Grid Calculator',
    desc: 'Type x/- steps for kick, snare and hat, get exact step timing in ms and samples, and a synth command for the bar.',
    fields: [
      { k: 'kick', l: 'Kick steps (16 chars)', t: 'text', v: 'x---x---x---x---' },
      { k: 'snare', l: 'Snare steps', t: 'text', v: '----x-------x---' },
      { k: 'hat', l: 'Hat steps', t: 'text', v: 'x-x-x-x-x-x-x-x-' },
      { k: 'bpm', l: 'Tempo (BPM)', t: 'number', v: 124 },
      { k: 'bars', l: 'Bars', t: 'number', v: 4 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 }
    ],
    run: (v) => {
      const bpm = clamp(num(v.bpm, 120), 40, 300);
      const bars = clamp(Math.round(num(v.bars, 4)), 1, 64);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const pat = (s) => {
        const raw = String(s == null ? '' : s).replace(/[^xX\-_.oO]/g, '');
        const p = raw.slice(0, 16).split('');
        while (p.length < 16) p.push('-');
        return p.map((c) => /[xXoO]/.test(c));
      };
      const k = pat(v.kick), sn = pat(v.snare), h = pat(v.hat);
      const stepSec = 60 / (bpm * 4);
      const barSec = stepSec * 16;
      const total = barSec * bars;
      const grid = [k, sn, h].map((p, i) => '  ' + padR(['kick ', 'snare', 'hat  '][i], 7) + p.map((x) => (x ? 'x' : '.')).join(' '));
      const count = (p) => p.filter(Boolean).length;
      const timing = [];
      for (let i = 0; i < 16; i += 1) {
        const t = i * stepSec;
        const hits = [k[i] ? 'K' : '', sn[i] ? 'S' : '', h[i] ? 'H' : ''].filter(Boolean).join('');
        timing.push('  ' + padL(nf(i + 1, 0), 2) + '  ' + padL(nf(t * 1000, 1), 7) + ' ms  ' + padL(nf(t * rate, 0), 7) + ' smp  ' + (hits || '-'));
      }
      const kickHits = [];
      for (let i = 0; i < 16; i += 1) if (k[i]) kickHits.push(i);
      const voices = [
        { name: 'kick', pattern: k, expr: 'sin(2*PI*52*t)*exp(-18*t)+sin(2*PI*95*t)*exp(-40*t)' },
        { name: 'snare', pattern: sn, expr: 'sin(2*PI*190*t)*exp(-26*t)+0.6*random(0)*exp(-30*t)' },
        { name: 'hat', pattern: h, expr: '0.5*random(0)*exp(-70*t)' }
      ];
      const inputs = [];
      const filters = [];
      const mixLabels = [];
      let ni = 0;
      voices.forEach((vo) => {
        const hits = [];
        for (let i = 0; i < 16; i += 1) if (vo.pattern[i]) hits.push(i);
        hits.forEach((step) => {
          if (ni >= 24) return;
          inputs.push('-f lavfi -i "aevalsrc=' + vo.expr + ':d=0.35:s=' + nf(rate, 0) + '"');
          filters.push('[' + ni + ':a]adelay=' + Math.round(step * stepSec * 1000) + ':all=1[d' + ni + ']');
          mixLabels.push('[d' + ni + ']');
          ni += 1;
        });
      });
      const filter = filters.concat(mixLabels.length ? [mixLabels.join('') + 'amix=inputs=' + mixLabels.length + ':normalize=0,volume=0.7[out]'] : []).join(';');
      return [
        'Pattern at ' + nf(bpm, 1) + ' BPM, ' + nf(bars, 0) + ' bar(s)',
        '',
        'Step grid (16 steps = one 4/4 bar):',
        '  1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16',
        grid.join('\n'),
        '',
        'Timing:',
        timing.join('\n'),
        '',
        'Step length   : ' + nf(stepSec * 1000, 3) + ' ms (' + nf(stepSec * rate, 1) + ' samples)',
        'Bar length    : ' + nf(barSec, 4) + ' s',
        'Total (' + bars + ' bars) : ' + nf(total, 3) + ' s',
        'Hits per bar  : kick ' + count(k) + ', snare ' + count(sn) + ', hat ' + count(h) + ' (total ' + (count(k) + count(sn) + count(h)) + ')',
        'Hits in loop  : kick ' + (count(k) * bars) + ', snare ' + (count(sn) * bars) + ', hat ' + (count(h) * bars),
        'Swing 8%      : delay every odd step by ' + nf(stepSec * 1000 * 0.16, 1) + ' ms',
        '',
        'Synth rendering (first bar):',
        cmd(['ffmpeg -hide_banner -y'].concat(inputs).concat(['-filter_complex "' + filter + '"', '-map "[out]" -c:a pcm_s24le bar.wav'])),
        '',
        'Each voice is an aevalsrc expression: pitch plus exponential decay for the kick, a noise transient for the snare and hat. Loop the rendered bar with -stream_loop ' + (bars - 1) + ' to fill ' + nf(bars, 0) + ' bars.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-tuner',
    group: GA,
    cat: 'audio',
    name: 'Tuner Frequency & Cents Analyser',
    desc: 'Turn a measured frequency into a note name, exact target and cent error, with alternate concert-pitch references.',
    fields: [
      { k: 'freq', l: 'Measured frequency (Hz)', t: 'number', v: 442.6 },
      { k: 'ref', l: 'A4 reference (Hz)', t: 'number', v: 440 },
      { k: 'instrument', l: 'Instrument check', t: 'select', opts: ['Guitar (EADGBE)', 'Bass (EADG)', 'Violin (GDAE)', 'Ukulele (GCEA)', 'None'], v: 'Guitar (EADGBE)' }
    ],
    run: (v) => {
      const f = clamp(num(v.freq, 440), 10, 20000);
      const ref = clamp(num(v.ref, 440), 380, 480);
      const inst = txt(v.instrument, 'None');
      const midiFloat = 69 + 12 * Math.log2(f / ref);
      const nearest = Math.round(midiFloat);
      const target = midiToFreq(nearest, ref);
      const cents = 1200 * Math.log2(f / target);
      const strings = {
        'Guitar (EADGBE)': [['E2', 82.41], ['A2', 110.0], ['D3', 146.83], ['G3', 196.0], ['B3', 246.94], ['E4', 329.63]],
        'Bass (EADG)': [['E1', 41.2], ['A1', 55.0], ['D2', 73.42], ['G2', 98.0]],
        'Violin (GDAE)': [['G3', 196.0], ['D4', 293.66], ['A4', 440.0], ['E5', 659.26]],
        'Ukulele (GCEA)': [['G4', 392.0], ['C4', 261.63], ['E4', 329.63], ['A4', 440.0]]
      };
      const list = strings[inst];
      let closest = '';
      if (list) {
        const best = list.reduce((a, s) => (Math.abs(s[1] - f) < Math.abs(a[1] - f) ? s : a), list[0]);
        const dC = 1200 * Math.log2(f / best[1]);
        closest = 'Nearest ' + inst.split(' ')[0] + ' string: ' + best[0] + ' (' + nf(best[1], 2) + ' Hz), off by ' + nf(dC, 0) + ' cents';
      }
      const verdict = Math.abs(cents) < 3 ? 'in tune' : Math.abs(cents) < 10 ? 'slightly ' + (cents > 0 ? 'sharp' : 'flat') : Math.abs(cents) < 25 ? (cents > 0 ? 'sharp' : 'flat') : 'well off - retune';
      return [
        'Measured ' + nf(f, 2) + ' Hz against A4 = ' + nf(ref, 2) + ' Hz',
        '',
        'MIDI number (fractional): ' + nf(midiFloat, 3),
        'Nearest note            : ' + noteName(nearest) + ' (MIDI ' + nf(nearest, 0) + ')',
        'Exact target frequency  : ' + nf(target, 3) + ' Hz',
        'Deviation               : ' + (cents >= 0 ? '+' : '') + nf(cents, 1) + ' cents (' + (cents >= 0 ? '+' : '') + nf(f - target, 2) + ' Hz)',
        'Verdict                 : ' + verdict,
        '',
        'Cents maths: 1200 x log2(f / f_target). One cent at this pitch is ' + nf(target * (Math.pow(2, 1 / 1200) - 1), 3) + ' Hz, so the ear starts to notice around 5-10 cents.',
        closest,
        '',
        inst !== 'None' ? 'String set reference (A4 = ' + nf(ref, 2) + ' Hz):' : '',
        list ? list.map((s) => '  ' + padR(s[0], 4) + padL(nf(s[1] * ref / 440, 2), 9) + ' Hz').join('\n') : '',
        '',
        'Concert pitch shift: A4 = ' + nf(ref, 2) + ' Hz moves every note by ' + nf(1200 * Math.log2(ref / 440), 1) + ' cents relative to modern standard pitch.',
        '',
        'Detect from an audio file with a slow FFT readout:',
        cmd(['ffmpeg -hide_banner -i note.wav', '-af "astats=metadata=1:reset=0,ametadata=print:key=lavfi.astats.Overall.RMS_level" -f null -']),
        'For a precise reading use a YIN/autocorrelation tuner; FFT peak picking is only as accurate as one bin (' + nf(48000 / 4096, 2) + ' Hz at 4k/48k).'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-lrc-maker',
    group: GA,
    cat: 'audio',
    name: 'LRC Lyric Timestamp Builder',
    desc: 'Spread lyric lines evenly over a duration, add a lead-in and export a valid LRC file ready for players.',
    fields: [
      { k: 'title', l: 'Title', t: 'text', v: 'Night Drive' },
      { k: 'artist', l: 'Artist', t: 'text', v: 'SplitCraft' },
      { k: 'dur', l: 'Song length (s)', t: 'number', v: 213 },
      { k: 'lead', l: 'First line at (s)', t: 'number', v: 8 },
      { k: 'outro', l: 'Reserved outro (s)', t: 'number', v: 10 },
      { k: 'lyrics', l: 'Lyric lines (one per line)', t: 'textarea', v: 'Streetlights blur into a line\nI keep the radio on low\nEvery corner knows my name\nBut none of them can hold\nSo I drive', rows: 6 },
      { k: 'offset', l: 'Global offset (ms, + is earlier)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const ls = lines(v.lyrics);
      const list = ls.length ? ls : ['(no lyrics supplied)'];
      const dur = clamp(num(v.dur, 200), 1, 7200);
      const lead = clamp(num(v.lead, 5), 0, dur);
      const outro = clamp(num(v.outro, 8), 0, dur);
      const offset = clamp(num(v.offset, 0), -60000, 60000);
      const span = Math.max(0.5, dur - lead - outro);
      const slot = span / list.length;
      const stamp = (t) => {
        const s = Math.max(0, t);
        const m = Math.floor(s / 60);
        const sec = s - m * 60;
        return '[' + String(m).padStart(2, '0') + ':' + (sec < 10 ? '0' : '') + nf(sec, 2).padStart(5, '0') + ']';
      };
      const body = list.map((ln, i) => stamp(lead + i * slot) + ln);
      const lrc = ['[ti:' + txt(v.title, 'Untitled') + ']', '[ar:' + txt(v.artist, 'Unknown') + ']', '[al:]', '[by:SplitCraft Studio]', '[length:' + String(Math.floor(dur / 60)).padStart(2, '0') + ':' + String(Math.floor(dur % 60)).padStart(2, '0') + ']', '[offset:' + nf(offset, 0) + ']', ''].concat(body).join('\n');
      return [
        'LRC plan',
        '  Lines        : ' + list.length,
        '  Lead-in      : ' + nf(lead, 2) + ' s',
        '  Outro gap    : ' + nf(outro, 2) + ' s',
        '  Slot per line: ' + nf(slot, 2) + ' s (' + nf(slot * 1000, 0) + ' ms, ' + nf(60 / slot, 1) + ' lines per minute)',
        '  Last line at : ' + nf(lead + (list.length - 1) * slot, 2) + ' s, ends ' + nf(lead + list.length * slot, 2) + ' s',
        '  Offset       : ' + nf(offset, 0) + ' ms',
        '',
        'Copy into a .lrc file:',
        '------------------------------',
        lrc,
        '------------------------------',
        '',
        'Timing guide: 2-4 s per line reads comfortably; below 1.5 s the text flickers, above 6 s it feels stuck.',
        'The [offset:] tag is applied by players as milliseconds, positive values move lyrics earlier.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-midi-player',
    group: GA,
    cat: 'audio',
    name: 'MIDI Note Sequence Player',
    desc: 'Feed note:beat pairs, get absolute times, frequencies and a summed sine rendering command for the sequence.',
    fields: [
      { k: 'seq', l: 'Notes (note:beats, space separated)', t: 'textarea', v: 'C4:1 E4:1 G4:1 C5:2 G4:0.5 E4:0.5 C4:2', rows: 3 },
      { k: 'bpm', l: 'Tempo (BPM)', t: 'number', v: 100 },
      { k: 'vel', l: 'Velocity (0-127)', t: 'number', v: 98 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 44100 },
      { k: 'tail', l: 'Release tail (s)', t: 'number', v: 0.5 },
      { k: 'ref', l: 'A4 reference (Hz)', t: 'number', v: 440 }
    ],
    run: (v) => {
      const toks = tokens(v.seq);
      const bpm = clamp(num(v.bpm, 100), 20, 320);
      const vel = clamp(num(v.vel, 98), 1, 127);
      const rate = clamp(num(v.rate, 44100), 8000, 192000);
      const tail = clamp(num(v.tail, 0.5), 0, 10);
      const ref = clamp(num(v.ref, 440), 380, 480);
      const beatSec = 60 / bpm;
      let t = 0;
      const notes = [];
      toks.slice(0, 32).forEach((tok, i) => {
        const parts = tok.split(':');
        const raw = parts[0];
        const beats = clamp(num(parts[1], 1), 0.0625, 64);
        let midi = parseNote(raw);
        if (midi == null && fin(Number(raw))) midi = Math.round(Number(raw));
        if (midi == null) return;
        const f = midiToFreq(midi, ref);
        notes.push({ i: i + 1, label: noteName(midi), midi, f, start: t, dur: beats * beatSec, beats });
        t += beats * beatSec;
      });
      if (!notes.length) notes.push({ i: 1, label: 'A4', midi: 69, f: ref, start: 0, dur: beatSec, beats: 1 });
      const total = notes.reduce((a, n) => Math.max(a, n.start + n.dur), 0);
      const amp = Math.pow(10, -18 / 20) * (vel / 127);
      const rowsTxt = notes.map((n) => '  ' + padL(nf(n.i, 0), 2) + '  ' + padR(n.label, 5) + padL(nf(n.midi, 0), 5) + padL(nf(n.f, 2), 10) + ' Hz' + padL(nf(n.start, 2), 8) + ' s' + padL(nf(n.dur, 2), 8) + ' s' + padL(nf(n.beats, 2), 7) + ' bt');
      const render = notes.slice(0, 8);
      const inArgs = render.map((n) => '-f lavfi -i "sine=frequency=' + nf(n.f, 3) + ':sample_rate=' + nf(rate, 0) + ':duration=' + nf(n.dur + tail, 3) + '"');
      const fchain = render.map((n, i) => '[' + i + ':a]volume=' + nf(amp, 3) + ',afade=t=out:st=' + nf(n.dur, 3) + ':d=' + nf(tail, 3) + ',adelay=' + Math.round(n.start * 1000) + ':all=1[n' + i + ']');
      fchain.push(render.map((n, i) => '[n' + i + ']').join('') + 'amix=inputs=' + render.length + ':normalize=0[out]');
      const stepSamples = beatSec * rate;
      return [
        'Sequence: ' + notes.length + ' note(s), ' + nf(bpm, 2) + ' BPM, beat = ' + nf(beatSec * 1000, 1) + ' ms (' + nf(stepSamples, 0) + ' samples)',
        '',
        '   #  note   MIDI     freq     start    length   beats',
        rowsTxt.join('\n'),
        '',
        'Total length      : ' + nf(total, 3) + ' s (' + hms(total) + ')',
        'With tail         : ' + nf(total + tail, 3) + ' s',
        'Pitch span        : ' + noteName(Math.min.apply(null, notes.map((n) => n.midi))) + ' to ' + noteName(Math.max.apply(null, notes.map((n) => n.midi))),
        'Amplitude         : ' + nf(amp, 4) + ' linear (-18 dBFS nominal, velocity ' + nf(vel, 0) + '/127)',
        'Velocity in dB    : ' + nf(20 * Math.log10(Math.max(0.001, vel / 127)), 1) + ' dB relative to full scale',
        '',
        'Render the first ' + render.length + ' notes as sine voices:',
        cmd(['ffmpeg -hide_banner -y'].concat(inArgs).concat(['-filter_complex "' + fchain.join(';') + '"', '-map "[out]" -c:a pcm_s24le sequence.wav'])),
        '',
        'Note number formula: MIDI = 69 + 12 x log2(f / A4). Length formula: seconds = beats x 60 / BPM.',
        'For a General MIDI file, write the same pairs as note-on/note-off events with delta ticks of ' + nf(beatSec * 480, 0) + ' ticks at 480 PPQ.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-sfx',
    group: GA,
    cat: 'audio',
    name: 'Sound Effect Synthesis Panel',
    desc: 'Design sweeps, impacts and UI blips with real frequency trajectories and aevalsrc expressions that render straight away.',
    fields: [
      { k: 'type', l: 'Effect', t: 'select', opts: ['Riser sweep', 'Down sweep', 'Impact boom', 'UI blip', 'Coin arpeggio', 'Laser zap'], v: 'Riser sweep' },
      { k: 'f1', l: 'Start frequency (Hz)', t: 'number', v: 120 },
      { k: 'f2', l: 'End frequency (Hz)', t: 'number', v: 2400 },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 2.5 },
      { k: 'decay', l: 'Decay rate (1/s)', t: 'number', v: 1.2 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 }
    ],
    run: (v) => {
      const type = txt(v.type, 'Riser sweep');
      const f1 = clamp(num(v.f1, 120), 20, 18000);
      const f2 = clamp(num(v.f2, 2400), 20, 18000);
      const dur = clamp(num(v.dur, 2), 0.05, 60);
      const dec = clamp(num(v.decay, 1.2), 0.05, 40);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const r = f2 / f1;
      const oct = Math.abs(Math.log2(r));
      let expr = '';
      let extra = '';
      let desc = '';
      if (type.indexOf('Riser') === 0 || type.indexOf('Down') === 0) {
        const aF = type.indexOf('Down') === 0 ? f2 : f1;
        const bF = type.indexOf('Down') === 0 ? f1 : f2;
        const k = Math.log(bF / aF);
        const rise = type.indexOf('Down') === 0 ? -(1 / dur) : 1 / dur;
        expr = '0.35*sin(2*PI*' + nf(aF, 2) + '*' + nf(dur, 4) + '/' + nf(k, 6) + '*(exp(' + nf(k, 6) + '*t/' + nf(dur, 4) + ')-1))*(1-t/' + nf(dur, 4) + ')';
        desc = 'Exponential sweep from ' + nf(aF, 1) + ' Hz to ' + nf(bF, 1) + ' Hz, ' + nf(oct, 2) + ' octaves in ' + nf(dur, 2) + ' s (' + nf(oct / dur, 2) + ' oct/s, ' + nf(1200 * oct / dur, 0) + ' cents/s).';
        extra = 'Amplitude fades linearly to zero at the end; swap the last factor for exp(-' + nf(dec, 2) + '*t) for a percussive riser.';
        void rise;
      } else if (type.indexOf('Impact') === 0) {
        expr = '0.9*sin(2*PI*(38*exp(-' + nf(dec * 2.2, 2) + '*t)+28)*t)*exp(-' + nf(dec, 2) + '*t)+0.25*random(0)*exp(-' + nf(dec * 6, 2) + '*t)';
        desc = 'Pitch drops from ' + nf(66, 1) + ' Hz toward ' + nf(28, 1) + ' Hz with a noise transient. Body decays at ' + nf(dec, 2) + ' /s.';
        extra = 'Time to -60 dB: ' + nf(60 / (8.686 * dec), 2) + ' s. Layer a 60 Hz sub sine for cinema weight.';
      } else if (type.indexOf('UI blip') === 0) {
        expr = '0.4*sin(2*PI*' + nf(f2, 1) + '*t)*exp(-' + nf(dec * 12, 1) + '*t)';
        desc = 'Single sine at ' + nf(f2, 1) + ' Hz with a ' + nf(1 / (dec * 12) * 1000, 1) + ' ms time constant.';
        extra = 'Keep UI blips under 80 ms and near -18 dBFS so repeated taps stay comfortable.';
      } else if (type.indexOf('Coin') === 0) {
        expr = '0.3*(sin(2*PI*988*t)*gt(0.12,mod(t,0.12))+sin(2*PI*1319*t)*gt(mod(t,0.12),0.06))*(1-t/' + nf(dur, 3) + ')';
        desc = 'Two-note arpeggio: B5 at 988 Hz then E6 at 1319 Hz, gated every 60 ms.';
        extra = 'Classic coin interval is a rising perfect fourth plus an octave; here it is a major third in the top octave.';
      } else {
        const k = Math.log(f1 / f2);
        expr = '0.5*sin(2*PI*' + nf(f2, 2) + '*t*exp(' + nf(k, 4) + '*t/' + nf(dur, 4) + '))*exp(-' + nf(dec, 2) + '*t)';
        desc = 'Downward exponential chirp starting at ' + nf(f1, 1) + ' Hz and landing on ' + nf(f2, 1) + ' Hz.';
        extra = 'Add a bandpassed noise layer sweeping the same curve for the classic sci-fi zap.';
      }
      if (type.indexOf('Riser') === 0 || type.indexOf('Down') === 0) {
        const pts = [0, 0.25, 0.5, 0.75, 1].map((p) => {
          const aF = type.indexOf('Down') === 0 ? f2 : f1;
          const bF = type.indexOf('Down') === 0 ? f1 : f2;
          const fAt = aF * Math.pow(bF / aF, p);
          return '  t=' + padL(nf(p * dur, 2), 6) + ' s  ' + padL(nf(fAt, 1), 8) + ' Hz';
        });
        extra += '\nTrajectory:\n' + pts.join('\n');
      }
      return [
        type + ' - ' + nf(dur, 2) + ' s at ' + nf(rate, 0) + ' Hz',
        '',
        desc,
        'Start / end    : ' + nf(f1, 1) + ' Hz -> ' + nf(f2, 1) + ' Hz (' + nf(r, 3) + 'x)',
        'Octaves moved  : ' + nf(oct, 2),
        'Samples        : ' + nf(dur * rate, 0),
        extra,
        '',
        'Expression (aevalsrc, t in seconds):',
        '  ' + expr,
        '',
        'Render:',
        cmd(['ffmpeg -hide_banner -y', '-f lavfi -i "aevalsrc=' + expr + ':d=' + nf(dur, 3) + ':s=' + nf(rate, 0) + '"', '-af "afade=t=in:d=0.005,alimiter=limit=0.9" -c:a pcm_s24le sfx.wav']),
        '',
        'For stereo width render twice with slightly different start frequencies (about 1.01x on the right channel) and merge with amerge.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-to-midi',
    group: GA,
    cat: 'audio',
    name: 'Frequency to MIDI Converter',
    desc: 'Convert measured or listed frequencies into MIDI note numbers, names, detune in cents and a ready note list.',
    fields: [
      { k: 'freqs', l: 'Frequencies (Hz, comma or space separated)', t: 'textarea', v: '82.41, 110.0, 146.83, 196.0, 246.94, 329.63', rows: 3 },
      { k: 'ref', l: 'A4 reference (Hz)', t: 'number', v: 440 },
      { k: 'dur', l: 'Note length (beats)', t: 'number', v: 1 },
      { k: 'bpm', l: 'Tempo (BPM)', t: 'number', v: 90 },
      { k: 'snap', l: 'Quantise to nearest semitone', t: 'select', opts: ['Yes', 'No'], v: 'Yes' },
      { k: 'level', l: 'Recorded peak (dBFS)', t: 'number', v: -6 }
    ],
    run: (v) => {
      const fs = nums(v.freqs);
      const list = fs.length ? fs.slice(0, 24) : [440];
      const ref = clamp(num(v.ref, 440), 380, 480);
      const dur = clamp(num(v.dur, 1), 0.0625, 64);
      const bpm = clamp(num(v.bpm, 90), 20, 320);
      const snap = txt(v.snap, 'Yes') !== 'No';
      const peak = clamp(num(v.level, -6), -60, 0);
      const vel = clamp(Math.round(127 * dbToLin(peak) / dbToLin(-6) * 0.78), 1, 127);
      const secs = dur * 60 / bpm;
      const rowsTxt = list.map((f, i) => {
        const mFloat = 69 + 12 * Math.log2(f / ref);
        const m = Math.round(mFloat);
        const cents = 1200 * Math.log2(f / midiToFreq(m, ref));
        return '  ' + padL(nf(i + 1, 0), 2) + '  ' + padL(nf(f, 3), 10) + ' Hz' + padL(nf(mFloat, 3), 11) + padL(snap ? nf(m, 0) : nf(mFloat, 2), 8) + '  ' + padR(noteName(m), 5) + padL(nf(cents, 1), 8) + ' ct';
      });
      const noteList = list.map((f) => {
        const m = 69 + 12 * Math.log2(f / ref);
        return snap ? noteName(Math.round(m)) + ':' + nf(dur, 3) : nf(Math.round(m), 0) + ':' + nf(dur, 3);
      }).join(' ');
      return [
        'Converted ' + list.length + ' frequency value(s) against A4 = ' + nf(ref, 2) + ' Hz',
        '',
        '   #      freq      MIDI float  target  note    detune',
        rowsTxt.join('\n'),
        '',
        'Formula   : MIDI = 69 + 12 x log2(f / ' + nf(ref, 2) + ')',
        'Detune    : cents = 1200 x log2(f / f_note)',
        'Resolution: one semitone = ' + nf(Math.pow(2, 1 / 12), 6) + ' x frequency, one cent = ' + nf(100 * (Math.pow(2, 1 / 1200) - 1), 3) + '%',
        '',
        'Note track for other tools:',
        '  ' + (snap ? 'Note names' : 'MIDI numbers') + ' -> ' + noteList,
        '',
        'Timing: ' + nf(dur, 2) + ' beat(s) at ' + nf(bpm, 0) + ' BPM = ' + nf(secs, 3) + ' s per note, total ' + nf(secs * list.length, 2) + ' s',
        'Velocity: peak ' + nf(peak, 1) + ' dBFS maps to about ' + nf(vel, 0) + '/127 (linear amplitude scaling)',
        '',
        'CSV export:',
        '  freq_hz,midi,note,cents,duration_s',
        list.map((f) => {
          const m = 69 + 12 * Math.log2(f / ref);
          const mr = Math.round(m);
          const c = 1200 * Math.log2(f / midiToFreq(mr, ref));
          return '  ' + nf(f, 3) + ',' + (snap ? nf(mr, 0) : nf(m, 3)) + ',' + noteName(mr) + ',' + nf(c, 1) + ',' + nf(secs, 3);
        }).join('\n'),
        '',
        'Pitch detection accuracy note: an FFT gives one bin of precision (' + nf(48000 / 2048, 2) + ' Hz at 2048/48k), so trust cents readings only after interpolating the peak or running autocorrelation.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-chords',
    group: GA,
    cat: 'audio',
    name: 'Chord Builder & Identifier',
    desc: 'Build any chord from a root and quality with inversions, or identify a set of notes against the common chord shapes.',
    fields: [
      { k: 'root', l: 'Root note', t: 'text', v: 'F#' },
      { k: 'quality', l: 'Chord quality', t: 'select', opts: ['major', 'minor', 'dominant 7', 'major 7', 'minor 7', 'diminished', 'augmented', 'sus2', 'sus4', 'minor 7 flat 5', 'diminished 7', 'add9'], v: 'minor 7' },
      { k: 'octave', l: 'Root octave', t: 'number', v: 3 },
      { k: 'inv', l: 'Inversion (0 = root position)', t: 'number', v: 0 },
      { k: 'notes', l: 'Or identify notes (optional)', t: 'text', v: '' },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 }
    ],
    run: (v) => {
      const QUAL = {
        major: [0, 4, 7],
        minor: [0, 3, 7],
        'dominant 7': [0, 4, 7, 10],
        'major 7': [0, 4, 7, 11],
        'minor 7': [0, 3, 7, 10],
        diminished: [0, 3, 6],
        augmented: [0, 4, 8],
        sus2: [0, 2, 7],
        sus4: [0, 5, 7],
        'minor 7 flat 5': [0, 3, 6, 10],
        'diminished 7': [0, 3, 6, 9],
        add9: [0, 4, 7, 14]
      };
      const detectedNotes = tokens(v.notes);
      const detected = detectedNotes.map(parseNote).filter((x) => x != null);
      if (detected.length >= 2) {
        const pcs = detected.map((m) => ((m % 12) + 12) % 12);
        const rootPc = pcs[0];
        let best = null;
        Object.keys(QUAL).forEach((q) => {
          const iv = QUAL[q];
          const target = iv.map((x) => ((rootPc + x) % 12 + 12) % 12);
          const hit = target.filter((pc) => pcs.indexOf(pc) >= 0).length;
          const miss = pcs.filter((pc) => target.indexOf(pc) < 0).length;
          const score = hit - miss * 1.5 - Math.abs(iv.length - pcs.length) * 0.5;
          if (!best || score > best.score) best = { q, score, hit, miss, target };
        });
        const names = detected.map((m) => noteName(m));
        return [
          'Notes given: ' + names.join(' '),
          'Pitch classes: ' + pcs.map((pc) => NOTE_NAMES[pc]).join(' '),
          '',
          best ? 'Best match: ' + NOTE_NAMES[rootPc] + ' ' + best.q + '  (' + best.hit + ' of ' + best.target.length + ' chord tones present, ' + best.miss + ' outside)' : '',
          '',
          'Interpretation notes',
          '  - With ' + pcs.length + ' pitch classes the match is ' + (pcs.length >= 3 ? 'usually unique' : 'ambiguous') + '; two notes fit several chords.',
          '  - An inversion keeps the same pitch classes, so the lowest note only hints at the bass, not the chord name.',
          '  - Detected ' + pcs.length + ' distinct pitch classes, so extended chords (9, 11, 13) cannot be confirmed from this set.',
          '',
          'Frequency of each note:',
          detected.map((m, i) => '  ' + padR(names[i], 5) + padL(nf(midiToFreq(m, 440), 2), 9) + ' Hz  (MIDI ' + nf(m, 0) + ')').join('\n')
        ].join('\n');
      }
      const rootMidi = parseNote(txt(v.root, 'C') + nf(clamp(num(v.octave, 3), -1, 8), 0));
      const oct = clamp(num(v.octave, 3), -1, 8);
      const root = parseNote(txt(v.root, 'C') + String(oct));
      const q = QUAL[txt(v.quality, 'major')] ? txt(v.quality, 'major') : 'major';
      const iv = QUAL[q];
      const base = root == null ? rootMidi : root;
      const inv = clamp(Math.round(num(v.inv, 0)), 0, iv.length - 1);
      const notesMidi = iv.map((x, i) => base + x + (i < inv ? 12 : 0));
      const freqs = notesMidi.map((m) => midiToFreq(m, 440));
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const intervals = iv.map((x, i) => '  ' + padR(NOTE_NAMES[((base + x) % 12 + 12) % 12], 4) + padL(nf(x, 0), 4) + ' semitones' + padL(nf(1200 * Math.log2(Math.pow(2, x / 12)), 0), 8) + ' cents');
      const name = NOTE_NAMES[((base % 12) + 12) % 12] + (q === 'major' ? '' : q === 'minor' ? 'm' : q === 'dominant 7' ? '7' : q === 'major 7' ? 'maj7' : q === 'minor 7' ? 'm7' : q === 'diminished' ? 'dim' : q === 'augmented' ? 'aug' : q === 'sus2' ? 'sus2' : q === 'sus4' ? 'sus4' : q === 'minor 7 flat 5' ? 'm7b5' : q === 'diminished 7' ? 'dim7' : 'add9');
      return [
        'Chord: ' + name + (inv > 0 ? ' / ' + NOTE_NAMES[(notesMidi[0] % 12 + 12) % 12] + ' (inversion ' + nf(inv, 0) + ')' : ''),
        '',
        'Voicing (MIDI / note / Hz):',
        notesMidi.map((m, i) => '  ' + padL(nf(m, 0), 4) + '  ' + padR(noteName(m), 5) + padL(nf(freqs[i], 2), 10) + ' Hz').join('\n'),
        '',
        'Intervals from the root:',
        intervals.join('\n'),
        '',
        'Span: ' + nf(freqs[freqs.length - 1] - freqs[0], 2) + ' Hz, ratio ' + nf(freqs[freqs.length - 1] / freqs[0], 3) + 'x',
        'Lowest note ' + noteName(notesMidi[0]) + ' at ' + nf(freqs[0], 2) + ' Hz; keep chord voicings above about 80 Hz to avoid mud.',
        '',
        'Sustain the chord:',
        cmd(['ffmpeg -hide_banner -y'].concat(freqs.map((f, i) => '-f lavfi -i "sine=frequency=' + nf(f, 2) + ':duration=4:sample_rate=' + nf(rate, 0) + '"')).concat([
          '-filter_complex "' + freqs.map((f, i) => '[' + i + ':a]volume=' + nf(0.8 / freqs.length, 3) + '[c' + i + ']').join(';') + ';' + freqs.map((f, i) => '[c' + i + ']').join('') + 'amix=inputs=' + freqs.length + ':normalize=0,afade=t=out:st=3:d=1[out]"',
          '-map "[out]" -c:a pcm_s24le chord.wav'
        ])),
        '',
        'A major third is ' + nf(1200 * Math.log2(5 / 4), 0) + ' cents in just intonation versus ' + nf(400, 0) + ' in equal temperament; the 14-cent gap is why choirs and string quartets drift toward pure intervals.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-loop',
    group: GA,
    cat: 'audio',
    name: 'Seamless Loop Length Solver',
    desc: 'Fit a musically exact loop into whole samples, measure the resulting tempo error and set a click-free crossfade.',
    fields: [
      { k: 'bpm', l: 'Target tempo (BPM)', t: 'number', v: 92 },
      { k: 'bars', l: 'Loop length (bars)', t: 'number', v: 8 },
      { k: 'beats', l: 'Beats per bar', t: 'select', opts: ['4', '3', '6', '7'], v: '4' },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 48000 },
      { k: 'xfade', l: 'Crossfade (ms)', t: 'number', v: 25 },
      { k: 'reps', l: 'Repeats for the render', t: 'number', v: 8 },
      { k: 'src', l: 'Loop file', t: 'text', v: 'loop.wav' }
    ],
    run: (v) => {
      const bpm = clamp(num(v.bpm, 92), 20, 400);
      const bars = clamp(Math.round(num(v.bars, 8)), 1, 512);
      const beats = clamp(num(v.beats, 4), 1, 16);
      const rate = clamp(num(v.rate, 48000), 8000, 192000);
      const xf = clamp(num(v.xfade, 25), 0, 2000);
      const reps = clamp(Math.round(num(v.reps, 8)), 1, 999);
      const exactSec = bars * beats * 60 / bpm;
      const exactSmp = exactSec * rate;
      const intSmp = Math.round(exactSmp);
      const fittedSec = intSmp / rate;
      const fittedBpm = 60 * bars * beats / fittedSec;
      const cents = 1200 * Math.log2(fittedBpm / bpm);
      const xfSmp = Math.round(xf * rate / 1000);
      const fadeInSec = xf / 1000;
      const repsDur = fittedSec * reps;
      return [
        'Loop: ' + nf(bars, 0) + ' bars of ' + nf(beats, 0) + '/4 at ' + nf(bpm, 3) + ' BPM',
        '',
        'Exact musical length : ' + nf(exactSec, 6) + ' s',
        'Exact samples        : ' + nf(exactSmp, 3) + ' (' + (Math.abs(exactSmp - intSmp) > 0.001 ? 'not an integer' : 'already integer') + ')',
        'Fitted samples       : ' + nf(intSmp, 0),
        'Fitted length        : ' + nf(fittedSec, 6) + ' s',
        'Fitted tempo         : ' + nf(fittedBpm, 4) + ' BPM',
        'Tempo error          : ' + nf(fittedBpm - bpm, 4) + ' BPM = ' + nf(cents, 2) + ' cents  (' + (Math.abs(cents) < 1 ? 'inaudible' : Math.abs(cents) < 5 ? 'borderline' : 'audible drift over many bars') + ')',
        '',
        'Crossfade  : ' + nf(xf, 1) + ' ms = ' + nf(xfSmp, 0) + ' samples',
        'Overlap range: last ' + nf(xf, 1) + ' ms against the first ' + nf(xf, 1) + ' ms',
        'Total clicksafe span: ' + nf(fittedSec - fadeInSec, 4) + ' s per cycle',
        '',
        'Render ' + nf(reps, 0) + ' repeats: ' + nf(repsDur, 2) + ' s (' + hms(repsDur) + ')',
        'Size at 24-bit stereo: ' + bytes(repsDur * rate * 6),
        '',
        'Tightest loop (equal-power crossfade in the sample domain):',
        cmd([
          'ffmpeg -hide_banner -y -i "' + txt(v.src, 'loop.wav') + '"',
          '-filter_complex "[0:a]atrim=0:' + nf(fittedSec, 6) + ',asetpts=N/SR/TB,afade=t=in:st=0:d=' + nf(fadeInSec, 4) + ',afade=t=out:st=' + nf(Math.max(0, fittedSec - fadeInSec), 4) + ':d=' + nf(fadeInSec, 4) + '[a];[a]aloop=loop=' + (reps - 1) + ':size=' + nf(intSmp, 0) + ',atrim=0:' + nf(repsDur, 4) + '[out]"',
          '-map "[out]" -c:a pcm_s24le loop-' + nf(reps, 0) + 'x.wav'
        ]),
        '',
        'Alternative without re-rendering:',
        '  ffmpeg -stream_loop ' + (reps - 1) + ' -i "' + txt(v.src, 'loop.wav') + '" -c copy loop-long.wav',
        '',
        'If the tempo error is not acceptable, stretch the source with atempo=' + nf(fittedBpm / bpm, 6) + ' before trimming so the musical grid and the sample grid agree.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-abx',
    group: GA,
    cat: 'audio',
    name: 'ABX Blind Test Statistics',
    desc: 'Score a listening test: exact binomial p-value, confidence interval, chance-corrected score and the trials needed to prove a difference.',
    fields: [
      { k: 'trials', l: 'Trials completed', t: 'number', v: 20 },
      { k: 'correct', l: 'Correct identifications', t: 'number', v: 15 },
      { k: 'alpha', l: 'Significance level', t: 'select', opts: ['0.05', '0.01', '0.001'], v: '0.05' },
      { k: 'hyp', l: 'Hypothesis', t: 'select', opts: ['Two-tailed (difference exists)', 'One-tailed (better than chance)'], v: 'One-tailed (better than chance)' }
    ],
    run: (v) => {
      const n = clamp(Math.round(num(v.trials, 20)), 2, 5000);
      const k = clamp(Math.round(num(v.correct, 15)), 0, n);
      const alpha = clamp(num(v.alpha, 0.05), 0.0001, 0.2);
      const two = txt(v.hyp, '').indexOf('Two') === 0;
      const lgamma = (x) => {
        const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
        if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
        const z = x - 1;
        let a = 0.99999999999980993;
        for (let i = 0; i < g.length; i += 1) a += g[i] / (z + i + 1);
        const t = z + g.length - 0.5;
        return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
      };
      const logChoose = (a, b) => lgamma(a + 1) - lgamma(b + 1) - lgamma(a - b + 1);
      const binTail = (a, b) => {
        let s = 0;
        for (let i = b; i <= a; i += 1) s += Math.exp(logChoose(a, i) - a * Math.LN2);
        return Math.min(1, s);
      };
      const pOne = binTail(n, k);
      const pTwo = Math.min(1, 2 * pOne);
      const p = two ? pTwo : pOne;
      const rate = k / n;
      const chance = 0.5;
      const score = 0.5 + (rate - chance) / (1 - chance) * 0.5;
      const se = Math.sqrt(rate * (1 - rate) / n);
      const z = se > 0 ? (rate - chance) / Math.sqrt(chance * (1 - chance) / n) : 0;
      const z95 = 1.959964 * Math.sqrt(rate * (1 - rate) / n + 1 / (2 * n));
      const wilson = (() => {
        const p0 = rate;
        const denom = 1 + 1.959964 * 1.959964 / n;
        const c = (p0 + 1.959964 * 1.959964 / (2 * n)) / denom;
        const half = 1.959964 * Math.sqrt(p0 * (1 - p0) / n + 1.959964 * 1.959964 / (4 * n * n)) / denom;
        return [Math.max(0, c - half), Math.min(1, c + half)];
      })();
      const kReq = Math.ceil(n / 2 + 1.6449 * Math.sqrt(n) / 2);
      const mde = (1.6449 + 0.8416) * Math.sqrt(0.25 / n);
      const verdict = p < alpha ? 'PASS - listeners heard a difference' : 'FAIL - result is consistent with guessing';
      return [
        'ABX result: ' + nf(k, 0) + '/' + nf(n, 0) + ' correct = ' + pct(rate * 100, 1),
        '',
        'Exact binomial p-value (chance = 0.5): ' + (p < 0.0001 ? '< 0.0001' : nf(p, 4)) + '  [' + (two ? 'two' : 'one') + '-tailed]',
        'Significance level                    : ' + nf(alpha, 3),
        'Verdict                               : ' + verdict,
        'Confidence interval (Wilson 95%)      : ' + pct(wilson[0] * 100, 1) + ' to ' + pct(wilson[1] * 100, 1),
        'Standard error of the score           : ' + pct(se * 100, 2),
        'z score                               : ' + nf(z, 2) + ' (needs about 1.645 for one-tailed 0.05)',
        '',
        'Chance-corrected performance: ' + pct(score * 100, 1) + ' of the way from guessing to perfect',
        'For this run the pass mark was ' + nf(kReq, 0) + '/' + nf(n, 0) + ' correct for one-tailed 0.05.',
        '',
        'Planning: to have 80% power at a true rate of 0.65 you need roughly ' + nf(Math.ceil(Math.pow((1.6449 * 0.5 + 0.8416 * Math.sqrt(0.65 * 0.35)) / 0.15, 2)), 0) + ' trials.',
        'With ' + nf(n, 0) + ' trials the smallest reliable advantage you can detect is about ' + nf(mde * 100, 1) + ' percentage points above chance, so a handful of trials proves nothing.',
        '',
        'Hardware differencing art: the first A/B difference disappears once the reference is forgotten - listen to the same passage, decide quickly, and always run the identical sample on both sides.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-audio-dtmf',
    group: GA,
    cat: 'audio',
    name: 'DTMF Tone Dial Generator',
    desc: 'Map digits to their low/high frequency pairs, time the bursts and build a mixed, gap-separated dial sequence.',
    fields: [
      { k: 'digits', l: 'Digits to dial', t: 'text', v: '9876543210' },
      { k: 'on', l: 'Tone on (ms)', t: 'number', v: 80 },
      { k: 'off', l: 'Gap (ms)', t: 'number', v: 70 },
      { k: 'level', l: 'Amplitude (dBFS per tone)', t: 'number', v: -12 },
      { k: 'rate', l: 'Sample rate (Hz)', t: 'number', v: 8000 }
    ],
    run: (v) => {
      const DT = {
        1: [697, 1209], 2: [697, 1336], 3: [697, 1477], A: [697, 1633],
        4: [770, 1209], 5: [770, 1336], 6: [770, 1477], B: [770, 1633],
        7: [852, 1209], 8: [852, 1336], 9: [852, 1477], C: [852, 1633],
        '*': [941, 1209], 0: [941, 1336], '#': [941, 1477], D: [941, 1633]
      };
      const raw = String(v.digits == null ? '' : v.digits).toUpperCase().replace(/[^0-9A-D*#]/g, '');
      const ds = raw.length ? raw.slice(0, 40).split('') : ['5'];
      const on = clamp(num(v.on, 80), 10, 2000);
      const off = clamp(num(v.off, 70), 0, 2000);
      const lvl = clamp(num(v.level, -12), -40, 0);
      const rate = clamp(num(v.rate, 8000), 4000, 48000);
      const amp = dbToLin(lvl);
      const total = ds.length * on + (ds.length - 1) * off;
      const rowsTxt = ds.map((d, i) => {
        const p = DT[d] || DT['5'];
        const t = i * (on + off);
        return '  ' + padL(nf(i + 1, 0), 2) + '  ' + padR(d, 3) + padL(nf(p[0], 0), 7) + ' Hz' + padL(nf(p[1], 0), 7) + ' Hz' + padL(nf(t, 0), 8) + ' ms' + padL(nf(t * rate / 1000, 0), 9) + ' smp';
      });
      const uniq = [];
      ds.forEach((d) => { if (uniq.indexOf(d) < 0) uniq.push(d); });
      const chains = ds.slice(0, 12).map((d, i) => {
        const p = DT[d] || DT['5'];
        return '-f lavfi -i "sine=frequency=' + p[0] + ':duration=' + nf(on / 1000, 3) + ':sample_rate=' + nf(rate, 0) + '" -f lavfi -i "sine=frequency=' + p[1] + ':duration=' + nf(on / 1000, 3) + ':sample_rate=' + nf(rate, 0) + '"';
      });
      const filters = [];
      for (let i = 0; i < Math.min(12, ds.length); i += 1) {
        const delay = Math.round(i * (on + off));
        filters.push('[' + (i * 2) + ':a][' + (i * 2 + 1) + ':a]amix=inputs=2:normalize=0,volume=' + nf(amp, 3) + ',adelay=' + delay + ':all=1[d' + i + ']');
      }
      filters.push(ds.slice(0, 12).map((d, i) => '[d' + i + ']').join('') + 'amix=inputs=' + Math.min(12, ds.length) + ':normalize=0,highpass=f=300,lowpass=f=3400[out]');
      return [
        'DTMF sequence: ' + ds.join(' ') + '  (' + ds.length + ' digit(s), ' + uniq.length + ' unique)',
        '',
        '   #  key    low      high     start    sample',
        rowsTxt.join('\n'),
        '',
        'Total duration : ' + nf(total, 0) + ' ms (tones ' + nf(on, 0) + ' ms + gaps ' + nf(off, 0) + ' ms)',
        'Duty cycle     : ' + pct(safeDiv(on, on + off) * 100, 1),
        'Tone level     : ' + nf(lvl, 1) + ' dBFS each = ' + nf(amp, 3) + ' linear; summed pair peaks at ' + nf(amp * 2, 3) + ' (' + nf(20 * Math.log10(Math.min(1, amp * 2)), 2) + ' dBFS)',
        'Samples        : ' + nf(total * rate / 1000, 0) + ' at ' + nf(rate, 0) + ' Hz',
        '',
        'Spec limits (ITU-T Q.24): frequency tolerance +-1.5%, reject offset +-3.5%, minimum tone 40 ms, interdigit gap at least 40 ms. Your ' + nf(on, 0) + '/' + nf(off, 0) + ' ms pair is ' + (on >= 40 && off >= 40 ? 'compliant' : 'outside the recommended minimum') + '.',
        '',
        'Render (first ' + Math.min(12, ds.length) + ' digits):',
        cmd(['ffmpeg -hide_banner -y'].concat(chains).concat(['-filter_complex "' + filters.join(';') + '"', '-map "[out]" -c:a pcm_s16le dtmf.wav'])),
        '',
        'Decoding side: Goertzel detectors at exactly the eight DTMF frequencies, each needing about 20 ms of samples to separate the pair. A 205 Hz gap between the low group and the high group is what lets the decoder tell rows from columns.'
      ].join('\n');
    }
  });

  /* ================================================================== */
  /* VIDEO                                                              */
  /* ================================================================== */

  const bppFor = (w, h, crf) => 0.09 * Math.pow(2, (23 - crf) / 6) * Math.pow((1920 * 1080) / Math.max(1, w * h), 0.25);
  const vidKbps = (w, h, fps, crf) => Math.max(40, bppFor(w, h, crf) * w * h * fps / 1000);
  const PRESET_SPEED = {
    ultrafast: 4.2, superfast: 2.6, veryfast: 1.7, faster: 1.15, fast: 0.8,
    medium: 0.55, slow: 0.3, slower: 0.18, veryslow: 0.1
  };
  const ASPECTS = { '16:9': 16 / 9, '9:16': 9 / 16, '1:1': 1, '4:5': 0.8, '4:3': 4 / 3, '3:2': 1.5, '21:9': 21 / 9 };
  const even = (n) => Math.max(2, Math.round((fin(n) ? n : 2) / 2) * 2);
  const vidSize = (kbps, dur) => (kbps * 1000 * Math.max(0, dur)) / 8;

  add({
    id: 'b18-qt-video-compress',
    group: GV,
    cat: 'video',
    name: 'Compression Size & CRF Planner',
    desc: 'Estimate output bitrate and file size from resolution, frame rate and CRF, with encode time and a libx264 command.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 1920 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 1080 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 240 },
      { k: 'crf', l: 'CRF (14-32)', t: 'number', v: 23 },
      { k: 'preset', l: 'Encoder preset', t: 'select', opts: ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow'], v: 'medium' },
      { k: 'abr', l: 'Audio bitrate (kbps)', t: 'number', v: 128 },
      { k: 'src', l: 'Input file', t: 'text', v: 'source.mp4' }
    ],
    run: (v) => {
      const w = clamp(Math.round(num(v.w, 1920) / 2) * 2, 64, 7680);
      const h = clamp(Math.round(num(v.h, 1080) / 2) * 2, 64, 4320);
      const fps = clamp(num(v.fps, 30), 1, 240);
      const dur = clamp(num(v.dur, 0), 0, 86400);
      const crf = clamp(num(v.crf, 23), 0, 51);
      const preset = PRESET_SPEED[txt(v.preset, 'medium')] ? txt(v.preset, 'medium') : 'medium';
      const abr = clamp(num(v.abr, 128), 32, 512);
      const vk = vidKbps(w, h, fps, crf);
      const total = vk + abr;
      const size = vidSize(total, dur);
      const speed = PRESET_SPEED[preset];
      const encTime = dur / speed;
      const pixels = w * h;
      const bpp = bppFor(w, h, crf);
      const src = txt(v.src, 'input.mp4');
      return [
        'Encode plan: ' + nf(w, 0) + 'x' + nf(h, 0) + ' at ' + nf(fps, 2) + ' fps, CRF ' + nf(crf, 1) + ', preset ' + preset,
        '',
        'Pixel rate        : ' + nf(pixels * fps / 1e6, 2) + ' MPixel/s (' + nf(pixels / 1e6, 2) + ' MP per frame)',
        'Bits per pixel    : ' + nf(bpp, 4) + ' (empirical H.264 model)',
        'Video bitrate     : ' + nf(vk, 0) + ' kbps',
        'Audio bitrate     : ' + nf(abr, 0) + ' kbps',
        'Total bitrate     : ' + nf(total, 0) + ' kbps = ' + nf(total / 8000, 3) + ' MB/s',
        'Estimated size    : ' + bytes(size) + '  (' + nf(size / 1048576, 2) + ' MiB)',
        'Per minute        : ' + bytes(vidSize(total, 60)),
        '',
        'Encode speed      : ~' + nf(speed, 2) + 'x realtime on a modern desktop CPU',
        'Encode time       : ~' + hms(encTime, 0) + ' for ' + hms(dur, 0) + ' of footage',
        'CRF sanity        : ' + (crf <= 18 ? 'visually lossless, large files' : crf <= 23 ? 'high quality, the usual web default' : crf <= 28 ? 'good for previews and mobile' : 'small files with visible blocking') + '',
        '',
        'Command:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-c:v libx264 -preset ' + preset + ' -crf ' + nf(crf, 1),
          '-pix_fmt yuv420p -profile:v high -level 4.1',
          '-c:a aac -b:a ' + nf(abr, 0) + 'k -movflags +faststart',
          '"out-' + nf(w, 0) + 'p.mp4"'
        ]),
        '',
        'If size is the hard constraint rather than quality, switch to a two-pass bitrate encode at ' + nf(vk * 0.9, 0) + ' kbps; CRF spends bits where the picture asks for them, which is usually the better trade.',
        'Resolution scaling note: dropping to ' + nf(even(w / 2), 0) + 'x' + nf(even(h / 2), 0) + ' cuts pixel count by 75% and typically halves the bitrate at the same CRF.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-convert',
    group: GV,
    cat: 'video',
    name: 'Container & Codec Converter',
    desc: 'Choose codec and container combinations that actually work, estimate the size and get a compliant conversion command.',
    fields: [
      { k: 'codec', l: 'Target video codec', t: 'select', opts: ['h264', 'h265', 'vp9', 'av1', 'prores'], v: 'h264' },
      { k: 'container', l: 'Container', t: 'select', opts: ['mp4', 'mkv', 'webm', 'mov'], v: 'mp4' },
      { k: 'crf', l: 'Quality (CRF)', t: 'number', v: 22 },
      { k: 'w', l: 'Width', t: 'number', v: 1920 },
      { k: 'h', l: 'Height', t: 'number', v: 1080 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 25 },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 90 },
      { k: 'src', l: 'Input file', t: 'text', v: 'clip.mov' }
    ],
    run: (v) => {
      const codec = txt(v.codec, 'h264');
      const cont = txt(v.container, 'mp4');
      const crf = clamp(num(v.crf, 22), 0, 63);
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const fps = clamp(num(v.fps, 25), 1, 240);
      const dur = clamp(num(v.dur, 0), 0, 86400);
      const enc = { h264: 'libx264', h265: 'libx265', vp9: 'libvpx-vp9', av1: 'libsvtav1', prores: 'prores_ks' }[codec] || 'libx264';
      const compatible = {
        h264: ['mp4', 'mkv', 'mov'],
        h265: ['mp4', 'mkv', 'mov'],
        vp9: ['webm', 'mkv', 'mp4'],
        av1: ['mp4', 'mkv', 'webm'],
        prores: ['mov', 'mkv']
      }[codec] || ['mp4'];
      const ok = compatible.indexOf(cont) >= 0;
      const audio = cont === 'webm' ? 'libopus -b:a 96k' : cont === 'mov' && codec === 'prores' ? 'pcm_s24le' : 'aac -b:a 160k';
      const quality = codec === 'prores' ? clamp(140000 + (32 - Math.min(32, crf)) * 12000, 100000, 900000) : vidKbps(w, h, fps, codec === 'h265' || codec === 'av1' ? crf + 3 : codec === 'vp9' ? crf + 2 : crf);
      const size = vidSize(quality + 160, dur);
      const pixel = codec === 'h264' ? 'yuv420p' : codec === 'h265' ? 'yuv420p10le' : codec === 'prores' ? 'yuv422p10le' : 'yuv420p';
      const qArg = codec === 'vp9' ? '-crf ' + nf(clamp(crf, 0, 63), 0) + ' -b:v 0' : codec === 'av1' ? '-crf ' + nf(clamp(crf, 0, 63), 0) + ' -preset 6' : codec === 'prores' ? '-profile:v 3 -vendor apl0' : '-crf ' + nf(clamp(crf, 0, 51), 1) + ' -preset medium';
      return [
        cont.toUpperCase() + ' container with ' + codec.toUpperCase() + ' video',
        '',
        'Compatibility    : ' + (ok ? 'valid pairing' : 'NOT valid - ' + codec + ' does not belong in ' + cont + '. Allowed: ' + compatible.join(', ')),
        'Encoder          : ' + enc,
        'Pixel format     : ' + pixel,
        'Quality control  : ' + qArg,
        'Estimated bitrate: ' + nf(quality, 0) + ' kbps',
        'Estimated size   : ' + bytes(size) + ' for ' + hms(dur),
        '',
        'Browser support: H.264/MP4 plays everywhere; VP9/WebM covers Chrome and Firefox; HEVC in MP4 is limited on Android and desktop Chrome; AV1 needs a recent browser.',
        '',
        'Command:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + txt(v.src, 'clip.mov') + '"',
          '-c:v ' + enc + ' ' + qArg + ' -pix_fmt ' + pixel,
          (cont === 'mp4' ? '-movflags +faststart' : ''),
          '-c:a ' + audio + ' -ar 48000',
          '"out.' + cont + '"'
        ]),
        '',
        'Stream copy is free when the source already uses the target codec:',
        '  ffmpeg -i in.' + cont + ' -c copy out.' + cont + '   (instant, no quality loss, no rescale possible)',
        ok ? '' : 'Fix the pairing before encoding; a container that cannot hold the stream either fails outright or silently remuxes to something else.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-video-screenshot',
    group: GV,
    cat: 'video',
    name: 'Frame Grab & Still Export',
    desc: 'Pull a clean still at any timestamp, set the exact size and quality, and preview the file you will get.',
    fields: [
      { k: 't', l: 'Timestamp (s or mm:ss)', t: 'text', v: '12.5' },
      { k: 'w', l: 'Output width (px)', t: 'number', v: 1920 },
      { k: 'aspect', l: 'Aspect', t: 'select', opts: ['16:9', '9:16', '1:1', '4:5', '4:3'], v: '16:9' },
      { k: 'fmt', l: 'Format', t: 'select', opts: ['jpg', 'png', 'webp'], v: 'jpg' },
      { k: 'q', l: 'Quality (2 best - 31 worst for jpg)', t: 'number', v: 2 },
      { k: 'count', l: 'Number of stills', t: 'number', v: 1 },
      { k: 'src', l: 'Video file', t: 'text', v: 'clip.mp4' }
    ],
    run: (v) => {
      const raw = String(v.t == null ? '' : v.t).trim();
      const tc = raw.indexOf(':') >= 0 ? tsec('00:' + raw) : num(raw, 0);
      const t = clamp(fin(tc) ? tc : 0, 0, 86400);
      const w = clamp(even(num(v.w, 1920)), 32, 7680);
      const ar = ASPECTS[txt(v.aspect, '16:9')] || 16 / 9;
      const h = even(w / ar);
      const fmt = txt(v.fmt, 'jpg');
      const q = clamp(num(v.q, 2), 1, 31);
      const count = clamp(Math.round(num(v.count, 1)), 1, 50);
      const factor = fmt === 'png' ? 1.4 : fmt === 'webp' ? 0.16 : 0.18 * Math.pow(1.06, q);
      const est = w * h * factor;
      const seek = raw.indexOf(':') >= 0 ? raw : nf(t, 3);
      return [
        'Still export at ' + hms(t, 3) + ' - ' + nf(w, 0) + 'x' + nf(h, 0) + ' ' + fmt.toUpperCase(),
        '',
        'Frame number at 30 fps: ' + nf(t * 30, 0) + ', at 25 fps: ' + nf(t * 25, 0), 
        'Pixel count          : ' + nf(w * h / 1e6, 2) + ' MP',
        'Estimated file size  : ' + bytes(est) + ' per still, ' + bytes(est * count) + ' for ' + nf(count, 0),
        'Quality              : ' + (fmt === 'jpg' ? 'q=' + nf(q, 0) + ' (lower is better; 2-4 for delivery, 8-12 for thumbnails)' : fmt === 'png' ? 'lossless, larger file' : 'WebP, about 30% smaller than jpg at equal quality'),
        '',
        'Single frame:',
        cmd(['ffmpeg -hide_banner -y -ss ' + seek + ' -i "' + txt(v.src, 'clip.mp4') + '"', '-frames:v 1 -vf "scale=' + nf(w, 0) + ':' + nf(h, 0) + ':flags=lanczos" -q:v ' + nf(q, 0), '"still.' + fmt + '"']),
        count > 1 ? 'Evenly spaced set (' + nf(count, 0) + ' stills, one every 10 s from this point):' : '',
        count > 1 ? cmd(['ffmpeg -hide_banner -y -ss ' + seek + ' -i "' + txt(v.src, 'clip.mp4') + '"', '-vf "fps=1/10,scale=' + nf(w, 0) + ':' + nf(h, 0) + '" -q:v ' + nf(q, 0) + ' "still-%03d.' + fmt + '"']) : '',
        '',
        'Accuracy note: -ss before -i seeks by keyframe and is fast; for a frame-exact grab put -ss after -i, which decodes from the start.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-video-crop',
    group: GV,
    cat: 'video',
    name: 'Crop Geometry Solver',
    desc: 'Work out pixel-exact crop boxes for any aspect ratio, with even-number rounding and the matching crop filter.',
    fields: [
      { k: 'iw', l: 'Source width', t: 'number', v: 3840 },
      { k: 'ih', l: 'Source height', t: 'number', v: 2160 },
      { k: 'aspect', l: 'Target aspect', t: 'select', opts: ['16:9', '9:16', '1:1', '4:5', '4:3', '21:9', 'custom'], v: '9:16' },
      { k: 'cw', l: 'Custom width (0 = derive)', t: 'number', v: 0 },
      { k: 'ch', l: 'Custom height (0 = derive)', t: 'number', v: 0 },
      { k: 'anchor', l: 'Anchor', t: 'select', opts: ['centre', 'top', 'bottom', 'left', 'right', 'top-left'], v: 'centre' },
      { k: 'fill', l: 'If the source is smaller', t: 'select', opts: ['Crop as large as possible', 'Refuse'], v: 'Crop as large as possible' }
    ],
    run: (v) => {
      const iw = clamp(Math.round(num(v.iw, 1920)), 16, 16384);
      const ih = clamp(Math.round(num(v.ih, 1080)), 16, 16384);
      const arName = txt(v.aspect, '16:9');
      const custom = arName === 'custom';
      const cwIn = Math.max(0, num(v.cw, 0));
      const chIn = Math.max(0, num(v.ch, 0));
      let cw;
      let ch;
      if (custom) {
        cw = cwIn > 0 ? cwIn : iw;
        ch = chIn > 0 ? chIn : ih;
        if (cwIn > 0 && chIn === 0) ch = cw / (iw / ih);
        if (chIn > 0 && cwIn === 0) cw = ch * (iw / ih);
      } else {
        const ar = ASPECTS[arName] || 16 / 9;
        if (iw / ih > ar) {
          ch = ih;
          cw = ih * ar;
        } else {
          cw = iw;
          ch = iw / ar;
        }
        if (iw / ih < ar && cw < 2) cw = iw;
      }
      cw = clamp(even(Math.min(cw, iw)), 2, iw);
      ch = clamp(even(Math.min(ch, ih)), 2, ih);
      const anchor = txt(v.anchor, 'centre');
      const xMap = { centre: '(iw-ow)/2', top: '(iw-ow)/2', bottom: '(iw-ow)/2', left: '0', right: 'iw-ow', 'top-left': '0' };
      const yMap = { centre: '(ih-oh)/2', top: '0', bottom: 'ih-oh', left: '(ih-oh)/2', right: '(ih-oh)/2', 'top-left': '0' };
      const xExpr = xMap[anchor] || '(iw-ow)/2';
      const yExpr = yMap[anchor] || '(ih-oh)/2';
      const xPx = anchor === 'left' || anchor === 'top-left' ? 0 : anchor === 'right' ? iw - cw : Math.round((iw - cw) / 2);
      const yPx = anchor === 'top' || anchor === 'top-left' ? 0 : anchor === 'bottom' ? ih - ch : Math.round((ih - ch) / 2);
      const outAr = cw / ch;
      return [
        'Crop ' + nf(iw, 0) + 'x' + nf(ih, 0) + ' (' + nf(iw / ih, 3) + ':1) to ' + nf(cw, 0) + 'x' + nf(ch, 0) + ' (' + nf(outAr, 3) + ':1)',
        '',
        'Box     : x=' + nf(xPx, 0) + ' y=' + nf(yPx, 0) + ' w=' + nf(cw, 0) + ' h=' + nf(ch, 0),
        'Anchor  : ' + anchor,
        'Kept    : ' + pct(cw * ch / (iw * ih) * 100, 1) + ' of the original pixels',
        'Discard : ' + nf(iw * ih - cw * ch, 0) + ' pixels',
        'Even size: ' + (cw % 2 === 0 && ch % 2 === 0 ? 'yes - required by yuv420p, otherwise chroma shifts by one pixel' : 'no, rounding applied'),
        'Aspect error: ' + nf((outAr - (custom ? (cwIn && chIn ? cwIn / chIn : outAr) : (ASPECTS[arName] || 16 / 9))) * 100, 3) + '%',
        '',
        'Filter:',
        '  crop=' + nf(cw, 0) + ':' + nf(ch, 0) + ':' + xExpr + ':' + yExpr,
        cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "crop=' + nf(cw, 0) + ':' + nf(ch, 0) + ':' + xExpr + ':' + yExpr + '" -c:v libx264 -crf 18 -pix_fmt yuv420p out.mp4']),
        '',
        'Expression form keeps the crop correct if the input changes size: -vf "crop=ih*' + nf(outAr, 4) + ':ih" crops the widest band that fits.',
        'For a moving crop, animate the offsets: crop=' + nf(cw, 0) + ':' + nf(ch, 0) + ':x=\'(iw-ow)*t/' + nf(10, 0) + '\':y=(ih-oh)/2'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-audio-track',
    group: GV,
    cat: 'video',
    name: 'Audio Track Mapper',
    desc: 'Add, replace or strip a video audio track, offset it for sync and keep the stream copy when possible.',
    fields: [
      { k: 'mode', l: 'Action', t: 'select', opts: ['Replace audio', 'Add as second track', 'Remove audio', 'Mute to silent'], v: 'Replace audio' },
      { k: 'offset', l: 'Audio offset (ms, + delays audio)', t: 'number', v: 0 },
      { k: 'codec', l: 'Audio codec', t: 'select', opts: ['aac', 'copy', 'opus', 'mp3'], v: 'aac' },
      { k: 'br', l: 'Audio bitrate (kbps)', t: 'number', v: 192 },
      { k: 'vdur', l: 'Video length (s)', t: 'number', v: 300 },
      { k: 'adur', l: 'New audio length (s)', t: 'number', v: 297.5 }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'Replace audio');
      const off = clamp(num(v.offset, 0), -600000, 600000);
      const codec = txt(v.codec, 'aac');
      const br = clamp(num(v.br, 192), 32, 512);
      const vd = Math.max(0, num(v.vdur, 0));
      const ad = Math.max(0, num(v.adur, 0));
      const offsetSec = off / 1000;
      const outDur = mode === 'Replace audio' ? Math.max(0, Math.min(vd, ad + offsetSec)) : vd;
      const audioBytes = mode === 'Remove audio' ? 0 : (br * 1000 * outDur) / 8;
      const linesCmd = [];
      if (mode === 'Replace audio') {
        linesCmd.push(cmd([
          'ffmpeg -hide_banner -y -i video.mp4 -i audio.wav',
          '-filter_complex "[1:a]adelay=' + Math.abs(Math.round(off)) + ':all=1,apad[a]"',
          '-map 0:v:0 -map "[a]" -c:v copy -c:a ' + (codec === 'copy' ? 'copy' : codec === 'mp3' ? 'libmp3lame' : 'aac') + (codec === 'copy' ? '' : ' -b:a ' + nf(br, 0) + 'k'),
          '-shortest -movflags +faststart out.mp4'
        ]));
      } else if (mode === 'Add as second track') {
        linesCmd.push(cmd([
          'ffmpeg -hide_banner -y -i video.mp4 -i audio.wav',
          '-map 0 -map 1:a:0 -c copy -c:a:1 ' + (codec === 'copy' ? 'copy' : 'aac') + (codec === 'copy' ? '' : ' -b:a ' + nf(br, 0) + 'k'),
          '-metadata:s:a:1 language=eng -metadata:s:a:1 title="Added track" out.mkv'
        ]));
      } else if (mode === 'Remove audio') {
        linesCmd.push(cmd(['ffmpeg -hide_banner -y -i video.mp4', '-map 0:v -c:v copy -an out.mp4']));
      } else {
        linesCmd.push(cmd(['ffmpeg -hide_banner -y -i video.mp4', '-f lavfi -i "anullsrc=channel_layout=stereo:sample_rate=48000" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 64k -shortest out.mp4']));
      }
      return [
        'Action: ' + mode,
        '',
        'Video length     : ' + hms(vd),
        'Audio length     : ' + hms(ad),
        'Offset           : ' + (off >= 0 ? '+' : '') + nf(off, 0) + ' ms (' + (off >= 0 ? 'audio starts later' : 'audio starts earlier, leading sound may be cut') + ')',
        'Resulting length : ' + hms(outDur) + (outDur < vd ? '  -> the tail loses ' + hms(vd - outDur) + ' of video from the last frame (freeze)' : ''),
        'Audio payload    : ' + bytes(audioBytes) + ' at ' + nf(br, 0) + ' kbps',
        'Sync drift check  : ' + (Math.abs(off) > 40 ? 'offset above 40 ms is audible as lip-sync error' : 'inside the 40 ms lip-sync tolerance'),
        '',
        'Command:',
        linesCmd.join('\n'),
        '',
        'Mapping rules: -map 0:v:0 keeps only the first video track; -map 0 keeps everything. With -c:v copy the video never re-encodes, so this step costs seconds.',
        'If the offset must be frame-accurate, use itsoffset before the second input instead: -itsoffset ' + nf(offsetSec, 3) + ' -i audio.wav'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-subtitle',
    group: GV,
    cat: 'video',
    name: 'Subtitle Burn-In Styler',
    desc: 'Scale subtitle size, margins and outline to the frame, then burn the SRT with a safe force_style string.',
    fields: [
      { k: 'w', l: 'Frame width', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height', t: 'number', v: 1080 },
      { k: 'pctSize', l: 'Font size (% of height)', t: 'number', v: 4.2 },
      { k: 'marginPct', l: 'Bottom margin (% of height)', t: 'number', v: 6 },
      { k: 'font', l: 'Font name', t: 'text', v: 'Inter' },
      { k: 'colour', l: 'Text colour (hex)', t: 'text', v: 'FFFFFF' },
      { k: 'outline', l: 'Outline style', t: 'select', opts: ['Outline + shadow', 'Outline only', 'Boxed'], v: 'Outline + shadow' },
      { k: 'srt', l: 'Subtitle file', t: 'text', v: 'subs.srt' }
    ],
    run: (v) => {
      const w = clamp(Math.round(num(v.w, 1920)), 64, 7680);
      const h = clamp(Math.round(num(v.h, 1080)), 64, 4320);
      const pctSize = clamp(num(v.pctSize, 4.2), 1.5, 12);
      const pctMargin = clamp(num(v.marginPct, 6), 0, 40);
      const fs = Math.round(h * pctSize / 100);
      const marginV = Math.round(h * pctMargin / 100);
      const outline = Math.max(1, Math.round(fs * 0.055));
      const shadow = Math.max(0, Math.round(fs * 0.03));
      const style = txt(v.outline, 'Outline + shadow');
      const borderStyle = style === 'Boxed' ? 3 : 1;
      const colour = txt(v.colour, 'FFFFFF').replace(/[^0-9A-Fa-f]/g, '').slice(0, 6) || 'FFFFFF';
      const safeChars = Math.round(w / (fs * 0.52));
      return [
        'Burn-in at ' + nf(w, 0) + 'x' + nf(h, 0) + ', font ' + txt(v.font, 'Inter') + ' ' + nf(fs, 0) + ' px',
        '',
        'Font size px    : ' + nf(fs, 0) + ' (' + nf(pctSize, 1) + '% of height; fits any resolution if you keep the percentage)',
        'Bottom margin   : ' + nf(marginV, 0) + ' px',
        'Outline         : ' + nf(outline, 0) + ' px, shadow ' + nf(shadow, 0) + ' px',
        'Characters/line : about ' + nf(safeChars, 0) + ' at this size - split longer lines',
        'Lines per cue   : 2 is the comfortable maximum before the caption covers the subject',
        '',
        'force_style string:',
        '  FontName=' + txt(v.font, 'Inter') + ',FontSize=' + nf(fs, 0) + ',PrimaryColour=&H00' + colour + ',OutlineColour=&H00000000,BackColour=&H80000000,BorderStyle=' + nf(borderStyle, 0) + ',Outline=' + nf(outline, 0) + ',Shadow=' + nf(shadow, 0) + ',MarginV=' + nf(marginV, 0) + ',Alignment=2',
        '',
        'Command:',
        cmd([
          'ffmpeg -hide_banner -y -i video.mp4',
          '-vf "subtitles=' + txt(v.srt, 'subs.srt') + ':force_style=\'FontName=' + txt(v.font, 'Inter') + ',FontSize=' + nf(fs, 0) + ',PrimaryColour=&H00' + colour + ',BorderStyle=' + nf(borderStyle, 0) + ',Outline=' + nf(outline, 0) + ',Shadow=' + nf(shadow, 0) + ',MarginV=' + nf(marginV, 0) + ',Alignment=2\'"',
          '-c:v libx264 -crf 18 -c:a copy out.mp4'
        ]),
        '',
        'Notes: ASS colours are &HAABBGGRR (BGR, not RGB), so ' + colour + ' becomes &H00' + colour.slice(4, 6) + colour.slice(2, 4) + colour.slice(0, 2) + ' if your player expects channel triplets.',
        'Styling is baked in: keep the SRT and the style string stored so you can re-burn at 4K without guessing sizes.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-adjust',
    group: GV,
    cat: 'video',
    name: 'Colour & Exposure Adjuster',
    desc: 'Set brightness, contrast, saturation and gamma, preview the luma mapping and print the eq filter.',
    fields: [
      { k: 'bright', l: 'Brightness (-1 to 1)', t: 'number', v: 0.04 },
      { k: 'contrast', l: 'Contrast (0 to 3)', t: 'number', v: 1.12 },
      { k: 'sat', l: 'Saturation (0 to 3)', t: 'number', v: 1.08 },
      { k: 'gamma', l: 'Gamma (0.1 to 4)', t: 'number', v: 0.95 },
      { k: 'w', l: 'Frame width', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const b = clamp(num(v.bright, 0), -1, 1);
      const c = clamp(num(v.contrast, 1), 0, 3);
      const s = clamp(num(v.sat, 1), 0, 3);
      const g = clamp(num(v.gamma, 1), 0.1, 4);
      const w = clamp(Math.round(num(v.w, 1920)), 64, 7680);
      const h = clamp(Math.round(num(v.h, 1080)), 64, 4320);
      const map = (inp) => {
        const p = inp / 255;
        const adj = (p - 0.5) * c + 0.5 + b;
        const cl = clamp(adj, 0, 1);
        return clamp(Math.pow(cl, 1 / g), 0, 1) * 255;
      };
      const steps = [0, 32, 64, 96, 128, 160, 192, 224, 255];
      const table = steps.map((x) => '  in ' + padL(nf(x, 0), 4) + '  ->  out ' + padL(nf(map(x), 0), 4));
      const lifted = map(16) - 16;
      const clipped = map(235) - 235;
      return [
        'Grade: brightness ' + (b >= 0 ? '+' : '') + nf(b, 3) + ', contrast ' + nf(c, 2) + 'x, saturation ' + nf(s, 2) + 'x, gamma ' + nf(g, 2),
        '',
        'Luma mapping (8-bit):',
        table.join('\n'),
        '',
        'Black point shift : ' + (lifted >= 0 ? '+' : '') + nf(lifted, 1) + ' levels' + (lifted > 4 ? '  (washed-out blacks)' : ''),
        'Highlight shift   : ' + (clipped >= 0 ? '+' : '') + nf(clipped, 1) + ' levels' + (map(235) >= 254.5 ? '  (clipping)' : ''),
        'Mid-tone pivot    : contrast pivots at 0.5, so mid grey stays put and the ends move apart',
        'Saturation        : ' + (s === 0 ? 'monochrome' : s < 1 ? 'desaturated' : s > 1 ? 'boosted, watch skin tones above 1.25' : 'unchanged'),
        '',
        'Frame ' + nf(w, 0) + 'x' + nf(h, 0) + ' -> ' + nf(w * h, 0) + ' pixels per frame at ' + nf(w * h * 3 / 1e6, 2) + ' MB raw per frame',
        '',
        'Command:',
        cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "eq=brightness=' + nf(b, 3) + ':contrast=' + nf(c, 3) + ':saturation=' + nf(s, 3) + ':gamma=' + nf(g, 3) + '" -c:v libx264 -crf 18 -c:a copy graded.mp4']),
        '',
        'For per-channel work add colorbalance: colorbalance=rs=0.05:gs=0:bs=-0.05 shifts the shadows toward orange without touching the highlights.',
        'Always grade in one pass at export: stacking eq filters in separate runs quantises the image twice.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-delogo',
    group: GV,
    cat: 'video',
    name: 'Logo & Watermark Remover Planner',
    desc: 'Size the removal box, set the interpolation band and choose delogo, boxblur or a patched overlay for stubborn logos.',
    fields: [
      { k: 'w', l: 'Frame width', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height', t: 'number', v: 1080 },
      { k: 'x', l: 'Logo x', t: 'number', v: 1660 },
      { k: 'y', l: 'Logo y', t: 'number', v: 60 },
      { k: 'lw', l: 'Logo width', t: 'number', v: 180 },
      { k: 'lh', l: 'Logo height', t: 'number', v: 90 },
      { k: 'band', l: 'Band (px)', t: 'number', v: 0 },
      { k: 'method', l: 'Method', t: 'select', opts: ['delogo (interpolate)', 'boxblur patch', 'mosaic patch'], v: 'delogo (interpolate)' }
    ],
    run: (v) => {
      const w = clamp(Math.round(num(v.w, 1920)), 32, 7680);
      const h = clamp(Math.round(num(v.h, 1080)), 32, 4320);
      const lw = clamp(Math.round(num(v.lw, 180)), 4, w - 2);
      const lh = clamp(Math.round(num(v.lh, 90)), 4, h - 2);
      const x = clamp(Math.round(num(v.x, 0)), 0, w - lw);
      const y = clamp(Math.round(num(v.y, 0)), 0, h - lh);
      const band = clamp(num(v.band, 0) > 0 ? Math.round(num(v.band, 0)) : Math.round(Math.min(lw, lh) * 0.1), 1, Math.round(Math.min(lw, lh) / 2));
      const method = txt(v.method, 'delogo');
      const coreW = Math.max(4, lw - 2 * band);
      const coreH = Math.max(4, lh - 2 * band);
      const out = [
        'Logo box on ' + nf(w, 0) + 'x' + nf(h, 0) + ': x=' + nf(x, 0) + ' y=' + nf(y, 0) + ' w=' + nf(lw, 0) + ' h=' + nf(lh, 0),
        '',
        'Coverage        : ' + pct(lw * lh / (w * h) * 100, 2) + ' of the frame',
        'Band            : ' + nf(band, 0) + ' px blend margin, leaving ' + nf(coreW, 0) + 'x' + nf(coreH, 0) + ' of real interpolation',
        'Right/bottom gap: ' + nf(w - (x + lw), 0) + ' px, ' + nf(h - (y + lh), 0) + ' px',
        'Safe margin     : ' + (x + lw < w && y + lh < h ? 'inside the frame' : 'flush with the edge - delogo needs at least one pixel around the box'),
        '',
        'Method notes',
        '  delogo      : interpolates from the surrounding pixels. Best on static, low-detail backgrounds; smears over texture.',
        '  boxblur     : keeps the texture but hides the mark less well. A patch of ' + nf(lw, 0) + 'x' + nf(lh, 0) + ' needs sigma about ' + nf(Math.max(3, Math.round(Math.min(lw, lh) / 8)), 0) + '.',
        '  mosaic      : heavy pixelation, obvious but complete. Tile size about ' + nf(Math.max(4, Math.round(Math.min(lw, lh) / 4)), 0) + ' px.',
        '',
        'Commands:'
      ];
      if (method.indexOf('delogo') === 0) {
        out.push(cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "delogo=x=' + nf(x, 0) + ':y=' + nf(y, 0) + ':w=' + nf(lw, 0) + ':h=' + nf(lh, 0) + ':band=' + nf(band, 0) + ':show=0" -c:v libx264 -crf 17 -c:a copy clean.mp4']));
      } else if (method.indexOf('boxblur') === 0) {
        const sigma = Math.max(3, Math.round(Math.min(lw, lh) / 8));
        out.push(cmd([
          'ffmpeg -hide_banner -y -i in.mp4',
          '-filter_complex "[0:v]crop=' + nf(lw, 0) + ':' + nf(lh, 0) + ':' + nf(x, 0) + ':' + nf(y, 0) + ',boxblur=' + nf(sigma, 0) + ':' + nf(Math.max(1, sigma - 1), 0) + '[patch];[0:v][patch]overlay=' + nf(x, 0) + ':' + nf(y, 0) + '[out]"',
          '-map "[out]" -c:v libx264 -crf 17 -c:a copy clean.mp4'
        ]));
      } else {
        const tile = Math.max(4, Math.round(Math.min(lw, lh) / 4));
        out.push(cmd([
          'ffmpeg -hide_banner -y -i in.mp4',
          '-filter_complex "[0:v]crop=' + nf(lw, 0) + ':' + nf(lh, 0) + ':' + nf(x, 0) + ':' + nf(y, 0) + ',scale=' + nf(Math.max(2, Math.round(lw / tile) * 2), 0) + ':' + nf(Math.max(2, Math.round(lh / tile) * 2), 0) + ':flags=neighbor,scale=' + nf(lw, 0) + ':' + nf(lh, 0) + ':flags=neighbor[patch];[0:v][patch]overlay=' + nf(x, 0) + ':' + nf(y, 0) + '[out]"',
          '-map "[out]" -c:v libx264 -crf 17 -c:a copy clean.mp4'
        ]));
      }
      out.push('');
      out.push('If the logo moves, add an enable window so the filter only runs while it is visible:');
      out.push('  delogo=...:enable=\'between(t,12,48)\'');
      out.push('Where the logo sits over a busy background, the honest fix is a clean plate: take a frame without the mark, then overlay that patch in the same coordinates.');
      out.push('Always visualise the box first with show=1 to confirm coordinates before committing to a long encode.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-video-loop',
    group: GV,
    cat: 'video',
    name: 'Video Loop & Boomerang Builder',
    desc: 'Repeat a clip N times or make a boomerang, with total runtime, size estimate and the loop filter that avoids frame stutter.',
    fields: [
      { k: 'dur', l: 'Clip length (s)', t: 'number', v: 6 },
      { k: 'times', l: 'Repeats', t: 'number', v: 5 },
      { k: 'mode', l: 'Mode', t: 'select', opts: ['Straight repeat', 'Boomerang (forward + reverse)', 'Ping-pong with 0.3 s crossfade'], v: 'Straight repeat' },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'kbps', l: 'Bitrate (kbps)', t: 'number', v: 6000 },
      { k: 'src', l: 'Input file', t: 'text', v: 'clip.mp4' }
    ],
    run: (v) => {
      const dur = clamp(num(v.dur, 6), 0.04, 3600);
      const times = clamp(Math.round(num(v.times, 5)), 1, 999);
      const mode = txt(v.mode, 'Straight repeat');
      const fps = clamp(num(v.fps, 30), 1, 240);
      const kbps = clamp(num(v.kbps, 6000), 50, 200000);
      const boom = mode.indexOf('Boomerang') === 0 || mode.indexOf('Ping') === 0;
      const cycle = boom ? dur * 2 : dur;
      const total = cycle * times - (boom ? dur : 0) * 0;
      const frames = Math.round(dur * fps);
      const size = vidSize(kbps, total);
      const src = txt(v.src, 'clip.mp4');
      const cmds = [];
      if (mode.indexOf('Straight') === 0) {
        cmds.push(cmd(['ffmpeg -hide_banner -y -stream_loop ' + (times - 1) + ' -i "' + src + '"', '-c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart loop.mp4']));
        cmds.push('  (stream_loop repeats the demuxed packets, so it is nearly free and needs no filter graph)');
      } else if (mode.indexOf('Boomerang') === 0) {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-filter_complex "[0:v]split[f][r];[r]reverse[rv];[f][rv]concat=n=2:v=1:a=0[v];[0:a]afade=t=out:st=' + nf(Math.max(0, dur - 0.02), 3) + ':d=0.02[a]"',
          '-map "[v]" -map "[a]" -c:v libx264 -crf 20 -pix_fmt yuv420p silent-loop.mp4'
        ]));
        cmds.push('  (reverse buffers the whole clip in memory: ' + nf(frames, 0) + ' frames at ' + nf(fps, 0) + ' fps)');
      } else {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i "' + src + '"',
          '-filter_complex "[0:v]split[f][r];[r]reverse,trim=start_frame=1:end_frame=' + nf(Math.max(2, frames - 1), 0) + ',setpts=PTS-STARTPTS[rv];[f][rv]xfade=transition=fade:duration=0.3:offset=' + nf(dur - 0.3, 3) + '[v]"',
          '-map "[v]" -c:v libx264 -crf 20 -pix_fmt yuv420p boomerang.mp4'
        ]));
      }
      return [
        'Loop plan: ' + mode,
        '',
        'Clip length   : ' + nf(dur, 3) + ' s (' + nf(dur * fps, 0) + ' frames at ' + nf(fps, 0) + ' fps)',
        'Repeats       : ' + nf(times, 0),
        (boom ? 'Cycle length  : ' + nf(cycle, 3) + ' s (forward ' + nf(dur, 3) + ' + reverse ' + nf(dur, 3) + ')' : 'Cycle length  : ' + nf(cycle, 3) + ' s'),
        'Total runtime : ' + nf(total, 3) + ' s (' + hms(total) + ')',
        'Total frames  : ' + nf(total * fps, 0),
        'Size estimate : ' + bytes(size) + ' at ' + nf(kbps, 0) + ' kbps',
        'Loop seams    : ' + (Math.round(dur * fps) === dur * fps ? 'exact frame boundary - clean cut' : 'clip length is not a whole number of frames, so trim to ' + nf(Math.round(dur * fps) / fps, 4) + ' s to avoid a repeated or dropped frame at the seam'),
        '',
        'Commands:',
        cmds.join('\n'),
        '',
        'Tip: for a perfect social loop, cut on a motion peak instead of a pause; the repeated entry frame then reads as intentional.',
        'GIF/WebP versions of a ' + nf(total, 1) + ' s loop will be 5-10x the MP4 size, so keep MP4 as the primary and derive short WebP previews.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-picture-in-picture',
    group: GV,
    cat: 'video',
    name: 'Picture-in-Picture Layout',
    desc: 'Place a second video precisely: size, corner, margins, opacity and border, with the overlay filter values ready to paste.',
    fields: [
      { k: 'mw', l: 'Main width', t: 'number', v: 1920 },
      { k: 'mh', l: 'Main height', t: 'number', v: 1080 },
      { k: 'pw', l: 'PiP width (% of main)', t: 'number', v: 26 },
      { k: 'corner', l: 'Corner', t: 'select', opts: ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'centre'], v: 'bottom-right' },
      { k: 'margin', l: 'Margin (% of width)', t: 'number', v: 3 },
      { k: 'opacity', l: 'Opacity (%)', t: 'number', v: 100 },
      { k: 'border', l: 'Border (px)', t: 'number', v: 4 },
      { k: 'start', l: 'Appear at (s)', t: 'number', v: 0 },
      { k: 'end', l: 'Disappear at (s)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const mw = clamp(even(num(v.mw, 1920)), 64, 7680);
      const mh = clamp(even(num(v.mh, 1080)), 64, 4320);
      const pctW = clamp(num(v.pw, 26), 5, 90);
      const marginPct = clamp(num(v.margin, 3), 0, 25);
      const op = clamp(num(v.opacity, 100), 10, 100) / 100;
      const border = clamp(num(v.border, 0), 0, 40);
      const start = Math.max(0, num(v.start, 0));
      const end = Math.max(0, num(v.end, 0));
      const corner = txt(v.corner, 'bottom-right');
      const pw = even(mw * pctW / 100);
      const ph = even(pw * 9 / 16);
      const m = Math.round(mw * marginPct / 100);
      const x = corner.indexOf('right') >= 0 ? mw - pw - m : corner === 'centre' ? Math.round((mw - pw) / 2) : m;
      const y = corner.indexOf('bottom') >= 0 ? mh - ph - m : corner === 'centre' ? Math.round((mh - ph) / 2) : m;
      const xExpr = corner.indexOf('right') >= 0 ? 'W-w-' + m : corner === 'centre' ? '(W-w)/2' : String(m);
      const yExpr = corner.indexOf('bottom') >= 0 ? 'H-h-' + m : corner === 'centre' ? '(H-h)/2' : String(m);
      const enable = end > start ? ':enable=\'between(t,' + nf(start, 2) + ',' + nf(end, 2) + ')\'' : start > 0 ? ':enable=\'gte(t,' + nf(start, 2) + ')\'' : '';
      const chain = [
        '[1:v]scale=' + nf(pw, 0) + ':' + nf(ph, 0) + ':force_original_aspect_ratio=increase,crop=' + nf(pw, 0) + ':' + nf(ph, 0) + ',format=rgba,colorchannelmixer=aa=' + nf(op, 2) + '[pip]',
        '[0:v][pip]overlay=' + xExpr + ':' + yExpr + ':shortest=0' + enable + '[out]'
      ].join(';');
      return [
        'PiP ' + nf(pw, 0) + 'x' + nf(ph, 0) + ' at ' + corner + ' on ' + nf(mw, 0) + 'x' + nf(mh, 0),
        '',
        'Position      : x=' + nf(x, 0) + ' y=' + nf(y, 0) + ' (expressions: x=' + xExpr + ', y=' + yExpr + ')',
        'Margin        : ' + nf(m, 0) + ' px from the edges',
        'Coverage      : ' + pct(pw * ph / (mw * mh) * 100, 2) + ' of the frame',
        'Opacity       : ' + pct(op * 100, 0),
        'Border        : ' + nf(border, 0) + ' px' + (border > 0 ? ' - draw it with pad before the overlay: pad=' + nf(pw + border * 2, 0) + ':' + nf(ph + border * 2, 0) + ':' + nf(border, 0) + ':' + nf(border, 0) + ':black' : ''),
        'Visible       : ' + (end > start ? nf(start, 2) + ' s to ' + nf(end, 2) + ' s' : start > 0 ? 'from ' + nf(start, 2) + ' s to the end' : 'the whole clip'),
        'Aspect        : ' + (Math.abs(pw / ph - 16 / 9) < 0.02 ? '16:9 preserved' : 'forced to 16:9, so the source is centre-cropped - set the height from your own source ratio to avoid it'),
        '',
        'Filter graph:',
        '  ' + chain,
        '',
        cmd([
          'ffmpeg -hide_banner -y -i main.mp4 -i inset.mp4',
          '-filter_complex "' + chain + '"',
          '-map "[out]" -map 0:a? -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a copy pip.mp4'
        ]),
        '',
        'Keep overlays inside the 5% title-safe area on social platforms; ' + (m < mw * 0.03 ? 'this margin is tight for platform UI chrome' : 'this margin clears typical platform UI') + '.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-screen-record',
    group: GV,
    cat: 'video',
    name: 'Screen Recording Planner',
    desc: 'Size a screen capture: region, frame rate, bitrate and duration, with capture commands per desktop OS.',
    fields: [
      { k: 'w', l: 'Capture width', t: 'number', v: 1920 },
      { k: 'h', l: 'Capture height', t: 'number', v: 1080 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'dur', l: 'Duration (minutes)', t: 'number', v: 12 },
      { k: 'os', l: 'Platform', t: 'select', opts: ['Linux (x11grab)', 'Windows (gdigrab)', 'macOS (avfoundation)'], v: 'Linux (x11grab)' },
      { k: 'audio', l: 'Capture audio', t: 'select', opts: ['Yes', 'No'], v: 'Yes' },
      { k: 'crf', l: 'CRF', t: 'number', v: 21 }
    ],
    run: (v) => {
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const fps = clamp(num(v.fps, 30), 1, 120);
      const mins = clamp(num(v.dur, 12), 0.1, 1440);
      const os = txt(v.os, 'Linux');
      const aud = txt(v.audio, 'Yes') === 'Yes';
      const crf = clamp(num(v.crf, 21), 0, 51);
      const vk = vidKbps(w, h, fps, crf) * 0.75;
      const ak = aud ? 128 : 0;
      const totalSec = mins * 60;
      const size = vidSize(vk + ak, totalSec);
      const uiLegible = w >= 1280 && fps >= 30;
      let capture = '';
      if (os.indexOf('Linux') === 0) capture = 'ffmpeg -f x11grab -framerate ' + nf(fps, 0) + ' -video_size ' + nf(w, 0) + 'x' + nf(h, 0) + ' -i :0.0+0,0';
      else if (os.indexOf('Windows') === 0) capture = 'ffmpeg -f gdigrab -framerate ' + nf(fps, 0) + ' -offset_x 0 -offset_y 0 -video_size ' + nf(w, 0) + 'x' + nf(h, 0) + ' -i desktop';
      else capture = 'ffmpeg -f avfoundation -framerate ' + nf(fps, 0) + ' -capture_cursor 1 -i "1:none"';
      const audioIn = aud ? (os.indexOf('Linux') === 0 ? ' -f pulse -i default' : os.indexOf('Windows') === 0 ? ' -f dshow -i audio="Stereo Mix"' : ' -f avfoundation -i ":0"') : '';
      return [
        'Screen capture ' + nf(w, 0) + 'x' + nf(h, 0) + ' at ' + nf(fps, 0) + ' fps for ' + nf(mins, 1) + ' min on ' + os,
        '',
        'Pixel rate     : ' + nf(w * h * fps / 1e6, 1) + ' MPixel/s',
        'Video bitrate  : ~' + nf(vk, 0) + ' kbps (CRF ' + nf(crf, 0) + ', screen content compresses well because large areas are static)',
        aud ? 'Audio bitrate  : ' + nf(ak, 0) + ' kbps mono-ish voice' : 'Audio          : off',
        'Estimated size : ' + bytes(size) + ' (' + nf(size / 1048576 / mins, 1) + ' MB per minute)',
        'Raw equivalent : ' + bytes(w * h * 3 * fps * totalSec) + ' if you recorded uncompressed',
        'Disk headroom : keep ' + bytes(size * 1.4) + ' free',
        '',
        'Legibility check: ' + (uiLegible ? 'text will stay readable after scaling' : 'below 1280 px wide or 30 fps, UI text softens badly in the encode'),
        'Cursor        : include it (gdigrab and avfoundation do by default; x11grab draws the pointer from the server)',
        '',
        'Capture:',
        cmd([capture + (aud ? audioIn : '') + ' -c:v libx264 -preset veryfast -crf ' + nf(crf, 0) + ' -pix_fmt yuv420p' + (aud ? ' -c:a aac -b:a 128k' : ' -an') + ' -t ' + nf(totalSec, 0) + ' screen.mp4']),
        '',
        'Same session as lossless intermediate for later editing (much bigger, never any artefacts):',
        cmd([capture + ' -c:v libx264 -preset ultrafast -qp 0 -an -t ' + nf(totalSec, 0) + ' screen-master.mkv']),
        '',
        'For tutorial voice-over, capture silent video first and record narration separately: it removes fan noise from the take and lets you cut retakes without touching the screen footage.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-stack',
    group: GV,
    cat: 'video',
    name: 'Video Wall / Stack Layout',
    desc: 'Arrange 2-9 clips into a grid: cell sizes, output resolution, gap maths and a complete xstack graph.',
    fields: [
      { k: 'n', l: 'Number of clips', t: 'number', v: 4 },
      { k: 'cw', l: 'Cell width', t: 'number', v: 960 },
      { k: 'ch', l: 'Cell height', t: 'number', v: 540 },
      { k: 'cols', l: 'Columns (0 = auto)', t: 'number', v: 0 },
      { k: 'gap', l: 'Gap between cells (px)', t: 'number', v: 8 },
      { k: 'bg', l: 'Background colour (hex)', t: 'text', v: '101418' }
    ],
    run: (v) => {
      const n = clamp(Math.round(num(v.n, 4)), 1, 9);
      const cw = clamp(even(num(v.cw, 960)), 32, 3840);
      const ch = clamp(even(num(v.ch, 540)), 32, 3840);
      const gap = clamp(Math.round(num(v.gap, 8)), 0, 100);
      const bg = txt(v.bg, '000000').replace(/[^0-9A-Fa-f]/g, '').slice(0, 6).padEnd(6, '0');
      const auto = Math.ceil(Math.sqrt(n));
      const cols = clamp(Math.round(num(v.cols, 0)) || auto, 1, 9);
      const rows = Math.ceil(n / cols);
      const outW = cols * cw + (cols - 1) * gap;
      const outH = rows * ch + (rows - 1) * gap;
      const cells = [];
      const layout = [];
      for (let i = 0; i < n; i += 1) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const x = c * (cw + gap);
        const y = r * (ch + gap);
        cells.push('  cell ' + (i + 1) + ': x=' + padL(nf(x, 0), 6) + ' y=' + padL(nf(y, 0), 6) + '  ' + nf(cw, 0) + 'x' + nf(ch, 0));
        layout.push(x + '_' + y);
      }
      const inputs = [];
      for (let i = 0; i < n; i += 1) inputs.push('-i clip' + (i + 1) + '.mp4');
      const scale = [];
      for (let i = 0; i < n; i += 1) scale.push('[' + i + ':v]scale=' + nf(cw, 0) + ':' + nf(ch, 0) + ':force_original_aspect_ratio=increase,crop=' + nf(cw, 0) + ':' + nf(ch, 0) + ',setsar=1[v' + i + ']');
      const graph = scale.concat([
        Array.from({ length: n }, (x, i) => '[v' + i + ']').join('') + 'xstack=inputs=' + n + ':layout=' + layout.join('|') + ':fill=0x' + bg + '[out]'
      ]).join(';');
      return [
        'Grid: ' + nf(n, 0) + ' clips, ' + nf(cols, 0) + ' column(s) x ' + nf(rows, 0) + ' row(s)',
        '',
        'Cell size      : ' + nf(cw, 0) + 'x' + nf(ch, 0) + ' (' + nf(cw / ch, 3) + ':1)',
        'Gap            : ' + nf(gap, 0) + ' px between cells',
        'Output frame   : ' + nf(outW, 0) + 'x' + nf(outH, 0) + ' (' + nf(outW / outH, 3) + ':1), ' + pct(outW * outH / (1920 * 1080) * 100, 1) + ' of a 1080p frame',
        'Pixels used    : ' + nf(n * cw * ch / 1e6, 2) + ' MP of ' + nf(outW * outH / 1e6, 2) + ' MP',
        'Background     : #' + bg,
        '',
        'Cell positions:',
        cells.join('\n'),
        '',
        'Layout string (x_y pairs, one per input):',
        '  ' + layout.join('|'),
        '',
        'Command:',
        cmd(['ffmpeg -hide_banner -y'].concat(inputs).concat(['-filter_complex "' + graph + '"', '-map "[out]" -map 0:a? -c:v libx264 -crf 19 -pix_fmt yuv420p wall.mp4'])),
        '',
        'Simpler two-up alternatives: hstack for side by side (output ' + nf(2 * cw + gap, 0) + 'x' + nf(ch, 0) + ') and vstack for top/bottom (output ' + nf(cw, 0) + 'x' + nf(2 * ch + gap, 0) + ').',
        'Keep the output width even; odd widths break 4:2:0 chroma and some players show a one-pixel green edge.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-compress-to-size',
    group: GV,
    cat: 'video',
    name: 'Target File Size Bitrate Solver',
    desc: 'Hit an exact upload limit: derive video bitrate from target size, duration and audio, with a two-pass encode plan.',
    fields: [
      { k: 'target', l: 'Target size (MB)', t: 'number', v: 25 },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 150 },
      { k: 'abr', l: 'Audio bitrate (kbps)', t: 'number', v: 128 },
      { k: 'overhead', l: 'Container overhead (%)', t: 'number', v: 2 },
      { k: 'w', l: 'Width', t: 'number', v: 1920 },
      { k: 'h', l: 'Height', t: 'number', v: 1080 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'src', l: 'Input file', t: 'text', v: 'master.mp4' }
    ],
    run: (v) => {
      const mb = clamp(num(v.target, 25), 0.1, 100000);
      const dur = clamp(num(v.dur, 60), 0.5, 360000);
      const abr = clamp(num(v.abr, 128), 0, 512);
      const over = clamp(num(v.overhead, 2), 0, 20);
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const fps = clamp(num(v.fps, 30), 1, 240);
      const targetBytes = mb * 1000000;
      const usable = targetBytes * (1 - over / 100) * 8;
      const totalKbps = usable / dur / 1000;
      const vk = totalKbps - abr;
      const feasible = vk >= 120;
      const bpp = vk * 1000 / (w * h * fps);
      const crfEquiv = clamp(23 - 6 * Math.log2(Math.max(0.001, bpp / bppFor(w, h, 23))), 12, 40);
      const perPixelBudget = vk * 1000 / (w * h * fps);
      const src = txt(v.src, 'master.mp4');
      const base = src.replace(/\.[^.]+$/, '');
      return [
        'Target ' + nf(mb, 2) + ' MB for ' + hms(dur) + ' -> ' + nf(totalKbps, 0) + ' kbps total',
        '',
        'Budget           : ' + nf(targetBytes / 1048576, 2) + ' MiB usable after ' + nf(over, 1) + '% container overhead',
        'Audio allocation : ' + nf(abr, 0) + ' kbps (' + pct(safeDiv(abr, Math.max(1, totalKbps)) * 100, 1) + ' of the budget)',
        'Video allocation : ' + nf(vk, 0) + ' kbps',
        'Per pixel budget : ' + nf(perPixelBudget, 4) + ' bits/pixel',
        'Quality forecast :  ' + (bpp > 0.15 ? 'close to transparency' : bpp > 0.09 ? 'good' : bpp > 0.05 ? 'acceptable, some blocking in motion' : bpp > 0.025 ? 'soft, motion smear likely' : 'heavily compressed') + '  (CRF equivalent about ' + nf(crfEquiv, 0) + ')',
        '',
        feasible ? 'Status: feasible at ' + nf(w, 0) + 'x' + nf(h, 0) + '. Give the encoder maxrate ' + nf(vk * 1.5, 0) + ' kbps and bufsize ' + nf(vk * 2, 0) + 'k so peaks never blow the budget.' : 'Status: not feasible at this resolution - drop to ' + nf(even(w / 2), 0) + 'x' + nf(even(h / 2), 0) + ' or shorten to ' + hms(dur * vk / 120) + '.',
        '',
        'Two-pass encode:',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-c:v libx264 -preset slow -b:v ' + nf(Math.max(60, vk), 0) + 'k -maxrate ' + nf(Math.max(60, vk) * 1.5, 0) + 'k -bufsize ' + nf(Math.max(60, vk) * 2, 0) + 'k -vf "scale=' + nf(w, 0) + ':' + nf(h, 0) + '" -pass 1 -an -f null /dev/null']),
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-c:v libx264 -preset slow -b:v ' + nf(Math.max(60, vk), 0) + 'k -maxrate ' + nf(Math.max(60, vk) * 1.5, 0) + 'k -bufsize ' + nf(Math.max(60, vk) * 2, 0) + 'k -vf "scale=' + nf(w, 0) + ':' + nf(h, 0) + '" -pass 2 -c:a aac -b:a ' + nf(abr, 0) + 'k -movflags +faststart "' + base + '-' + nf(mb, 0) + 'mb.mp4"']),
        '',
        'Predicted file size: ' + bytes((vk + abr) * 1000 * dur / 8) + ' before overhead, ' + bytes(targetBytes) + ' after.',
        'Verify with ffprobe -show_format and check the bit_rate field; two-pass CBR-style output usually lands within 2-3% of target.',
        'Because audio competes with video for the same bytes, dropping audio to ' + nf(Math.max(64, abr - 64), 0) + ' kbps frees ' + nf(64 * dur / 8 / 1000, 2) + ' MB of payload for picture.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-contact-sheet',
    group: GV,
    cat: 'video',
    name: 'Contact Sheet Grid Builder',
    desc: 'Tile evenly spaced frames into a review sheet: thumbnail maths, grid dimensions and the fps+tile filter.',
    fields: [
      { k: 'dur', l: 'Video length (s)', t: 'number', v: 1800 },
      { k: 'count', l: 'Thumbnails wanted', t: 'number', v: 30 },
      { k: 'cols', l: 'Columns', t: 'number', v: 6 },
      { k: 'tw', l: 'Thumb width (px)', t: 'number', v: 320 },
      { k: 'ar', l: 'Aspect', t: 'select', opts: ['16:9', '9:16', '1:1', '4:3'], v: '16:9' },
      { k: 'label', l: 'Burn timecode on each tile', t: 'select', opts: ['Yes', 'No'], v: 'No' },
      { k: 'src', l: 'Video file', t: 'text', v: 'long-take.mp4' }
    ],
    run: (v) => {
      const dur = clamp(num(v.dur, 1800), 1, 360000);
      const count = clamp(Math.round(num(v.count, 30)), 1, 200);
      const cols = clamp(Math.round(num(v.cols, 6)), 1, 20);
      const tw = clamp(even(num(v.tw, 320)), 64, 1920);
      const ar = ASPECTS[txt(v.ar, '16:9')] || 16 / 9;
      const th = even(tw / ar);
      const rows = Math.ceil(count / cols);
      const interval = dur / count;
      const sheetW = cols * tw;
      const sheetH = rows * th;
      const fpsFilter = 1 / interval;
      const est = sheetW * sheetH * 0.18;
      const label = txt(v.label, 'No') === 'Yes';
      const vf = 'fps=' + nf(fpsFilter, 6) + ',scale=' + nf(tw, 0) + ':' + nf(th, 0) + ',drawtext=text=\'%{pts\\:hms}\':x=6:y=6:fontsize=' + nf(Math.max(10, Math.round(tw * 0.05)), 0) + ':fontcolor=white:box=1:boxcolor=black@0.55' + ',tile=' + nf(cols, 0) + 'x' + nf(rows, 0) + ':margin=4:padding=4';
      return [
        'Contact sheet for ' + hms(dur) + ' -> ' + nf(count, 0) + ' thumbnails',
        '',
        'Interval       : ' + nf(interval, 2) + ' s (' + nf(fpsFilter, 5) + ' fps sampling)',
        'Grid           : ' + nf(cols, 0) + ' x ' + nf(rows, 0) + ' cells (' + nf(cols * rows, 0) + ' slots for ' + nf(count, 0) + ' thumbs)',
        'Thumb size     : ' + nf(tw, 0) + 'x' + nf(th, 0) + ' (' + nf(ar, 3) + ':1)',
        'Sheet size     : ' + nf(sheetW + 8, 0) + 'x' + nf(sheetH + 8, 0) + ' with 4 px margins and padding',
        'Sheet pixels   : ' + nf(sheetW * sheetH / 1e6, 2) + ' MP, estimated JPEG ' + bytes(est),
        'Coverage       : one frame every ' + pct(100 / count, 1) + ' of the runtime',
        '',
        'Command' + (label ? ' (with burned timecode)' : '') + ':',
        cmd(['ffmpeg -hide_banner -y -i "' + txt(v.src, 'video.mp4') + '"', '-vf "' + vf + '" -frames:v 1 -q:v 3 contact-sheet.jpg']),
        '',
        'Interval formula: interval = duration / count = ' + nf(dur, 1) + ' / ' + nf(count, 0) + ' = ' + nf(interval, 2) + ' s. Sampling at fps=' + nf(fpsFilter, 5) + ' picks one frame every ' + nf(1 / fpsFilter, 2) + ' s on the source timeline.',
        'For scroll-stopping review sheets, 6 columns at 320 px reads well on a phone; for print, 4 columns at 640 px.',
        'If the sheet looks squashed, the source aspect differs from ' + nf(ar, 2) + ':1 - add force_original_aspect_ratio=increase before crop to keep proportions.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-stabilize',
    group: GV,
    cat: 'video',
    name: 'Stabiliser Pass Designer',
    desc: 'Set vidstab detection and transform values, predict the crop cost and get both passes of the stabilisation pipeline.',
    fields: [
      { k: 'shakiness', l: 'Shakiness (1-10)', t: 'number', v: 6 },
      { k: 'accuracy', l: 'Accuracy (1-15)', t: 'number', v: 9 },
      { k: 'smooth', l: 'Smoothing (frames)', t: 'number', v: 30 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'dur', l: 'Clip length (s)', t: 'number', v: 45 },
      { k: 'w', l: 'Width', t: 'number', v: 1920 },
      { k: 'h', l: 'Height', t: 'number', v: 1080 },
      { k: 'src', l: 'Input file', t: 'text', v: 'handheld.mp4' }
    ],
    run: (v) => {
      const sh = clamp(Math.round(num(v.shakiness, 6)), 1, 10);
      const acc = clamp(Math.round(num(v.accuracy, 9)), 1, 15);
      const sm = clamp(Math.round(num(v.smooth, 30)), 1, 300);
      const fps = clamp(num(v.fps, 30), 1, 240);
      const dur = clamp(num(v.dur, 45), 0.1, 36000);
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const smoothSec = sm / fps;
      const zoom = clamp(2 + sh * 0.8, 2, 12);
      const cropW = even(w * (1 - zoom / 100));
      const cropH = even(h * (1 - zoom / 100));
      const lostPct = 100 - (cropW * cropH) / (w * h) * 100;
      const analysis = w * h * fps * (acc / 10);
      return [
        'Stabilisation for ' + nf(w, 0) + 'x' + nf(h, 0) + ' at ' + nf(fps, 0) + ' fps, ' + hms(dur),
        '',
        'Detection  : shakiness ' + nf(sh, 0) + '/10, accuracy ' + nf(acc, 0) + '/15',
        '  Higher shakiness finds more motion but also tracks intentional pans as shake.',
        'Smoothing  : ' + nf(sm, 0) + ' frames = ' + nf(smoothSec, 2) + ' s window',
        '  Short windows (10-15 frames) keep handheld energy; long windows (45+) give a gimbal look and drift on pans.',
        'Crop cost  : about ' + nf(zoom, 1) + '% zoom, roughly ' + pct(lostPct, 1) + ' of pixels lost, output ' + nf(cropW, 0) + 'x' + nf(cropH, 0),
        'Analysis load : ' + nf(analysis / 1e6, 1) + ' MPixel/s of detection work, ~' + hms(dur / 1.5, 0),
        '',
        'Pass 1 - analyse and write the transform file:',
        cmd(['ffmpeg -hide_banner -y -i "' + txt(v.src, 'handheld.mp4') + '"', '-vf "vidstabdetect=shakiness=' + nf(sh, 0) + ':accuracy=' + nf(acc, 0) + ':result=transforms.trf:steps=6" -f null -']),
        '',
        'Pass 2 - apply, with a light sharpen to recover the softened detail:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + txt(v.src, 'handheld.mp4') + '"',
          '-vf "vidstabtransform=input=transforms.trf:smoothing=' + nf(sm, 0) + ':zoom=' + nf(zoom, 0) + ':optzoom=2:interpol=bicubic,unsharp=5:5:0.6:3:3:0.2"',
          '-c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy stable.mp4'
        ]),
        '',
        'Order matters: stabilise before cropping or colour work, so the transform file matches the pixels it was measured on.',
        'If rolling shutter wobble remains (jelly edges on fast pans), add tripod=1 to the transform stage; it costs another render pass.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-chroma-key',
    group: GV,
    cat: 'video',
    name: 'Chroma Key Tuner',
    desc: 'Choose a key colour, set similarity and blend in usable steps, and composite a talking head over a new background.',
    fields: [
      { k: 'key', l: 'Key colour (hex)', t: 'text', v: '00B140' },
      { k: 'sim', l: 'Similarity (0-1)', t: 'number', v: 0.14 },
      { k: 'blend', l: 'Blend (0-1)', t: 'number', v: 0.06 },
      { k: 'mode', l: 'Filter', t: 'select', opts: ['chromakey (YUV aware)', 'colorkey (RGB)'], v: 'chromakey (YUV aware)' },
      { k: 'bgsize', l: 'Background scale (%)', t: 'number', v: 100 },
      { k: 'w', l: 'Foreground width', t: 'number', v: 1920 },
      { k: 'h', l: 'Foreground height', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const hex = txt(v.key, '00B140').replace(/[^0-9A-Fa-f]/g, '').slice(0, 6).padEnd(6, '0');
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const sim = clamp(num(v.sim, 0.14), 0.01, 1);
      const blend = clamp(num(v.blend, 0.06), 0, 1);
      const mode = txt(v.mode, 'chromakey');
      const bgScale = clamp(num(v.bgsize, 100), 10, 400);
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 1 - Math.min(r, g, b) / 255;
      const dominance = (g - Math.max(r, b)) / 255;
      const goodKey = dominance > 0.15 && sat > 0.35;
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      const u = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const vv = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      return [
        'Key colour #' + hex.toUpperCase() + ' (R' + nf(r, 0) + ' G' + nf(g, 0) + ' B' + nf(b, 0) + ')',
        '',
        'Luma (Y)      : ' + nf(y, 1) + ' / 255',
        'Chroma (U,V)  : ' + nf(u, 1) + ', ' + nf(vv, 1),
        'Saturation    : ' + pct(sat * 100, 0),
        'Green dominance: ' + pct(dominance * 100, 1) + ' above the stronger of red and blue',
        'Key quality   : ' + (goodKey ? 'well separated from skin tones - a good key' : 'weak separation; skin and background will key together, change the backdrop or light it more evenly'),
        '',
        'Similarity ' + nf(sim, 2) + ' removes colours within ' + nf(sim * 100, 1) + '% of the key in the chosen space; blend ' + nf(blend, 2) + ' feathers the edge over another ' + nf(blend * 100, 1) + '%.',
        'Typical starting points: similarity 0.10-0.18, blend 0.03-0.10. Raise similarity until the background disappears, then raise blend until the edges stop shimmering.',
        'Spill: a green rim on shoulders is worse than a hard edge. Despill with colorbalance=gs=-0.06:gm=-0.02 or a light hue shift toward magenta.',
        '',
        'Foreground ' + nf(w, 0) + 'x' + nf(h, 0) + ', background scaled to ' + pct(bgScale, 0) + ' of the frame.',
        '',
        cmd([
          'ffmpeg -hide_banner -y -i talent.mp4 -i background.jpg',
          '-filter_complex "[1:v]scale=' + nf(w, 0) + ':' + nf(h, 0) + ':force_original_aspect_ratio=increase,crop=' + nf(w, 0) + ':' + nf(h, 0) + ',scale=iw*' + nf(bgScale / 100, 3) + ':ih*' + nf(bgScale / 100, 3) + ',crop=' + nf(w, 0) + ':' + nf(h, 0) + '[bg];[0:v]' + (mode.indexOf('chroma') === 0 ? 'chromakey=0x' + hex + ':' + nf(sim, 3) + ':' + nf(blend, 3) : 'colorkey=0x' + hex + ':' + nf(sim, 3) + ':' + nf(blend, 3)) + ',format=yuva420p[fg];[bg][fg]overlay=shortest=1[out]"',
          '-map "[out]" -c:v libx264 -crf 18 -pix_fmt yuv420p keyed.mp4'
        ]),
        '',
        'Lighting beats software: an evenly lit green screen 1.5 stops below the subject and 1 m behind them removes most of the work.',
        'chromakey works in YUV where chroma is subsampled (better edge behaviour); colorkey works on RGB planes and can key non-green colours more predictably.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-frame-rate',
    group: GV,
    cat: 'video',
    name: 'Frame Rate & Timecode Converter',
    desc: 'Convert between frame rates, compute frame counts and drop-frame timecode, and pick the right retiming filter.',
    fields: [
      { k: 'srcfps', l: 'Source fps', t: 'number', v: 23.976 },
      { k: 'dstfps', l: 'Target fps', t: 'number', v: 25 },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 60 },
      { k: 'mode', l: 'Retime method', t: 'select', opts: ['Resample frames (fps)', 'Speed change (setpts)', 'Duplicate to fill (fps + minterpolate)'], v: 'Resample frames (fps)' },
      { k: 'tc', l: 'Timecode to convert', t: 'text', v: '00:01:23:12' }
    ],
    run: (v) => {
      const sf = clamp(num(v.srcfps, 23.976), 1, 240);
      const df = clamp(num(v.dstfps, 25), 1, 240);
      const dur = clamp(num(v.dur, 60), 0.04, 360000);
      const mode = txt(v.mode, 'Resample');
      const srcFrames = Math.round(dur * sf);
      const dstFrames = Math.round(dur * df);
      const ratio = df / sf;
      const speedDur = dur * sf / df;
      const ntsc = Math.abs(sf - 29.97) < 0.02 || Math.abs(sf - 23.976) < 0.02 || Math.abs(sf - 59.94) < 0.02;
      const drop = Math.abs(df - 29.97) < 0.02 || Math.abs(df - 59.94) < 0.02;
      const parseTc = (s) => {
        const m = String(s == null ? '' : s).match(/(\d+):(\d{1,2}):(\d{1,2})[:;.](\d{1,3})/);
        if (!m) return null;
        return { h: +m[1], m: +m[2], s: +m[3], f: +m[4] };
      };
      const tcIn = parseTc(v.tc);
      const nominal = Math.round(df) === 30 || df === 29.97 ? 30 : Math.round(df);
      let tcOut = 'Timecode not parsed - use hh:mm:ss:ff';
      if (tcIn) {
        const base = Math.round(df >= 50 ? 60 : 30);
        const total = (((tcIn.h * 60 + tcIn.m) * 60 + tcIn.s) * base) + tcIn.f;
        const totalSec = total / base;
        const framesAtDst = Math.round(totalSec * df);
        const ff = framesAtDst % base;
        const ss = Math.floor(framesAtDst / base) % 60;
        const mm = Math.floor(framesAtDst / (base * 60)) % 60;
        const hh = Math.floor(framesAtDst / (base * 3600));
        tcOut = padL(nf(hh, 0), 2) + ':' + padL(nf(mm, 0), 2) + ':' + padL(nf(ss, 0), 2) + ':' + padL(nf(ff, 0), 2) + ' at ' + nf(df, 3) + ' fps';
      }
      const dfTc = (frame) => {
        if (!drop) return 'not applicable';
        const dropPerMin = Math.round(df) === 60 ? 4 : 2;
        const framesPer10 = Math.round(df) * 600 - dropPerMin * 9;
        const d = Math.floor(frame / framesPer10);
        const m = frame % framesPer10;
        const total = frame + dropPerMin * 9 * d + (m > dropPerMin ? Math.floor((m - dropPerMin) / (Math.round(df) * 60 - dropPerMin)) * dropPerMin : 0);
        const f2 = total % Math.round(df);
        const s2 = Math.floor(total / Math.round(df)) % 60;
        const m2 = Math.floor(total / (Math.round(df) * 60)) % 60;
        const h2 = Math.floor(total / (Math.round(df) * 3600));
        return padL(nf(h2, 0), 2) + ':' + padL(nf(m2, 0), 2) + ':' + padL(nf(s2, 0), 2) + ';' + padL(nf(f2, 0), 2);
      };
      const filt = mode.indexOf('Speed') === 0 ? 'setpts=PTS*' + nf(sf / df, 6) : mode.indexOf('Duplicate') === 0 ? 'fps=' + nf(df, 3) + ',minterpolate=fps=' + nf(df, 3) + ':mi_mode=mci' : 'fps=' + nf(df, 3);
      return [
        'Frame rate ' + nf(sf, 3) + ' -> ' + nf(df, 3) + ' fps over ' + hms(dur),
        '',
        'Frame counts   : ' + nf(srcFrames, 0) + ' source frames, ' + nf(dstFrames, 0) + ' output frames (' + (dstFrames >= srcFrames ? '+' : '') + nf(dstFrames - srcFrames, 0) + ')',
        'Ratio          : ' + nf(ratio, 4) + 'x',
        'Duplicated     : ' + (dstFrames > srcFrames ? nf(dstFrames - srcFrames, 0) + ' frames must be repeated' : '0 - frames are dropped instead'),
        'Speed-change duration: ' + nf(speedDur, 3) + ' s if retimed with setpts',
        'Drop-frame     : ' + (drop ? 'yes, ' + (Math.round(df) === 60 ? '4' : '2') + ' frame numbers skipped each minute except every 10th' : 'no, whole-frame counting'),
        'Source is NTSC : ' + (ntsc ? 'yes - use the exact fraction 24000/1001 or 30000/1001, never the rounded 23.98' : 'no'),
        '',
        'Timecode       : ' + tcOut,
        'Frame 1000 drop-frame timecode: ' + dfTc(1000),
        '',
        'Command:',
        cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "' + filt + '" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy out.mp4']),
        '',
        'Standard conversions: 24 -> 25 is a 4% speed-up (audio pitch rises 0.68 semitone); 23.976 -> 29.97 duplicates one frame every 5 (3:2 pulldown); 50 -> 25 drops every second frame cleanly.',
        'Never round 29.97 to 30 in a sync-critical project: 0.1% drift is 3.6 s per hour.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-lut',
    group: GV,
    cat: 'video',
    name: '3D LUT Apply & Blend',
    desc: 'Apply a .cube LUT at full or partial strength, with interpolation choices and a split/blend graph for subtle grades.',
    fields: [
      { k: 'strength', l: 'Strength (%)', t: 'number', v: 70 },
      { k: 'interp', l: 'Interpolation', t: 'select', opts: ['tetrahedral', 'trilinear', 'nearest'], v: 'tetrahedral' },
      { k: 'range', l: 'Video range', t: 'select', opts: ['limited (16-235)', 'full (0-255)'], v: 'limited (16-235)' },
      { k: 'lut', l: 'LUT file', t: 'text', v: 'teal-orange.cube' },
      { k: 'w', l: 'Frame width', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const s = clamp(num(v.strength, 70), 0, 100);
      const k = s / 100;
      const interp = txt(v.interp, 'tetrahedral');
      const range = txt(v.range, 'limited');
      const lut = txt(v.lut, 'grade.cube');
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const full = range.indexOf('full') === 0;
      const cmds = [];
      if (s >= 99.5) {
        cmds.push(cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "lut3d=file=\'' + lut + '\':interp=' + interp + '" -c:v libx264 -crf 17 -c:a copy graded.mp4']));
      } else {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i in.mp4',
          '-filter_complex "[0:v]split=2[a][b];[b]lut3d=file=\'' + lut + '\':interp=' + interp + '[g];[a][g]blend=all_expr=\'A*(1-' + nf(k, 3) + ')+B*' + nf(k, 3) + '\'[out]"',
          '-map "[out]" -c:v libx264 -crf 17 -c:a copy graded.mp4'
        ]));
      }
      return [
        'LUT: ' + lut + ' at ' + pct(s, 0) + ' strength',
        '',
        'Blend factor   : ' + nf(k, 3) + ' mixed, ' + nf(1 - k, 3) + ' original',
        'Interpolation  : ' + interp + (interp === 'tetrahedral' ? ' (best for skin tones, 4x the trilinear maths)' : interp === 'trilinear' ? ' (fast, slight banding on gradients)' : ' (fastest, visible steps - for preview only)'),
        'Video range    : ' + (full ? 'full 0-255 - add scale=in_range=full:out_range=limited if delivering broadcast' : 'limited 16-235 - do not apply a full-range LUT without converting first'),
        'Frame size     : ' + nf(w, 0) + 'x' + nf(h, 0),
        '',
        'Commands:',
        cmds.join('\n'),
        '',
        'A LUT is a 3D lookup table: each RGB triplet maps to a new triplet, so it can shift hue, roll off highlights and crush blacks all at once. At 100% you inherit every quirk of the LUT, including clipped highlights - blending keeps room to recover.',
        'Keep the LUT as the last creative step but before any scaling: scaling first resamples the colours the LUT was designed to see.',
        'If the result looks washed out, the usual cause is applying a log-to-Rec709 LUT to already-graded footage; check the LUT name for LogC, S-Log, V-Log or D-Log first.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-extract-subtitles',
    group: GV,
    cat: 'video',
    name: 'Subtitle Stream Extractor',
    desc: 'List, extract and convert embedded subtitle tracks, shift their timing and keep the correct language tag.',
    fields: [
      { k: 'index', l: 'Subtitle stream index', t: 'number', v: 0 },
      { k: 'fmt', l: 'Output format', t: 'select', opts: ['srt', 'ass', 'vtt'], v: 'srt' },
      { k: 'offset', l: 'Timing shift (ms, + later)', t: 'number', v: 0 },
      { k: 'src', l: 'Video file', t: 'text', v: 'movie.mkv' }
    ],
    run: (v) => {
      const idx = clamp(Math.round(num(v.index, 0)), 0, 32);
      const fmt = txt(v.fmt, 'srt');
      const off = clamp(num(v.offset, 0), -600000, 600000);
      const src = txt(v.src, 'movie.mkv');
      const codec = fmt === 'ass' ? 'ass' : fmt === 'vtt' ? 'webvtt' : 'srt';
      return [
        'Extract subtitle track #' + nf(idx, 0) + ' from ' + src + ' as ' + fmt.toUpperCase(),
        '',
        'Timing shift: ' + (off >= 0 ? '+' : '') + nf(off, 0) + ' ms (' + (off > 0 ? 'subtitles appear later' : 'subtitles appear earlier') + ')',
        '',
        'Step 1 - see what is inside:',
        '  ffprobe -v error -select_streams s -show_entries stream=index,codec_name,language,title -of compact "' + src + '"',
        '',
        'Step 2 - extract the track:',
        cmd(['ffmpeg -hide_banner -y -i "' + src + '"', '-map 0:s:' + nf(idx, 0) + ' -c:s ' + codec + ' "subs-' + nf(idx, 0) + '.' + fmt + '"']),
        '',
        'Step 3 - shift the timing (offset applied, then output renumbered):',
        cmd(['ffmpeg -hide_banner -y -itsoffset ' + nf(off / 1000, 3) + ' -i "subs-' + nf(idx, 0) + '.' + fmt + '"', '-c:s ' + codec + ' "subs-' + nf(idx, 0) + '-shifted.' + fmt + '"']),
        '',
        'Notes: bitmap subtitles (PGS, VobSub) cannot convert to text - ffmpeg will fail with "Subtitle encoding currently only possible from text to text". Extract them and run OCR instead.',
        'Track numbering is per-type: 0:s:0 is the first subtitle stream even if it is stream 4 in the container.',
        'For a whole-folder batch, ffprobe each file and skip the ones without a subtitle stream; mapping a missing stream aborts the whole command.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-subtitle-editor',
    group: GV,
    cat: 'video',
    name: 'Subtitle Timing Editor',
    desc: 'Shift, stretch, merge and clamp SRT cues with real parsing, then copy out the corrected file.',
    fields: [
      { k: 'srt', l: 'SRT content', t: 'textarea', v: '1\n00:00:02,000 --> 00:00:05,000\nFirst line of dialogue\n\n2\n00:00:05,200 --> 00:00:06,000\nToo short\n\n3\n00:00:09,500 --> 00:00:13,000\nThird line\nwith two rows', rows: 10 },
      { k: 'shift', l: 'Shift all cues (ms)', t: 'number', v: 500 },
      { k: 'scale', l: 'Speed factor (1 = unchanged)', t: 'number', v: 1 },
      { k: 'minDur', l: 'Minimum cue length (ms)', t: 'number', v: 900 },
      { k: 'merge', l: 'Merge cues closer than (ms)', t: 'number', v: 0 },
      { k: 'gap', l: 'Minimum gap between cues (ms)', t: 'number', v: 40 }
    ],
    run: (v) => {
      const cues = parseSrt(v.srt);
      const shift = clamp(num(v.shift, 0), -600000, 600000) / 1000;
      const scale = clamp(num(v.scale, 1), 0.1, 10);
      const minDur = clamp(num(v.minDur, 0), 0, 30000) / 1000;
      const mergeGap = clamp(num(v.merge, 0), 0, 30000) / 1000;
      const gap = clamp(num(v.gap, 0), 0, 5000) / 1000;
      if (!cues.length) {
        return [
          'No cues could be parsed.',
          '',
          'Expected SRT blocks:',
          '  1',
          '  00:00:02,000 --> 00:00:05,000',
          '  Text of the cue',
          '',
          'Check that the arrow is --> and the millisecond separator is a comma (a dot is also accepted here).'
        ].join('\n');
      }
      let work = cues.map((c) => ({ s: Math.max(0, c.s * scale + shift), e: Math.max(0, c.e * scale + shift), t: c.t }));
      work = work.sort((a, b) => a.s - b.s);
      let merged = 0;
      if (mergeGap > 0) {
        const outM = [];
        work.forEach((c) => {
          const last = outM[outM.length - 1];
          if (last && c.s - last.e <= mergeGap && c.s - last.e >= -0.001) {
            last.e = Math.max(last.e, c.e);
            last.t = last.t + ' ' + c.t;
            merged += 1;
          } else outM.push({ s: c.s, e: c.e, t: c.t });
        });
        work = outM;
      }
      let short = 0;
      work = work.map((c) => {
        if (c.e - c.s < minDur) {
          short += 1;
          return { s: c.s, e: c.s + minDur, t: c.t };
        }
        return c;
      });
      let overlaps = 0;
      for (let i = 1; i < work.length; i += 1) {
        if (work[i].s < work[i - 1].e + gap - 0.001) {
          overlaps += 1;
          work[i - 1].e = Math.max(work[i - 1].s + 0.2, work[i].s - gap);
        }
      }
      const srt = buildSrt(work);
      const longest = work.reduce((a, c) => Math.max(a, c.e - c.s), 0);
      const chars = work.reduce((a, c) => a + c.t.length, 0);
      const reading = work.reduce((a, c) => a + c.t.length / Math.max(0.2, c.e - c.s), 0) / work.length;
      return [
        'Parsed ' + nf(cues.length, 0) + ' cue(s), output ' + nf(work.length, 0) + ' cue(s)',
        '',
        'Shift applied   : ' + (shift >= 0 ? '+' : '') + nf(shift * 1000, 0) + ' ms',
        'Speed factor    : ' + nf(scale, 3) + 'x',
        'Merged cues     : ' + nf(merged, 0),
        'Extended to min : ' + nf(short, 0) + ' cue(s) raised to ' + nf(minDur * 1000, 0) + ' ms',
        'Overlap fixes   : ' + nf(overlaps, 0),
        'Longest cue     : ' + nf(longest, 2) + ' s',
        'Total characters: ' + nf(chars, 0) + ', reading speed ' + nf(reading, 1) + ' chars/s (aim for 15-20)',
        '',
        'Result:',
        '------------------------------',
        srt,
        '------------------------------',
        '',
        'Rules of thumb: 42 characters per line, 2 lines maximum, 1/24 s minimum gap so the caption change is visible, and a cue should outlast the shortest comfortable read (about 1 s per 17 characters).'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-cover',
    group: GV,
    cat: 'video',
    name: 'Cover & Thumbnail Composer',
    desc: 'Export a poster frame, add a headline with safe margins, and produce the platform sizes from one command.',
    fields: [
      { k: 't', l: 'Frame time (s)', t: 'number', v: 8 },
      { k: 'title', l: 'Headline text', t: 'text', v: 'Build it in one take' },
      { k: 'w', l: 'Width', t: 'number', v: 1280 },
      { k: 'h', l: 'Height', t: 'number', v: 720 },
      { k: 'fontPct', l: 'Font size (% of height)', t: 'number', v: 9 },
      { k: 'pos', l: 'Text position', t: 'select', opts: ['lower-left', 'centre', 'lower-third band'], v: 'lower-left' },
      { k: 'src', l: 'Video file', t: 'text', v: 'episode.mp4' }
    ],
    run: (v) => {
      const t = clamp(num(v.t, 0), 0, 86400);
      const title = txt(v.title, 'Episode 01');
      const w = clamp(even(num(v.w, 1280)), 64, 3840);
      const h = clamp(even(num(v.h, 720)), 64, 3840);
      const fp = clamp(num(v.fontPct, 9), 3, 25);
      const fs = Math.round(h * fp / 100);
      const pos = txt(v.pos, 'lower-left');
      const margin = Math.round(Math.min(w, h) * 0.06);
      const charsPerLine = Math.max(6, Math.floor((w - 2 * margin) / (fs * 0.54)));
      const words = title.split(/\s+/);
      const outLines = [];
      let cur = '';
      words.forEach((wd) => {
        if ((cur + ' ' + wd).trim().length > charsPerLine && cur) {
          outLines.push(cur.trim());
          cur = wd;
        } else cur = (cur + ' ' + wd).trim();
      });
      if (cur) outLines.push(cur);
      const lines = outLines.slice(0, 3);
      const blockH = lines.length * fs * 1.25;
      const x = margin;
      const y = pos === 'centre' ? Math.round((h - blockH) / 2) : pos === 'lower-third band' ? Math.round(h * 0.66) : h - margin - blockH;
      const textArg = lines.map((ln, i) => 'drawtext=text=\'' + ln.replace(/([:'\\])/g, '\\$1') + '\':fontsize=' + nf(fs, 0) + ':fontcolor=white:x=' + nf(x, 0) + ':y=' + nf(y + i * fs * 1.25, 0) + (i === 0 ? ':box=1:boxcolor=black@0.45:boxborderw=' + nf(Math.round(fs * 0.3), 0) : ':box=1:boxcolor=black@0.45:boxborderw=' + nf(Math.round(fs * 0.3), 0))).join(',');
      const est = w * h * 0.16;
      return [
        'Cover at ' + nf(w, 0) + 'x' + nf(h, 0) + ' from ' + hms(t, 2),
        '',
        'Font          : ' + nf(fs, 0) + ' px (' + nf(fp, 1) + '% of height)',
        'Line width    : about ' + nf(charsPerLine, 0) + ' characters before wrapping',
        'Text block    : ' + lines.length + ' line(s), ' + nf(blockH, 0) + ' px tall at y=' + nf(y, 0),
        'Margins       : ' + nf(margin, 0) + ' px, safe for platform overlays',
        '',
        'Wrapped headline:',
        lines.map((ln) => '  ' + ln).join('\n'),
        title.length > charsPerLine * 3 ? '  (truncated to 3 lines - shorten the headline)' : '',
        '',
        'Command:',
        cmd(['ffmpeg -hide_banner -y -ss ' + nf(t, 3) + ' -i "' + txt(v.src, 'video.mp4') + '"', '-frames:v 1 -vf "scale=' + nf(w, 0) + ':' + nf(h, 0) + ':force_original_aspect_ratio=increase,crop=' + nf(w, 0) + ':' + nf(h, 0) + ',' + textArg + '" -q:v 2 cover.jpg']),
        '',
        'Same frame as a vertical short cover:',
        cmd(['ffmpeg -hide_banner -y -ss ' + nf(t, 3) + ' -i "' + txt(v.src, 'video.mp4') + '"', '-frames:v 1 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,' + textArg + '" -q:v 2 cover-vertical.jpg']),
        '',
        'Estimated JPEG: ' + bytes(est) + '. Platform limits are 2 MB for YouTube thumbnails, so q=2 at 1280x720 is comfortably inside.',
        'Pick a frame with a face and clear negative space; text over a busy area needs the box, and the box costs the very detail the thumbnail is selling.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-video-blur-faces',
    group: GV,
    cat: 'video',
    name: 'Face & Region Blur Planner',
    desc: 'Blur one or more rectangles with feathered strength, time windows and a filter chain that keeps the rest sharp.',
    fields: [
      { k: 'boxes', l: 'Boxes (x,y,w,h per line)', t: 'textarea', v: '820,240,260,300\n300,420,180,220', rows: 3 },
      { k: 'strength', l: 'Blur strength (auto = 0)', t: 'number', v: 0 },
      { k: 'start', l: 'Blur from (s)', t: 'number', v: 0 },
      { k: 'end', l: 'Blur until (s, 0 = end)', t: 'number', v: 0 },
      { k: 'mode', l: 'Style', t: 'select', opts: ['Gaussian blur', 'Pixelate'], v: 'Gaussian blur' },
      { k: 'w', l: 'Frame width', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const raw = rows(v.boxes);
      const list = raw.slice(0, 4).map((r) => ({
        x: clamp(Math.round(r[0] || 0), 0, w - 8),
        y: clamp(Math.round(r[1] || 0), 0, h - 8),
        w: clamp(Math.round(r[2] || 128), 8, w),
        h: clamp(Math.round(r[3] || 128), 8, h)
      })).map((b) => ({
        x: b.x, y: b.y,
        w: Math.min(b.w, w - b.x),
        h: Math.min(b.h, h - b.y)
      }));
      const boxes = list.length ? list : [{ x: Math.round(w * 0.4), y: Math.round(h * 0.2), w: Math.round(w * 0.15), h: Math.round(h * 0.3) }];
      const start = Math.max(0, num(v.start, 0));
      const end = Math.max(0, num(v.end, 0));
      const mode = txt(v.mode, 'Gaussian blur');
      const enable = end > start ? 'enable=\'between(t,' + nf(start, 2) + ',' + nf(end, 2) + ')\'' : start > 0 ? 'enable=\'gte(t,' + nf(start, 2) + ')\'' : '';
      const parts = ['[0:v]split=' + boxes.length + boxes.map((b, i) => '[s' + i + ']').join('')];
      boxes.forEach((b, i) => {
        const strength = num(v.strength, 0) > 0 ? Math.round(num(v.strength, 0)) : Math.max(4, Math.round(Math.min(b.w, b.h) / 8));
        const patch = mode.indexOf('Pixelate') === 0
          ? 'scale=' + Math.max(2, Math.round(Math.min(b.w, b.h) / 12)) + ':' + Math.max(2, Math.round(Math.min(b.w, b.h) / 12) * b.h / b.w) + ':flags=neighbor,scale=' + b.w + ':' + b.h + ':flags=neighbor'
          : 'boxblur=' + Math.max(2, Math.round(strength / 2)) + ':2';
        parts.push('[s' + i + ']crop=' + b.w + ':' + b.h + ':' + b.x + ':' + b.y + ',' + patch + '[p' + i + ']');
      });
      let prev = '[s0]';
      boxes.forEach((b, i) => {
        parts.push(prev + '[p' + i + ']overlay=' + b.x + ':' + b.y + (enable ? ':' + enable : '') + '[v' + (i + 1) + ']');
        prev = '[v' + (i + 1) + ']';
      });
      const graph = parts.join(';');
      const sigma = num(v.strength, 0) > 0 ? Math.round(num(v.strength, 0)) : Math.max(4, Math.round(Math.min(boxes[0].w, boxes[0].h) / 8));
      return [
        'Blur plan: ' + nf(boxes.length, 0) + ' region(s) on ' + nf(w, 0) + 'x' + nf(h, 0) + ' (' + mode + ')',
        '',
        boxes.map((b, i) => '  box ' + (i + 1) + ': x=' + nf(b.x, 0) + ' y=' + nf(b.y, 0) + ' w=' + nf(b.w, 0) + ' h=' + nf(b.h, 0) + '  covers ' + pct(b.w * b.h / (w * h) * 100, 1)).join('\n'),
        '',
        'Strength    : ' + (mode.indexOf('Pixelate') === 0 ? 'pixel blocks about ' + nf(Math.max(2, Math.round(Math.min(boxes[0].w, boxes[0].h) / 12)), 0) + ' px wide' : 'sigma ' + nf(sigma, 0) + ' (about 1/8 of the shorter side)'),
        'Window      : ' + (end > start ? nf(start, 2) + ' s to ' + nf(end, 2) + ' s' : start > 0 ? 'from ' + nf(start, 2) + ' s onward' : 'the whole clip'),
        'Privacy bar : the box should be at least 1.5x the face and the blur sigma above 1/10 of face width; anything less is reversible with a sharpening filter.',
        '',
        'Filter graph:',
        '  ' + graph,
        '',
        cmd(['ffmpeg -hide_banner -y -i in.mp4', '-filter_complex "' + graph + '"', '-map "[v' + boxes.length + ']" -c:v libx264 -crf 18 -c:a copy blurred.mp4']),
        '',
        'Moving faces: run a detector (OpenCV Haar cascade, MediaPipe or your editor\'s tracker) to get one box per frame, export the boxes as a sendcmd script, and drive overlay x/y from it. A single static box only works for locked-off shots.',
        'Treat the exported file as the master: re-cropping a blurred region cannot restore detail, but a sloppy box can leave an ear or jawline readable.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-timelapse',
    group: GV,
    cat: 'video',
    name: 'Timelapse & Hyperlapse Planner',
    desc: 'Convert capture interval and shooting time into frame counts, playback length, speed-up factor and storage needs.',
    fields: [
      { k: 'interval', l: 'Capture interval (s)', t: 'number', v: 2 },
      { k: 'capture', l: 'Shooting duration (minutes)', t: 'number', v: 90 },
      { k: 'fps', l: 'Output frame rate', t: 'number', v: 30 },
      { k: 'photoMB', l: 'Photo size (MB)', t: 'number', v: 24 },
      { k: 'w', l: 'Output width', t: 'number', v: 1920 },
      { k: 'h', l: 'Output height', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const interval = clamp(num(v.interval, 2), 0.05, 3600);
      const captureMin = clamp(num(v.capture, 90), 0.1, 100000);
      const fps = clamp(num(v.fps, 30), 1, 120);
      const photo = clamp(num(v.photoMB, 24), 0.5, 500);
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const captureSec = captureMin * 60;
      const frames = Math.floor(captureSec / interval) + 1;
      const playSec = frames / fps;
      const speed = captureSec / Math.max(0.001, playSec);
      const storage = frames * photo;
      const size = vidSize(vidKbps(w, h, fps, 20), playSec);
      const perHour = 3600 / interval;
      return [
        'Timelapse: one frame every ' + nf(interval, 2) + ' s for ' + nf(captureMin, 1) + ' min',
        '',
        'Frames captured : ' + nf(frames, 0) + ' (' + nf(perHour, 0) + ' per hour)',
        'Playback at ' + nf(fps, 0) + ' fps: ' + nf(playSec, 2) + ' s (' + hms(playSec) + ')',
        'Speed-up factor : ' + nf(speed, 0) + 'x realtime',
        'Motion per frame: ' + nf(interval * 3600 / 3600, 2) + ' s of change compressed into 1/' + nf(fps, 0) + ' s of screen time',
        'Photo storage   : ' + bytes(storage * 1048576) + ' (' + nf(frames, 0) + ' raw shots)',
        'Video estimate  : ' + bytes(size) + ' at CRF 20',
        '',
        'Enjoyable pacing: 24-30 fps output, 8-20 s final length, so aim for ' + nf(12 * fps, 0) + '-' + nf(15 * fps, 0) + ' frames here. Adjust the interval to ' + nf(captureSec / (12 * fps), 1) + ' s to land a 12 s clip.',
        '',
        'Images -> video:',
        cmd(['ffmpeg -hide_banner -y -framerate ' + nf(fps, 0), '-i frame_%05d.jpg', '-vf "scale=' + nf(w, 0) + ':' + nf(h, 0) + ':force_original_aspect_ratio=increase,crop=' + nf(w, 0) + ':' + nf(h, 0) + ',deflicker" -c:v libx264 -crf 20 -pix_fmt yuv420p timelapse.mp4']),
        '',
        'Flicker control: shoot fully manual (exposure, white balance, focus), then add deflicker=mode=pm:size=10. Auto-exposure between frames is the single most common reason a timelapse looks amateur.',
        'For a hyperlapse with camera movement, stabilise the frame sequence first (vidstabdetect on the image sequence), then encode - the zoom crop you accept is the price of the moving viewpoint.',
        'Battery and card maths: ' + nf(storage / 64, 1) + 'x a 64 GB card, and at ' + nf(photo / 2, 1) + ' MB/s write you have plenty of headroom even at 0.5 s intervals.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-webcam-record',
    group: GV,
    cat: 'video',
    name: 'Webcam Capture Planner',
    desc: 'Plan a talking-head capture: camera format, bitrate, disk cost, and a command that records and previews at once.',
    fields: [
      { k: 'w', l: 'Capture width', t: 'number', v: 1920 },
      { k: 'h', l: 'Capture height', t: 'number', v: 1080 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'dur', l: 'Duration (minutes)', t: 'number', v: 30 },
      { k: 'os', l: 'Platform', t: 'select', opts: ['macOS (avfoundation)', 'Windows (dshow)', 'Linux (v4l2)'], v: 'macOS (avfoundation)' },
      { k: 'device', l: 'Camera index or name', t: 'text', v: '0' },
      { k: 'crf', l: 'CRF', t: 'number', v: 20 },
      { k: 'preview', l: 'Live preview window', t: 'select', opts: ['Yes', 'No'], v: 'Yes' }
    ],
    run: (v) => {
      const w = clamp(even(num(v.w, 1920)), 64, 3840);
      const h = clamp(even(num(v.h, 1080)), 64, 2160);
      const fps = clamp(num(v.fps, 30), 1, 120);
      const mins = clamp(num(v.dur, 30), 0.1, 600);
      const os = txt(v.os, 'macOS');
      const dev = txt(v.device, '0');
      const crf = clamp(num(v.crf, 20), 0, 51);
      const preview = txt(v.preview, 'Yes') === 'Yes';
      const vk = vidKbps(w, h, fps, crf) * 0.6;
      const sec = mins * 60;
      const size = vidSize(vk + 160, sec);
      const src = os.indexOf('macOS') === 0 ? '-f avfoundation -framerate ' + nf(fps, 0) + ' -video_size ' + nf(w, 0) + 'x' + nf(h, 0) + ' -i "' + dev + ':0"' : os.indexOf('Windows') === 0 ? '-f dshow -framerate ' + nf(fps, 0) + ' -video_size ' + nf(w, 0) + 'x' + nf(h, 0) + ' -i video="' + dev + '" -f dshow -i audio="Microphone"' : '-f v4l2 -framerate ' + nf(fps, 0) + ' -video_size ' + nf(w, 0) + 'x' + nf(h, 0) + ' -i /dev/video' + dev;
      const audioMap = os.indexOf('Windows') === 0 ? ' -map 0:v -map 1:a' : os.indexOf('macOS') === 0 ? ' -map 0:v -map 0:a' : ' -map 0';
      return [
        'Webcam capture ' + nf(w, 0) + 'x' + nf(h, 0) + ' at ' + nf(fps, 0) + ' fps, ' + nf(mins, 0) + ' min',
        '',
        'Pixel rate     : ' + nf(w * h * fps / 1e6, 1) + ' MPixel/s - most USB webcams only do uncompressed ' + nf(w * h * fps * 2 / 1e6, 0) + ' MB/s, so use MJPEG if the picture stutters',
        'Estimated size : ' + bytes(size) + ' (' + nf(size / 1048576 / mins, 1) + ' MB per minute, CRF ' + nf(crf, 0) + ')',
        'Disk needed    : ' + bytes(size * 1.3) + ' with headroom',
        'USB bandwidth  : ' + pct(w * h * fps * 2 / (480 * 1000 * 1000) * 100, 1) + ' of a USB 2.0 bus in raw YUY2 - above 60% expect dropped frames',
        'Frame budget   : ' + nf(1000 / fps, 2) + ' ms per frame to capture, encode and write',
        '',
        'Command:',
        cmd([src + audioMap, '-c:v libx264 -preset veryfast -crf ' + nf(crf, 0) + ' -pix_fmt yuv420p -c:a aac -b:a 160k', '-t ' + nf(sec, 0), '"take-$(date +%H%M%S).mp4"' + (preview ? ' -vf "scale=' + nf(w, 0) + ':' + nf(h, 0) + '"' : '')]),
        '',
        'List devices before recording:',
        os.indexOf('macOS') === 0 ? '  ffmpeg -f avfoundation -list_devices true -i ""' : os.indexOf('Windows') === 0 ? '  ffmpeg -list_devices true -f dshow -i dummy' : '  v4l2-ctl --list-devices',
        '',
        'Lighting matters more than bitrate: a key light at 45 degrees and a plain background will look better at CRF 24 than a dim room at CRF 16.',
        'Record a 20 s test and check sync with a hand clap before committing to ' + nf(mins, 0) + ' minutes; USB audio drifts against the camera clock over long takes.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-compare',
    group: GV,
    cat: 'video',
    name: 'Quality Compare (PSNR / SSIM)',
    desc: 'Score two encodes objectively, interpret PSNR and SSIM, and get the filter command that writes per-frame stats.',
    fields: [
      { k: 'mse', l: 'Mean squared error (0-255 scale, optional)', t: 'number', v: 12 },
      { k: 'ssim', l: 'Measured SSIM (0.9-1.0)', t: 'number', v: 0.982 },
      { k: 'kbpsA', l: 'Reference bitrate (kbps)', t: 'number', v: 12000 },
      { k: 'kbpsB', l: 'Test bitrate (kbps)', t: 'number', v: 8000 }
    ],
    run: (v) => {
      const mse = clamp(num(v.mse, 0), 0, 65025);
      const ssim = clamp(num(v.ssim, 0.98), 0, 1);
      const a = clamp(num(v.kbpsA, 0), 1, 500000);
      const b = clamp(num(v.kbpsB, 0), 1, 500000);
      const psnr = mse > 0 ? 10 * Math.log10(255 * 255 / mse) : 99;
      const saving = (1 - b / a) * 100;
      const quality = psnr >= 45 ? 'mathematically near-identical' : psnr >= 40 ? 'transparent for most viewers' : psnr >= 35 ? 'good, artefacts visible in stills' : psnr >= 30 ? 'acceptable for streaming' : psnr >= 25 ? 'visible blocking and ringing' : 'poor';
      return [
        'Objective comparison',
        '',
        'MSE input        : ' + nf(mse, 2) + ' (on the 0-255 scale)',
        'PSNR             : ' + (psnr >= 99 ? 'identical (>99 dB)' : nf(psnr, 2) + ' dB'),
        'Interpretation   : ' + quality,
        'SSIM             : ' + nf(ssim, 4) + ' (' + (ssim > 0.99 ? 'visually lossless' : ssim > 0.97 ? 'excellent' : ssim > 0.94 ? 'good' : ssim > 0.9 ? 'fair' : 'noticeable loss') + ')',
        'MS-SSIM estimate : ' + nf(clamp(Math.pow(ssim, 1.6), 0, 1), 4) + ' (structure-weighted, tends to track perception better than plain SSIM)',
        '',
        'Bitrate A / B    : ' + nf(a, 0) + ' / ' + nf(b, 0) + ' kbps',
        'Bitrate saving   : ' + (saving >= 0 ? pct(saving, 1) + ' smaller' : pct(-saving, 1) + ' larger') + ' for the test encode',
        'Bits per pixel would matter more than raw bitrate here: compare at equal resolution and frame rate only.',
        '',
        'Commands:',
        cmd(['ffmpeg -hide_banner -i ref.mp4 -i test.mp4', '-lavfi "[0:v][1:v]psnr=stats_file=psnr.log" -f null -']),
        cmd(['ffmpeg -hide_banner -i ref.mp4 -i test.mp4', '-lavfi "[0:v][1:v]ssim=stats_file=ssim.log" -f null -']),
        '',
        'Read the log: psnr.log prints mse_avg and psnr_avg per frame; a single bad frame (scene change, dropped frame) will dominate the average, so look at the median rather than the mean.',
        'PSNR is blind to structure - a uniform grey frame can beat a sharp one. Always pair it with SSIM and one human look at a 200% crop.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-jump-cut',
    group: GV,
    cat: 'video',
    name: 'Jump Cut Planner',
    desc: 'Remove dead air between timestamps, compute the new runtime and build the trim/concat graph that keeps audio in sync.',
    fields: [
      { k: 'keeps', l: 'Segments to keep (start-end, one per line)', t: 'textarea', v: '0-12.4\n14.8-38.2\n41.0-65.5\n70.2-104.0', rows: 5 },
      { k: 'total', l: 'Original length (s)', t: 'number', v: 130 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'fade', l: 'Audio fade at each cut (ms)', t: 'number', v: 8 },
      { k: 'src', l: 'Input file', t: 'text', v: 'talk.mp4' }
    ],
    run: (v) => {
      const raw = lines(v.keeps);
      const segs = [];
      raw.forEach((ln) => {
        const m = ln.match(/(-?[\d.]+)\s*(?:-|–|to|,)\s*(-?[\d.]+)/);
        if (m) {
          const a = Math.max(0, Number(m[1]));
          const b = Math.max(a + 0.04, Number(m[2]));
          segs.push({ a, b });
        }
      });
      const total = Math.max(clamp(num(v.total, 0), 0, 360000), segs.reduce((x, s) => Math.max(x, s.b), 0));
      const fps = clamp(num(v.fps, 30), 1, 240);
      const fadeMs = clamp(num(v.fade, 8), 0, 200);
      if (!segs.length) {
        return [
          'No segments parsed.',
          '',
          'Write one range per line as start-end in seconds, for example:',
          '  0-12.4',
          '  14.8-38.2',
          '',
          'You can also paste a silencedetect log: each silence_start / silence_end pair tells you exactly where to cut.'
        ].join('\n');
      }
      segs.sort((x, y) => x.a - y.a);
      const kept = segs.reduce((x, s) => x + (s.b - s.a), 0);
      const removed = Math.max(0, total - kept);
      const cuts = segs.length - 1;
      const trimArgs = segs.map((s) => 'trim=start=' + nf(s.a, 3) + ':end=' + nf(s.b, 3) + ',setpts=PTS-STARTPTS');
      const atrim = segs.map((s) => 'atrim=start=' + nf(s.a, 3) + ':end=' + nf(s.b, 3) + ',asetpts=PTS-STARTPTS' + (fadeMs > 0 ? ',afade=t=in:d=' + nf(fadeMs / 1000, 3) + ',afade=t=out:st=' + nf(Math.max(0, (s.b - s.a) - fadeMs / 1000), 3) + ':d=' + nf(fadeMs / 1000, 3) : ''));
      const graph = '[0:v]split=' + segs.length + segs.map((s, i) => '[v' + i + ']').join('') + ';[0:a]asplit=' + segs.length + segs.map((s, i) => '[a' + i + ']').join('') + ';' +
        segs.map((s, i) => '[v' + i + ']' + trimArgs[i] + '[tv' + i + '];[a' + i + ']' + atrim[i] + '[ta' + i + ']').join(';') + ';' +
        segs.map((s, i) => '[tv' + i + '][ta' + i + ']').join('') + 'concat=n=' + segs.length + ':v=1:a=1[outv][outa]';
      const rowsTxt = segs.map((s, i) => '  ' + padL(nf(i + 1, 0), 2) + '  ' + padL(nf(s.a, 2), 8) + ' s -> ' + padL(nf(s.b, 2), 8) + ' s   ' + padL(nf(s.b - s.a, 2), 7) + ' s kept   ' + nf((s.b - s.a) * fps, 0) + ' frames');
      return [
        'Jump cut: keep ' + nf(segs.length, 0) + ' segment(s) of ' + hms(total),
        '',
        rowsTxt.join('\n'),
        '',
        'Kept          : ' + nf(kept, 2) + ' s (' + pct(safeDiv(kept, total) * 100, 1) + ')',
        'Removed       : ' + nf(removed, 2) + ' s (' + pct(safeDiv(removed, total) * 100, 1) + ')',
        'New runtime   : ' + hms(kept),
        'Cuts          : ' + nf(cuts, 0) + ', average segment ' + nf(kept / segs.length, 2) + ' s',
        'Frame accuracy: ' + (segs.every((s) => Math.abs(s.a * fps - Math.round(s.a * fps)) < 0.01) ? 'all cut points land on frames' : 'some cut points fall between frames - trim to ' + nf(Math.round(segs[0].a * fps) / fps, 3) + ' s steps'),
        'Size change   : roughly ' + pct(safeDiv(kept, total) * 100, 0) + ' of the original at the same bitrate',
        '',
        'Filter graph:',
        '  ' + graph,
        '',
        cmd(['ffmpeg -hide_banner -y -i "' + txt(v.src, 'talk.mp4') + '"', '-filter_complex "' + graph + '"', '-map "[outv]" -map "[outa]" -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 160k jumpcut.mp4']),
        '',
        'Add ' + nf(fadeMs, 0) + ' ms audio fades at every seam, otherwise the cut lands mid-waveform and clicks. For a tighter cadence, remove anything longer than 400 ms of silence and keep 150 ms of air around each phrase.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-to-webp',
    group: GV,
    cat: 'video',
    name: 'Animated WebP Converter',
    desc: 'Turn a clip into a lightweight looping WebP: frame budget, size forecast and the libwebp_anim command.',
    fields: [
      { k: 'dur', l: 'Clip length (s)', t: 'number', v: 4 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 15 },
      { k: 'w', l: 'Width (px)', t: 'number', v: 720 },
      { k: 'aspect', l: 'Aspect', t: 'select', opts: ['16:9', '9:16', '1:1', '4:5'], v: '16:9' },
      { k: 'q', l: 'Quality (0-100)', t: 'number', v: 72 },
      { k: 'loop', l: 'Loop count (0 = forever)', t: 'number', v: 0 },
      { k: 'src', l: 'Input file', t: 'text', v: 'clip.mp4' }
    ],
    run: (v) => {
      const dur = clamp(num(v.dur, 4), 0.1, 60);
      const fps = clamp(num(v.fps, 15), 2, 50);
      const w = clamp(even(num(v.w, 720)), 32, 1920);
      const ar = ASPECTS[txt(v.aspect, '16:9')] || 16 / 9;
      const h = even(w / ar);
      const q = clamp(num(v.q, 72), 0, 100);
      const loop = clamp(Math.round(num(v.loop, 0)), 0, 999);
      const frames = Math.max(1, Math.round(dur * fps));
      const bytesPerFrame = w * h * (0.055 + (q / 100) * 0.09);
      const est = frames * bytesPerFrame + 32;
      const gifEst = frames * w * h * 0.28;
      return [
        'WebP plan: ' + nf(w, 0) + 'x' + nf(h, 0) + ', ' + nf(fps, 0) + ' fps, ' + nf(dur, 2) + ' s',
        '',
        'Frames        : ' + nf(frames, 0) + ' (' + nf(dur * fps, 1) + ' at ' + nf(fps, 0) + ' fps)',
        'Quality       : ' + nf(q, 0) + '/100, loop ' + (loop === 0 ? 'forever' : nf(loop, 0) + ' time(s)'),
        'Est. size     : ' + bytes(est) + ' (' + nf(est / 1024 / frames, 1) + ' kB per frame)',
        'GIF at same size: ' + bytes(gifEst) + ' - WebP wins by ' + nf(gifEst / Math.max(1, est), 1) + 'x',
        'Budget maths  : ' + nf(bytesPerFrame / 1000, 1) + ' kB per frame, so a 1 MB cap allows about ' + nf(1e6 / Math.max(1, bytesPerFrame), 0) + ' frames at this size',
        'Alpha         : ' + (txt(v.aspect, '') ? 'not used - add -pix_fmt yuva420p only if the source has transparency' : ''),
        '',
        'Command:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + txt(v.src, 'clip.mp4') + '"',
          '-vf "fps=' + nf(fps, 0) + ',scale=' + nf(w, 0) + ':' + nf(h, 0) + ':flags=lanczos:force_original_aspect_ratio=increase,crop=' + nf(w, 0) + ':' + nf(h, 0) + '"',
          '-c:v libwebp_anim -lossless 0 -q:v ' + nf(q, 0) + ' -loop ' + nf(loop, 0) + ' -an -vsync 0 "out.webp"'
        ]),
        '',
        'Loop craft: start and end on the same visual state or the jump is obvious. 12-15 fps reads as intentional animation; 25 fps only adds weight.',
        'Quality settings: 70-80 is the sweet spot for UI demos, 50-60 for photographic motion, 90+ only for logos with flat colour.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-video-scene-detect',
    group: GV,
    cat: 'video',
    name: 'Scene Change Detector',
    desc: 'Choose a scene threshold, generate the detection command and understand how many cuts to expect at each sensitivity.',
    fields: [
      { k: 'thr', l: 'Scene threshold (0-1)', t: 'number', v: 0.35 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'minLen', l: 'Minimum shot length (s)', t: 'number', v: 1 },
      { k: 'dur', l: 'Clip length (s)', t: 'number', v: 600 },
      { k: 'src', l: 'Input file', t: 'text', v: 'film.mp4' }
    ],
    run: (v) => {
      const thr = clamp(num(v.thr, 0.35), 0.02, 0.95);
      const fps = clamp(num(v.fps, 30), 1, 240);
      const minLen = clamp(num(v.minLen, 1), 0.1, 60);
      const dur = Math.max(0, num(v.dur, 0));
      const minFrames = Math.max(1, Math.round(minLen * fps));
      const bands = [
        ['0.10', 'very sensitive - catches flashes and lighting changes, expect false positives'],
        ['0.20', 'sensitive - good for fast-cut social video'],
        ['0.30', 'balanced - the usual starting point'],
        ['0.40', 'conservative - hard cuts only'],
        ['0.60', 'strict - only dramatic changes']
      ];
      return [
        'Scene detection at threshold ' + nf(thr, 2) + ', ' + nf(fps, 0) + ' fps',
        '',
        'Threshold semantics: the scene score is the normalised difference between consecutive frames (0 = identical, 1 = completely different).',
        'Minimum shot    : ' + nf(minLen, 2) + ' s = ' + nf(minFrames, 0) + ' frames, so cuts closer than that are ignored',
        'Clip length     : ' + hms(dur),
        'Theoretical max cuts: ' + nf(Math.floor(dur / minLen), 0),
        '',
        'Sensitivity guide:',
        bands.map((b) => '  ' + padR(b[0], 6) + b[1]).join('\n'),
        '',
        'List the cuts:',
        cmd(['ffmpeg -hide_banner -i "' + txt(v.src, 'film.mp4') + '"', '-vf "select=\'gt(scene,' + nf(thr, 2) + ')\',metadata=print:file=scenes.txt" -an -f null -']),
        '',
        'Split on every detected cut into numbered files:',
        cmd(['ffmpeg -hide_banner -y -i "' + txt(v.src, 'film.mp4') + '"', '-vf "select=\'gt(scene,' + nf(thr, 2) + ')\',setpts=N/FRAME_RATE/TB" -vsync vfr -frame_pts 1 "shot-%04d.png"']),
        '',
        'Filter out sub-' + nf(minLen, 1) + ' s flashes by adding a duration test: select=\'gt(scene,' + nf(thr, 2) + ')*gte(t-prev_selected_t,' + nf(minLen, 2) + ')\'',
        'scene.txt gives you pts_time values: those timestamps are the cut points, and their differences give shot lengths for a pacing histogram.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-text-video',
    group: GV,
    cat: 'video',
    name: 'Text Overlay / Title Card Builder',
    desc: 'Position and wrap a headline over video with measured font size, box padding, timing and an escaped drawtext filter.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'Chapter 1\nHow compression works', rows: 3 },
      { k: 'w', l: 'Frame width', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height', t: 'number', v: 1080 },
      { k: 'fontPct', l: 'Font size (% of height)', t: 'number', v: 6 },
      { k: 'pos', l: 'Position', t: 'select', opts: ['centre', 'top', 'bottom', 'lower-left'], v: 'centre' },
      { k: 'box', l: 'Background box', t: 'select', opts: ['No', 'Yes'], v: 'Yes' },
      { k: 'start', l: 'Start (s)', t: 'number', v: 0 },
      { k: 'end', l: 'End (s)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const fp = clamp(num(v.fontPct, 6), 1.5, 25);
      const fs = Math.round(h * fp / 100);
      const box = txt(v.box, 'No') === 'Yes';
      const start = Math.max(0, num(v.start, 0));
      const end = Math.max(start + 0.1, num(v.end, 5));
      const pos = txt(v.pos, 'centre');
      const rawLines = lines(v.text);
      const txtLines = rawLines.length ? rawLines : ['Title'];
      const charsPerLine = Math.max(8, Math.floor(w * 0.9 / (fs * 0.55)));
      const wrapped = [];
      txtLines.forEach((ln) => {
        const words = ln.split(/\s+/);
        let cur = '';
        words.forEach((wd) => {
          if ((cur + ' ' + wd).trim().length > charsPerLine && cur) {
            wrapped.push(cur.trim());
            cur = wd;
          } else cur = (cur + ' ' + wd).trim();
        });
        if (cur) wrapped.push(cur);
      });
      const blockH = wrapped.length * fs * 1.22;
      const y = pos === 'top' ? Math.round(h * 0.08) : pos === 'bottom' ? Math.round(h * 0.86 - blockH) : pos === 'lower-left' ? Math.round(h * 0.72) : Math.round((h - blockH) / 2);
      const x = pos === 'lower-left' ? Math.round(w * 0.06) : '(w-text_w)/2';
      const style = 'fontsize=' + nf(fs, 0) + ':fontcolor=white:borderw=' + nf(Math.max(1, Math.round(fs * 0.04)), 0) + ':bordercolor=black@0.7' + (box ? ':box=1:boxcolor=black@0.45:boxborderw=' + nf(Math.round(fs * 0.28), 0) : '');
      const enable = ':enable=\'between(t,' + nf(start, 2) + ',' + nf(end, 2) + ')\'';
      const filters = wrapped.map((ln, i) => {
        const esc = ln.replace(/\\/g, '\\\\').replace(/'/g, "\u2019").replace(/:/g, '\\:').replace(/%/g, '\\%');
        return 'drawtext=text=\'' + esc + '\':' + style + ':x=' + x + ':y=' + nf(y + i * fs * 1.22, 0) + enable;
      });
      return [
        'Text overlay on ' + nf(w, 0) + 'x' + nf(h, 0) + ' (' + pct(fp, 1) + ' of height)',
        '',
        'Font size       : ' + nf(fs, 0) + ' px, line height ' + nf(fs * 1.22, 0) + ' px',
        'Characters/line : about ' + nf(charsPerLine, 0) + ' at this width',
        'Block           : ' + wrapped.length + ' line(s), ' + nf(blockH, 0) + ' px tall, starts at y=' + nf(y, 0),
        'Visible         : ' + nf(start, 2) + ' s to ' + nf(end, 2) + ' s (' + nf(end - start, 2) + ' s on screen)',
        'Reading speed   : ' + nf(wrapped.join(' ').length / Math.max(0.5, end - start), 1) + ' chars/s (comfortable is 12-18)',
        '',
        'Wrapped text:',
        wrapped.map((ln) => '  ' + ln).join('\n'),
        '',
        'Filter:',
        '  ' + filters.join(','),
        '',
        cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "' + filters.join(',') + '" -c:v libx264 -crf 18 -c:a copy titled.mp4']),
        '',
        'Escaping rules that bite: a colon inside drawtext must be \\:, a percent must be \\%, and a single quote breaks the filter, so typographic apostrophes are safer. Backslashes need doubling.',
        'Font choice: install the ttf and reference it with fontfile= (a path in quotes) because font= relies on fontconfig names that differ per system.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-reframe',
    group: GV,
    cat: 'video',
    name: 'Aspect Reframe & Safe Areas',
    desc: 'Convert landscape to vertical with crop, pad or blur-fill, see exactly what gets lost, and respect platform-safe zones.',
    fields: [
      { k: 'iw', l: 'Source width', t: 'number', v: 1920 },
      { k: 'ih', l: 'Source height', t: 'number', v: 1080 },
      { k: 'target', l: 'Target aspect', t: 'select', opts: ['9:16', '1:1', '4:5', '16:9'], v: '9:16' },
      { k: 'mode', l: 'Method', t: 'select', opts: ['Crop (fill frame)', 'Pad (letterbox)', 'Blur fill'], v: 'Crop (fill frame)' },
      { k: 'anchor', l: 'Subject position', t: 'select', opts: ['centre', 'left third', 'right third', 'top'], v: 'centre' },
      { k: 'outW', l: 'Output width', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const iw = clamp(even(num(v.iw, 1920)), 64, 7680);
      const ih = clamp(even(num(v.ih, 1080)), 64, 4320);
      const targetName = txt(v.target, '9:16');
      const ar = ASPECTS[targetName] || 9 / 16;
      const mode = txt(v.mode, 'Crop');
      const anchor = txt(v.anchor, 'centre');
      const outW = clamp(even(num(v.outW, 1080)), 64, 7680);
      const outH = even(outW / ar);
      const srcAr = iw / ih;
      let cropW = iw;
      let cropH = ih;
      if (srcAr > ar) {
        cropW = even(ih * ar);
        cropH = ih;
      } else {
        cropW = iw;
        cropH = even(iw / ar);
      }
      const x = anchor === 'left third' ? Math.round((iw - cropW) / 3) : anchor === 'right third' ? Math.round((iw - cropW) * 2 / 3) : Math.round((iw - cropW) / 2);
      const y = anchor === 'top' ? 0 : Math.round((ih - cropH) / 2);
      const lost = 100 - (cropW * cropH) / (iw * ih) * 100;
      const fitW = srcAr > ar ? outW : even(outH * srcAr);
      const fitH = srcAr > ar ? even(outW / srcAr) : outH;
      const padTop = Math.max(0, Math.round((outH - fitH) / 2));
      const padSide = Math.max(0, Math.round((outW - fitW) / 2));
      const scaleRef = even(iw * ar);
      const cmds = [];
      if (mode.indexOf('Crop') === 0) {
        cmds.push(cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "crop=' + nf(cropW, 0) + ':' + nf(cropH, 0) + ':' + nf(x, 0) + ':' + nf(y, 0) + ',scale=' + nf(outW, 0) + ':' + nf(outH, 0) + ':flags=lanczos,setsar=1" -c:v libx264 -crf 19 -c:a copy vertical.mp4']));
      } else if (mode.indexOf('Pad') === 0) {
        cmds.push(cmd(['ffmpeg -hide_banner -y -i in.mp4', '-vf "scale=' + nf(fitW, 0) + ':' + nf(fitH, 0) + ':flags=lanczos,pad=' + nf(outW, 0) + ':' + nf(outH, 0) + ':(ow-iw)/2:(oh-ih)/2:black,setsar=1" -c:v libx264 -crf 19 -c:a copy padded.mp4']));
      } else {
        cmds.push(cmd([
          'ffmpeg -hide_banner -y -i in.mp4',
          '-filter_complex "[0:v]scale=' + nf(outW, 0) + ':' + nf(outH, 0) + ':force_original_aspect_ratio=increase,crop=' + nf(outW, 0) + ':' + nf(outH, 0) + ',boxblur=40:2,eq=brightness=-0.08[bg];[0:v]scale=' + nf(outW, 0) + ':-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2[out]"',
          '-map "[out]" -c:v libx264 -crf 19 -c:a copy blurfill.mp4'
        ]));
      }
      return [
        'Reframe ' + nf(iw, 0) + 'x' + nf(ih, 0) + ' (' + nf(srcAr, 3) + ':1) to ' + targetName + ' (' + nf(ar, 3) + ':1)',
        '',
        'Output          : ' + nf(outW, 0) + 'x' + nf(outH, 0),
        'Crop window     : ' + nf(cropW, 0) + 'x' + nf(cropH, 0) + ' at x=' + nf(x, 0) + ' y=' + nf(y, 0) + ' (' + anchor + ')',
        'Pixels lost     : ' + pct(lost, 1) + (lost > 45 ? '  - more than half the frame; check that the subject survives' : ''),
        'Pad geometry    : image ' + nf(fitW, 0) + 'x' + nf(fitH, 0) + ' inside ' + nf(outW, 0) + 'x' + nf(outH, 0) + ', bars ' + nf(padTop, 0) + ' px top/bottom, ' + nf(padSide, 0) + ' px sides',
        'Centre-safe ref : keep the subject inside a ' + nf(scaleRef, 0) + ' px central band for auto-crop safety',
        '',
        'Safe areas for 9:16 social: leave the top 14% and bottom 20% free of text (app chrome and captions), and keep 6% margins on both sides.',
        '',
        'Command:',
        cmds.join('\n'),
        '',
        mode.indexOf('Crop') === 0 ? 'Crop keeps full resolution but loses the sides: pan the crop with x=\'(iw-ow)*t/' + nf(6, 0) + '\' for a slow reveal instead of a static box.' : mode.indexOf('Pad') === 0 ? 'Padding keeps the whole frame but adds black bars: the picture occupies ' + pct(Math.min(1, (iw / ih) / ar) * 100, 1) + ' of the width on a ' + targetName + ' canvas.' : 'Blur fill reads as deliberate on social feeds and keeps the entire frame visible, at the cost of a soft background.',
        'Always set setsar=1: a mismatched sample aspect ratio is the usual reason a correctly cropped video still looks stretched on one platform.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-lyrics',
    group: GV,
    cat: 'video',
    name: 'Lyric Video Burn-In',
    desc: 'Turn LRC timestamps into on-screen lyric cues, check reading speed and burn them over a video with timing offsets.',
    fields: [
      { k: 'lrc', l: 'LRC or plain lyrics', t: 'textarea', v: '[00:08.00]Streetlights blur into a line\n[00:12.40]I keep the radio on low\n[00:17.10]Every corner knows my name\n[00:21.80]But none of them can hold', rows: 6 },
      { k: 'offset', l: 'Audio offset (ms)', t: 'number', v: 0 },
      { k: 'h', l: 'Video height', t: 'number', v: 1080 },
      { k: 'fontPct', l: 'Font size (% of height)', t: 'number', v: 5 },
      { k: 'endTime', l: 'Last cue end (s, 0 = auto)', t: 'number', v: 0 },
      { k: 'src', l: 'Video file', t: 'text', v: 'visual.mp4' }
    ],
    run: (v) => {
      const raw = lines(v.lrc);
      const off = clamp(num(v.offset, 0), -60000, 60000) / 1000;
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const fp = clamp(num(v.fontPct, 5), 2, 20);
      const fs = Math.round(h * fp / 100);
      const cues = [];
      raw.forEach((ln) => {
        const m = ln.match(/^\[(\d{1,3}):(\d{1,2}(?:[.,]\d{1,3})?)\]\s*(.*)$/);
        if (m) {
          const s = parseInt(m[1], 10) * 60 + parseFloat(m[2].replace(',', '.'));
          if (m[3].trim()) cues.push({ s, t: m[3].trim() });
        } else if (ln.trim() && !/^\[[a-z]+:/i.test(ln)) {
          cues.push({ s: null, t: ln.trim() });
        }
      });
      if (!cues.length) {
        return ['No lyric lines found.', '', 'Paste either LRC lines such as [00:12.40]text or plain lines, one per line.'].join('\n');
      }
      const timed = cues.filter((c) => c.s != null);
      const lastEnd = Math.max(0, num(v.endTime, 0));
      const autoGap = timed.length > 1 ? (timed[timed.length - 1].s - timed[0].s) / (timed.length - 1) : 4;
      if (!timed.length) {
        timed.push({ s: 0, t: cues[0].t });
      }
      cues.forEach((c, i) => {
        if (c.s == null) c.s = timed[0].s + i * autoGap;
      });
      cues.sort((a, b) => a.s - b.s);
      const gaps = [];
      cues.forEach((c, i) => {
        const next = cues[i + 1];
        const end = next ? next.s : lastEnd > c.s ? lastEnd : c.s + Math.max(2, autoGap);
        c.e = Math.max(c.s + 0.6, end - 0.15);
        c.s += off;
        c.e += off;
      });
      const srt = buildSrt(cues.map((c) => ({ s: c.s, e: c.e, t: c.t })));
      const speeds = cues.map((c) => c.t.length / Math.max(0.3, c.e - c.s));
      const avg = speeds.reduce((a, b) => a + b, 0) / speeds.length;
      const fast = speeds.filter((s) => s > 20).length;
      return [
        'Lyric pass: ' + cues.length + ' line(s), offset ' + nf(off * 1000, 0) + ' ms',
        '',
        'First cue  : ' + hms(cues[0].s) + ', last cue ends ' + hms(cues[cues.length - 1].e),
        'Line timing:',
        cues.slice(0, 10).map((c, i) => '  ' + padL(nf(i + 1, 0), 2) + '  ' + hms(c.s, 2) + ' -> ' + hms(c.e, 2) + '  ' + nf(c.e - c.s, 2) + ' s  ' + c.t.slice(0, 34)).join('\n'),
        cues.length > 10 ? '  ... ' + (cues.length - 10) + ' more line(s)' : '',
        '',
        'Average reading speed: ' + nf(avg, 1) + ' chars/s' + (fast > 0 ? ', ' + fast + ' line(s) above 20 chars/s need shortening' : ', all lines within comfortable range'),
        'Font: ' + nf(fs, 0) + ' px at ' + pct(fp, 1) + ' of a ' + nf(h, 0) + ' px tall frame',
        '',
        'SRT to burn:',
        '------------------------------',
        srt,
        '------------------------------',
        '',
        'Command:',
        cmd([
          'ffmpeg -hide_banner -y -i "' + txt(v.src, 'visual.mp4') + '"',
          '-vf "subtitles=lyrics.srt:force_style=\'FontName=Inter,FontSize=' + nf(fs, 0) + ',PrimaryColour=&H00FFFFFF,OutlineColour=&H90000000,BorderStyle=1,Outline=3,Shadow=0,MarginV=' + nf(Math.round(h * 0.12), 0) + ',Alignment=2\'"',
          '-c:v libx264 -crf 18 -c:a copy lyric-video.mp4'
        ]),
        '',
        'Timing tip: lyric cues should land 100-200 ms before the sung word, not on it; ears lead eyes by about that much.',
        'If the words drift late over a long track, the audio and video clocks disagree - shift the whole SRT by the measured drift rather than retiming lines one by one.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'b18-qt-video-zoom',
    group: GV,
    cat: 'video',
    name: 'Ken Burns Zoom Planner',
    desc: 'Design a smooth push-in or pull-out: per-frame zoom increment, crop travel, frame count and the zoompan filter.',
    fields: [
      { k: 'z0', l: 'Start zoom (1 = full frame)', t: 'number', v: 1 },
      { k: 'z1', l: 'End zoom', t: 'number', v: 1.25 },
      { k: 'dur', l: 'Clip length (s)', t: 'number', v: 6 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30 },
      { k: 'w', l: 'Source width', t: 'number', v: 1920 },
      { k: 'h', l: 'Source height', t: 'number', v: 1080 },
      { k: 'cx', l: 'Focus x (% of width)', t: 'number', v: 50 },
      { k: 'cy', l: 'Focus y (% of height)', t: 'number', v: 45 },
      { k: 'direction', l: 'Direction', t: 'select', opts: ['Zoom in', 'Zoom out'], v: 'Zoom in' }
    ],
    run: (v) => {
      const z0 = clamp(num(v.z0, 1), 1, 4);
      const z1 = clamp(num(v.z1, 1.25), 1, 4);
      const dur = clamp(num(v.dur, 6), 0.1, 3600);
      const fps = clamp(num(v.fps, 30), 1, 120);
      const w = clamp(even(num(v.w, 1920)), 64, 7680);
      const h = clamp(even(num(v.h, 1080)), 64, 4320);
      const cx = clamp(num(v.cx, 50), 0, 100);
      const cy = clamp(num(v.cy, 45), 0, 100);
      const dir = txt(v.direction, 'Zoom in');
      const frames = Math.max(2, Math.round(dur * fps));
      const a = dir.indexOf('out') === 0 ? Math.max(z0, z1) : Math.min(z0, z1);
      const b = dir.indexOf('out') === 0 ? Math.min(z0, z1) : Math.max(z0, z1);
      const inc = (b - a) / (frames - 1);
      const cropW0 = w / a;
      const cropH0 = h / a;
      const cropW1 = w / b;
      const cropH1 = h / b;
      const x0 = clamp(cx / 100 * w - cropW0 / 2, 0, w - cropW0);
      const x1 = clamp(cx / 100 * w - cropW1 / 2, 0, w - cropW1);
      const y0 = clamp(cy / 100 * h - cropH0 / 2, 0, h - cropH0);
      const y1 = clamp(cy / 100 * h - cropH1 / 2, 0, h - cropH1);
      const outW = w;
      const outH = h;
      const pxPerFrameX = (x1 - x0) / (frames - 1);
      const filter = 'zoompan=z=\'min(max(zoom+' + nf(inc, 6) + ',' + nf(a, 3) + '),' + nf(b, 3) + ')\':x=\'' + nf(x0, 1) + '+' + nf(pxPerFrameX, 4) + '*on\':y=\'' + nf(y0, 1) + '\':d=1:s=' + nf(outW, 0) + 'x' + nf(outH, 0) + ':fps=' + nf(fps, 0);
      return [
        'Ken Burns: ' + nf(a, 3) + 'x -> ' + nf(b, 3) + 'x over ' + nf(dur, 2) + ' s at ' + nf(fps, 0) + ' fps',
        '',
        'Frames        : ' + nf(frames, 0),
        'Zoom per frame: ' + nf(inc, 6) + 'x (' + nf(inc * 100, 3) + '% per frame)',
        'Total change  : ' + nf((b - a) * 100, 1) + '% of scale, ' + nf(1200 * Math.log2(b / a), 0) + ' cents of apparent size',
        'Crop start    : ' + nf(cropW0, 0) + 'x' + nf(cropH0, 0) + ' at ' + nf(x0, 0) + ',' + nf(y0, 0),
        'Crop end      : ' + nf(cropW1, 0) + 'x' + nf(cropH1, 0) + ' at ' + nf(x1, 0) + ',' + nf(y1, 0),
        'Pan travel    : ' + nf(x1 - x0, 1) + ' px horizontally, ' + nf(y1 - y0, 1) + ' px vertically',
        'Pan speed     : ' + nf(Math.abs(pxPerFrameX) * fps, 2) + ' px/s - above 60 px/s the move reads as a whip, not a drift',
        'Effective res : source ' + nf(w, 0) + 'x' + nf(h, 0) + ' cropped to ' + nf(cropW1, 0) + 'x' + nf(cropH1, 0) + ' at full zoom, then scaled back up',
        '',
        'Filter:',
        '  ' + filter,
        '',
        cmd(['ffmpeg -hide_banner -y -i in.jpg', '-vf "' + filter + ',format=yuv420p" -t ' + nf(dur, 3) + ' -r ' + nf(fps, 0) + ' -c:v libx264 -crf 18 kenburns.mp4']),
        '',
        'Zoompan works on a single still or a stream; for a still, use -loop 1 -i image.jpg and let -t set the length.',
        'Keep the end zoom at or below 1.35x: beyond that the upscale becomes visible and the move feels like a mistake.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-video-subtitle-merge',
    group: GV,
    cat: 'video',
    name: 'Subtitle Merger & Deduper',
    desc: 'Combine two SRT files, offset the second, drop exact duplicates and overlaps, and export one clean track.',
    fields: [
      { k: 'a', l: 'Subtitle A', t: 'textarea', v: '1\n00:00:03,000 --> 00:00:06,000\nHello and welcome\n\n2\n00:00:07,000 --> 00:00:09,500\nToday we look at compression', rows: 8 },
      { k: 'b', l: 'Subtitle B', t: 'textarea', v: '1\n00:00:01,000 --> 00:00:04,000\nHello and welcome\n\n2\n00:00:04,500 --> 00:00:07,000\nSecond file line', rows: 8 },
      { k: 'offsetB', l: 'Shift B by (ms)', t: 'number', v: 0 },
      { k: 'dedupe', l: 'Drop duplicate text', t: 'select', opts: ['Yes', 'No'], v: 'Yes' },
      { k: 'overlap', l: 'Resolve overlaps', t: 'select', opts: ['Yes', 'No'], v: 'Yes' }
    ],
    run: (v) => {
      const ca = parseSrt(v.a);
      const cbRaw = parseSrt(v.b);
      const off = clamp(num(v.offsetB, 0), -600000, 600000) / 1000;
      const dedupe = txt(v.dedupe, 'Yes') === 'Yes';
      const fixOverlap = txt(v.overlap, 'Yes') === 'Yes';
      const cb = cbRaw.map((c) => ({ s: Math.max(0, c.s + off), e: Math.max(0.1, c.e + off), t: c.t }));
      if (!ca.length && !cb.length) {
        return ['Neither input parsed as SRT.', '', 'Each cue needs a numeric index, a "00:00:00,000 --> 00:00:00,000" line and at least one text line, separated by a blank line.'].join('\n');
      }
      const all = ca.concat(cb).sort((x, y) => x.s - y.s || x.e - y.e);
      let dupes = 0;
      let out = [];
      all.forEach((c) => {
        const key = c.t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const prev = out[out.length - 1];
        if (dedupe && prev && prev.t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === key && Math.abs(prev.s - c.s) < 2.5) {
          dupes += 1;
          prev.e = Math.max(prev.e, c.e);
          return;
        }
        out.push({ s: c.s, e: c.e, t: c.t });
      });
      let fixed = 0;
      if (fixOverlap) {
        for (let i = 1; i < out.length; i += 1) {
          if (out[i].s < out[i - 1].e) {
            const gap = 0.04;
            if (out[i].s - out[i - 1].s > 1.0) {
              out[i - 1].e = Math.max(out[i - 1].s + 0.5, out[i].s - gap);
            } else {
              out[i].s = out[i - 1].e + gap;
            }
            fixed += 1;
          }
        }
      }
      const merged = buildSrt(out);
      const totalChars = out.reduce((a, c) => a + c.t.length, 0);
      const span = out.length ? out[out.length - 1].e - out[0].s : 0;
      return [
        'Merge: A ' + nf(ca.length, 0) + ' cue(s) + B ' + nf(cbRaw.length, 0) + ' cue(s)',
        '',
        'B shift       : ' + (off >= 0 ? '+' : '') + nf(off * 1000, 0) + ' ms',
        'Duplicates cut: ' + nf(dupes, 0),
        'Overlaps fixed: ' + nf(fixed, 0),
        'Merged cues   : ' + nf(out.length, 0),
        'Span          : ' + hms(out.length ? out[0].s : 0) + ' to ' + hms(span + (out.length ? out[0].s : 0)) + ' (' + nf(span, 1) + ' s)',
        'Density       : ' + nf(out.length / Math.max(1, span / 60), 1) + ' cues per minute, ' + nf(totalChars / Math.max(1, span), 1) + ' chars/s overall',
        '',
        'Merged SRT:',
        '------------------------------',
        merged,
        '------------------------------',
        '',
        'Merging two subtitle files is how you combine a translation with sound-effect captions: put dialogue in A, effects in B, then resolve overlaps so a caption change is always visible for at least one frame.'
      ].join('\n');
    }
  });
})();
