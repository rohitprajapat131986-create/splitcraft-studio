(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const G = 9.80665;

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  const n = (el, def) => {
    const v = Number(el && el.value);
    return Number.isFinite(v) ? v : def;
  };
  const f2 = (v, d = 3) => (Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 1e-3) ? v.toExponential(d) : v.toFixed(d).replace(/\.?0+$/, ""));

  const TOOLS = [];
  const add = (id, name, desc, html, init) => TOOLS.push({ id, name, desc, html, init });

  // ---------------- MECHANICS ----------------

  add("projectile", "Projectile Motion", "Range, max height, time of flight aur trajectory plot.", `
    <div class="row">
      <label>Speed (m/s) <input type="number" id="pjV" value="20" class="num" /></label>
      <label>Angle (°) <input type="number" id="pjA" value="45" class="num" /></label>
      <label>Height (m) <input type="number" id="pjH" value="0" class="num" /></label>
      <button class="btn btn-primary" id="pjBtn">Compute</button>
    </div>
    <pre class="code-box" id="pjOut">—</pre>
    <canvas id="pjCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#pjBtn").addEventListener("click", () => {
      const v = n(q("#pjV"), 20), a = n(q("#pjA"), 45) * Math.PI / 180, h0 = n(q("#pjH"), 0);
      const vx = v * Math.cos(a), vy = v * Math.sin(a);
      const tUp = vy / G;
      const hMax = h0 + (vy * vy) / (2 * G);
      const tFall = Math.sqrt(2 * hMax / G);
      const tTotal = tUp + tFall;
      const range = vx * tTotal;
      q("#pjOut").textContent =
        `vx = ${f2(vx)} m/s · vy = ${f2(vy)} m/s\nTime to apex: ${f2(tUp)} s\nApex height: ${f2(hMax)} m\n` +
        `Total flight time: ${f2(tTotal)} s\nHorizontal range: ${f2(range)} m\nImpact speed: ${f2(Math.hypot(vx, vy + G * tFall))} m/s`;
      const cv = q("#pjCanvas");
      cv.width = 640; cv.height = 320;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#0b0b12"; ctx.fillRect(0, 0, 640, 320);
      const maxX = Math.max(1, range), maxY = Math.max(1, hMax);
      ctx.strokeStyle = "#6366f1"; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = (i / 200) * tTotal;
        const x = vx * t, y = h0 + vy * t - 0.5 * G * t * t;
        const px = 20 + (x / maxX) * 600, py = 300 - (y / maxY) * 270;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = "#22d3ee"; ctx.beginPath(); ctx.moveTo(20, 300); ctx.lineTo(620, 300); ctx.stroke();
    });
  });

  add("freefall", "Free Fall & Drop", "Kitni der me girega, kitni speed se takrayega, height se.", `
    <div class="row">
      <label>Height (m) <input type="number" id="ffH" value="20" class="num" /></label>
      <button class="btn btn-primary" id="ffBtn">Compute</button>
    </div>
    <pre class="code-box" id="ffOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#ffBtn").addEventListener("click", () => {
      const h = Math.max(0, n(q("#ffH"), 20));
      const t = Math.sqrt((2 * h) / G);
      q("#ffOut").textContent = `Time to fall: ${f2(t)} s\nImpact velocity: ${f2(G * t)} m/s (${f2(G * t * 3.6)} km/h)`;
    });
  });

  add("pendulum", "Simple Pendulum", "Period, frequency aur length ka relation.", `
    <div class="row">
      <label>Length (m) <input type="number" id="pdL" value="1" step="0.1" class="num" /></label>
      <label>Period (s) → length <input type="number" id="pdT" placeholder="optional" class="num" /></label>
      <button class="btn btn-primary" id="pdBtn">Compute</button>
    </div>
    <pre class="code-box" id="pdOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#pdBtn").addEventListener("click", () => {
      const T = Number(q("#pdT").value);
      if (Number.isFinite(T) && T > 0) {
        const L = (T * T * G) / (4 * Math.PI * Math.PI);
        q("#pdOut").textContent = `Required length for T = ${f2(T)} s: ${f2(L)} m\nFrequency: ${f2(1 / T)} Hz`;
      } else {
        const L = Math.max(0.01, n(q("#pdL"), 1));
        const per = 2 * Math.PI * Math.sqrt(L / G);
        q("#pdOut").textContent = `Period: ${f2(per)} s\nFrequency: ${f2(1 / per)} Hz\nAngular frequency: ${f2(2 * Math.PI / per)} rad/s`;
      }
    });
  });

  add("spring", "Spring-Mass Oscillator", "Spring constant aur mass se period nikaalo.", `
    <div class="row">
      <label>Mass (kg) <input type="number" id="spM" value="1" step="0.1" class="num" /></label>
      <label>k (N/m) <input type="number" id="spK" value="50" class="num" /></label>
      <button class="btn btn-primary" id="spBtn">Compute</button>
    </div>
    <pre class="code-box" id="spOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#spBtn").addEventListener("click", () => {
      const m = Math.max(1e-6, n(q("#spM"), 1)), k = Math.max(1e-6, n(q("#spK"), 50));
      const T = 2 * Math.PI * Math.sqrt(m / k);
      q("#spOut").textContent = `Period: ${f2(T)} s\nFrequency: ${f2(1 / T)} Hz\nAngular freq ω: ${f2(Math.sqrt(k / m))} rad/s`;
    });
  });

  add("newton", "Force / Mass / Acceleration", "F = ma — koi bhi do value do, teesri nikal jayegi.", `
    <div class="row">
      <label>Force (N) <input type="number" id="nwF" placeholder="?" class="num" /></label>
      <label>Mass (kg) <input type="number" id="nwM" placeholder="?" class="num" /></label>
      <label>Accel (m/s²) <input type="number" id="nwA" placeholder="?" class="num" /></label>
      <button class="btn btn-primary" id="nwBtn">Solve</button>
    </div>
    <pre class="code-box" id="nwOut">Do values bharo (ek khaali chhodo)</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#nwBtn").addEventListener("click", () => {
      const F = Number(q("#nwF").value), M = Number(q("#nwM").value), A = Number(q("#nwA").value);
      const known = [F, M, A].filter(Number.isFinite).length;
      if (known < 2) return (q("#nwOut").textContent = "Kam se kam do values chahiye");
      if (!Number.isFinite(F)) q("#nwOut").textContent = `F = ${f2(M * A)} N`;
      else if (!Number.isFinite(M)) q("#nwOut").textContent = `m = ${f2(F / A)} kg`;
      else q("#nwOut").textContent = `a = ${f2(F / M)} m/s² (${f2(F / M / G)} g)`;
    });
  });

  add("momentum", "Momentum & Collision", "Elastic aur inelastic collision ke final velocities.", `
    <div class="row">
      <label>m1 (kg) <input type="number" id="cm1" value="2" class="num" /></label>
      <label>u1 (m/s) <input type="number" id="cu1" value="5" class="num" /></label>
      <label>m2 (kg) <input type="number" id="cm2" value="3" class="num" /></label>
      <label>u2 (m/s) <input type="number" id="cu2" value="-2" class="num" /></label>
      <button class="btn btn-primary" id="cBtn">Compute</button>
    </div>
    <pre class="code-box" id="cOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#cBtn").addEventListener("click", () => {
      const m1 = n(q("#cm1"), 2), u1 = n(q("#cu1"), 5), m2 = n(q("#cm2"), 3), u2 = n(q("#cu2"), -2);
      const p = m1 * u1 + m2 * u2;
      const vEl1 = ((m1 - m2) * u1 + 2 * m2 * u2) / (m1 + m2);
      const vEl2 = ((m2 - m1) * u2 + 2 * m1 * u1) / (m1 + m2);
      const vIn = p / (m1 + m2);
      const keBefore = 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
      const keAfterEl = 0.5 * m1 * vEl1 * vEl1 + 0.5 * m2 * vEl2 * vEl2;
      const keAfterIn = 0.5 * (m1 + m2) * vIn * vIn;
      q("#cOut").textContent =
        `Total momentum: ${f2(p)} kg·m/s\nKE before: ${f2(keBefore)} J\n\n` +
        `Elastic: v1' = ${f2(vEl1)} m/s · v2' = ${f2(vEl2)} m/s (KE after ${f2(keAfterEl)} J)\n` +
        `Perfectly inelastic: v = ${f2(vIn)} m/s (KE after ${f2(keAfterIn)} J, loss ${f2(keBefore - keAfterIn)} J)`;
    });
  });

  // ---------------- FLUIDS / THERMO ----------------

  add("pressure", "Pressure Calculator", "P = F/A ya depth se hydrostatic pressure.", `
    <div class="row">
      <label>Force (N) <input type="number" id="prF" value="100" class="num" /></label>
      <label>Area (m²) <input type="number" id="prA" value="0.5" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="prBtn">P = F/A</button>
    </div>
    <div class="row">
      <label>Depth (m) <input type="number" id="prD" value="10" class="num" /></label>
      <label>Density (kg/m³) <input type="number" id="prRho" value="1000" class="num" /></label>
      <button class="btn" id="prBtn2">Hydrostatic</button>
    </div>
    <pre class="code-box" id="prOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#prBtn").addEventListener("click", () => {
      const P = n(q("#prF"), 100) / Math.max(1e-9, n(q("#prA"), 0.5));
      q("#prOut").textContent = `P = ${f2(P)} Pa = ${f2(P / 1000)} kPa = ${f2(P / 101325)} atm`;
    });
    q("#prBtn2").addEventListener("click", () => {
      const P = n(q("#prRho"), 1000) * G * n(q("#prD"), 10);
      q("#prOut").textContent = `Hydrostatic P = ${f2(P)} Pa = ${f2(P / 1000)} kPa = ${f2(P / 101325)} atm (gauge)`;
    });
  });

  add("heat", "Specific Heat (Q = mcΔT)", "Kitni energy chahiye temperature badalne me.", `
    <div class="row">
      <label>Mass (kg) <input type="number" id="htM" value="1" step="0.1" class="num" /></label>
      <label>c (J/kg·K) <input type="number" id="htC" value="4186" class="num" /></label>
      <label>ΔT (K) <input type="number" id="htD" value="50" class="num" /></label>
      <button class="btn btn-primary" id="htBtn">Compute</button>
    </div>
    <pre class="code-box" id="htOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#htBtn").addEventListener("click", () => {
      const Q = n(q("#htM"), 1) * n(q("#htC"), 4186) * n(q("#htD"), 50);
      q("#htOut").textContent = `Q = ${f2(Q)} J = ${f2(Q / 1000)} kJ = ${f2(Q / 3600)} Wh`;
    });
  });

  add("ohm", "Ohm's Law & Power", "V, I, R, P — voltage aur resistance se current aur power.", `
    <div class="row">
      <label>Voltage (V) <input type="number" id="ohV" value="12" class="num" /></label>
      <label>Resistance (Ω) <input type="number" id="ohR" value="6" class="num" /></label>
      <button class="btn btn-primary" id="ohBtn">Compute</button>
    </div>
    <pre class="code-box" id="ohOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#ohBtn").addEventListener("click", () => {
      const V = n(q("#ohV"), 12), R = Math.max(1e-9, n(q("#ohR"), 6));
      const I = V / R, P = V * I;
      q("#ohOut").textContent = `I = ${f2(I)} A\nP = ${f2(P)} W\nEnergy per hour: ${f2(P / 1000)} kWh`;
    });
  });

  // ---------------- OPTICS / WAVES ----------------

  add("lens", "Thin Lens / Mirror", "Image distance, magnification aur nature.", `
    <div class="row">
      <label>Focal length f (cm) <input type="number" id="lsF" value="10" class="num" /></label>
      <label>Object distance u (cm) <input type="number" id="lsU" value="30" class="num" /></label>
      <button class="btn btn-primary" id="lsBtn">Compute</button>
    </div>
    <pre class="code-box" id="lsOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#lsBtn").addEventListener("click", () => {
      const f = n(q("#lsF"), 10), u = n(q("#lsU"), 30);
      const v = 1 / (1 / f - 1 / u);
      const m = -v / u;
      const real = v > 0;
      q("#lsOut").textContent =
        `Image distance v = ${f2(v)} cm (${real ? "real, opposite side" : "virtual, same side"})\n` +
        `Magnification m = ${f2(m)} (${Math.abs(m) > 1 ? "enlarged" : "diminished"}, ${m < 0 ? "inverted" : "upright"})`;
    });
  });

  add("wave", "Wave Speed / Wavelength", "v = f λ — frequency, wavelength, speed.", `
    <div class="row">
      <label>Frequency (Hz) <input type="number" id="wvF" value="440" class="num" /></label>
      <label>Wavelength (m) <input type="number" id="wvL" value="0.78" step="0.01" class="num" /></label>
      <button class="btn btn-primary" id="wvBtn">Compute</button>
    </div>
    <pre class="code-box" id="wvOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#wvBtn").addEventListener("click", () => {
      const fq = n(q("#wvF"), 440), L = n(q("#wvL"), 0.78);
      q("#wvOut").textContent = `v = ${f2(fq * L)} m/s\nPeriod T = ${f2(1 / fq)} s\nAngular freq ω = ${f2(2 * Math.PI * fq)} rad/s`;
    });
  });

  add("decibel", "Decibel Converter", "Sound level dB ↔ intensity ratio.", `
    <div class="row">
      <label>dB <input type="number" id="dbVal" value="60" class="num" /></label>
      <button class="btn btn-primary" id="dbBtn">Convert</button>
    </div>
    <pre class="code-box" id="dbOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#dbBtn").addEventListener("click", () => {
      const db = n(q("#dbVal"), 60);
      const I = 1e-12 * Math.pow(10, db / 10);
      const ratio = Math.pow(10, db / 20);
      q("#dbOut").textContent = `Intensity: ${I.toExponential(3)} W/m²\nAmplitude ratio: ${f2(ratio)}× vs reference\nPressure (approx): ${f2(2e-5 * ratio)} Pa`;
    });
  });

  // ---------------- SIMS ----------------

  add("bounce", "Bouncing Ball Sim", "Gravity + restitution ke saath ball bounce simulation (canvas).", `
    <div class="row">
      <label>Restitution <input type="range" id="bbE" min="0.3" max="0.98" step="0.01" value="0.8" /></label>
      <span class="muted" id="bbVal">0.80</span>
      <button class="btn btn-primary" id="bbBtn">Run / Reset</button>
    </div>
    <canvas id="bbCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let raf = null;
    q("#bbE").addEventListener("input", () => { q("#bbVal").textContent = Number(q("#bbE").value).toFixed(2); });
    q("#bbBtn").addEventListener("click", () => {
      const cv = q("#bbCanvas");
      cv.width = 640; cv.height = 340;
      const ctx = cv.getContext("2d");
      let x = 90, y = 60, vx = 190, vy = 0, r = 16;
      let last = performance.now();
      const e = Number(q("#bbE").value);
      if (raf) cancelAnimationFrame(raf);
      const step = (now) => {
        const dt = Math.min(0.033, (now - last) / 1000);
        last = now;
        vy += G * 30 * dt;
        x += vx * dt; y += vy * dt;
        if (y + r > cv.height) { y = cv.height - r; vy = -Math.abs(vy) * e; if (Math.abs(vy) < 20) vy = 0; }
        if (x + r > cv.width) { x = cv.width - r; vx = -Math.abs(vx) * e; }
        if (x - r < 0) { x = r; vx = Math.abs(vx) * e; }
        ctx.fillStyle = "#0b0b12"; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
  });

  add("collide", "Ball Collision Sim", "Do balls ka elastic collision, momentum preserved.", `
    <div class="row">
      <label>Speed A <input type="number" id="bcVa" value="180" class="num" /></label>
      <label>Speed B <input type="number" id="bcVb" value="-90" class="num" /></label>
      <button class="btn btn-primary" id="bcBtn">Run / Reset</button>
    </div>
    <canvas id="bcCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let raf = null;
    q("#bcBtn").addEventListener("click", () => {
      const cv = q("#bcCanvas");
      cv.width = 640; cv.height = 200;
      const ctx = cv.getContext("2d");
      const A = { x: 120, y: 100, v: n(q("#bcVa"), 180), r: 20, c: "#6366f1" };
      const B = { x: 480, y: 100, v: n(q("#bcVb"), -90), r: 26, c: "#22d3ee" };
      let last = performance.now();
      if (raf) cancelAnimationFrame(raf);
      const step = (now) => {
        const dt = Math.min(0.033, (now - last) / 1000);
        last = now;
        A.x += A.v * dt; B.x += B.v * dt;
        const dist = Math.abs(A.x - B.x);
        if (dist < A.r + B.r && (A.x < B.x ? A.v > B.v : A.v < B.v)) {
          const m1 = A.r * A.r, m2 = B.r * B.r;
          const u1 = A.v, u2 = B.v;
          A.v = ((m1 - m2) * u1 + 2 * m2 * u2) / (m1 + m2);
          B.v = ((m2 - m1) * u2 + 2 * m1 * u1) / (m1 + m2);
        }
        if (A.x - A.r < 0) { A.x = A.r; A.v = Math.abs(A.v); }
        if (B.x + B.r > cv.width) { B.x = cv.width - B.r; B.v = -Math.abs(B.v); }
        if (A.x + A.r > cv.width) { A.x = cv.width - A.r; A.v = -Math.abs(A.v); }
        if (B.x - B.r < 0) { B.x = B.r; B.v = Math.abs(B.v); }
        ctx.fillStyle = "#0b0b12"; ctx.fillRect(0, 0, cv.width, cv.height);
        [[A, "A"], [B, "B"]].forEach(([o, label]) => {
          ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.font = "12px sans-serif"; ctx.fillText(label, o.x - 4, o.y + 4);
        });
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
  });

  add("orbit", "Orbital Speed", "Circular orbit velocity aur period (planet ke around).", `
    <div class="row">
      <label>Central mass (kg) <input type="number" id="orM" value="5.972e24" class="num" style="width:130px" /></label>
      <label>Radius (km) <input type="number" id="orR" value="6771" class="num" /></label>
      <button class="btn btn-primary" id="orBtn">Compute</button>
    </div>
    <pre class="code-box" id="orOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#orBtn").addEventListener("click", () => {
      const M = n(q("#orM"), 5.972e24), R = n(q("#orR"), 6771) * 1000;
      const Gc = 6.6743e-11;
      const v = Math.sqrt((Gc * M) / R);
      const T = 2 * Math.PI * R / v;
      q("#orOut").textContent = `Orbital speed: ${f2(v)} m/s (${f2(v / 1000)} km/s)\nPeriod: ${f2(T / 60)} min (${f2(T / 3600)} h)\nEscape velocity: ${f2(Math.sqrt(2) * v)} m/s`;
    });
  });

  add("escape", "Escape Velocity", "Kisi body se nikalne ke liye minimum speed.", `
    <div class="row">
      <label>Mass (kg) <input type="number" id="evM" value="5.972e24" class="num" style="width:130px" /></label>
      <label>Radius (km) <input type="number" id="evR" value="6371" class="num" /></label>
      <button class="btn btn-primary" id="evBtn">Compute</button>
    </div>
    <pre class="code-box" id="evOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#evBtn").addEventListener("click", () => {
      const M = n(q("#evM"), 5.972e24), R = n(q("#evR"), 6371) * 1000;
      const v = Math.sqrt((2 * 6.6743e-11 * M) / R);
      q("#evOut").textContent = `Escape velocity: ${f2(v)} m/s = ${f2(v / 1000)} km/s`;
    });
  });

  add("gravity", "Gravitational Force", "Do masses ke beech ka force.", `
    <div class="row">
      <label>m1 (kg) <input type="number" id="gfM1" value="70" class="num" /></label>
      <label>m2 (kg) <input type="number" id="gfM2" value="70" class="num" /></label>
      <label>Distance (m) <input type="number" id="gfR" value="1" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="gfBtn">Compute</button>
    </div>
    <pre class="code-box" id="gfOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#gfBtn").addEventListener("click", () => {
      const F = (6.6743e-11 * n(q("#gfM1"), 70) * n(q("#gfM2"), 70)) / Math.pow(Math.max(1e-6, n(q("#gfR"), 1)), 2);
      q("#gfOut").textContent = `F = ${F.toExponential(4)} N`;
    });
  });

  add("work", "Work, Energy & Power", "W = Fd, P = W/t aur kinetic energy.", `
    <div class="row">
      <label>Force (N) <input type="number" id="wkF" value="50" class="num" /></label>
      <label>Distance (m) <input type="number" id="wkD" value="10" class="num" /></label>
      <label>Time (s) <input type="number" id="wkT" value="5" class="num" /></label>
      <label>Mass (kg) <input type="number" id="wkM" value="2" class="num" /></label>
      <label>Speed (m/s) <input type="number" id="wkV" value="3" class="num" /></label>
      <button class="btn btn-primary" id="wkBtn">Compute</button>
    </div>
    <pre class="code-box" id="wkOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#wkBtn").addEventListener("click", () => {
      const W = n(q("#wkF"), 50) * n(q("#wkD"), 10);
      const P = W / Math.max(1e-9, n(q("#wkT"), 5));
      const KE = 0.5 * n(q("#wkM"), 2) * Math.pow(n(q("#wkV"), 3), 2);
      q("#wkOut").textContent = `Work W = ${f2(W)} J\nPower P = ${f2(P)} W (${f2(P / 745.7)} hp)\nKinetic energy = ${f2(KE)} J\nPotential (mgh, 1m) = ${f2(n(q("#wkM"), 2) * G)} J`;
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
