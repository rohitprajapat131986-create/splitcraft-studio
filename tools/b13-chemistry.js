// SplitCraft Studio — Batch 13 Chemistry Tools (45 original browser-side calculators)
(function () {
  'use strict';
  if (!Array.isArray(window.B13_TOOLS)) return;
  const R = 0.082057366, Rj = 8.314462618, F = 96485.3321, NA = 6.02214076e23;
  const add = (id, name, desc, fields, run) => window.B13_TOOLS.push({ id, group: 'Chemistry', cat: 'chemistry', name, desc, fields, run });

  // Stoichiometry & Solutions (15)
  add('b13c-moles', 'Moles from Mass', 'n = m / M.', [{k:'m',l:'Mass (g)',def:18},{k:'mm',l:'Molar Mass (g/mol)',def:18.015}], (v,H)=>`Moles = ${H.fmt(H.safeDiv(H.num(v.m),H.num(v.mm)))} mol\nParticles = ${H.fmt(H.safeDiv(H.num(v.m),H.num(v.mm))*NA)}`);
  add('b13c-mass', 'Mass from Moles', 'm = n × M.', [{k:'n',l:'Moles',def:2.5},{k:'mm',l:'Molar Mass (g/mol)',def:58.44}], (v,H)=>`Mass = ${H.fmt(H.num(v.n)*H.num(v.mm))} g`);
  add('b13c-molarity', 'Molarity Calculator', 'M = moles / volume(L).', [{k:'n',l:'Moles of solute',def:0.5},{k:'l',l:'Volume (L)',def:2}], (v,H)=>`Molarity = ${H.fmt(H.safeDiv(H.num(v.n),H.num(v.l)))} M`);
  add('b13c-molality', 'Molality Calculator', 'm = moles / kg solvent.', [{k:'n',l:'Moles of solute',def:1},{k:'kg',l:'Solvent mass (kg)',def:0.5}], (v,H)=>`Molality = ${H.fmt(H.safeDiv(H.num(v.n),H.num(v.kg)))} mol/kg`);
  add('b13c-dilution', 'Dilution Calculator (C1V1=C2V2)', 'Find final volume V2.', [{k:'c1',l:'C1 (M)',def:1},{k:'v1',l:'V1 (mL)',def:50},{k:'c2',l:'C2 (M)',def:0.2}], (v,H)=>{const v2=H.safeDiv(H.num(v.c1)*H.num(v.v1),H.num(v.c2));return `V2 = ${H.fmt(v2,2)} mL\nAdd Solvent = ${H.fmt(v2-H.num(v.v1),2)} mL`;});
  add('b13c-pct-mass', 'Percent by Mass (w/w%)', '(solute / solution) × 100.', [{k:'sol',l:'Solute mass (g)',def:15},{k:'tot',l:'Total solution mass (g)',def:200}], (v,H)=>`Mass % = ${H.fmt(H.safeDiv(H.num(v.sol),H.num(v.tot))*100,3)}%`);
  add('b13c-ppm', 'PPM Concentration', 'mg solute per L solution.', [{k:'mg',l:'Solute (mg)',def:25},{k:'l',l:'Solution (L)',def:5}], (v,H)=>`PPM = ${H.fmt(H.safeDiv(H.num(v.mg),H.num(v.l)),3)} ppm`);
  add('b13c-yield', 'Percent Yield', '(Actual / Theoretical) × 100.', [{k:'act',l:'Actual Yield (g)',def:8.4},{k:'th',l:'Theoretical Yield (g)',def:10}], (v,H)=>`Percent Yield = ${H.fmt(H.safeDiv(H.num(v.act),H.num(v.th))*100,2)}%`);
  add('b13c-atom-econ', 'Atom Economy (%)', '(Target MW / Total reactant MW) × 100.', [{k:'t',l:'Target product MW',def:46},{k:'r',l:'Sum reactant MW',def:90}], (v,H)=>`Atom Economy = ${H.fmt(H.safeDiv(H.num(v.t),H.num(v.r))*100,2)}%`);
  add('b13c-mole-frac', 'Mole Fraction', 'n_A / (n_A + n_B).', [{k:'na',l:'Moles A',def:2},{k:'nb',l:'Moles B',def:8}], (v,H)=>{const s=H.num(v.na)+H.num(v.nb);return `X_A = ${H.fmt(H.safeDiv(H.num(v.na),s),4)}\nX_B = ${H.fmt(H.safeDiv(H.num(v.nb),s),4)}`;});
  add('b13c-normality', 'Normality from Molarity', 'N = M × equivalence factor.', [{k:'m',l:'Molarity (M)',def:1.5},{k:'eq',l:'n-factor (H+/OH-/e-)',def:2}], (v,H)=>`Normality = ${H.fmt(H.num(v.m)*H.num(v.eq),3)} N`);
  add('b13c-bp-elev', 'Boiling Point Elevation', 'ΔTb = i Kb m.', [{k:'i',l:'van’t Hoff i',def:2},{k:'kb',l:'Kb (°C·kg/mol)',def:0.512},{k:'m',l:'Molality',def:1}], (v,H)=>`ΔTb = ${H.fmt(H.num(v.i)*H.num(v.kb)*H.num(v.m),4)} °C`);
  add('b13c-fp-dep', 'Freezing Point Depression', 'ΔTf = i Kf m.', [{k:'i',l:'van’t Hoff i',def:2},{k:'kf',l:'Kf (°C·kg/mol)',def:1.86},{k:'m',l:'Molality',def:1}], (v,H)=>`ΔTf = ${H.fmt(H.num(v.i)*H.num(v.kf)*H.num(v.m),4)} °C`);
  add('b13c-osmotic', 'Osmotic Pressure (Π = iMRT)', 'Pressure in atm.', [{k:'i',l:'van’t Hoff i',def:1},{k:'m',l:'Molarity (M)',def:0.15},{k:'t',l:'Temp (K)',def:298.15}], (v,H)=>`Π = ${H.fmt(H.num(v.i)*H.num(v.m)*R*H.num(v.t),4)} atm`);
  add('b13c-beer', 'Beer-Lambert Absorbance', 'A = ε b c.', [{k:'e',l:'Molar Absorptivity ε',def:100},{k:'b',l:'Path length b (cm)',def:1},{k:'c',l:'Concentration c (M)',def:0.005}], (v,H)=>{const A=H.num(v.e)*H.num(v.b)*H.num(v.c);return `Absorbance A = ${H.fmt(A,4)}\nTransmittance = ${H.fmt(Math.pow(10,-A)*100,2)}%`;});

  // Acids, Bases & Buffers (10)
  add('b13c-ph-h', 'pH from [H+]', 'pH = -log10[H+].', [{k:'h',l:'[H+] (M)',def:1e-4}], (v,H)=>{const p=-Math.log10(Math.max(1e-20,H.num(v.h)));return `pH = ${H.fmt(p,3)}\npOH = ${H.fmt(14-p,3)}`;});
  add('b13c-h-ph', '[H+] from pH', '[H+] = 10^(-pH).', [{k:'ph',l:'pH',def:4.5}], (v,H)=>{const p=H.num(v.ph);return `[H+] = ${H.fmt(Math.pow(10,-p))} M\n[OH-] = ${H.fmt(Math.pow(10,-(14-p)))} M`;});
  add('b13c-hh', 'Henderson-Hasselbalch Buffer', 'pH = pKa + log([A-]/[HA]).', [{k:'pka',l:'pKa',def:4.76},{k:'b',l:'[A-] (base)',def:0.2},{k:'a',l:'[HA] (acid)',def:0.1}], (v,H)=>`Buffer pH = ${H.fmt(H.num(v.pka)+Math.log10(Math.max(1e-20,H.safeDiv(H.num(v.b),H.num(v.a)))),3)}`);
  add('b13c-pka-ka', 'Ka ↔ pKa Converter', 'pKa = -log10(Ka).', [{k:'ka',l:'Ka value',def:1.8e-5}], (v,H)=>`pKa = ${H.fmt(-Math.log10(Math.max(1e-30,H.num(v.ka))),3)}`);
  add('b13c-kb-pkb', 'Kb ↔ pKb Converter', 'pKb = -log10(Kb).', [{k:'kb',l:'Kb value',def:1.8e-5}], (v,H)=>`pKb = ${H.fmt(-Math.log10(Math.max(1e-30,H.num(v.kb))),3)}`);
  add('b13c-weak-acid', 'Weak Acid pH (Approx)', 'pH ≈ ½(pKa - log C).', [{k:'pka',l:'pKa',def:4.76},{k:'c',l:'Concentration (M)',def:0.1}], (v,H)=>`Approx pH = ${H.fmt(0.5*(H.num(v.pka)-Math.log10(Math.max(1e-20,H.num(v.c)))),3)}`);
  add('b13c-weak-base', 'Weak Base pH (Approx)', 'pOH ≈ ½(pKb - log C).', [{k:'pkb',l:'pKb',def:4.75},{k:'c',l:'Concentration (M)',def:0.1}], (v,H)=>{const poh=0.5*(H.num(v.pkb)-Math.log10(Math.max(1e-20,H.num(v.c))));return `pOH ≈ ${H.fmt(poh,3)}\npH ≈ ${H.fmt(14-poh,3)}`;});
  add('b13c-titration', 'Acid-Base Titration (n1M1V1)', 'Find unknown base volume V2.', [{k:'m1',l:'Acid M1',def:0.1},{k:'v1',l:'Acid V1 (mL)',def:25},{k:'m2',l:'Base M2',def:0.2}], (v,H)=>`Base Volume V2 = ${H.fmt(H.safeDiv(H.num(v.m1)*H.num(v.v1),H.num(v.m2)),2)} mL`);
  add('b13c-pct-ion', 'Percent Ionization', 'Weak acid ionization percentage.', [{k:'ka',l:'Ka',def:1.8e-5},{k:'c',l:'C (M)',def:0.1}], (v,H)=>{const h=Math.sqrt(Math.max(0,H.num(v.ka)*H.num(v.c)));return `[H+] ≈ ${H.fmt(h)} M\nIonization ≈ ${H.fmt(H.safeDiv(h,H.num(v.c))*100,2)}%`;});
  add('b13c-neutral', 'Ionic Strength (Simple)', '½ Σ c_i z_i² for binary salt.', [{k:'c',l:'Salt Molarity (M)',def:0.1},{k:'zp',l:'Cation Charge |z+|',def:1},{k:'zn',l:'Anion Charge |z-|',def:1}], (v,H)=>{const c=H.num(v.c),zp=H.num(v.zp),zn=H.num(v.zn);return `I = ${H.fmt(0.5*(c*zn*zp*zp+c*zp*zn*zn),4)} M`;});

  // Gas Laws (8)
  add('b13c-ideal-p', 'Ideal Gas Law (Find P)', 'PV = nRT.', [{k:'n',l:'Moles n',def:1},{k:'t',l:'Temp T (K)',def:298.15},{k:'v',l:'Volume V (L)',def:24.47}], (v,H)=>`P = ${H.fmt(H.safeDiv(H.num(v.n)*R*H.num(v.t),H.num(v.v)),4)} atm`);
  add('b13c-ideal-v', 'Ideal Gas Law (Find V)', 'V = nRT / P.', [{k:'n',l:'Moles n',def:1},{k:'t',l:'Temp T (K)',def:273.15},{k:'p',l:'Pressure P (atm)',def:1}], (v,H)=>`V = ${H.fmt(H.safeDiv(H.num(v.n)*R*H.num(v.t),H.num(v.p)),4)} L`);
  add('b13c-boyle', 'Boyle Law (P1V1 = P2V2)', 'Find P2.', [{k:'p1',l:'P1',def:1},{k:'v1',l:'V1',def:10},{k:'v2',l:'V2',def:4}], (v,H)=>`P2 = ${H.fmt(H.safeDiv(H.num(v.p1)*H.num(v.v1),H.num(v.v2)),4)}`);
  add('b13c-charles', 'Charles Law (V1/T1 = V2/T2)', 'Find V2 (temps in K).', [{k:'v1',l:'V1 (L)',def:5},{k:'t1',l:'T1 (K)',def:300},{k:'t2',l:'T2 (K)',def:450}], (v,H)=>`V2 = ${H.fmt(H.safeDiv(H.num(v.v1)*H.num(v.t2),H.num(v.t1)),4)} L`);
  add('b13c-combined', 'Combined Gas Law', 'Find V2 from P1,V1,T1,P2,T2.', [{k:'p1',l:'P1',def:1},{k:'v1',l:'V1',def:10},{k:'t1',l:'T1 (K)',def:300},{k:'p2',l:'P2',def:2},{k:'t2',l:'T2 (K)',def:400}], (v,H)=>`V2 = ${H.fmt(H.safeDiv(H.num(v.p1)*H.num(v.v1)*H.num(v.t2),H.num(v.t1)*H.num(v.p2)),4)}`);
  add('b13c-graham', 'Graham Law of Effusion', 'Rate1 / Rate2 = sqrt(M2 / M1).', [{k:'m1',l:'Molar Mass M1 (g/mol)',def:2.016},{k:'m2',l:'Molar Mass M2 (g/mol)',def:32}], (v,H)=>`Rate1 / Rate2 = ${H.fmt(Math.sqrt(Math.max(0,H.safeDiv(H.num(v.m2),H.num(v.m1)))),3)}`);
  add('b13c-gas-dens', 'Ideal Gas Density', 'd = PM / RT (g/L).', [{k:'p',l:'P (atm)',def:1},{k:'m',l:'Molar Mass (g/mol)',def:28.97},{k:'t',l:'T (K)',def:298.15}], (v,H)=>`Density = ${H.fmt(H.safeDiv(H.num(v.p)*H.num(v.m),R*H.num(v.t)),4)} g/L`);
  add('b13c-dalton', 'Dalton Partial Pressure', 'P_i = X_i × P_total.', [{k:'pt',l:'Total Pressure',def:1.5},{k:'x',l:'Mole Fraction X_i',def:0.21}], (v,H)=>`Partial Pressure = ${H.fmt(H.num(v.pt)*H.num(v.x),4)}`);

  // Thermo, Kinetics & Electrochem (12)
  add('b13c-gibbs', 'Gibbs Free Energy (ΔG)', 'ΔG = ΔH - TΔS.', [{k:'dh',l:'ΔH (kJ/mol)',def:-92.4},{k:'ds',l:'ΔS (J/mol·K)',def:-198.8},{k:'t',l:'Temp T (K)',def:298.15}], (v,H)=>{const dg=H.num(v.dh)-H.num(v.t)*H.num(v.ds)/1000;return `ΔG = ${H.fmt(dg,3)} kJ/mol (${dg<0?'Spontaneous':'Non-spontaneous'})`;});
  add('b13c-nernst', 'Nernst Equation (298K)', 'E = E° - (0.0592/n) log10(Q).', [{k:'e0',l:'E° (V)',def:1.1},{k:'n',l:'Electrons n',def:2},{k:'q',l:'Reaction Quotient Q',def:10}], (v,H)=>`E = ${H.fmt(H.num(v.e0)-H.safeDiv(0.05916,H.num(v.n))*Math.log10(Math.max(1e-20,H.num(v.q))),4)} V`);
  add('b13c-faraday', 'Faraday Electrolysis Mass', 'm = (I × t × M) / (n × F).', [{k:'i',l:'Current I (A)',def:2},{k:'t',l:'Time (s)',def:1800},{k:'m',l:'Molar Mass (g/mol)',def:63.55},{k:'n',l:'Valence n',def:2}], (v,H)=>`Deposited Mass = ${H.fmt(H.safeDiv(H.num(v.i)*H.num(v.t)*H.num(v.m),H.num(v.n)*F),4)} g`);
  add('b13c-dg-k', 'Equilibrium K from ΔG°', 'K = exp(-ΔG° / RT).', [{k:'dg',l:'ΔG° (kJ/mol)',def:-10},{k:'t',l:'Temp (K)',def:298.15}], (v,H)=>`K = ${H.fmt(Math.exp(H.safeDiv(-H.num(v.dg)*1000,Rj*H.num(v.t))))}`);
  add('b13c-k-dg', 'ΔG° from Equilibrium K', 'ΔG° = -RT ln(K).', [{k:'k',l:'Equilibrium K',def:100},{k:'t',l:'Temp (K)',def:298.15}], (v,H)=>`ΔG° = ${H.fmt(-Rj*H.num(v.t)*Math.log(Math.max(1e-30,H.num(v.k)))/1000,3)} kJ/mol`);
  add('b13c-arrh', 'Arrhenius Rate Constant', 'k = A exp(-Ea / RT).', [{k:'a',l:'Pre-exp A',def:1e11},{k:'ea',l:'Ea (kJ/mol)',def:50},{k:'t',l:'Temp (K)',def:300}], (v,H)=>`k = ${H.fmt(H.num(v.a)*Math.exp(H.safeDiv(-H.num(v.ea)*1000,Rj*H.num(v.t))))}`);
  add('b13c-k1-hl', '1st Order Half-Life', 't½ = ln(2) / k.', [{k:'k',l:'Rate Constant k (s⁻¹)',def:0.05}], (v,H)=>`t½ = ${H.fmt(H.safeDiv(Math.LN2,H.num(v.k)),3)} s`);
  add('b13c-k2-hl', '2nd Order Half-Life', 't½ = 1 / (k [A]0).', [{k:'k',l:'Rate Constant k',def:0.2},{k:'a0',l:'[A]0 (M)',def:1}], (v,H)=>`t½ = ${H.fmt(H.safeDiv(1,H.num(v.k)*H.num(v.a0)),3)}`);
  add('b13c-cell-pot', 'Standard Cell Potential (E°)', 'E°cell = E°cathode - E°anode.', [{k:'ec',l:'E° Cathode (V)',def:0.34},{k:'ea',l:'E° Anode (V)',def:-0.76}], (v,H)=>`E°cell = ${H.fmt(H.num(v.ec)-H.num(v.ea),3)} V`);
  add('b13c-coul-mol', 'Charge to Moles of Electrons', 'n_e = Q / F.', [{k:'q',l:'Charge Q (C)',def:96485}], (v,H)=>`Moles e- = ${H.fmt(H.num(v.q)/F,4)} mol`);
  add('b13c-rf', 'Chromatography Rf Value', 'Spot distance / solvent front.', [{k:'ds',l:'Spot Distance (cm)',def:3.2},{k:'df',l:'Solvent Front (cm)',def:8}], (v,H)=>`Rf = ${H.fmt(H.safeDiv(H.num(v.ds),H.num(v.df)),3)}`);
  add('b13c-ppm-pct', 'PPM ↔ Percentage Converter', '1% = 10,000 ppm.', [{k:'ppm',l:'PPM value',def:500}], (v,H)=>`${H.fmt(H.num(v.ppm),2)} ppm = ${H.fmt(H.num(v.ppm)/10000,4)} %`);
})();
