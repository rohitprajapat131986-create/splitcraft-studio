/* SplitCraft Studio — engine registry (all pure client-side) */
window.SC = window.SC || {};
(function () {
  'use strict';
  var E = {};
  function loadImg(file) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error('Could not read image')); };
      im.src = URL.createObjectURL(file);
    });
  }
  function canvasOf(img) {
    var c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    return c;
  }
  function toBlob(c, type, q) {
    return new Promise(function (res) { c.toBlob(function (b) { res(b); }, type || 'image/png', q); });
  }
  function pixel(srcImg, fn) {
    var c = canvasOf(srcImg), ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
    fn(p, c.width, c.height);
    ctx.putImageData(d, 0, 0);
    return toBlob(c);
  }

  // ---------- image ----------
  E.imageSplitter = async function (file, o) {
    var img = await loadImg(file), cols = Math.max(1, o.cols || 3), rows = Math.max(1, o.rows || 3);
    var tw = Math.floor(img.width / cols), th = Math.floor(img.height / rows);
    var zip = new window.JSZip();
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
      cv.getContext('2d').drawImage(img, c * tw, r * th, tw, th, 0, 0, tw, th);
      zip.file('tile-' + (r * cols + c + 1) + '.png', await toBlob(cv));
    }
    return { blob: await zip.generateAsync({ type: 'blob' }), name: 'tiles.zip' };
  };
  E.compressImage = async function (file, o) {
    var img = await loadImg(file), c = canvasOf(img);
    return { blob: await toBlob(c, 'image/jpeg', Math.max(0.05, Math.min(1, (o.quality || 70) / 100))), name: 'compressed.jpg' };
  };
  E.resizeImage = async function (file, o) {
    var img = await loadImg(file), w = Math.max(1, Math.round(o.width || img.width)), h = Math.max(1, Math.round(o.height || (img.height / img.width * w)));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return { blob: await toBlob(c), name: 'resized.png' };
  };
  E.rotateImage = async function (file, o) {
    var img = await loadImg(file), deg = ((o.deg || 90) % 360 + 360) % 360;
    var c = document.createElement('canvas'), ctx;
    if (deg === 180) { c.width = img.width; c.height = img.height; ctx = c.getContext('2d'); ctx.translate(c.width, c.height); ctx.rotate(Math.PI); ctx.drawImage(img, 0, 0); }
    else { c.width = img.height; c.height = img.width; ctx = c.getContext('2d'); if (deg === 90) { ctx.translate(c.width, 0); ctx.rotate(Math.PI / 2); } else { ctx.translate(0, c.height); ctx.rotate(-Math.PI / 2); } ctx.drawImage(img, 0, 0); }
    return { blob: await toBlob(c), name: 'rotated.png' };
  };
  E.imageFilter = async function (file, o) {
    var img = await loadImg(file), mode = o.mode || 'gray';
    var blob = await pixel(img, function (p) {
      for (var i = 0; i < p.length; i += 4) {
        var r = p[i], g = p[i + 1], b = p[i + 2];
        if (mode === 'gray') { var v = 0.299 * r + 0.587 * g + 0.114 * b; p[i] = p[i + 1] = p[i + 2] = v; }
        else if (mode === 'sepia') { p[i] = Math.min(255, r * .393 + g * .769 + b * .189); p[i + 1] = Math.min(255, r * .349 + g * .686 + b * .168); p[i + 2] = Math.min(255, r * .272 + g * .534 + b * .131); }
        else if (mode === 'invert') { p[i] = 255 - r; p[i + 1] = 255 - g; p[i + 2] = 255 - b; }
        else if (mode === 'threshold') { var t = 0.299 * r + 0.587 * g + 0.114 * b > 128 ? 255 : 0; p[i] = p[i + 1] = p[i + 2] = t; }
        else if (mode === 'posterize') { p[i] = Math.round(r / 64) * 64; p[i + 1] = Math.round(g / 64) * 64; p[i + 2] = Math.round(b / 64) * 64; }
      }
    });
    return { blob: blob, name: mode + '.png' };
  };
  E.blurImage = async function (file, o) {
    var img = await loadImg(file), r = Math.max(1, Math.round(o.r || 4));
    var c = canvasOf(img), ctx = c.getContext('2d'), s = ctx.getImageData(0, 0, c.width, c.height), src = s.data, out = ctx.createImageData(c.width, c.height), o2 = out.data, step = Math.max(1, Math.floor(r / 3));
    for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) {
      var R = 0, G = 0, B = 0, n = 0;
      for (var dy = -r; dy <= r; dy += step) for (var dx = -r; dx <= r; dx += step) {
        var X = Math.min(c.width - 1, Math.max(0, x + dx)), Y = Math.min(c.height - 1, Math.max(0, y + dy)), j = (Y * c.width + X) * 4;
        R += src[j]; G += src[j + 1]; B += src[j + 2]; n++;
      }
      var i = (y * c.width + x) * 4; o2[i] = R / n; o2[i + 1] = G / n; o2[i + 2] = B / n; o2[i + 3] = src[i + 3];
    }
    ctx.putImageData(out, 0, 0);
    return { blob: await toBlob(c), name: 'blur.png' };
  };
  E.edgeDetect = async function (file) {
    var img = await loadImg(file), c = canvasOf(img), ctx = c.getContext('2d'), s = ctx.getImageData(0, 0, c.width, c.height), src = s.data, out = ctx.createImageData(c.width, c.height), o2 = out.data;
    var at = function (x, y) { var X = Math.min(c.width - 1, Math.max(0, x)), Y = Math.min(c.height - 1, Math.max(0, y)), j = (Y * c.width + X) * 4; return 0.299 * src[j] + 0.587 * src[j + 1] + 0.114 * src[j + 2]; };
    for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) {
      var gx = at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1) - at(x + 1, y - 1) - 2 * at(x + 1, y) - at(x + 1, y + 1);
      var gy = at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1) - at(x - 1, y + 1) - 2 * at(x, y + 1) - at(x + 1, y + 1);
      var m = Math.min(255, Math.hypot(gx, gy)), i = (y * c.width + x) * 4;
      o2[i] = o2[i + 1] = o2[i + 2] = m; o2[i + 3] = src[i + 3];
    }
    ctx.putImageData(out, 0, 0);
    return { blob: await toBlob(c), name: 'edges.png' };
  };
  E.watermarkImage = async function (file, o) {
    var img = await loadImg(file), c = canvasOf(img), ctx = c.getContext('2d');
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff'; ctx.font = 'bold ' + (o.size || 28) + 'px Inter, sans-serif';
    ctx.translate(c.width / 2, c.height / 2); ctx.rotate(-Math.PI / 6); ctx.textAlign = 'center';
    for (var y = -c.height; y < c.height; y += 120) for (var x = -c.width; x < c.width; x += 320) ctx.fillText(String(o.text || 'SplitCraft'), x, y);
    ctx.restore();
    return { blob: await toBlob(c), name: 'watermarked.png' };
  };
  E.addBorder = async function (file, o) {
    var img = await loadImg(file), c = canvasOf(img), ctx = c.getContext('2d');
    ctx.strokeStyle = o.color || '#ffffff'; ctx.lineWidth = Math.max(0, (o.border || 20)) * 2; ctx.strokeRect(0, 0, c.width, c.height);
    return { blob: await toBlob(c), name: 'bordered.png' };
  };
  E.roundCorners = async function (file, o) {
    var img = await loadImg(file), r = Math.max(0, Math.round(o.radius || 40));
    var c = canvasOf(img), base = document.createElement('canvas'); base.width = c.width; base.height = c.height; base.getContext('2d').drawImage(c, 0, 0);
    var ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(c.width - r, 0); ctx.quadraticCurveTo(c.width, 0, c.width, r); ctx.lineTo(c.width, c.height - r); ctx.quadraticCurveTo(c.width, c.height, c.width - r, c.height); ctx.lineTo(r, c.height); ctx.quadraticCurveTo(0, c.height, 0, c.height - r); ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.closePath(); ctx.clip();
    ctx.drawImage(base, 0, 0);
    return { blob: await toBlob(c), name: 'rounded.png' };
  };
  E.brightnessContrast = async function (file, o) {
    var img = await loadImg(file), br = o.brightness || 0, ct = o.contrast || 0, f = (259 * (ct + 255)) / (255 * (259 - ct));
    var blob = await pixel(img, function (p) { for (var i = 0; i < p.length; i += 4) for (var k = 0; k < 3; k++) p[i + k] = Math.max(0, Math.min(255, f * (p[i + k] - 128) + 128 + br)); });
    return { blob: blob, name: 'adjusted.png' };
  };

  // ---------- pdf ----------
  E.pdfMerge = async function (files) {
    var doc = await window.PDFLib.PDFDocument.create();
    for (var i = 0; i < files.length; i++) {
      var src = await window.PDFLib.PDFDocument.load(await files[i].arrayBuffer());
      var pages = await doc.copyPages(src, src.getPageIndices());
      pages.forEach(function (p) { doc.addPage(p); });
    }
    var bytes = await doc.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), name: 'merged.pdf' };
  };
  E.pdfSplit = async function (file, o) {
    var src = await window.PDFLib.PDFDocument.load(await file.arrayBuffer());
    var total = src.getPageCount();
    var from = Math.max(1, Math.min(total, o.from || 1)), to = Math.max(from, Math.min(total, o.to || total));
    var out = await window.PDFLib.PDFDocument.create();
    var idx = []; for (var i = from - 1; i <= to - 1; i++) idx.push(i);
    var pages = await out.copyPages(src, idx);
    pages.forEach(function (p) { out.addPage(p); });
    var bytes = await out.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), name: 'pages-' + from + '-' + to + '.pdf' };
  };

  // ---------- audio ----------
  E.audioTrim = async function (file, o) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var ac = new Ctx();
    var buf = await ac.decodeAudioData(await file.arrayBuffer());
    var sr = buf.sampleRate, start = Math.max(0, o.start || 0), end = Math.min(buf.duration, o.end || buf.duration);
    var s0 = Math.floor(start * sr), len = Math.max(1, Math.floor((end - start) * sr));
    var ch = buf.numberOfChannels, out = new ArrayBuffer(44 + len * ch * 2), dv = new DataView(out);
    function str(off, s) { for (var i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, len * ch * 2, true);
    var off = 44, chans = [];
    for (var c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) for (var c2 = 0; c2 < ch; c2++) { var v = Math.max(-1, Math.min(1, chans[c2][s0 + i] || 0)); dv.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true); off += 2; }
    return { blob: new Blob([out], { type: 'audio/wav' }), name: 'trimmed.wav' };
  };

  // ---------- text / dev ----------
  E.wordCount = async function (text) {
    var t = String(text || '');
    var words = (t.trim().match(/\S+/g) || []).length;
    var sentences = (t.match(/[.!?]+/g) || []).length;
    return 'Words: ' + words + '\nCharacters: ' + t.length + '\nSentences: ' + sentences + '\nReading time: ' + Math.max(0, Math.round(words / 200 * 10) / 10) + ' min';
  };
  E.caseConvert = async function (text, o) {
    var t = String(text || ''), m = o.mode || 'upper';
    if (m === 'upper') return t.toUpperCase();
    if (m === 'lower') return t.toLowerCase();
    if (m === 'title') return t.replace(/\w\S*/g, function (w) { return w[0].toUpperCase() + w.slice(1).toLowerCase(); });
    if (m === 'sentence') return t.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); });
    if (m === 'camel') return t.toLowerCase().replace(/[^a-z0-9]+(.)/g, function (_, c) { return c.toUpperCase(); });
    return t;
  };
  E.base64Codec = async function (text, o) {
    if (o.mode === 'decode') return decodeURIComponent(escape(atob(String(text).trim())));
    return btoa(unescape(encodeURIComponent(String(text || ''))));
  };
  E.urlCodec = async function (text, o) {
    return o.mode === 'decode' ? decodeURIComponent(String(text || '')) : encodeURIComponent(String(text || ''));
  };
  E.slugify = async function (text) {
    return String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };
  E.loremIpsum = async function (n) {
    var w = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua'.split(' ');
    var count = Math.max(1, Math.min(500, n || 50)), out = [];
    for (var i = 0; i < count; i++) out.push(w[i % w.length]);
    return out.join(' ') + '.';
  };
  E.jsonFormat = async function (text, o) {
    try { var d = JSON.parse(String(text || '')); return o.minify ? JSON.stringify(d) : JSON.stringify(d, null, 2); }
    catch (e) { return 'Invalid JSON: ' + e.message; }
  };
  E.uuidGen = async function (n) {
    var k = Math.max(1, Math.min(100, n || 5)), out = [];
    for (var i = 0; i < k; i++) out.push('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8); return v.toString(16); }));
    return out.join('\n');
  };
  E.hashText = async function (text, o) {
    var data = new TextEncoder().encode(String(text || '')), algo = o.algo || 'SHA-256';
    var buf = await crypto.subtle.digest(algo, data);
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  };
  E.passwordGen = async function (o) {
    var len = Math.max(6, Math.min(64, o.length || 16));
    var chars = '';
    if (o.lower !== false) chars += 'abcdefghijkmnpqrstuvwxyz';
    if (o.upper !== false) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (o.digits !== false) chars += '23456789';
    if (o.symbols) chars += '!@#$%^&*()-_=+';
    if (!chars) chars = 'abcdefghijkmnpqrstuvwxyz';
    var out = '', arr = new Uint32Array(len); crypto.getRandomValues(arr);
    for (var i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  };
  E.regexTest = async function (text, o) {
    try {
      var re = new RegExp(o.pattern || '', o.flags || 'g'), s = String(text || ''), m, out = [];
      while ((m = re.exec(s)) !== null && out.length < 200) { out.push(m.index + ': ' + m[0]); if (!re.global) break; if (m[0] === '') re.lastIndex++; }
      return out.length ? out.join('\n') : 'No matches';
    } catch (e) { return 'Invalid regex: ' + e.message; }
  };
  E.jwtDecode = async function (token) {
    try {
      var p = String(token || '').split('.');
      if (p.length < 2) return 'Not a JWT';
      var dec = function (x) { return JSON.parse(decodeURIComponent(escape(atob(x.replace(/-/g, '+').replace(/_/g, '/'))))); };
      return 'Header:\n' + JSON.stringify(dec(p[0]), null, 2) + '\n\nPayload:\n' + JSON.stringify(dec(p[1]), null, 2);
    } catch (e) { return 'Could not decode: ' + e.message; }
  };

  // ---------- math / finance / health / date ----------
  E.percentCalc = async function (o) {
    var a = +o.a || 0, b = +o.b || 0, m = o.mode || 'of';
    if (m === 'of') return a + '% of ' + b + ' = ' + (a * b / 100);
    if (m === 'change') return 'Change: ' + ((b - a) / (a || 1) * 100).toFixed(2) + '%';
    return a + ' is ' + (a / (b || 1) * 100).toFixed(2) + '% of ' + b;
  };
  E.convertUnit = async function (o) {
    var v = +o.value || 0, from = o.from, to = o.to;
    var table = { km: 1000, m: 1, cm: 0.01, mi: 1609.344, ft: 0.3048, in: 0.0254, kg: 1, g: 0.001, lb: 0.45359237, oz: 0.0283495, MB: 1, KB: 0.001, GB: 1000 };
    if (from === 'C' && to === 'F') return (v * 9 / 5 + 32).toFixed(2) + ' °F';
    if (from === 'F' && to === 'C') return ((v - 32) * 5 / 9).toFixed(2) + ' °C';
    if (table[from] && table[to]) return (v * table[from] / table[to]).toFixed(4) + ' ' + to;
    return 'Unsupported pair';
  };
  E.baseConvert = async function (o) {
    var n = parseInt(String(o.value || '0').trim(), parseInt(o.from || 10, 10));
    if (!Number.isFinite(n)) return 'Invalid number for that base';
    return 'DEC ' + n + '\nBIN ' + n.toString(2) + '\nOCT ' + n.toString(8) + '\nHEX ' + n.toString(16).toUpperCase();
  };
  E.statsCalc = async function (text) {
    var a = String(text || '').split(/[,\s]+/).map(parseFloat).filter(Number.isFinite);
    if (!a.length) return 'Enter numbers separated by commas';
    var s = a.slice().sort(function (x, y) { return x - y; }), sum = a.reduce(function (x, y) { return x + y; }, 0);
    var mid = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    var freq = {}, best = s[0], bc = 0;
    a.forEach(function (x) { freq[x] = (freq[x] || 0) + 1; if (freq[x] > bc) { bc = freq[x]; best = x; } });
    return 'Count: ' + a.length + '\nMean: ' + (sum / a.length).toFixed(4) + '\nMedian: ' + mid + '\nMode: ' + best + '\nMin: ' + s[0] + '\nMax: ' + s[s.length - 1];
  };
  E.gstCalc = async function (o) {
    var a = +o.amount || 0, r = +o.rate || 18;
    if (o.mode === 'remove') { var base = a / (1 + r / 100); return 'Base: ' + base.toFixed(2) + '\nGST: ' + (a - base).toFixed(2); }
    var gst = a * r / 100;
    return 'GST: ' + gst.toFixed(2) + '\nCGST: ' + (gst / 2).toFixed(2) + '\nSGST: ' + (gst / 2).toFixed(2) + '\nTotal: ' + (a + gst).toFixed(2);
  };
  E.emiCalc = async function (o) {
    var p = +o.principal || 0, r = (+o.rate || 0) / 12 / 100, n = (+o.years || 0) * 12;
    if (n <= 0) return 'Enter loan tenure';
    var emi = r > 0 ? p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : p / n;
    return 'EMI: ' + emi.toFixed(2) + '\nTotal payment: ' + (emi * n).toFixed(2) + '\nTotal interest: ' + (emi * n - p).toFixed(2);
  };
  E.sipCalc = async function (o) {
    var m = +o.monthly || 0, r = (+o.rate || 0) / 12 / 100, n = (+o.years || 0) * 12;
    var fv = r > 0 ? m * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : m * n;
    return 'Invested: ' + (m * n).toFixed(2) + '\nMaturity: ' + fv.toFixed(2) + '\nGain: ' + (fv - m * n).toFixed(2);
  };
  E.discountCalc = async function (o) {
    var p = +o.price || 0, d = +o.discount || 0, save = p * d / 100;
    return 'You save: ' + save.toFixed(2) + '\nFinal price: ' + (p - save).toFixed(2);
  };
  E.bmiCalc = async function (o) {
    var w = +o.weight || 0, h = (+o.height || 0) / 100;
    if (h <= 0) return 'Enter height in cm';
    var bmi = w / (h * h);
    var cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
    return 'BMI: ' + bmi.toFixed(1) + '\nCategory: ' + cat;
  };
  E.bmrCalc = async function (o) {
    var w = +o.weight || 0, h = +o.height || 0, a = +o.age || 0, s = o.sex === 'f' ? -161 : 5;
    var bmr = 10 * w + 6.25 * h - 5 * a + s;
    return 'BMR: ' + bmr.toFixed(0) + ' kcal/day\nSedentary: ' + (bmr * 1.2).toFixed(0) + '\nActive: ' + (bmr * 1.55).toFixed(0);
  };
  E.waterIntake = async function (o) {
    var L = (+o.weight || 0) * 0.033 + ((+o.activity || 0) / 30) * 0.35;
    return 'Daily water: ' + L.toFixed(2) + ' L\nGlasses (250 mL): ' + (L * 4).toFixed(1);
  };
  E.daysBetween = async function (o) {
    var a = new Date(o.from), b = new Date(o.to);
    if (isNaN(a) || isNaN(b)) return 'Enter valid dates (YYYY-MM-DD)';
    var d = Math.round((b - a) / 86400000);
    return 'Days: ' + d + '\nWeeks: ' + (d / 7).toFixed(2);
  };
  E.ageCalc = async function (o) {
    var a = new Date(o.dob), b = new Date(o.on || new Date().toISOString().slice(0, 10));
    if (isNaN(a) || isNaN(b) || b < a) return 'Enter valid dates';
    var y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return y + ' years, ' + m + ' months, ' + d + ' days';
  };

  window.SC.ENGINES = E;
})();
