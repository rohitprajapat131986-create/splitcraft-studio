(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp } = window.B15_HELPERS;
  const add = window.B15_ADD;

  const G = 6.6743e-11, g0 = 9.80665, c = 299792458, h = 6.62607015e-34, kB = 1.380649e-23, R = 8.314462618, NA = 6.02214076e23, eps0 = 8.8541878128e-12, qe = 1.602176634e-19, me = 9.1093837e-31, Fconst = 96485.33212;

  // --- PHYSICS CALCULATORS (45) ---
  add({ id: 'b15-phy-acoustics-rt60', group: 'Physics', cat: 'physics', name: 'Acoustics RT60 Reverb Time Calculator', desc: 'Calculate Sabine RT60 reverberation time and room volume.', fields: [{ k: 'vol', l: 'Room Volume (m³)', t: 'number', v: '120' }, { k: 'area', l: 'Total Surface Area (m²)', t: 'number', v: '150' }, { k: 'alpha', l: 'Avg Absorption α (0-1)', t: 'number', v: '0.25' }], run: (v) => {
    const V = num(v.vol, 120), S = num(v.area, 150), a = clamp(num(v.alpha, 0.25), 0.01, 1);
    const rt60 = safeDiv(0.161 * V, S * a);
    return `Sabine RT60: ${fmt(rt60, 3)} s\nEquivalent Absorption A: ${fmt(S * a, 2)} sabins\nCritical Distance: ${fmt(0.057 * Math.sqrt(safeDiv(V, rt60)), 2)} m`;
  } });

  add({ id: 'b15-phy-antenna-dipole', group: 'Physics', cat: 'physics', name: 'Dipole Antenna Length Calculator', desc: 'Calculate half-wave dipole length and wavelength from frequency.', fields: [{ k: 'mhz', l: 'Frequency (MHz)', t: 'number', v: '145' }], run: (v) => {
    const f = Math.max(0.001, num(v.mhz, 145)) * 1e6;
    const lam = c / f;
    return `Wavelength λ: ${fmt(lam, 4)} m\nHalf-Wave Dipole (0.95×λ/2): ${fmt(0.95 * lam / 2, 4)} m\nEach Leg (λ/4): ${fmt(0.95 * lam / 4, 4)} m`;
  } });

  add({ id: 'b15-phy-archery', group: 'Physics', cat: 'physics', name: 'Archery Arrow Speed & KE Calculator', desc: 'Estimate arrow kinetic energy, momentum, and launch velocity.', fields: [{ k: 'drawLb', l: 'Draw Weight (lbf)', t: 'number', v: '45' }, { k: 'drawIn', l: 'Draw Length (in)', t: 'number', v: '28' }, { k: 'eff', l: 'Bow Efficiency (%)', t: 'number', v: '78' }, { k: 'grain', l: 'Arrow Mass (grains)', t: 'number', v: '400' }], run: (v) => {
    const F = num(v.drawLb, 45) * 4.44822, d = num(v.drawIn, 28) * 0.0254, m = num(v.grain, 400) * 6.47989e-5;
    const E = 0.5 * F * d * clamp(num(v.eff, 78) / 100, 0.1, 1);
    const vel = Math.sqrt(safeDiv(2 * E, m));
    return `Arrow Speed: ${fmt(vel, 2)} m/s (${fmt(vel * 3.28084, 1)} fps)\nKinetic Energy: ${fmt(E, 2)} J\nMomentum: ${fmt(m * vel, 3)} kg·m/s`;
  } });

  add({ id: 'b15-phy-asteroid-impact', group: 'Physics', cat: 'physics', name: 'Asteroid Impact Energy Estimator', desc: 'Estimate kinetic impact energy in Joules and megatons TNT.', fields: [{ k: 'diam', l: 'Diameter (m)', t: 'number', v: '50' }, { k: 'rho', l: 'Density (kg/m³)', t: 'number', v: '3000' }, { k: 'vel', l: 'Impact Speed (km/s)', t: 'number', v: '17' }], run: (v) => {
    const r = num(v.diam, 50) / 2, m = (4 / 3) * Math.PI * r * r * r * num(v.rho, 3000);
    const vel = num(v.vel, 17) * 1000, E = 0.5 * m * vel * vel;
    return `Mass: ${fmt(m, 3)} kg\nImpact Energy: ${fmt(E, 3)} J\nTNT Equivalent: ${fmt(E / 4.184e15, 3)} Megatons`;
  } });

  add({ id: 'b15-phy-atmosphere', group: 'Physics', cat: 'physics', name: 'Standard Atmosphere Pressure Calculator', desc: 'Compute ISA troposphere temperature, pressure, and air density by altitude.', fields: [{ k: 'alt', l: 'Altitude (m, 0-11000)', t: 'number', v: '2000' }], run: (v) => {
    const z = clamp(num(v.alt, 2000), 0, 11000);
    const T = 288.15 - 0.0065 * z;
    const P = 101325 * Math.pow(T / 288.15, 5.25588);
    const rho = P / (287.058 * T);
    return `Temperature: ${fmt(T - 273.15, 2)} °C (${fmt(T, 2)} K)\nPressure: ${fmt(P / 100, 2)} hPa (${fmt(P / 101325, 4)} atm)\nDensity: ${fmt(rho, 4)} kg/m³`;
  } });

  add({ id: 'b15-phy-balloon-lift', group: 'Physics', cat: 'physics', name: 'Helium Balloon Lift Calculator', desc: 'Calculate buoyant net lift of a helium or hot-air balloon.', fields: [{ k: 'vol', l: 'Gas Volume (m³)', t: 'number', v: '10' }, { k: 'rhoGas', l: 'Gas Density (kg/m³, He=0.1786)', t: 'number', v: '0.1786' }, { k: 'payload', l: 'Envelope Mass (kg)', t: 'number', v: '2' }], run: (v) => {
    const rhoAir = 1.225, V = num(v.vol, 10), gross = V * (rhoAir - num(v.rhoGas, 0.1786));
    const net = gross - num(v.payload, 2);
    return `Gross Buoyant Lift: ${fmt(gross, 3)} kg (${fmt(gross * g0, 2)} N)\nNet Payload Capacity: ${fmt(net, 3)} kg`;
  } });

  add({ id: 'b15-phy-beam-deflection', group: 'Physics', cat: 'physics', name: 'Simply Supported Beam Deflection', desc: 'Calculate maximum deflection and bending moment under a center point load.', fields: [{ k: 'F', l: 'Point Load F (N)', t: 'number', v: '5000' }, { k: 'L', l: 'Span Length L (m)', t: 'number', v: '4' }, { k: 'E', l: 'Young Modulus E (GPa)', t: 'number', v: '200' }, { k: 'I', l: 'Moment of Inertia I (cm⁴)', t: 'number', v: '2000' }], run: (v) => {
    const F = num(v.F, 5000), L = num(v.L, 4), E = num(v.E, 200) * 1e9, I = num(v.I, 2000) * 1e-8;
    const dMax = safeDiv(F * Math.pow(L, 3), 48 * E * I);
    return `Max Bending Moment (center): ${fmt(F * L / 4, 2)} N·m\nMax Deflection δ: ${fmt(dMax * 1000, 3)} mm\nShear Force (support): ±${fmt(F / 2, 2)} N`;
  } });

  add({ id: 'b15-phy-bicycle-power', group: 'Physics', cat: 'physics', name: 'Bicycle Climbing Power Calculator', desc: 'Estimate watts needed to cycle uphill against gravity, drag, and rolling resistance.', fields: [{ k: 'mass', l: 'Rider + Bike Mass (kg)', t: 'number', v: '80' }, { k: 'speed', l: 'Speed (km/h)', t: 'number', v: '18' }, { k: 'grade', l: 'Slope Grade (%)', t: 'number', v: '5' }], run: (v) => {
    const m = num(v.mass, 80), vel = num(v.speed, 18) / 3.6, sl = num(v.grade, 5) / 100;
    const theta = Math.atan(sl);
    const Pgrav = m * g0 * Math.sin(theta) * vel;
    const Proll = m * g0 * Math.cos(theta) * 0.005 * vel;
    const Paero = 0.5 * 1.225 * 0.35 * vel * vel * vel;
    return `Total Power: ${fmt(Pgrav + Proll + Paero, 1)} W\nGravity: ${fmt(Pgrav, 1)} W | Rolling: ${fmt(Proll, 1)} W | Aero: ${fmt(Paero, 1)} W`;
  } });

  add({ id: 'b15-phy-biomechanics-jump', group: 'Physics', cat: 'physics', name: 'Vertical Jump Height & Takeoff Calculator', desc: 'Convert hang time to jump height and takeoff velocity.', fields: [{ k: 't', l: 'Hang Time (s)', t: 'number', v: '0.65' }, { k: 'mass', l: 'Body Mass (kg)', t: 'number', v: '70' }], run: (v) => {
    const t = Math.max(0, num(v.t, 0.65)), m = num(v.mass, 70);
    const H = g0 * t * t / 8, v0 = g0 * t / 2;
    return `Jump Height: ${fmt(H * 100, 2)} cm (${fmt(H * 39.3701, 2)} in)\nTakeoff Velocity: ${fmt(v0, 2)} m/s\nMechanical Energy: ${fmt(m * g0 * H, 1)} J`;
  } });

  add({ id: 'b15-phy-blackbody-wien', group: 'Physics', cat: 'physics', name: 'Blackbody Radiation & Wien Peak', desc: 'Compute Wien peak wavelength and Stefan-Boltzmann emitted flux.', fields: [{ k: 'T', l: 'Temperature (K)', t: 'number', v: '5778' }], run: (v) => {
    const T = Math.max(1, num(v.T, 5778));
    const lamNm = (2.897771955e-3 / T) * 1e9;
    const flux = 5.670374419e-8 * Math.pow(T, 4);
    return `Peak Wavelength λmax: ${fmt(lamNm, 2)} nm\nRadiant Exitence (σT⁴): ${fmt(flux, 3)} W/m²`;
  } });

  add({ id: 'b15-phy-capacitor-plate', group: 'Physics', cat: 'physics', name: 'Parallel Plate Capacitor Calculator', desc: 'Calculate capacitance, charge, and stored energy.', fields: [{ k: 'area', l: 'Plate Area (cm²)', t: 'number', v: '100' }, { k: 'dist', l: 'Separation d (mm)', t: 'number', v: '1' }, { k: 'er', l: 'Dielectric εr', t: 'number', v: '1' }, { k: 'V', l: 'Voltage (V)', t: 'number', v: '12' }], run: (v) => {
    const C = eps0 * num(v.er, 1) * (num(v.area, 100) * 1e-4) / Math.max(1e-9, num(v.dist, 1) * 1e-3);
    const V = num(v.V, 12);
    return `Capacitance: ${fmt(C * 1e12, 3)} pF\nCharge Q: ${fmt(C * V * 1e9, 4)} nC\nStored Energy: ${fmt(0.5 * C * V * V * 1e9, 4)} nJ`;
  } });

  add({ id: 'b15-phy-capillary-rise', group: 'Physics', cat: 'physics', name: 'Capillary Rise Calculator', desc: 'Calculate Jurin law capillary rise height in a narrow tube.', fields: [{ k: 'gamma', l: 'Surface Tension γ (N/m)', t: 'number', v: '0.0728' }, { k: 'angle', l: 'Contact Angle (°)', t: 'number', v: '0' }, { k: 'rho', l: 'Fluid Density (kg/m³)', t: 'number', v: '998' }, { k: 'r', l: 'Tube Radius (mm)', t: 'number', v: '0.5' }], run: (v) => {
    const hRise = safeDiv(2 * num(v.gamma, 0.0728) * Math.cos(num(v.angle, 0) * Math.PI / 180), num(v.rho, 998) * g0 * (num(v.r, 0.5) * 1e-3));
    return `Capillary Height h: ${fmt(hRise * 1000, 3)} mm (${fmt(hRise, 5)} m)`;
  } });

  add({ id: 'b15-phy-camera-optics', group: 'Physics', cat: 'physics', name: 'Camera Hyperfocal & DOF Calculator', desc: 'Compute hyperfocal distance and approximate near/far focus limits.', fields: [{ k: 'f', l: 'Focal Length (mm)', t: 'number', v: '50' }, { k: 'N', l: 'Aperture f-stop', t: 'number', v: '2.8' }, { k: 'coc', l: 'Circle of Confusion (mm)', t: 'number', v: '0.03' }, { k: 'dist', l: 'Subject Distance (m)', t: 'number', v: '5' }], run: (v) => {
    const f = num(v.f, 50), N = num(v.N, 2.8), coc = Math.max(0.001, num(v.coc, 0.03)), s = num(v.dist, 5) * 1000;
    const H = f + (f * f) / (N * coc);
    const dn = (s * (H - f)) / (H + s - 2 * f);
    const df = s >= H ? Infinity : (s * (H - f)) / (H - s);
    return `Hyperfocal Distance: ${fmt(H / 1000, 2)} m\nNear Focus Limit: ${fmt(dn / 1000, 2)} m\nFar Focus Limit: ${Number.isFinite(df) ? fmt(df / 1000, 2) + ' m' : '∞'}`;
  } });

  add({ id: 'b15-phy-charged-cyclotron', group: 'Physics', cat: 'physics', name: 'Charged Particle Cyclotron Calculator', desc: 'Calculate cyclotron radius, period, and frequency in a magnetic field.', fields: [{ k: 'm', l: 'Mass (kg, p=1.67e-27)', t: 'number', v: '1.6726e-27' }, { k: 'q', l: 'Charge (C, e=1.602e-19)', t: 'number', v: '1.602e-19' }, { k: 'vel', l: 'Speed (m/s)', t: 'number', v: '1e6' }, { k: 'B', l: 'Magnetic Field B (T)', t: 'number', v: '0.5' }], run: (v) => {
    const m = num(v.m, 1.6726e-27), q = Math.abs(num(v.q, qe)), vel = num(v.vel, 1e6), B = Math.max(1e-12, num(v.B, 0.5));
    const r = safeDiv(m * vel, q * B);
    const fc = safeDiv(q * B, 2 * Math.PI * m);
    return `Cyclotron Radius r: ${fmt(r, 5)} m\nCyclotron Freq f: ${fmt(fc, 4)} Hz\nPeriod T: ${fmt(safeDiv(1, fc), 6)} s`;
  } });

  add({ id: 'b15-phy-elastic-collision', group: 'Physics', cat: 'physics', name: '1D Elastic Collision Calculator', desc: 'Compute final velocities after a head-on elastic collision.', fields: [{ k: 'm1', l: 'Mass 1 (kg)', t: 'number', v: '2' }, { k: 'u1', l: 'Velocity u1 (m/s)', t: 'number', v: '5' }, { k: 'm2', l: 'Mass 2 (kg)', t: 'number', v: '3' }, { k: 'u2', l: 'Velocity u2 (m/s)', t: 'number', v: '-1' }], run: (v) => {
    const m1 = num(v.m1, 2), u1 = num(v.u1, 5), m2 = num(v.m2, 3), u2 = num(v.u2, -1);
    const v1 = safeDiv((m1 - m2) * u1 + 2 * m2 * u2, m1 + m2);
    const v2 = safeDiv((m2 - m1) * u2 + 2 * m1 * u1, m1 + m2);
    return `Final v1: ${fmt(v1, 4)} m/s\nFinal v2: ${fmt(v2, 4)} m/s\nTotal KE: ${fmt(0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2, 3)} J (conserved)`;
  } });

  add({ id: 'b15-phy-coriolis-force', group: 'Physics', cat: 'physics', name: 'Coriolis Acceleration Calculator', desc: 'Compute Coriolis acceleration magnitude on Earth at a given latitude.', fields: [{ k: 'vel', l: 'Object Speed (m/s)', t: 'number', v: '250' }, { k: 'lat', l: 'Latitude (°)', t: 'number', v: '27' }], run: (v) => {
    const omega = 7.292115e-5;
    const ac = 2 * omega * num(v.vel, 250) * Math.sin(num(v.lat, 27) * Math.PI / 180);
    return `Coriolis Acceleration: ${fmt(ac, 6)} m/s²\nCoriolis Parameter f: ${fmt(2 * omega * Math.sin(num(v.lat, 27) * Math.PI / 180), 6)} s⁻¹`;
  } });

  add({ id: 'b15-phy-cosmology-redshift', group: 'Physics', cat: 'physics', name: 'Cosmological Redshift Distance', desc: 'Estimate low-z recession velocity and Hubble distance from redshift z.', fields: [{ k: 'z', l: 'Redshift z', t: 'number', v: '0.05' }, { k: 'H0', l: 'Hubble Constant H0 (km/s/Mpc)', t: 'number', v: '70' }], run: (v) => {
    const z = Math.max(0, num(v.z, 0.05)), H0 = Math.max(1, num(v.H0, 70));
    const vRec = (c / 1000) * z;
    const dMpc = vRec / H0;
    return `Recession Speed (cz): ${fmt(vRec, 2)} km/s\nApprox Distance: ${fmt(dMpc, 2)} Mpc (${fmt(dMpc * 3.26156, 2)} Mly)`;
  } });

  add({ id: 'b15-phy-crystal-density', group: 'Physics', cat: 'physics', name: 'Crystal Unit Cell Density', desc: 'Calculate theoretical crystal density from Z, molar mass, and lattice parameter a.', fields: [{ k: 'Z', l: 'Atoms per Cell Z (SC=1,BCC=2,FCC=4)', t: 'number', v: '4' }, { k: 'M', l: 'Molar Mass (g/mol)', t: 'number', v: '63.55' }, { k: 'a', l: 'Lattice Constant a (pm)', t: 'number', v: '361' }], run: (v) => {
    const aCm = num(v.a, 361) * 1e-10;
    const rho = safeDiv(num(v.Z, 4) * num(v.M, 63.55), NA * Math.pow(aCm, 3));
    return `Theoretical Density: ${fmt(rho, 4)} g/cm³ (${fmt(rho * 1000, 1)} kg/m³)`;
  } });

  add({ id: 'b15-phy-diffraction-grating', group: 'Physics', cat: 'physics', name: 'Diffraction Grating Angle', desc: 'Calculate diffraction angle θ for order m using d sin θ = mλ.', fields: [{ k: 'd', l: 'Lines per mm', t: 'number', v: '600' }, { k: 'lam', l: 'Wavelength λ (nm)', t: 'number', v: '532' }, { k: 'm', l: 'Order m', t: 'number', v: '1' }], run: (v) => {
    const dNm = 1e6 / Math.max(1, num(v.d, 600));
    const sinT = (num(v.m, 1) * num(v.lam, 532)) / dNm;
    if (Math.abs(sinT) > 1) return `No real diffraction order m=${v.m} (sin θ = ${fmt(sinT, 3)} > 1).`;
    return `Grating Spacing d: ${fmt(dNm, 2)} nm\nDiffraction Angle θ: ${fmt(Math.asin(sinT) * 180 / Math.PI, 3)}°`;
  } });

  add({ id: 'b15-phy-malus-law', group: 'Physics', cat: 'physics', name: 'Malus Law Polarizer Calculator', desc: 'Calculate transmitted light intensity I = I0 cos²θ.', fields: [{ k: 'I0', l: 'Initial Intensity I0 (W/m²)', t: 'number', v: '100' }, { k: 'angle', l: 'Polarizer Angle θ (°)', t: 'number', v: '30' }], run: (v) => {
    const I = num(v.I0, 100) * Math.pow(Math.cos(num(v.angle, 30) * Math.PI / 180), 2);
    return `Transmitted Intensity I: ${fmt(I, 4)} W/m² (${fmt(safeDiv(I, num(v.I0, 100)) * 100, 2)}%)`;
  } });

  add({ id: 'b15-phy-coulomb-force', group: 'Physics', cat: 'physics', name: 'Coulomb Electric Force Calculator', desc: 'Compute electrostatic force magnitude between two point charges.', fields: [{ k: 'q1', l: 'Charge q1 (µC)', t: 'number', v: '5' }, { k: 'q2', l: 'Charge q2 (µC)', t: 'number', v: '-3' }, { k: 'r', l: 'Distance r (m)', t: 'number', v: '0.2' }], run: (v) => {
    const k = 1 / (4 * Math.PI * eps0);
    const F = k * (num(v.q1, 5) * 1e-6) * (num(v.q2, -3) * 1e-6) / Math.max(1e-12, Math.pow(num(v.r, 0.2), 2));
    return `Force F: ${fmt(Math.abs(F), 4)} N (${F < 0 ? 'Attractive' : 'Repulsive'})`;
  } });

  add({ id: 'b15-phy-entropy-microstates', group: 'Physics', cat: 'physics', name: 'Boltzmann Entropy S = k ln Ω', desc: 'Compute statistical entropy from the number of microstates Ω.', fields: [{ k: 'log10Omega', l: 'log₁₀(Ω) exponent', t: 'number', v: '23' }], run: (v) => {
    const S = kB * num(v.log10Omega, 23) * Math.LN10;
    return `Entropy S: ${fmt(S, 6)} J/K\nDimensionless S/kB: ${fmt(num(v.log10Omega, 23) * Math.LN10, 4)}`;
  } });

  add({ id: 'b15-phy-error-propagation', group: 'Physics', cat: 'physics', name: 'Error Propagation Calculator', desc: 'Propagate uncertainty for A+B, A-B, A×B, and A÷B.', fields: [{ k: 'a', l: 'A', t: 'number', v: '10' }, { k: 'da', l: '± δA', t: 'number', v: '0.2' }, { k: 'b', l: 'B', t: 'number', v: '4' }, { k: 'db', l: '± δB', t: 'number', v: '0.1' }], run: (v) => {
    const a = num(v.a, 10), da = Math.abs(num(v.da, 0.2)), b = num(v.b, 4), db = Math.abs(num(v.db, 0.1));
    const dAdd = Math.hypot(da, db);
    const rel = Math.hypot(safeDiv(da, a), safeDiv(db, b));
    return `A + B = ${fmt(a + b, 4)} ± ${fmt(dAdd, 4)}\nA - B = ${fmt(a - b, 4)} ± ${fmt(dAdd, 4)}\nA × B = ${fmt(a * b, 4)} ± ${fmt(Math.abs(a * b) * rel, 4)}\nA ÷ B = ${fmt(safeDiv(a, b), 4)} ± ${fmt(Math.abs(safeDiv(a, b)) * rel, 4)}`;
  } });

  add({ id: 'b15-phy-exoplanet-hz', group: 'Physics', cat: 'physics', name: 'Exoplanet Habitable Zone Calculator', desc: 'Estimate conservative inner and outer habitable zone radii in AU.', fields: [{ k: 'lum', l: 'Star Luminosity (L☉)', t: 'number', v: '1' }], run: (v) => {
    const L = Math.max(0.0001, num(v.lum, 1));
    return `Inner Edge (runaway greenhouse): ${fmt(Math.sqrt(L / 1.1), 3)} AU\nOuter Edge (max greenhouse): ${fmt(Math.sqrt(L / 0.53), 3)} AU`;
  } });

  add({ id: 'b15-phy-eye-optics', group: 'Physics', cat: 'physics', name: 'Eyeglass Diopter & Focal Length', desc: 'Convert lens power (diopters) to focal length and estimate Rx correction.', fields: [{ k: 'D', l: 'Lens Power (diopters D)', t: 'number', v: '-2.5' }], run: (v) => {
    const D = num(v.D, -2.5);
    return `Focal Length: ${D === 0 ? '∞' : fmt(100 / D, 2) + ' cm'}\nType: ${D < 0 ? 'Diverging (Myopia / nearsighted)' : D > 0 ? 'Converging (Hyperopia / farsighted)' : 'Plano (no power)'}`;
  } });

  add({ id: 'b15-phy-fiber-optics', group: 'Physics', cat: 'physics', name: 'Fiber Optics NA & V-Number', desc: 'Calculate numerical aperture, acceptance angle, and V-number.', fields: [{ k: 'n1', l: 'Core Index n1', t: 'number', v: '1.48' }, { k: 'n2', l: 'Cladding Index n2', t: 'number', v: '1.46' }, { k: 'a', l: 'Core Radius (µm)', t: 'number', v: '4.5' }, { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: '1550' }], run: (v) => {
    const n1 = num(v.n1, 1.48), n2 = num(v.n2, 1.46);
    if (n1 <= n2) return 'Core index n1 must exceed cladding index n2.';
    const NAval = Math.sqrt(n1 * n1 - n2 * n2);
    const acc = Math.asin(clamp(NAval, 0, 1)) * 180 / Math.PI;
    const V = (2 * Math.PI * (num(v.a, 4.5) * 1e-6) * NAval) / (num(v.lam, 1550) * 1e-9);
    return `Numerical Aperture (NA): ${fmt(NAval, 4)}\nAcceptance Half-Angle: ${fmt(acc, 2)}°\nV-Number: ${fmt(V, 3)} (${V < 2.405 ? 'Single-Mode' : 'Multi-Mode'})`;
  } });

  add({ id: 'b15-phy-airfoil-lift', group: 'Physics', cat: 'physics', name: 'Airfoil Lift & Stall Speed', desc: 'Calculate aerodynamic lift force and approximate stall speed.', fields: [{ k: 'rho', l: 'Air Density (kg/m³)', t: 'number', v: '1.225' }, { k: 'S', l: 'Wing Area (m²)', t: 'number', v: '16' }, { k: 'CL', l: 'Lift Coefficient CL', t: 'number', v: '1.2' }, { k: 'vel', l: 'Airspeed (m/s)', t: 'number', v: '40' }], run: (v) => {
    const L = 0.5 * num(v.rho, 1.225) * Math.pow(num(v.vel, 40), 2) * num(v.S, 16) * num(v.CL, 1.2);
    return `Lift Force: ${fmt(L, 2)} N (${fmt(L / g0, 1)} kgf)`;
  } });

  add({ id: 'b15-phy-fluid-reynolds', group: 'Physics', cat: 'physics', name: 'Reynolds Number & Flow Regime', desc: 'Determine laminar, transitional, or turbulent pipe flow.', fields: [{ k: 'rho', l: 'Density (kg/m³)', t: 'number', v: '998' }, { k: 'vel', l: 'Velocity (m/s)', t: 'number', v: '1.5' }, { k: 'D', l: 'Pipe Diameter (m)', t: 'number', v: '0.05' }, { k: 'mu', l: 'Dynamic Viscosity (Pa·s)', t: 'number', v: '0.001' }], run: (v) => {
    const Re = safeDiv(num(v.rho, 998) * num(v.vel, 1.5) * num(v.D, 0.05), num(v.mu, 0.001));
    const reg = Re < 2300 ? 'Laminar' : Re <= 4000 ? 'Transitional' : 'Turbulent';
    return `Reynolds Number (Re): ${fmt(Re, 1)}\nFlow Regime: ${reg}`;
  } });

  add({ id: 'b15-phy-bernoulli-torricelli', group: 'Physics', cat: 'physics', name: 'Torricelli Tank Drain Velocity', desc: 'Calculate exit jet speed from a tank under gravity.', fields: [{ k: 'h', l: 'Fluid Head h (m)', t: 'number', v: '3' }], run: (v) => `Exit Velocity v = √(2gh): ${fmt(Math.sqrt(2 * g0 * Math.max(0, num(v.h, 3))), 4)} m/s` });

  add({ id: 'b15-phy-buoyancy', group: 'Physics', cat: 'physics', name: 'Buoyancy Force Calculator', desc: 'Calculate Archimedes upward buoyant force and apparent weight.', fields: [{ k: 'rho', l: 'Fluid Density (kg/m³)', t: 'number', v: '1000' }, { k: 'vol', l: 'Displaced Volume (L)', t: 'number', v: '5' }, { k: 'mass', l: 'Object Mass (kg)', t: 'number', v: '8' }], run: (v) => {
    const Fb = num(v.rho, 1000) * (num(v.vol, 5) / 1000) * g0;
    const W = num(v.mass, 8) * g0;
    return `Buoyant Force: ${fmt(Fb, 2)} N\nApparent Weight: ${fmt(W - Fb, 2)} N (${W > Fb ? 'Sinks' : 'Floats'})`;
  } });

  add({ id: 'b15-phy-debroglie', group: 'Physics', cat: 'physics', name: 'de Broglie Wavelength Calculator', desc: 'Calculate matter-wave wavelength λ = h / (mv).', fields: [{ k: 'm', l: 'Mass (kg, e-=9.11e-31)', t: 'number', v: '9.109e-31' }, { k: 'vel', l: 'Velocity (m/s)', t: 'number', v: '1e6' }], run: (v) => {
    const lam = safeDiv(h, num(v.m, me) * num(v.vel, 1e6));
    return `de Broglie λ: ${fmt(lam, 4)} m (${fmt(lam * 1e9, 5)} nm)`;
  } });

  add({ id: 'b15-phy-doppler-sound', group: 'Physics', cat: 'physics', name: 'Doppler Shift (Sound) Calculator', desc: 'Compute observed acoustic frequency with moving source/observer.', fields: [{ k: 'f0', l: 'Source Freq (Hz)', t: 'number', v: '440' }, { k: 'vo', l: 'Observer Speed toward (+, m/s)', t: 'number', v: '0' }, { k: 'vs', l: 'Source Speed toward (+, m/s)', t: 'number', v: '20' }, { k: 'vsound', l: 'Sound Speed (m/s)', t: 'number', v: '343' }], run: (v) => {
    const f = num(v.f0, 440) * safeDiv(num(v.vsound, 343) + num(v.vo, 0), num(v.vsound, 343) - num(v.vs, 20));
    return `Observed Frequency: ${fmt(f, 2)} Hz (Δf = ${fmt(f - num(v.f0, 440), 2)} Hz)`;
  } });

  add({ id: 'b15-phy-escape-velocity', group: 'Physics', cat: 'physics', name: 'Escape Velocity Calculator', desc: 'Calculate gravitational escape speed v = √(2GM/R).', fields: [{ k: 'M', l: 'Planet Mass (kg)', t: 'number', v: '5.972e24' }, { k: 'R', l: 'Planet Radius (km)', t: 'number', v: '6371' }], run: (v) => {
    const ve = Math.sqrt(safeDiv(2 * G * num(v.M, 5.972e24), num(v.R, 6371) * 1000));
    return `Escape Velocity: ${fmt(ve / 1000, 3)} km/s (${fmt(ve, 1)} m/s)`;
  } });

  add({ id: 'b15-phy-geostationary-orbit', group: 'Physics', cat: 'physics', name: 'Geostationary Orbit Radius', desc: 'Calculate circular orbit altitude and speed for any orbital period.', fields: [{ k: 'M', l: 'Central Mass (kg)', t: 'number', v: '5.972e24' }, { k: 'T', l: 'Orbital Period (hours)', t: 'number', v: '23.9345' }], run: (v) => {
    const T = num(v.T, 23.9345) * 3600;
    const r = Math.cbrt(G * num(v.M, 5.972e24) * T * T / (4 * Math.PI * Math.PI));
    const speed = 2 * Math.PI * r / T;
    return `Orbit Radius r: ${fmt(r / 1000, 2)} km\nAltitude above Earth (6371 km): ${fmt(r / 1000 - 6371, 2)} km\nOrbital Speed: ${fmt(speed / 1000, 3)} km/s`;
  } });

  add({ id: 'b15-phy-hookes-spring', group: 'Physics', cat: 'physics', name: 'Hookes Law & Spring Energy', desc: 'Calculate spring restoring force, elastic energy, and oscillation period.', fields: [{ k: 'k', l: 'Spring Constant k (N/m)', t: 'number', v: '200' }, { k: 'x', l: 'Extension x (m)', t: 'number', v: '0.15' }, { k: 'm', l: 'Attached Mass (kg)', t: 'number', v: '2' }], run: (v) => {
    const k = num(v.k, 200), x = num(v.x, 0.15), m = Math.max(0.001, num(v.m, 2));
    return `Restoring Force F: ${fmt(k * x, 3)} N\nPotential Energy: ${fmt(0.5 * k * x * x, 4)} J\nSHM Period T: ${fmt(2 * Math.PI * Math.sqrt(m / k), 4)} s`;
  } });

  add({ id: 'b15-phy-ideal-pendulum', group: 'Physics', cat: 'physics', name: 'Simple Pendulum Period Calculator', desc: 'Calculate small-angle oscillation period and frequency.', fields: [{ k: 'L', l: 'Length L (m)', t: 'number', v: '1' }, { k: 'g', l: 'Gravity g (m/s²)', t: 'number', v: '9.80665' }], run: (v) => {
    const T = 2 * Math.PI * Math.sqrt(safeDiv(Math.max(0, num(v.L, 1)), Math.max(0.01, num(v.g, g0))));
    return `Period T: ${fmt(T, 4)} s\nFrequency f: ${fmt(safeDiv(1, T), 4)} Hz`;
  } });

  add({ id: 'b15-phy-lorentz-gamma', group: 'Physics', cat: 'physics', name: 'Special Relativity Lorentz Factor', desc: 'Compute γ, time dilation, and length contraction from β = v/c.', fields: [{ k: 'beta', l: 'Speed fraction β = v/c (0-0.9999)', t: 'number', v: '0.8' }], run: (v) => {
    const b = clamp(Math.abs(num(v.beta, 0.8)), 0, 0.999999);
    const gamma = 1 / Math.sqrt(1 - b * b);
    return `Lorentz Factor γ: ${fmt(gamma, 5)}\nTime Dilation (Δt/Δt0): ${fmt(gamma, 5)}×\nLength Contraction (L/L0): ${fmt(1 / gamma, 5)}×`;
  } });

  add({ id: 'b15-phy-photon-energy', group: 'Physics', cat: 'physics', name: 'Photon Energy & Frequency', desc: 'Convert wavelength (nm) to photon energy (J and eV) and frequency.', fields: [{ k: 'lam', l: 'Wavelength λ (nm)', t: 'number', v: '500' }], run: (v) => {
    const lam = Math.max(1e-6, num(v.lam, 500)) * 1e-9;
    const f = c / lam, E = h * f;
    return `Frequency: ${fmt(f, 3)} Hz\nEnergy: ${fmt(E, 4)} J = ${fmt(E / qe, 4)} eV`;
  } });

  add({ id: 'b15-phy-projectile-range', group: 'Physics', cat: 'physics', name: 'Projectile Motion Calculator', desc: 'Compute range, max height, and flight time for level ground launch.', fields: [{ k: 'v0', l: 'Launch Speed (m/s)', t: 'number', v: '25' }, { k: 'deg', l: 'Angle (°)', t: 'number', v: '45' }], run: (v) => {
    const v0 = num(v.v0, 25), th = num(v.deg, 45) * Math.PI / 180;
    const T = 2 * v0 * Math.sin(th) / g0;
    const H = Math.pow(v0 * Math.sin(th), 2) / (2 * g0);
    const Rg = v0 * v0 * Math.sin(2 * th) / g0;
    return `Flight Time: ${fmt(T, 3)} s\nMax Height: ${fmt(H, 3)} m\nRange: ${fmt(Rg, 3)} m`;
  } });

  add({ id: 'b15-phy-rc-time-constant', group: 'Physics', cat: 'physics', name: 'RC Circuit Time Constant', desc: 'Calculate τ = RC, cutoff frequency, and 5τ charge time.', fields: [{ k: 'Rohm', l: 'Resistance R (Ω)', t: 'number', v: '10000' }, { k: 'CuF', l: 'Capacitance C (µF)', t: 'number', v: '47' }], run: (v) => {
    const tau = num(v.Rohm, 10000) * num(v.CuF, 47) * 1e-6;
    return `Time Constant τ: ${fmt(tau, 5)} s (${fmt(tau * 1000, 2)} ms)\n99% Charge (5τ): ${fmt(tau * 5, 5)} s\nCutoff Freq fc: ${fmt(safeDiv(1, 2 * Math.PI * tau), 3)} Hz`;
  } });

  add({ id: 'b15-phy-snells-law', group: 'Physics', cat: 'physics', name: 'Snells Law & Critical Angle', desc: 'Calculate refracted angle and total internal reflection critical angle.', fields: [{ k: 'n1', l: 'Index n1', t: 'number', v: '1.5' }, { k: 'n2', l: 'Index n2', t: 'number', v: '1.0' }, { k: 'th1', l: 'Incident Angle θ1 (°)', t: 'number', v: '30' }], run: (v) => {
    const n1 = num(v.n1, 1.5), n2 = num(v.n2, 1.0), s2 = (n1 / n2) * Math.sin(num(v.th1, 30) * Math.PI / 180);
    const crit = n1 > n2 ? `${fmt(Math.asin(n2 / n1) * 180 / Math.PI, 2)}°` : 'None (n1 ≤ n2)';
    return Math.abs(s2) > 1 ? `Total Internal Reflection! Critical angle: ${crit}` : `Refracted Angle θ2: ${fmt(Math.asin(s2) * 180 / Math.PI, 3)}°\nCritical Angle: ${crit}`;
  } });

  add({ id: 'b15-phy-thin-lens', group: 'Physics', cat: 'physics', name: 'Thin Lens Equation Calculator', desc: 'Solve image distance and magnification using 1/f = 1/do + 1/di.', fields: [{ k: 'f', l: 'Focal Length f (cm)', t: 'number', v: '15' }, { k: 'do', l: 'Object Distance do (cm)', t: 'number', v: '40' }], run: (v) => {
    const inv = safeDiv(1, num(v.f, 15)) - safeDiv(1, num(v.do, 40));
    const di = inv === 0 ? Infinity : 1 / inv;
    const M = Number.isFinite(di) ? -di / num(v.do, 40) : Infinity;
    return `Image Distance di: ${Number.isFinite(di) ? fmt(di, 3) + ' cm' : '∞'}\nMagnification M: ${Number.isFinite(M) ? fmt(M, 3) + '×' : '∞'}\nNature: ${di > 0 ? 'Real, Inverted' : 'Virtual, Upright'}`;
  } });

  add({ id: 'b15-phy-sound-intensity-db', group: 'Physics', cat: 'physics', name: 'Sound Intensity Level (dB)', desc: 'Convert acoustic intensity (W/m²) to decibels and vice versa.', fields: [{ k: 'I', l: 'Intensity I (W/m²)', t: 'number', v: '1e-5' }], run: (v) => `Sound Level: ${fmt(10 * Math.log10(Math.max(1e-18, num(v.I, 1e-5)) / 1e-12), 2)} dB SPL` });

  add({ id: 'b15-phy-free-fall', group: 'Physics', cat: 'physics', name: 'Free Fall Drop Calculator', desc: 'Compute impact speed and fall time from drop height.', fields: [{ k: 'h', l: 'Height (m)', t: 'number', v: '20' }], run: (v) => {
    const H = Math.max(0, num(v.h, 20));
    return `Fall Time: ${fmt(Math.sqrt(2 * H / g0), 3)} s\nImpact Velocity: ${fmt(Math.sqrt(2 * g0 * H), 3)} m/s (${fmt(Math.sqrt(2 * g0 * H) * 3.6, 1)} km/h)`;
  } });

  add({ id: 'b15-phy-ohms-power', group: 'Physics', cat: 'physics', name: 'Ohms Law & Power Solver', desc: 'Given Voltage and Resistance, compute Current and Power.', fields: [{ k: 'V', l: 'Voltage (V)', t: 'number', v: '12' }, { k: 'Rohm', l: 'Resistance (Ω)', t: 'number', v: '4.7' }], run: (v) => {
    const I = safeDiv(num(v.V, 12), num(v.Rohm, 4.7));
    return `Current I: ${fmt(I, 4)} A\nPower P: ${fmt(num(v.V, 12) * I, 4)} W`;
  } });

  // --- CHEMISTRY CALCULATORS (35) ---
  add({ id: 'b15-chem-atomic-structure', group: 'Chemistry', cat: 'chemistry', name: 'Atomic Structure Calculator', desc: 'Compute protons, neutrons, electrons, and charge from Z, A, and ion charge.', fields: [{ k: 'Z', l: 'Atomic Number Z', t: 'number', v: '17' }, { k: 'A', l: 'Mass Number A', t: 'number', v: '35' }, { k: 'chg', l: 'Ion Charge', t: 'number', v: '-1' }], run: (v) => {
    const Z = Math.round(num(v.Z, 17)), A = Math.round(num(v.A, 35)), chg = Math.round(num(v.chg, -1));
    return `Protons: ${Z}\nNeutrons: ${Math.max(0, A - Z)}\nElectrons: ${Math.max(0, Z - chg)}\nNet Charge: ${chg >= 0 ? '+' + chg : chg}`;
  } });

  add({ id: 'b15-chem-beer-lambert', group: 'Chemistry', cat: 'chemistry', name: 'Beer-Lambert Law Calculator', desc: 'Calculate absorbance A = εlc or solve concentration c.', fields: [{ k: 'eps', l: 'Molar Absorptivity ε (M⁻¹cm⁻¹)', t: 'number', v: '1200' }, { k: 'l', l: 'Path Length l (cm)', t: 'number', v: '1' }, { k: 'c', l: 'Concentration c (mM)', t: 'number', v: '0.5' }], run: (v) => {
    const A = num(v.eps, 1200) * num(v.l, 1) * (num(v.c, 0.5) * 1e-3);
    const T = Math.pow(10, -A) * 100;
    return `Absorbance A: ${fmt(A, 4)}\nTransmittance %T: ${fmt(T, 2)}%`;
  } });

  add({ id: 'b15-chem-bond-polarity', group: 'Chemistry', cat: 'chemistry', name: 'Bond Polarity & % Ionic Character', desc: 'Compute Pauling electronegativity difference ΔEN and bond classification.', fields: [{ k: 'en1', l: 'Electronegativity 1', t: 'number', v: '3.44' }, { k: 'en2', l: 'Electronegativity 2', t: 'number', v: '2.20' }], run: (v) => {
    const d = Math.abs(num(v.en1, 3.44) - num(v.en2, 2.2));
    const ionicPct = (1 - Math.exp(-0.25 * d * d)) * 100;
    const type = d < 0.4 ? 'Nonpolar Covalent' : d < 1.7 ? 'Polar Covalent' : 'Ionic';
    return `ΔEN: ${fmt(d, 3)}\n% Ionic Character (Pauling): ${fmt(ionicPct, 2)}%\nBond Type: ${type}`;
  } });

  add({ id: 'b15-chem-buffer-hh', group: 'Chemistry', cat: 'chemistry', name: 'Buffer pH (Henderson-Hasselbalch)', desc: 'Calculate buffer pH from pKa, conjugate base [A⁻], and weak acid [HA].', fields: [{ k: 'pKa', l: 'pKa', t: 'number', v: '4.76' }, { k: 'base', l: '[A⁻] Concentration (M)', t: 'number', v: '0.15' }, { k: 'acid', l: '[HA] Concentration (M)', t: 'number', v: '0.10' }], run: (v) => {
    const pH = num(v.pKa, 4.76) + Math.log10(safeDiv(Math.max(1e-12, num(v.base, 0.15)), Math.max(1e-12, num(v.acid, 0.1))));
    return `Buffer pH: ${fmt(pH, 3)}\nBuffer pOH: ${fmt(14 - pH, 3)}`;
  } });

  add({ id: 'b15-chem-colligative', group: 'Chemistry', cat: 'chemistry', name: 'Colligative Properties Calculator', desc: 'Compute freezing point depression, boiling point elevation, and osmotic pressure.', fields: [{ k: 'i', l: 'van t Hoff Factor i', t: 'number', v: '2' }, { k: 'm', l: 'Molality m (mol/kg)', t: 'number', v: '0.5' }, { k: 'T', l: 'Temperature (K)', t: 'number', v: '298.15' }], run: (v) => {
    const i = num(v.i, 2), m = num(v.m, 0.5), T = num(v.T, 298.15);
    const dTf = i * 1.86 * m, dTb = i * 0.512 * m, piAtm = (i * m * R * T) / 101.325;
    return `Water ΔTf: -${fmt(dTf, 3)} °C (FP: ${fmt(-dTf, 3)} °C)\nWater ΔTb: +${fmt(dTb, 3)} °C (BP: ${fmt(100 + dTb, 3)} °C)\nApprox Osmotic Pressure: ${fmt(piAtm, 2)} atm`;
  } });

  add({ id: 'b15-chem-conductivity', group: 'Chemistry', cat: 'chemistry', name: 'Molar Conductivity Calculator', desc: 'Compute molar conductivity Λm = κ / c and cell constant.', fields: [{ k: 'kappa', l: 'Conductivity κ (mS/cm)', t: 'number', v: '1.28' }, { k: 'c', l: 'Concentration (M)', t: 'number', v: '0.01' }], run: (v) => {
    const lam = safeDiv(num(v.kappa, 1.28), num(v.c, 0.01));
    return `Molar Conductivity Λm: ${fmt(lam, 3)} S·cm²/mol`;
  } });

  add({ id: 'b15-chem-enzyme-mm', group: 'Chemistry', cat: 'chemistry', name: 'Michaelis-Menten Enzyme Kinetics', desc: 'Calculate reaction velocity v and saturation fraction from [S], Km, and Vmax.', fields: [{ k: 'vmax', l: 'Vmax (µM/s)', t: 'number', v: '100' }, { k: 'km', l: 'Km (µM)', t: 'number', v: '25' }, { k: 's', l: 'Substrate [S] (µM)', t: 'number', v: '50' }], run: (v) => {
    const S = Math.max(0, num(v.s, 50)), Km = Math.max(1e-9, num(v.km, 25)), Vm = num(v.vmax, 100);
    const vel = Vm * S / (Km + S);
    return `Reaction Velocity v: ${fmt(vel, 3)} µM/s\nSaturation (v/Vmax): ${fmt(safeDiv(vel, Vm) * 100, 2)}%`;
  } });

  add({ id: 'b15-chem-kc-to-kp', group: 'Chemistry', cat: 'chemistry', name: 'Equilibrium Kc to Kp Converter', desc: 'Convert between Kc and Kp using Kp = Kc (RT)^Δn.', fields: [{ k: 'kc', l: 'Kc', t: 'number', v: '0.5' }, { k: 'T', l: 'Temperature (K)', t: 'number', v: '500' }, { k: 'dn', l: 'Δn (gas moles prod - react)', t: 'number', v: '1' }], run: (v) => {
    const kp = num(v.kc, 0.5) * Math.pow(0.082057 * num(v.T, 500), num(v.dn, 1));
    return `Kp (atm): ${fmt(kp, 5)}\nRT factor: ${fmt(0.082057 * num(v.T, 500), 4)} L·atm/mol`;
  } });

  add({ id: 'b15-chem-extraction', group: 'Chemistry', cat: 'chemistry', name: 'Liquid-Liquid Extraction Efficiency', desc: 'Compute fraction remaining in aqueous phase after n extractions.', fields: [{ k: 'K', l: 'Partition Coefficient K (org/aq)', t: 'number', v: '4' }, { k: 'vaq', l: 'Aqueous Vol (mL)', t: 'number', v: '100' }, { k: 'vorg', l: 'Organic Vol per step (mL)', t: 'number', v: '25' }, { k: 'n', l: 'Number of Extractions n', t: 'number', v: '3' }], run: (v) => {
    const frac = Math.pow(safeDiv(num(v.vaq, 100), num(v.vaq, 100) + num(v.K, 4) * num(v.vorg, 25)), Math.max(1, Math.round(num(v.n, 3))));
    return `Remaining in Aqueous: ${fmt(frac * 100, 2)}%\nExtracted into Organic: ${fmt((1 - frac) * 100, 2)}%`;
  } });

  add({ id: 'b15-chem-ksp-solubility', group: 'Chemistry', cat: 'chemistry', name: 'Ksp Molar Solubility (AB / AB2)', desc: 'Calculate molar solubility s from solubility product Ksp.', fields: [{ k: 'ksp', l: 'Ksp (e.g. 1.8e-10)', t: 'number', v: '1.8e-10' }, { k: 'type', l: 'Salt Type', t: 'select', v: 'AB', opts: [['AB','AB (s² = Ksp)'],['AB2','AB2 (4s³ = Ksp)'],['AB3','AB3 (27s⁴ = Ksp)']] }], run: (v) => {
    const K = Math.max(0, num(v.ksp, 1.8e-10));
    const s = v.type === 'AB2' ? Math.cbrt(K / 4) : v.type === 'AB3' ? Math.pow(K / 27, 0.25) : Math.sqrt(K);
    return `Molar Solubility s: ${fmt(s, 5)} M`;
  } });

  add({ id: 'b15-chem-ph-weak-acid', group: 'Chemistry', cat: 'chemistry', name: 'Weak Acid pH Calculator', desc: 'Calculate pH of a weak monoprotic acid using Ka and concentration.', fields: [{ k: 'ka', l: 'Ka (e.g. 1.8e-5)', t: 'number', v: '1.8e-5' }, { k: 'c', l: 'Initial Conc [HA] (M)', t: 'number', v: '0.1' }], run: (v) => {
    const Ka = Math.max(0, num(v.ka, 1.8e-5)), C = Math.max(1e-12, num(v.c, 0.1));
    const H = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2;
    const pH = -Math.log10(Math.max(1e-14, H));
    return `[H⁺]: ${fmt(H, 5)} M\npH: ${fmt(pH, 3)}\n% Dissociation: ${fmt((H / C) * 100, 2)}%`;
  } });

  add({ id: 'b15-chem-thermochem-gibbs', group: 'Chemistry', cat: 'chemistry', name: 'Gibbs Free Energy ΔG = ΔH - TΔS', desc: 'Calculate ΔG, equilibrium constant K, and spontaneity.', fields: [{ k: 'dH', l: 'ΔH (kJ/mol)', t: 'number', v: '-92.4' }, { k: 'dS', l: 'ΔS (J/mol·K)', t: 'number', v: '-198.8' }, { k: 'T', l: 'Temperature (K)', t: 'number', v: '298.15' }], run: (v) => {
    const dG = num(v.dH, -92.4) - num(v.T, 298.15) * (num(v.dS, -198.8) / 1000);
    const lnK = (-dG * 1000) / (R * num(v.T, 298.15));
    return `ΔG: ${fmt(dG, 3)} kJ/mol (${dG < 0 ? 'Spontaneous' : dG > 0 ? 'Non-spontaneous' : 'Equilibrium'})\nln(K): ${fmt(lnK, 3)} | K ≈ ${Math.abs(lnK) < 60 ? fmt(Math.exp(lnK), 3) : 'exp(' + fmt(lnK, 1) + ')'}`;
  } });

  add({ id: 'b15-chem-ideal-gas', group: 'Chemistry', cat: 'chemistry', name: 'Ideal Gas Law (PV = nRT)', desc: 'Calculate pressure P (atm) from n, V, and T.', fields: [{ k: 'n', l: 'Moles n', t: 'number', v: '1' }, { k: 'V', l: 'Volume V (L)', t: 'number', v: '22.414' }, { k: 'T', l: 'Temperature T (K)', t: 'number', v: '273.15' }], run: (v) => {
    const P = safeDiv(num(v.n, 1) * 0.082057366 * num(v.T, 273.15), num(v.V, 22.414));
    return `Pressure P: ${fmt(P, 4)} atm (${fmt(P * 101.325, 2)} kPa)`;
  } });

  add({ id: 'b15-chem-nernst', group: 'Chemistry', cat: 'chemistry', name: 'Nernst Equation Cell Potential', desc: 'Calculate electrochemical cell potential E at temperature T.', fields: [{ k: 'E0', l: 'Standard E° (V)', t: 'number', v: '1.10' }, { k: 'n', l: 'Electrons n', t: 'number', v: '2' }, { k: 'Q', l: 'Reaction Quotient Q', t: 'number', v: '0.01' }, { k: 'T', l: 'Temp T (K)', t: 'number', v: '298.15' }], run: (v) => {
    const E = num(v.E0, 1.1) - (R * num(v.T, 298.15)) / (Math.max(1, num(v.n, 2)) * Fconst) * Math.log(Math.max(1e-30, num(v.Q, 0.01)));
    return `Cell Potential E: ${fmt(E, 4)} V`;
  } });

  add({ id: 'b15-chem-faraday-electrolysis', group: 'Chemistry', cat: 'chemistry', name: 'Faraday Electrolysis Mass Calculator', desc: 'Compute grams of metal deposited by current I over time t.', fields: [{ k: 'I', l: 'Current I (A)', t: 'number', v: '5' }, { k: 't', l: 'Time (minutes)', t: 'number', v: '30' }, { k: 'M', l: 'Molar Mass (g/mol)', t: 'number', v: '63.55' }, { k: 'n', l: 'Electrons n per ion', t: 'number', v: '2' }], run: (v) => {
    const Q = num(v.I, 5) * num(v.t, 30) * 60;
    const moles = Q / (Math.max(1, num(v.n, 2)) * Fconst);
    return `Charge Q: ${fmt(Q, 1)} C\nMoles Deposited: ${fmt(moles, 5)} mol\nMass Deposited: ${fmt(moles * num(v.M, 63.55), 4)} g`;
  } });

  add({ id: 'b15-chem-dilution-c1v1', group: 'Chemistry', cat: 'chemistry', name: 'Dilution Calculator (C1V1 = C2V2)', desc: 'Find stock volume V1 required to prepare final volume V2 at concentration C2.', fields: [{ k: 'c1', l: 'Stock Conc C1', t: 'number', v: '10' }, { k: 'c2', l: 'Target Conc C2', t: 'number', v: '2' }, { k: 'v2', l: 'Target Volume V2 (mL)', t: 'number', v: '250' }], run: (v) => {
    const v1 = safeDiv(num(v.c2, 2) * num(v.v2, 250), num(v.c1, 10));
    return `Stock Volume V1: ${fmt(v1, 3)} mL\nDiluent (solvent) to add: ${fmt(Math.max(0, num(v.v2, 250) - v1), 3)} mL`;
  } });

  add({ id: 'b15-chem-arrhenius', group: 'Chemistry', cat: 'chemistry', name: 'Arrhenius Rate Constant Calculator', desc: 'Compute k = A exp(-Ea / RT).', fields: [{ k: 'A', l: 'Pre-exponential A (s⁻¹)', t: 'number', v: '1e13' }, { k: 'Ea', l: 'Activation Energy Ea (kJ/mol)', t: 'number', v: '75' }, { k: 'T', l: 'Temp T (K)', t: 'number', v: '300' }], run: (v) => {
    const k = num(v.A, 1e13) * Math.exp((-num(v.Ea, 75) * 1000) / (R * Math.max(1, num(v.T, 300))));
    return `Rate Constant k: ${fmt(k, 5)} s⁻¹`;
  } });

  add({ id: 'b15-chem-half-life', group: 'Chemistry', cat: 'chemistry', name: 'First-Order Half-Life & Decay', desc: 'Compute remaining quantity after elapsed time t.', fields: [{ k: 'n0', l: 'Initial Amount N0', t: 'number', v: '100' }, { k: 'tHalf', l: 'Half-Life t½', t: 'number', v: '5730' }, { k: 't', l: 'Elapsed Time t', t: 'number', v: '11460' }], run: (v) => {
    const n = num(v.n0, 100) * Math.pow(0.5, safeDiv(num(v.t, 11460), Math.max(1e-9, num(v.tHalf, 5730))));
    return `Remaining N(t): ${fmt(n, 4)}\nFraction Remaining: ${fmt(safeDiv(n, num(v.n0, 100)) * 100, 2)}%`;
  } });

  add({ id: 'b15-chem-antoine-vp', group: 'Chemistry', cat: 'chemistry', name: 'Antoine Vapor Pressure (Water)', desc: 'Compute water vapor pressure (mmHg & kPa) between 1°C and 100°C.', fields: [{ k: 'T', l: 'Temperature (°C)', t: 'number', v: '25' }], run: (v) => {
    const T = num(v.T, 25);
    const Pmm = Math.pow(10, 8.07131 - 1730.63 / (233.426 + T));
    return `Water Vapor Pressure: ${fmt(Pmm, 3)} mmHg (${fmt(Pmm * 0.133322, 3)} kPa)`;
  } });

  add({ id: 'b15-chem-polymer-mw', group: 'Chemistry', cat: 'chemistry', name: 'Polymer Dispersity & DP Calculator', desc: 'Calculate polydispersity index (Ð = Mw/Mn) and degree of polymerization.', fields: [{ k: 'Mn', l: 'Number-Avg Mn (g/mol)', t: 'number', v: '50000' }, { k: 'Mw', l: 'Weight-Avg Mw (g/mol)', t: 'number', v: '110000' }, { k: 'm0', l: 'Monomer Mass (g/mol)', t: 'number', v: '104.15' }], run: (v) => `Dispersity Ð (Mw/Mn): ${fmt(safeDiv(num(v.Mw, 110000), num(v.Mn, 50000)), 3)}\nDegree of Polymerization (DPn): ${fmt(safeDiv(num(v.Mn, 50000), num(v.m0, 104.15)), 1)}` });

  add({ id: 'b15-chem-percent-yield', group: 'Chemistry', cat: 'chemistry', name: 'Percent Yield Calculator', desc: 'Compute reaction percent yield from actual and theoretical mass.', fields: [{ k: 'act', l: 'Actual Yield (g)', t: 'number', v: '8.4' }, { k: 'theo', l: 'Theoretical Yield (g)', t: 'number', v: '10' }], run: (v) => `Percent Yield: ${fmt(safeDiv(num(v.act, 8.4), num(v.theo, 10)) * 100, 2)}%` });

  add({ id: 'b15-chem-atom-economy', group: 'Chemistry', cat: 'chemistry', name: 'Atom Economy Calculator', desc: 'Calculate green chemistry % atom economy.', fields: [{ k: 'prod', l: 'Desired Product Molar Mass', t: 'number', v: '180' }, { k: 'react', l: 'Total Reactants Molar Mass', t: 'number', v: '240' }], run: (v) => `Atom Economy: ${fmt(safeDiv(num(v.prod, 180), num(v.react, 240)) * 100, 2)}%` });

  add({ id: 'b15-chem-titration-normality', group: 'Chemistry', cat: 'chemistry', name: 'Acid-Base Titration Calculator', desc: 'Calculate unknown analyte molarity from titrant volume and molarity.', fields: [{ k: 'mt', l: 'Titrant Molarity (M)', t: 'number', v: '0.1' }, { k: 'vt', l: 'Titrant Volume (mL)', t: 'number', v: '24.5' }, { k: 'va', l: 'Analyte Volume (mL)', t: 'number', v: '25' }, { k: 'ratio', l: 'Mole Ratio (analyte/titrant)', t: 'number', v: '1' }], run: (v) => `Unknown Analyte Molarity: ${fmt(safeDiv(num(v.mt, 0.1) * num(v.vt, 24.5) * num(v.ratio, 1), num(v.va, 25)), 5)} M` });

  add({ id: 'b15-chem-ppm-ppb', group: 'Chemistry', cat: 'chemistry', name: 'Molarity to ppm / ppb Converter', desc: 'Convert solution molarity (M) and molar mass to ppm and ppb.', fields: [{ k: 'M', l: 'Molarity (M)', t: 'number', v: '0.001' }, { k: 'mw', l: 'Molar Mass (g/mol)', t: 'number', v: '58.44' }], run: (v) => {
    const mgL = num(v.M, 0.001) * num(v.mw, 58.44) * 1000;
    return `Concentration: ${fmt(mgL, 4)} ppm (mg/L)\nIn ppb: ${fmt(mgL * 1000, 2)} ppb (µg/L)`;
  } });

  add({ id: 'b15-chem-heat-q-mcat', group: 'Chemistry', cat: 'chemistry', name: 'Calorimetry Heat (q = mcΔT)', desc: 'Calculate heat absorbed or released in Joules and calories.', fields: [{ k: 'm', l: 'Mass (g)', t: 'number', v: '250' }, { k: 'cp', l: 'Specific Heat c (J/g·°C)', t: 'number', v: '4.184' }, { k: 'dT', l: 'Temperature Change ΔT (°C)', t: 'number', v: '15' }], run: (v) => {
    const q = num(v.m, 250) * num(v.cp, 4.184) * num(v.dT, 15);
    return `Heat q: ${fmt(q, 2)} J (${fmt(q / 1000, 4)} kJ)\nIn calories: ${fmt(q / 4.184, 2)} cal`;
  } });

  add({ id: 'b15-chem-water-hardness', group: 'Chemistry', cat: 'chemistry', name: 'EDTA Water Hardness Calculator', desc: 'Calculate total water hardness in ppm CaCO3.', fields: [{ k: 'm', l: 'EDTA Molarity (M)', t: 'number', v: '0.01' }, { k: 'vEdta', l: 'EDTA Volume (mL)', t: 'number', v: '12.5' }, { k: 'vSample', l: 'Water Sample (mL)', t: 'number', v: '50' }], run: (v) => {
    const ppm = safeDiv(num(v.m, 0.01) * num(v.vEdta, 12.5) * 100086, num(v.vSample, 50));
    const cls = ppm < 60 ? 'Soft' : ppm < 120 ? 'Moderately Hard' : ppm < 180 ? 'Hard' : 'Very Hard';
    return `Total Hardness: ${fmt(ppm, 2)} ppm CaCO3\nClassification: ${cls}`;
  } });

  add({ id: 'b15-chem-degree-unsaturation', group: 'Chemistry', cat: 'chemistry', name: 'Degree of Unsaturation (IHD / RDB)', desc: 'Calculate rings + double bonds from molecular formula C, H, N, X.', fields: [{ k: 'C', l: 'Carbons (C)', t: 'number', v: '6' }, { k: 'H', l: 'Hydrogens (H)', t: 'number', v: '6' }, { k: 'N', l: 'Nitrogens (N)', t: 'number', v: '0' }, { k: 'X', l: 'Halogens (F,Cl,Br,I)', t: 'number', v: '0' }], run: (v) => {
    const ihd = (2 * num(v.C, 6) + 2 + num(v.N, 0) - num(v.H, 6) - num(v.X, 0)) / 2;
    return `Degree of Unsaturation (IHD): ${fmt(ihd, 1)}`;
  } });

  add({ id: 'b15-chem-henderson-poh', group: 'Chemistry', cat: 'chemistry', name: 'Strong Base pH & pOH Calculator', desc: 'Calculate [OH⁻], pOH, and pH for a strong base solution.', fields: [{ k: 'c', l: '[OH⁻] Concentration (M)', t: 'number', v: '0.005' }], run: (v) => {
    const pOH = -Math.log10(Math.max(1e-14, num(v.c, 0.005)));
    return `pOH: ${fmt(pOH, 3)}\npH: ${fmt(14 - pOH, 3)}`;
  } });

  add({ id: 'b15-chem-van-der-waals', group: 'Chemistry', cat: 'chemistry', name: 'van der Waals Real Gas Pressure', desc: 'Compute real gas pressure with a and b corrections.', fields: [{ k: 'n', l: 'Moles n', t: 'number', v: '1' }, { k: 'V', l: 'Volume V (L)', t: 'number', v: '1' }, { k: 'T', l: 'Temp T (K)', t: 'number', v: '300' }, { k: 'a', l: 'Constant a (L²·atm/mol²)', t: 'number', v: '3.592' }, { k: 'b', l: 'Constant b (L/mol)', t: 'number', v: '0.0427' }], run: (v) => {
    const n = num(v.n, 1), V = num(v.V, 1), T = num(v.T, 300);
    const P = (n * 0.082057 * T) / Math.max(1e-9, V - n * num(v.b, 0.0427)) - (num(v.a, 3.592) * n * n) / Math.max(1e-9, V * V);
    return `Real Gas Pressure: ${fmt(P, 4)} atm`;
  } });

  add({ id: 'b15-chem-mass-percent', group: 'Chemistry', cat: 'chemistry', name: 'Mass Percent Solution Calculator', desc: 'Compute % w/w solute concentration.', fields: [{ k: 'solute', l: 'Solute Mass (g)', t: 'number', v: '15' }, { k: 'solvent', l: 'Solvent Mass (g)', t: 'number', v: '85' }], run: (v) => `Mass % (w/w): ${fmt(safeDiv(num(v.solute, 15), num(v.solute, 15) + num(v.solvent, 85)) * 100, 3)}%` });

  add({ id: 'b15-chem-crystal-field-cfse', group: 'Chemistry', cat: 'chemistry', name: 'Octahedral CFSE Calculator', desc: 'Calculate Crystal Field Stabilization Energy for t2g/eg electron counts.', fields: [{ k: 't2g', l: 't2g electrons (0-6)', t: 'number', v: '6' }, { k: 'eg', l: 'eg electrons (0-4)', t: 'number', v: '0' }, { k: 'pairs', l: 'Extra spin pairings', t: 'number', v: '2' }], run: (v) => {
    const cfse = -0.4 * num(v.t2g, 6) + 0.6 * num(v.eg, 0);
    return `CFSE: ${fmt(cfse, 2)} Δo + ${Math.round(num(v.pairs, 0))}P`;
  } });

  add({ id: 'b15-chem-bohr-radius', group: 'Chemistry', cat: 'chemistry', name: 'Hydrogen Bohr Orbit Energy', desc: 'Compute energy level En and orbit radius rn for principal quantum number n.', fields: [{ k: 'n', l: 'Quantum Number n (1+)', t: 'number', v: '2' }], run: (v) => {
    const n = Math.max(1, Math.round(num(v.n, 2)));
    return `Energy E_${n}: ${fmt(-13.6057 / (n * n), 4)} eV\nRadius r_${n}: ${fmt(0.529177 * n * n, 4)} Å`;
  } });

  add({ id: 'b15-chem-moles-from-mass', group: 'Chemistry', cat: 'chemistry', name: 'Mass to Moles & Molecules', desc: 'Convert sample mass (g) and molar mass to moles and particle count.', fields: [{ k: 'mass', l: 'Mass (g)', t: 'number', v: '18.015' }, { k: 'mw', l: 'Molar Mass (g/mol)', t: 'number', v: '18.015' }], run: (v) => {
    const mol = safeDiv(num(v.mass, 18.015), num(v.mw, 18.015));
    return `Moles: ${fmt(mol, 5)} mol\nParticles: ${fmt(mol * NA, 4)}`;
  } });

  add({ id: 'b15-chem-woodward-fieser-base', group: 'Chemistry', cat: 'chemistry', name: 'Woodward-Fieser Diene λmax', desc: 'Estimate UV-Vis λmax for conjugated dienes using base + substituent increments.', fields: [{ k: 'base', l: 'Diene Core', t: 'select', v: '214', opts: [['214','Acyclic / Heteroannular (214 nm)'],['253','Homoannular (253 nm)']] }, { k: 'ext', l: 'Extended Conjugation (+30 each)', t: 'number', v: '0' }, { k: 'alkyl', l: 'Alkyl/Ring Residue (+5 each)', t: 'number', v: '2' }, { k: 'exo', l: 'Exocyclic Double Bond (+5 each)', t: 'number', v: '1' }], run: (v) => {
    const lmax = num(v.base, 214) + num(v.ext, 0) * 30 + num(v.alkyl, 2) * 5 + num(v.exo, 1) * 5;
    return `Estimated λmax: ${fmt(lmax, 0)} nm`;
  } });

  add({ id: 'b15-chem-graham-effusion', group: 'Chemistry', cat: 'chemistry', name: 'Grahams Law of Effusion', desc: 'Compute relative effusion rate ratio of two gases from molar masses.', fields: [{ k: 'm1', l: 'Molar Mass Gas 1 (g/mol)', t: 'number', v: '4' }, { k: 'm2', l: 'Molar Mass Gas 2 (g/mol)', t: 'number', v: '32' }], run: (v) => `Rate1 / Rate2 = √(M2/M1): ${fmt(Math.sqrt(safeDiv(num(v.m2, 32), num(v.m1, 4))), 4)}×` });
})();
