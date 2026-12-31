(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ACtx = window.AudioContext || window.webkitAudioContext;

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  async function decodeFile(file) {
    const ctx = new ACtx();
    try {
      const ab = await file.arrayBuffer();
      const buf = await ctx.decodeAudioData(ab);
      return buf;
    } finally {
      try { ctx.close(); } catch { /* ignore */ }
    }
  }

  // ---- WAV encoder (16-bit PCM) ----
  function encodeWav(chans, sampleRate) {
    const numCh = chans.length;
    const len = chans[0].length;
    const bytesPerSample = 2;
    const blockAlign = numCh * bytesPerSample;
    const dataSize = len * blockAlign;
    const ab = new ArrayBuffer(44 + dataSize);
    const dv = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); dv.setUint32(4, 36 + dataSize, true); w(8, "WAVE");
    w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
    dv.setUint16(22, numCh, true); dv.setUint32(24, sampleRate, true);
    dv.setUint32(28, sampleRate * blockAlign, true); dv.setUint16(32, blockAlign, true);
    dv.setUint16(34, 16, true);
    w(36, "data"); dv.setUint32(40, dataSize, true);
    let off = 44;
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < numCh; c++) {
        let s = chans[c][i];
        s = Math.max(-1, Math.min(1, s));
        dv.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        off += 2;
      }
    }
    return new Blob([ab], { type: "audio/wav" });
  }

  function channelsOf(buffer) {
    const out = [];
    for (let c = 0; c < buffer.numberOfChannels; c++) out.push(buffer.getChannelData(c));
    return out;
  }

  function wavFromBuffer(buffer, chans) {
    return encodeWav(chans || channelsOf(buffer), buffer.sampleRate);
  }

  function sliceChans(chans, start, end) {
    return chans.map((ch) => ch.slice(start, end));
  }

  // ----------------------------------------------------------------
  const TOOLS = [];
  const add = (id, name, desc, html, init) => TOOLS.push({ id, name, desc, html, init });

  // 1. Trim
  add("trim", "Audio Trimmer", "Start/end time (seconds) daal ke audio cut karo — WAV download.", `
    <input type="file" id="trFile" accept="audio/*" class="file-input" />
    <div class="row">
      <label>Start (s) <input type="number" id="trStart" value="0" min="0" step="0.1" class="num" /></label>
      <label>End (s) <input type="number" id="trEnd" value="5" min="0" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="trBtn">Trim → WAV</button>
    </div>
    <div class="muted" id="trInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let buf = null;
    q("#trFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { buf = await decodeFile(f); q("#trInfo").textContent = `Length: ${buf.duration.toFixed(2)}s · ${buf.sampleRate} Hz · ${buf.numberOfChannels} ch`; }
      catch { toast("Could not decode this audio"); }
    });
    q("#trBtn").addEventListener("click", () => {
      if (!buf) return toast("Choose an audio file first");
      const sr = buf.sampleRate;
      const s = Math.max(0, Math.min(buf.length, Math.floor((Number(q("#trStart").value) || 0) * sr)));
      const e = Math.max(s + 1, Math.min(buf.length, Math.floor((Number(q("#trEnd").value) || buf.duration) * sr)));
      downloadBlob(wavFromBuffer(buf, sliceChans(channelsOf(buf), s, e)), "trimmed.wav");
    });
  });

  // 2. Any audio → WAV
  add("towav", "Audio → WAV", "MP3/M4A/OGG ko browser me decode karke WAV banao.", `
    <input type="file" id="cwFile" accept="audio/*" class="file-input" />
    <button class="btn btn-primary" id="cwBtn">Convert → WAV</button>
    <div class="muted" id="cwInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#cwBtn").addEventListener("click", async () => {
      const f = q("#cwFile").files[0]; if (!f) return toast("Choose an audio file first");
      try {
        const buf = await decodeFile(f);
        downloadBlob(wavFromBuffer(buf), f.name.replace(/\.[^.]+$/, "") + ".wav");
        q("#cwInfo").textContent = `Done ✓ ${buf.duration.toFixed(1)}s`;
      } catch { toast("Convert failed on this file"); }
    });
  });

  // 3. Volume / Gain
  add("gain", "Volume Booster", "Audio ka volume % me badhao ya ghatao (100% = unchanged).", `
    <input type="file" id="gnFile" accept="audio/*" class="file-input" />
    <div class="row">
      <label>Gain <input type="range" id="gnAmt" min="10" max="400" value="150" /></label>
      <span class="muted" id="gnVal">150%</span>
      <button class="btn btn-primary" id="gnBtn">Apply → WAV</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let buf = null;
    q("#gnAmt").addEventListener("input", () => { q("#gnVal").textContent = q("#gnAmt").value + "%"; });
    q("#gnFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { buf = await decodeFile(f); } catch { toast("Could not decode this audio"); }
    });
    q("#gnBtn").addEventListener("click", () => {
      if (!buf) return toast("Choose an audio file first");
      const g = (Number(q("#gnAmt").value) || 100) / 100;
      const chans = channelsOf(buf).map((ch) => {
        const o = new Float32Array(ch.length);
        for (let i = 0; i < ch.length; i++) o[i] = ch[i] * g;
        return o;
      });
      downloadBlob(wavFromBuffer(buf, chans), "volume.wav");
    });
  });

  // 4. Speed changer
  add("speed", "Speed Changer", "Audio ko tez ya dheema karo (0.5x – 2x), pitch bhi badalta hai.", `
    <input type="file" id="spFile" accept="audio/*" class="file-input" />
    <div class="row">
      <label>Speed <input type="range" id="spAmt" min="0.5" max="2" step="0.05" value="1.25" /></label>
      <span class="muted" id="spVal">1.25x</span>
      <button class="btn btn-primary" id="spBtn">Apply → WAV</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let buf = null;
    q("#spAmt").addEventListener("input", () => { q("#spVal").textContent = q("#spAmt").value + "x"; });
    q("#spFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { buf = await decodeFile(f); } catch { toast("Could not decode this audio"); }
    });
    q("#spBtn").addEventListener("click", () => {
      if (!buf) return toast("Choose an audio file first");
      const rate = Number(q("#spAmt").value) || 1;
      const chans = channelsOf(buf).map((ch) => {
        const newLen = Math.max(1, Math.floor(ch.length / rate));
        const o = new Float32Array(newLen);
        for (let i = 0; i < newLen; i++) {
          const pos = i * rate;
          const i0 = Math.floor(pos), i1 = Math.min(ch.length - 1, i0 + 1);
          const frac = pos - i0;
          o[i] = ch[i0] * (1 - frac) + ch[i1] * frac;
        }
        return o;
      });
      downloadBlob(wavFromBuffer(buf, chans), "speed.wav");
    });
  });

  // 5. Reverse
  add("reverse", "Reverse Audio", "Audio ko ulta chalao aur WAV download karo.", `
    <input type="file" id="rvFile" accept="audio/*" class="file-input" />
    <button class="btn btn-primary" id="rvBtn">Reverse → WAV</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#rvBtn").addEventListener("click", async () => {
      const f = q("#rvFile").files[0]; if (!f) return toast("Choose an audio file first");
      try {
        const buf = await decodeFile(f);
        const chans = channelsOf(buf).map((ch) => {
          const o = new Float32Array(ch.length);
          for (let i = 0; i < ch.length; i++) o[i] = ch[ch.length - 1 - i];
          return o;
        });
        downloadBlob(wavFromBuffer(buf, chans), "reversed.wav");
      } catch { toast("Reverse failed"); }
    });
  });

  // 6. Fade in/out
  add("fade", "Fade In / Out", "Audio ke shuru aur aakhir me fade lagao (seconds me).", `
    <input type="file" id="fdFile" accept="audio/*" class="file-input" />
    <div class="row">
      <label>Fade in (s) <input type="number" id="fdIn" value="1" min="0" step="0.1" class="num" /></label>
      <label>Fade out (s) <input type="number" id="fdOut" value="1" min="0" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="fdBtn">Apply → WAV</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#fdBtn").addEventListener("click", async () => {
      const f = q("#fdFile").files[0]; if (!f) return toast("Choose an audio file first");
      try {
        const buf = await decodeFile(f);
        const sr = buf.sampleRate;
        const inN = Math.floor((Number(q("#fdIn").value) || 0) * sr);
        const outN = Math.floor((Number(q("#fdOut").value) || 0) * sr);
        const chans = channelsOf(buf).map((ch) => {
          const o = new Float32Array(ch);
          for (let i = 0; i < inN && i < o.length; i++) o[i] *= i / Math.max(1, inN);
          for (let i = 0; i < outN && i < o.length; i++) o[o.length - 1 - i] *= i / Math.max(1, outN);
          return o;
        });
        downloadBlob(wavFromBuffer(buf, chans), "faded.wav");
      } catch { toast("Fade failed"); }
    });
  });

  // 7. Merge audio
  add("merge", "Merge Audio", "Kai audio files ko ek ke baad ek jodo (WAV).", `
    <input type="file" id="mgFiles" accept="audio/*" multiple class="file-input" />
    <button class="btn btn-primary" id="mgBtn">Merge → WAV</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#mgBtn").addEventListener("click", async () => {
      const files = Array.from(q("#mgFiles").files || []);
      if (!files.length) return toast("Choose audio files first");
      try {
        const bufs = [];
        for (const f of files) bufs.push(await decodeFile(f));
        const sr = bufs[0].sampleRate;
        const maxCh = Math.max(...bufs.map((b) => b.numberOfChannels));
        const total = bufs.reduce((n, b) => n + b.length, 0);
        const chans = [];
        for (let c = 0; c < maxCh; c++) chans.push(new Float32Array(total));
        let off = 0;
        for (const b of bufs) {
          for (let c = 0; c < maxCh; c++) {
            const src = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
            chans[c].set(src, off);
          }
          off += b.length;
        }
        downloadBlob(encodeWav(chans, sr), "merged-audio.wav");
      } catch { toast("Merge failed"); }
    });
  });

  // 8. Tone generator
  add("tone", "Tone Generator", "Sine / square / saw / triangle tone banao aur WAV download karo.", `
    <div class="row">
      <label>Frequency <input type="number" id="tnFreq" value="440" min="20" max="20000" class="num" /></label>
      <label>Seconds <input type="number" id="tnDur" value="2" min="0.1" max="30" step="0.1" class="num" /></label>
      <select id="tnWave" class="sel"><option value="sine">Sine</option><option value="square">Square</option><option value="sawtooth">Saw</option><option value="triangle">Triangle</option></select>
      <label>Vol <input type="range" id="tnVol" min="1" max="100" value="40" /></label>
    </div>
    <div class="row"><button class="btn" id="tnPlay">▶ Play</button><button class="btn btn-primary" id="tnBtn">Download WAV</button></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    function render() {
      const sr = 44100;
      const f = Math.max(20, Math.min(20000, Number(q("#tnFreq").value) || 440));
      const d = Math.max(0.1, Math.min(30, Number(q("#tnDur").value) || 2));
      const wave = q("#tnWave").value;
      const vol = (Number(q("#tnVol").value) || 40) / 100;
      const n = Math.floor(sr * d);
      const ch = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const ph = (t * f) % 1;
        let v;
        if (wave === "sine") v = Math.sin(2 * Math.PI * t * f);
        else if (wave === "square") v = ph < 0.5 ? 1 : -1;
        else if (wave === "sawtooth") v = 2 * ph - 1;
        else v = 4 * Math.abs(ph - 0.5) - 1;
        const env = Math.min(1, i / 300, (n - i) / 300);
        ch[i] = v * vol * env;
      }
      return { ch, sr };
    }
    q("#tnBtn").addEventListener("click", () => {
      const { ch, sr } = render();
      downloadBlob(encodeWav([ch], sr), "tone.wav");
    });
    q("#tnPlay").addEventListener("click", async () => {
      const ctx = new ACtx();
      await ctx.resume();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = q("#tnWave").value;
      osc.frequency.value = Number(q("#tnFreq").value) || 440;
      g.gain.value = (Number(q("#tnVol").value) || 40) / 100 * 0.5;
      osc.connect(g).connect(ctx.destination);
      osc.start();
      setTimeout(() => { try { osc.stop(); ctx.close(); } catch { /* ignore */ } }, Math.max(0.1, Number(q("#tnDur").value) || 2) * 1000);
    });
  });

  // 9. Metronome (render WAV)
  add("metronome", "Metronome", "BPM aur beats daal ke click track WAV banao.", `
    <div class="row">
      <label>BPM <input type="number" id="mtBpm" value="120" min="30" max="300" class="num" /></label>
      <label>Beats <input type="number" id="mtBeats" value="16" min="1" max="200" class="num" /></label>
      <button class="btn btn-primary" id="mtBtn">Render → WAV</button>
    </div>
    <div class="muted" id="mtInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#mtBtn").addEventListener("click", () => {
      const bpm = Math.max(30, Math.min(300, Number(q("#mtBpm").value) || 120));
      const beats = Math.max(1, Math.min(200, Number(q("#mtBeats").value) || 16));
      const sr = 44100;
      const beatLen = Math.floor(sr * 60 / bpm);
      const ch = new Float32Array(beatLen * beats);
      for (let b = 0; b < beats; b++) {
        const start = b * beatLen;
        const freq = b % 4 === 0 ? 1600 : 1000;
        const clickLen = Math.min(beatLen, Math.floor(sr * 0.03));
        for (let i = 0; i < clickLen; i++) {
          ch[start + i] = Math.sin(2 * Math.PI * freq * i / sr) * Math.exp(-i / (sr * 0.006)) * 0.7;
        }
      }
      downloadBlob(encodeWav([ch], sr), `metronome-${bpm}bpm.wav`);
      q("#mtInfo").textContent = `Done ✓ ${beats} beats @ ${bpm} BPM`;
    });
  });

  // 10. BPM tapper
  add("bpmtap", "BPM Tapper", "Beat pe tap karo — BPM turant nikal aayega.", `
    <button class="btn btn-primary" id="btTap" style="width:100%;padding:28px;font-size:18px">TAP</button>
    <div class="row"><span class="muted">BPM: <b id="btVal">—</b></span><button class="btn" id="btReset">Reset</button></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    const taps = [];
    q("#btTap").addEventListener("click", () => {
      const now = performance.now();
      if (taps.length && now - taps[taps.length - 1] > 3000) taps.length = 0;
      taps.push(now);
      if (taps.length > 8) taps.shift();
      if (taps.length >= 2) {
        const gaps = [];
        for (let i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
        const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        q("#btVal").textContent = Math.round(60000 / avg) + "";
      }
    });
    q("#btReset").addEventListener("click", () => { taps.length = 0; q("#btVal").textContent = "—"; });
  });

  // 11. Waveform image
  add("waveform", "Waveform Image", "Audio ka waveform canvas pe banao aur PNG download karo.", `
    <input type="file" id="wfFile" accept="audio/*" class="file-input" />
    <button class="btn btn-primary" id="wfBtn">Generate &amp; Download PNG</button>
    <canvas id="wfCanvas" class="preview-canvas" style="width:100%;height:140px"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#wfBtn").addEventListener("click", async () => {
      const f = q("#wfFile").files[0]; if (!f) return toast("Choose an audio file first");
      try {
        const buf = await decodeFile(f);
        const cv = q("#wfCanvas");
        const w = 1000, h = 200;
        cv.width = w; cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.fillStyle = "#0b0b12"; ctx.fillRect(0, 0, w, h);
        const data = buf.getChannelData(0);
        const step = Math.ceil(data.length / w);
        ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < w; x++) {
          let min = 1, max = -1;
          for (let i = x * step; i < Math.min(data.length, (x + 1) * step); i++) {
            const v = data[i];
            if (v < min) min = v;
            if (v > max) max = v;
          }
          ctx.moveTo(x, (1 + min) * h / 2);
          ctx.lineTo(x, (1 + max) * h / 2);
        }
        ctx.stroke();
        const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
        downloadBlob(blob, "waveform.png");
      } catch { toast("Waveform failed"); }
    });
  });

  // 12. Noise generator
  add("noise", "Noise Generator", "White, pink ya brown noise banao aur WAV download karo.", `
    <div class="row">
      <select id="nzType" class="sel"><option value="white">White</option><option value="pink">Pink</option><option value="brown">Brown</option></select>
      <label>Seconds <input type="number" id="nzDur" value="5" min="0.5" max="60" step="0.5" class="num" /></label>
      <label>Vol <input type="range" id="nzVol" min="1" max="100" value="25" /></label>
      <button class="btn btn-primary" id="nzBtn">Generate → WAV</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#nzBtn").addEventListener("click", () => {
      const sr = 44100;
      const d = Math.max(0.5, Math.min(60, Number(q("#nzDur").value) || 5));
      const vol = (Number(q("#nzVol").value) || 25) / 100;
      const n = Math.floor(sr * d);
      const ch = new Float32Array(n);
      const type = q("#nzType").value;
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < n; i++) {
        const white = Math.random() * 2 - 1;
        let v;
        if (type === "white") v = white;
        else if (type === "pink") {
          b0 = 0.99765 * b0 + white * 0.0990460;
          b1 = 0.96300 * b1 + white * 0.2965164;
          b2 = 0.57000 * b2 + white * 1.0526913;
          v = (b0 + b1 + b2 + white * 0.1848) * 0.25;
        } else {
          last = (last + 0.02 * white) / 1.02;
          v = last * 3.5;
        }
        ch[i] = Math.max(-1, Math.min(1, v * vol));
      }
      downloadBlob(encodeWav([ch], sr), `noise-${type}.wav`);
    });
  });

  // ----------------------------------------------------------------
  const nav = $("toolNav");
  const root = $("toolRoot");

  function select(id) {
    const t = TOOLS.find((x) => x.id === id) || TOOLS[0];
    nav.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.id === t.id));
    root.innerHTML = `<div class="tool-head"><h2>${t.name}</h2><p>${t.desc}</p></div>` + t.html;
    try { t.init(root); } catch (err) { toast("Could not start tool: " + t.id); }
    try { history.replaceState(null, "", "#" + t.id); } catch { /* ignore */ }
  }

  TOOLS.forEach((t) => {
    const b = document.createElement("button");
    b.className = "nav-btn";
    b.dataset.id = t.id;
    b.textContent = t.name;
    b.addEventListener("click", () => select(t.id));
    nav.appendChild(b);
  });

  const initial = (location.hash || "").replace("#", "");
  select(initial && TOOLS.some((t) => t.id === initial) ? initial : TOOLS[0].id);
})();
