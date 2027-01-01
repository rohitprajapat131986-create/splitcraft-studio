(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  const f = (v, d = 3) => (Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 1e-3) ? v.toExponential(d) : v.toFixed(d).replace(/\.?0+$/, ""));

  // Compact periodic data: symbol -> [name, mass, number]
  const EL = {
    H: ["Hydrogen", 1.008, 1], He: ["Helium", 4.0026, 2], Li: ["Lithium", 6.94, 3], Be: ["Beryllium", 9.0122, 4],
    B: ["Boron", 10.81, 5], C: ["Carbon", 12.011, 6], N: ["Nitrogen", 14.007, 7], O: ["Oxygen", 15.999, 8],
    F: ["Fluorine", 18.998, 9], Ne: ["Neon", 20.18, 10], Na: ["Sodium", 22.99, 11], Mg: ["Magnesium", 24.305, 12],
    Al: ["Aluminium", 26.982, 13], Si: ["Silicon", 28.085, 14], P: ["Phosphorus", 30.974, 15], S: ["Sulfur", 32.06, 16],
    Cl: ["Chlorine", 35.45, 17], Ar: ["Argon", 39.948, 18], K: ["Potassium", 39.098, 19], Ca: ["Calcium", 40.078, 20],
    Sc: ["Scandium", 44.956, 21], Ti: ["Titanium", 47.867, 22], V: ["Vanadium", 50.942, 23], Cr: ["Chromium", 51.996, 24],
    Mn: ["Manganese", 54.938, 25], Fe: ["Iron", 55.845, 26], Co: ["Cobalt", 58.933, 27], Ni: ["Nickel", 58.693, 28],
    Cu: ["Copper", 63.546, 29], Zn: ["Zinc", 65.38, 30], Ga: ["Gallium", 69.723, 31], Ge: ["Germanium", 72.63, 32],
    As: ["Arsenic", 74.922, 33], Se: ["Selenium", 78.971, 34], Br: ["Bromine", 79.904, 35], Kr: ["Krypton", 83.798, 36],
    Rb: ["Rubidium", 85.468, 37], Sr: ["Strontium", 87.62, 38], Y: ["Yttrium", 88.906, 39], Zr: ["Zirconium", 91.224, 40],
    Nb: ["Niobium", 92.906, 41], Mo: ["Molybdenum", 95.95, 42], Ag: ["Silver", 107.87, 47], Cd: ["Cadmium", 112.41, 48],
    Sn: ["Tin", 118.71, 50], Sb: ["Antimony", 121.76, 51], I: ["Iodine", 126.9, 53], Xe: ["Xenon", 131.29, 54],
    Cs: ["Caesium", 132.91, 55], Ba: ["Barium", 137.33, 56], Pt: ["Platinum", 195.08, 78], Au: ["Gold", 196.97, 79],
    Hg: ["Mercury", 200.59, 80], Pb: ["Lead", 207.2, 82], Bi: ["Bismuth", 208.98, 83], U: ["Uranium", 238.03, 92]
  };

  const TOOLS = [];
  const add = (id, name, desc, html, init) => TOOLS.push({ id, name, desc, html, init });

  // 1. Periodic table
  add("table", "Periodic Table", "Element dhoondo — symbol, atomic number aur mass.", `
    <input type="text" id="ptQ" class="file-input" placeholder="Search: Au, Gold, 79..." />
    <div class="grid" id="ptGrid"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    const grid = q("#ptGrid");
    const render = (filter) => {
      const term = (filter || "").trim().toLowerCase();
      grid.innerHTML = Object.entries(EL)
        .filter(([sym, [name, mass, num]]) =>
          !term || sym.toLowerCase().includes(term) || name.toLowerCase().includes(term) || String(num) === term)
        .map(([sym, [name, mass, num]]) =>
          `<div class="el-card"><div class="el-sym">${sym}</div><div class="el-num">${num}</div><div class="el-name">${name}</div><div class="el-mass">${mass}</div></div>`)
        .join("") || `<div class="muted">No element matched.</div>`;
    };
    q("#ptQ").addEventListener("input", (e) => render(e.target.value));
    render("");
  });

  // 2. Molar mass
  add("molar", "Molar Mass Calculator", "Formula do (jaise H2O, C6H12O6, Ca(OH)2) — molar mass nikaalo.", `
    <input type="text" id="mmF" class="file-input" value="H2O" />
    <button class="btn btn-primary" id="mmBtn">Calculate</button>
    <pre class="code-box" id="mmOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#mmBtn").addEventListener("click", () => {
      const res = parseFormula(q("#mmF").value);
      if (!res.ok) return (q("#mmOut").textContent = res.error);
      const lines = Object.entries(res.counts).map(([sym, c]) => `${sym}: ${c} × ${EL[sym][1]} = ${f(c * EL[sym][1])} g/mol`);
      q("#mmOut").textContent = `Formula: ${res.normalized}\nMolar mass: ${f(res.mass)} g/mol\n\n${lines.join("\n")}`;
    });
  });

  // 3. Percent composition
  add("percent", "Percent Composition", "Formula ke andar har element ka mass % nikaalo.", `
    <input type="text" id="pcF" class="file-input" value="C6H12O6" />
    <button class="btn btn-primary" id="pcBtn">Calculate</button>
    <pre class="code-box" id="pcOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#pcBtn").addEventListener("click", () => {
      const res = parseFormula(q("#pcF").value);
      if (!res.ok) return (q("#pcOut").textContent = res.error);
      const rows = Object.entries(res.counts)
        .map(([sym, c]) => `${sym}: ${f((c * EL[sym][1] / res.mass) * 100, 2)}%`)
        .sort();
      q("#pcOut").textContent = `Molar mass ${f(res.mass)} g/mol\n\n${rows.join("\n")}`;
    });
  });

  // 4. Mole converter
  add("mole", "Moles / Mass / Particles", "Moles ↔ grams ↔ molecules converter.", `
    <div class="row">
      <label>Formula <input type="text" id="mlF" value="NaCl" style="width:110px" /></label>
      <label>Mass (g) <input type="number" id="mlM" value="58.44" class="num" /></label>
      <button class="btn btn-primary" id="mlBtn">Convert</button>
    </div>
    <pre class="code-box" id="mlOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#mlBtn").addEventListener("click", () => {
      const res = parseFormula(q("#mlF").value);
      if (!res.ok) return (q("#mlOut").textContent = res.error);
      const mass = Number(q("#mlM").value) || 0;
      const mol = mass / res.mass;
      q("#mlOut").textContent =
        `Molar mass: ${f(res.mass)} g/mol\nMoles: ${f(mol)} mol\nParticles: ${(mol * 6.02214076e23).toExponential(4)}\n` +
        `Gas volume at STP: ${f(mol * 22.414)} L`;
    });
  });

  // 5. Equation balancer
  add("balance", "Equation Balancer", "Chemical equation balance karo (jaise H2 + O2 = H2O).", `
    <input type="text" id="blEq" class="file-input" value="H2 + O2 = H2O" />
    <button class="btn btn-primary" id="blBtn">Balance</button>
    <pre class="code-box" id="blOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#blBtn").addEventListener("click", () => {
      const eq = q("#blEq").value;
      const parts = eq.split(/=|→|->/);
      if (parts.length !== 2) return (q("#blOut").textContent = "Format: reactants = products");
      const sides = parts.map((p) => p.split("+").map((s2) => s2.trim()).filter(Boolean));
      const all = [...sides[0], ...sides[1]];
      const parsed = all.map((s2) => parseFormula(s2));
      if (parsed.some((p) => !p.ok)) return (q("#blOut").textContent = "Could not read one of the formulas");
      const elems = [...new Set(parsed.flatMap((p) => Object.keys(p.counts)))];
      const nL = sides[0].length, nR = sides[1].length;
      const rows = elems.map((e) => [
        ...Array.from({ length: nL }, (_, i) => parsed[i].counts[e] || 0),
        ...Array.from({ length: nR }, (_, i) => -((parsed[nL + i].counts[e]) || 0))
      ]);
      const coef = solveSmall(rows, nL + nR);
      if (!coef) return (q("#blOut").textContent = "Could not balance this equation (check the formulas)");
      const left = sides[0].map((s2, i) => `${coef[i] > 1 ? coef[i] : ""}${s2}`).join(" + ");
      const right = sides[1].map((s2, i) => `${coef[nL + i] > 1 ? coef[nL + i] : ""}${s2}`).join(" + ");
      q("#blOut").textContent = `${left} → ${right}`;
    });
  });

  // 6. pH / pOH
  add("ph", "pH & pOH", "Concentration se pH, pOH, [H+] aur [OH-] nikaalo.", `
    <div class="row">
      <label>Concentration (M) <input type="number" id="phC" value="0.01" step="0.001" class="num" /></label>
      <select id="phType" class="sel"><option value="acid">Acid ([H+])</option><option value="base">Base ([OH-])</option></select>
      <button class="btn btn-primary" id="phBtn">Compute</button>
    </div>
    <pre class="code-box" id="phOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#phBtn").addEventListener("click", () => {
      const c = Math.max(1e-14, Number(q("#phC").value) || 1e-7);
      const isAcid = q("#phType").value === "acid";
      const pH = isAcid ? -Math.log10(c) : 14 + Math.log10(c);
      q("#phOut").textContent =
        `pH = ${f(pH, 2)}\npOH = ${f(14 - pH, 2)}\n[H+] = ${Math.pow(10, -pH).toExponential(3)} M\n` +
        `[OH-] = ${Math.pow(10, pH - 14).toExponential(3)} M\nType: ${pH < 7 ? "acidic" : pH > 7 ? "basic" : "neutral"}`;
    });
  });

  // 7. Dilution
  add("dilution", "Dilution Calculator", "M1V1 = M2V2 — kitna paani ya stock chahiye.", `
    <div class="row">
      <label>M1 (M) <input type="number" id="dlM1" value="2" step="0.1" class="num" /></label>
      <label>V1 (mL) <input type="number" id="dlV1" value="10" class="num" /></label>
      <label>M2 (M) <input type="number" id="dlM2" value="0.5" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="dlBtn">Find V2</button>
    </div>
    <pre class="code-box" id="dlOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#dlBtn").addEventListener("click", () => {
      const M1 = Number(q("#dlM1").value) || 0, V1 = Number(q("#dlV1").value) || 0, M2 = Math.max(1e-9, Number(q("#dlM2").value) || 0);
      const V2 = (M1 * V1) / M2;
      q("#dlOut").textContent = `Final volume V2 = ${f(V2)} mL\nSolvent to add: ${f(V2 - V1)} mL`;
    });
  });

  // 8. Ideal gas law
  add("gas", "Ideal Gas Law", "PV = nRT — V solve karo (P, n, T do).", `
    <div class="row">
      <label>P (atm) <input type="number" id="gsP" value="1" step="0.1" class="num" /></label>
      <label>n (mol) <input type="number" id="gsN" value="1" step="0.1" class="num" /></label>
      <label>T (K) <input type="number" id="gsT" value="273.15" class="num" /></label>
      <button class="btn btn-primary" id="gsBtn">Solve V</button>
    </div>
    <pre class="code-box" id="gsOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#gsBtn").addEventListener("click", () => {
      const P = Number(q("#gsP").value) || 1, n = Number(q("#gsN").value) || 1, T = Number(q("#gsT").value) || 273.15;
      const R = 0.082057;
      const V = (n * R * T) / P;
      q("#gsOut").textContent = `V = ${f(V)} L\n\nCheck: P·V/(n·T) = ${f((P * V) / (n * T), 5)} (should equal R = 0.082057)`;
    });
  });

  // 9. Stoichiometry
  add("stoich", "Stoichiometry", "Balanced equation ke hisaab se kitna product banega.", `
    <div class="row">
      <label>Given mass (g) <input type="number" id="stM" value="10" class="num" /></label>
      <label>Given formula <input type="text" id="stF1" value="H2" style="width:90px" /></label>
      <label>Coefficient <input type="number" id="stC1" value="2" class="num" /></label>
      <label>Product formula <input type="text" id="stF2" value="H2O" style="width:90px" /></label>
      <label>Coefficient <input type="number" id="stC2" value="2" class="num" /></label>
      <button class="btn btn-primary" id="stBtn">Compute</button>
    </div>
    <pre class="code-box" id="stOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#stBtn").addEventListener("click", () => {
      const a = parseFormula(q("#stF1").value), b = parseFormula(q("#stF2").value);
      if (!a.ok || !b.ok) return (q("#stOut").textContent = "Check both formulas");
      const molGiven = (Number(q("#stM").value) || 0) / a.mass;
      const c1 = Number(q("#stC1").value) || 1, c2 = Number(q("#stC2").value) || 1;
      const molProduct = molGiven * (c2 / c1);
      q("#stOut").textContent =
        `Moles given: ${f(molGiven)} mol ${q("#stF1").value}\nMoles product: ${f(molProduct)} mol\n` +
        `Mass product: ${f(molProduct * b.mass)} g of ${q("#stF2").value}`;
    });
  });

  // 10. Empirical formula
  add("empirical", "Empirical Formula", "Percent composition se empirical formula nikaalo.", `
    <input type="text" id="efIn" class="file-input" value="C:40, H:6.7, O:53.3" />
    <button class="btn btn-primary" id="efBtn">Compute</button>
    <pre class="code-box" id="efOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#efBtn").addEventListener("click", () => {
      const parts = q("#efIn").value.split(",").map((p) => p.split(":").map((x) => x.trim()));
      const moles = [];
      for (const [sym, pct] of parts) {
        if (!EL[sym]) return (q("#efOut").textContent = `Unknown element: ${sym}`);
        moles.push([sym, (Number(pct) || 0) / EL[sym][1]]);
      }
      const min = Math.min(...moles.map((m) => m[1]));
      if (!isFinite(min) || min <= 0) return (q("#efOut").textContent = "Enter percentages like C:40, H:6.7");
      const ratios = moles.map(([sym, m]) => [sym, m / min]);
      const scaled = ratios.map(([sym, r]) => [sym, Math.round(r) || 1]);
      q("#efOut").textContent =
        `Mole ratios: ${ratios.map(([s2, r]) => `${s2} ${f(r, 2)}`).join(", ")}\n` +
        `Empirical formula: ${scaled.map(([s2, c]) => `${s2}${c > 1 ? c : ""}`).join("")}`;
    });
  });

  // 11. Buffer
  add("buffer", "Buffer pH", "Henderson–Hasselbalch se buffer ka pH.", `
    <div class="row">
      <label>pKa <input type="number" id="bfPka" value="4.76" step="0.01" class="num" /></label>
      <label>[A-] (M) <input type="number" id="bfA" value="0.1" step="0.01" class="num" /></label>
      <label>[HA] (M) <input type="number" id="bfHa" value="0.1" step="0.01" class="num" /></label>
      <button class="btn btn-primary" id="bfBtn">Compute</button>
    </div>
    <pre class="code-box" id="bfOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#bfBtn").addEventListener("click", () => {
      const pKa = Number(q("#bfPka").value) || 0, a = Math.max(1e-9, Number(q("#bfA").value) || 0), ha = Math.max(1e-9, Number(q("#bfHa").value) || 0);
      q("#bfOut").textContent = `pH = ${f(pKa + Math.log10(a / ha), 2)}\nRatio [A-]/[HA] = ${f(a / ha, 2)}`;
    });
  });

  // 12. Titration
  add("titration", "Titration Calculator", "Molarity × volume se unknown concentration.", `
    <div class="row">
      <label>M acid <input type="number" id="ttMa" value="0.1" step="0.01" class="num" /></label>
      <label>V acid (mL) <input type="number" id="ttVa" value="25" class="num" /></label>
      <label>V base (mL) <input type="number" id="ttVb" value="20" class="num" /></label>
      <label>Ratio <input type="number" id="ttR" value="1" class="num" /></label>
      <button class="btn btn-primary" id="ttBtn">Find M base</button>
    </div>
    <pre class="code-box" id="ttOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#ttBtn").addEventListener("click", () => {
      const Ma = Number(q("#ttMa").value) || 0, Va = Number(q("#ttVa").value) || 0;
      const Vb = Math.max(1e-9, Number(q("#ttVb").value) || 1), ratio = Number(q("#ttR").value) || 1;
      const Mb = (Ma * Va * ratio) / Vb;
      q("#ttOut").textContent = `Moles acid: ${f(Ma * Va / 1000)} mol\nMolarity of base: ${f(Mb, 4)} M`;
    });
  });

  // 13. Half-life
  add("halflife", "Half-Life Decay", "Radioactive decay: bacha hua mass aur time.", `
    <div class="row">
      <label>Initial amount <input type="number" id="hlA" value="100" class="num" /></label>
      <label>Half-life <input type="number" id="hlT" value="5730" class="num" /></label>
      <label>Elapsed time <input type="number" id="hlE" value="11460" class="num" /></label>
      <button class="btn btn-primary" id="hlBtn">Compute</button>
    </div>
    <pre class="code-box" id="hlOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#hlBtn").addEventListener("click", () => {
      const A = Number(q("#hlA").value) || 0, T = Math.max(1e-9, Number(q("#hlT").value) || 1), t = Number(q("#hlE").value) || 0;
      const left = A * Math.pow(0.5, t / T);
      q("#hlOut").textContent =
        `Half-lives elapsed: ${f(t / T, 2)}\nRemaining: ${f(left)} (${f((left / Math.max(1e-9, A)) * 100, 2)}%)\nDecayed: ${f(A - left)}`;
    });
  });

  // 14. Electron configuration
  add("electron", "Electron Configuration", "Atomic number se electron configuration.", `
    <div class="row">
      <label>Atomic number <input type="number" id="ecZ" value="26" min="1" max="92" class="num" /></label>
      <button class="btn btn-primary" id="ecBtn">Compute</button>
    </div>
    <pre class="code-box" id="ecOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#ecBtn").addEventListener("click", () => {
      const Z = Math.max(1, Math.min(92, Number(q("#ecZ").value) || 1));
      const order = [["1s", 2], ["2s", 2], ["2p", 6], ["3s", 2], ["3p", 6], ["4s", 2], ["3d", 10], ["4p", 6], ["5s", 2], ["4d", 10], ["5p", 6], ["6s", 2], ["4f", 14], ["5d", 10], ["6p", 6], ["7s", 2], ["5f", 14], ["6d", 10], ["7p", 6]];
      let left = Z;
      const out = [];
      for (const [orb, cap] of order) {
        if (left <= 0) break;
        const e = Math.min(cap, left);
        out.push(`${orb}${e}`);
        left -= e;
      }
      const el = Object.entries(EL).find(([, v]) => v[2] === Z);
      q("#ecOut").textContent = `${el ? el[0] + " (" + el[1][0] + ")" : "Element Z=" + Z}\n${out.join(" ")}`;
    });
  });

  // 15. Arrhenius
  add("arrhenius", "Arrhenius Rate", "Temperature badalne se reaction rate kitna badhega.", `
    <div class="row">
      <label>Ea (kJ/mol) <input type="number" id="arEa" value="50" class="num" /></label>
      <label>T1 (K) <input type="number" id="arT1" value="298" class="num" /></label>
      <label>T2 (K) <input type="number" id="arT2" value="308" class="num" /></label>
      <button class="btn btn-primary" id="arBtn">Compute</button>
    </div>
    <pre class="code-box" id="arOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#arBtn").addEventListener("click", () => {
      const Ea = (Number(q("#arEa").value) || 50) * 1000, T1 = Number(q("#arT1").value) || 298, T2 = Number(q("#arT2").value) || 308;
      const R = 8.314;
      const ratio = Math.exp((Ea / R) * (1 / T1 - 1 / T2));
      q("#arOut").textContent = `k2/k1 = ${f(ratio, 3)}×\nThat is a ${f((ratio - 1) * 100, 1)}% change in rate`;
    });
  });

  // 16. PPM / molarity
  add("ppm", "PPM & Molarity", "ppm, mg/L aur molarity ke beech convert karo.", `
    <div class="row">
      <label>ppm (mg/L) <input type="number" id="pmV" value="100" class="num" /></label>
      <label>Molar mass (g/mol) <input type="number" id="pmM" value="58.44" class="num" /></label>
      <button class="btn btn-primary" id="pmBtn">Compute</button>
    </div>
    <pre class="code-box" id="pmOut">—</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#pmBtn").addEventListener("click", () => {
      const ppm = Number(q("#pmV").value) || 0, M = Math.max(1e-9, Number(q("#pmM").value) || 1);
      const gPerL = ppm / 1000;
      q("#pmOut").textContent =
        `Concentration: ${f(gPerL)} g/L\nMolarity: ${f(gPerL / M, 6)} M\nMillimolar: ${f((gPerL / M) * 1000, 4)} mM\n` +
        `Percent: ${f(ppm / 10000, 4)}%`;
    });
  });

  // ---------------- helpers ----------------

  function parseFormula(str) {
    const s = String(str || "").replace(/\s+/g, "");
    if (!s) return { ok: false, error: "Enter a formula like H2O" };
    const counts = {};
    const stack = [{}];
    let i = 0;
    const readNum = () => {
      let n = "";
      while (i < s.length && /\d/.test(s[i])) n += s[i++];
      return n ? Number(n) : 1;
    };
    while (i < s.length) {
      const ch = s[i];
      if (ch === "(" || ch === "[") { stack.push({}); i++; continue; }
      if (ch === ")" || ch === "]") {
        i++;
        const mult = readNum();
        const top = stack.pop();
        const target = stack[stack.length - 1];
        for (const [k, v] of Object.entries(top)) target[k] = (target[k] || 0) + v * mult;
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        let sym = ch; i++;
        while (i < s.length && /[a-z]/.test(s[i])) sym += s[i++];
        if (!EL[sym]) return { ok: false, error: `Unknown element: ${sym}` };
        const c = readNum();
        const target = stack[stack.length - 1];
        target[sym] = (target[sym] || 0) + c;
        continue;
      }
      return { ok: false, error: `Unexpected character: ${ch}` };
    }
    for (const part of stack) for (const [k, v] of Object.entries(part)) counts[k] = (counts[k] || 0) + v;
    const mass = Object.entries(counts).reduce((sum, [sym, c]) => sum + EL[sym][1] * c, 0);
    const normalized = Object.entries(counts).map(([sym, c]) => `${sym}${c > 1 ? c : ""}`).join("");
    return { ok: true, counts, mass, normalized };
  }

  // Balance: brute-force small integer coefficients
  function solveSmall(rows, n) {
    const maxC = 30;
    const walk = (idx, current) => {
      if (idx === n) {
        for (const row of rows) {
          let sum = 0;
          for (let j = 0; j < n; j++) sum += row[j] * current[j];
          if (sum !== 0) return null;
        }
        return current.slice();
      }
      for (let c = 1; c <= maxC; c++) {
        current[idx] = c;
        const ok = walk(idx + 1, current);
        if (ok) return ok;
      }
      return null;
    };
    const res = walk(0, new Array(n).fill(1));
    if (!res) return null;
    const g = res.reduce((a, b) => gcd(a, b));
    return res.map((c) => c / g);
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }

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
