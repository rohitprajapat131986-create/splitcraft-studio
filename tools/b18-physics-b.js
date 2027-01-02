(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const G = 'Physics Lab B (B18)';

  // Physical constants (SI unless labelled)
  const GC = 6.6743e-11, g0 = 9.80665, cL = 299792458, hP = 6.62607015e-34;
  const kB = 1.380649e-23, Rgas = 8.314462618, NA = 6.02214076e23;
  const eps0 = 8.8541878128e-12, qe = 1.602176634e-19, me = 9.1093837015e-31;
  const mp = 1.67262192369e-27, Msun = 1.98892e30, Rsun = 6.957e8, AU = 1.495978707e11;
  const sigSB = 5.670374419e-8, mu0 = 1.25663706212e-6, rhoAir = 1.225, rhoWater = 998;
  const yr = 3.15576e7, eMass = 5.9722e24, eRadius = 6.371e6;

  const pos = (x, fb) => { const n = num(x, fb); return n > 0 && Number.isFinite(n) ? n : fb; };
  const log10safe = (x) => (x > 0 && Number.isFinite(x) ? Math.log10(x) : 0);
  const sci = (x, d = 3) => {
    if (!Number.isFinite(x)) return 'N/A';
    if (x === 0) return '0';
    const ax = Math.abs(x);
    if (ax >= 1e-3 && ax < 1e7) return fmt(x, d);
    const e = Math.floor(Math.log10(ax));
    return `${(x / Math.pow(10, e)).toFixed(d)}e${e >= 0 ? '+' : ''}${e}`;
  };

  // 1. Exoplanet transit
  add({ id: 'b18-qt-physics-exoplanet', group: G, cat: 'physics', name: 'Exoplanet Transit Radius & Orbit Calculator', desc: 'Convert transit depth, period and stellar data into planet radius, orbital distance and equilibrium temperature.', fields: [
    { k: 'starR', l: 'Host Star Radius (R☉)', t: 'number', v: '1.0' },
    { k: 'depth', l: 'Transit Depth (%)', t: 'number', v: '1.0' },
    { k: 'period', l: 'Orbital Period (days)', t: 'number', v: '4.0' },
    { k: 'starM', l: 'Host Star Mass (M☉)', t: 'number', v: '1.0' },
    { k: 'albedo', l: 'Bond Albedo (0-1)', t: 'number', v: '0.3' }
  ], run: (v) => {
    const Rs = pos(v.starR, 1) * Rsun;
    const f = clamp(pos(v.depth, 1) / 100, 1e-8, 0.49);
    const P = pos(v.period, 4) * 86400;
    const Ms = pos(v.starM, 1) * Msun;
    const Rp = Rs * Math.sqrt(f);
    const a = Math.cbrt(GC * Ms * P * P / (4 * Math.PI * Math.PI));
    const alb = clamp(num(v.albedo, 0.3), 0, 0.95);
    const teq = 5772 * Math.sqrt(Rs / (2 * a)) * Math.pow(1 - alb, 0.25);
    const dur = (P / Math.PI) * Math.asin(clamp((Rs + Rp) / a, 0, 1)) / 3600;
    return `Planet radius: ${fmt(Rp / 7.1492e7, 3)} R♃ (${fmt(Rp / 6.371e6, 2)} R⊕)\nTransit depth used: ${fmt(f * 100, 4)} %\nSemi-major axis: ${fmt(a / AU, 4)} AU = ${fmt(a / 1e9, 2)} million km\nEquilibrium temperature: ${fmt(teq, 1)} K (${fmt(teq - 273.15, 1)} °C)\nCentral transit duration: ${fmt(dur, 2)} h\nImplied stellar density: ${fmt(safeDiv(Ms, (4 / 3) * Math.PI * Rs * Rs * Rs), 1)} kg/m³`;
  } });

  // 2. Eclipse geometry
  add({ id: 'b18-qt-physics-eclipse', group: G, cat: 'physics', name: 'Solar Eclipse Geometry Calculator', desc: 'Compare the angular sizes of Sun and Moon to find eclipse magnitude, obscuration and type.', fields: [
    { k: 'sunD', l: 'Sun Distance (AU)', t: 'number', v: '1.0' },
    { k: 'moonD', l: 'Moon Distance (km)', t: 'number', v: '384400' },
    { k: 'sunDia', l: 'Sun Diameter (km)', t: 'number', v: '1391400' },
    { k: 'moonDia', l: 'Moon Diameter (km)', t: 'number', v: '3474.8' }
  ], run: (v) => {
    const ds = pos(v.sunD, 1) * AU, dm = pos(v.moonD, 384400) * 1000;
    const ang = (D, d) => 2 * Math.atan(D / (2 * d));
    const as = ang(pos(v.sunDia, 1391400) * 1000, ds);
    const am = ang(pos(v.moonDia, 3474.8) * 1000, dm);
    const k = safeDiv(am, as, 0);
    const mag = safeDiv(am, as, 0);
    const obsc = clamp(k * k, 0, 1);
    let type = 'Annular (ring of fire)';
    if (k >= 1) type = 'Total (corona visible)';
    if (k < 0.9) type = 'Partial only';
    return `Solar angular diameter: ${fmt(as * 180 / Math.PI * 60, 2)} arcmin\nLunar angular diameter: ${fmt(am * 180 / Math.PI * 60, 2)} arcmin\nEclipse magnitude: ${fmt(mag, 3)}\nMaximum obscuration: ${fmt(obsc * 100, 1)} % of the solar disc\nEclipse type: ${type}\nMoon/Sun angular ratio: ${fmt(k, 4)}`;
  } });

  // 3. Moon phase
  add({ id: 'b18-qt-physics-moon-phase', group: G, cat: 'physics', name: 'Lunar Phase & Illumination Calculator', desc: 'Turn days since new moon into phase angle, illuminated fraction and the next phase milestone.', fields: [
    { k: 'age', l: 'Days Since New Moon', t: 'number', v: '7.4' },
    { k: 'month', l: 'Synodic Month (days)', t: 'number', v: '29.53059' }
  ], run: (v) => {
    const M = clamp(pos(v.month, 29.53059), 20, 40);
    const age = ((num(v.age, 7.4) % M) + M) % M;
    const ang = 360 * age / M;
    const illum = 0.5 * (1 - Math.cos(ang * Math.PI / 180));
    const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    const label = names[Math.round(ang / 45) % 8];
    const toFull = ((180 - ang) % 360 + 360) % 360 * M / 360;
    return `Phase angle from new: ${fmt(ang, 1)}°\nIlluminated fraction: ${fmt(illum * 100, 1)} %\nPhase name: ${label}\nDays to full moon: ${fmt(toFull, 2)} d\nMoon age: ${fmt(age, 2)} of ${fmt(M, 3)} d\nApproximate elongation: ${fmt(Math.min(ang, 360 - ang), 1)}°`;
  } });

  // 4. Young double slit
  add({ id: 'b18-qt-physics-interference', group: G, cat: 'physics', name: 'Young Double-Slit Fringe Calculator', desc: 'Find fringe spacing, angular separation and order position for two coherent slits.', fields: [
    { k: 'lambda', l: 'Wavelength (nm)', t: 'number', v: '632.8' },
    { k: 'sep', l: 'Slit Separation (mm)', t: 'number', v: '0.25' },
    { k: 'dist', l: 'Screen Distance (m)', t: 'number', v: '1.5' },
    { k: 'order', l: 'Fringe Order m', t: 'number', v: '3' }
  ], run: (v) => {
    const lam = pos(v.lambda, 632.8) * 1e-9;
    const d = pos(v.sep, 0.25) * 1e-3;
    const L = pos(v.dist, 1.5);
    const m = Math.round(clamp(num(v.order, 3), -50, 50));
    const beta = lam * L / d;
    const theta = Math.asin(clamp(m * lam / d, -1, 1));
    const visible = Math.floor(clamp(1 / (lam / d), 0, 1e6));
    return `Fringe spacing β: ${fmt(beta * 1000, 4)} mm\nAngular separation λ/d: ${fmt(lam / d * 1000, 3)} mrad\nPosition of order ${m}: ${fmt(m * beta * 1000, 3)} mm from centre\nPath difference at order ${m}: ${fmt(m * lam * 1e9, 1)} nm\nFringe spacings per radian: ${fmt(visible, 0)}\nFringes across a 20 mm screen: ${fmt(20 / (beta * 1000), 1)}`;
  } });

  // 5. Photoelectric effect
  add({ id: 'b18-qt-physics-photoelectric', group: G, cat: 'physics', name: 'Photoelectric Effect Calculator', desc: 'Compute photon energy, stopping potential, maximum electron speed and threshold wavelength.', fields: [
    { k: 'lambda', l: 'Incident Wavelength (nm)', t: 'number', v: '400' },
    { k: 'work', l: 'Work Function (eV)', t: 'number', v: '2.28' },
    { k: 'intensity', l: 'Intensity (W/m²)', t: 'number', v: '10' }
  ], run: (v) => {
    const lam = pos(v.lambda, 400) * 1e-9;
    const W = clamp(num(v.work, 2.28), 0.01, 20);
    const Eph = hP * cL / lam / qe;
    const ke = Eph - W;
    const kmax = Math.max(0, ke);
    const vmax = Math.sqrt(2 * kmax * qe / me);
    const lamTh = 1239.841984 / W;
    const freq = cL / lam;
    const intensity = Math.abs(num(v.intensity, 10));
    return `Photon energy: ${fmt(Eph, 3)} eV (${fmt(freq / 1e14, 3)} ×10¹⁴ Hz)\nWork function: ${fmt(W, 3)} eV\nMaximum kinetic energy: ${fmt(kmax, 3)} eV\nStopping potential: ${fmt(kmax, 3)} V\nMaximum electron speed: ${fmt(vmax / 1e5, 2)} ×10⁵ m/s\nThreshold wavelength: ${fmt(lamTh, 1)} nm\nEmission status: ${ke > 0 ? 'emission occurs' : 'below threshold, no emission'}\nSaturation current density (100 % QE): ${fmt(intensity / (Eph * qe) * qe, 3)} A/m²`;
  } });

  // 6. Scuba gas planning
  add({ id: 'b18-qt-physics-scuba', group: G, cat: 'physics', name: 'Scuba Gas Duration & Pressure Planner', desc: 'Work out ambient pressure, oxygen partial pressure and breathable gas time for a dive profile.', fields: [
    { k: 'depth', l: 'Depth (m)', t: 'number', v: '20' },
    { k: 'tank', l: 'Tank Volume (L)', t: 'number', v: '12' },
    { k: 'bar', l: 'Fill Pressure (bar)', t: 'number', v: '200' },
    { k: 'reserve', l: 'Reserve Pressure (bar)', t: 'number', v: '50' },
    { k: 'sac', l: 'Surface Air Consumption (L/min)', t: 'number', v: '20' },
    { k: 'o2', l: 'Oxygen Fraction (%)', t: 'number', v: '21' }
  ], run: (v) => {
    const depth = clamp(num(v.depth, 20), 0, 300);
    const Pabs = 1 + depth / 10;
    const V = pos(v.tank, 12), P = pos(v.bar, 200);
    const res = clamp(num(v.reserve, 50), 0, P);
    const sac = pos(v.sac, 20);
    const usable = Math.max(0, P - res) * V;
    const atDepth = usable / (sac * Pabs);
    const ppO2 = clamp(num(v.o2, 21), 1, 100) / 100 * Pabs;
    return `Ambient pressure: ${fmt(Pabs, 2)} bar (${fmt(Pabs * 10, 1)} m seawater)\nUsable gas: ${fmt(usable, 0)} L free air\nConsumption at depth: ${fmt(sac * Pabs, 1)} L/min\nBreathable duration: ${fmt(atDepth, 1)} min\nOxygen partial pressure: ${fmt(ppO2, 2)} bar\nO₂ status: ${ppO2 > 1.4 ? 'above working limit 1.4 bar' : 'within working limit 1.4 bar'}\nGas density at depth: ${fmt(1.225 * Pabs, 2)} kg/m³`;
  } });

  // 7. Gravitational waves
  add({ id: 'b18-qt-physics-gravitational-waves', group: G, cat: 'physics', name: 'Binary Black Hole Chirp Calculator', desc: 'Estimate chirp mass, strain amplitude and inspiral time from two masses and a gravitational-wave frequency.', fields: [
    { k: 'm1', l: 'Primary Mass (M☉)', t: 'number', v: '30' },
    { k: 'm2', l: 'Secondary Mass (M☉)', t: 'number', v: '30' },
    { k: 'freq', l: 'GW Frequency (Hz)', t: 'number', v: '50' },
    { k: 'dist', l: 'Distance (Mpc)', t: 'number', v: '400' }
  ], run: (v) => {
    const m1 = pos(v.m1, 30) * Msun, m2 = pos(v.m2, 30) * Msun;
    const f = pos(v.freq, 50);
    const D = pos(v.dist, 400) * 3.085677581e22;
    const Mc = Math.pow(m1 * m2, 0.6) / Math.pow(m1 + m2, 0.2);
    const h = (4 / D) * Math.pow(GC * Mc / (cL * cL), 5 / 3) * Math.pow(Math.PI * f / cL, 2 / 3);
    const omega = Math.PI * f;
    const a = Math.cbrt(GC * (m1 + m2) / (omega * omega));
    const t = 5 * Math.pow(cL, 5) * Math.pow(a, 4) / (256 * Math.pow(GC, 3) * m1 * m2 * (m1 + m2));
    const fISCO = Math.pow(cL, 3) / (Math.PI * GC * (m1 + m2));
    const lum = (32 / 5) * Math.pow(GC, 4) / Math.pow(cL, 5) * (m1 * m1) * (m2 * m2) * (m1 + m2) / Math.pow(a, 5);
    return `Chirp mass: ${fmt(Mc / Msun, 2)} M☉\nStrain amplitude h: ${sci(h, 3)}\nOrbital separation: ${fmt(a / 1000, 1)} km\nTime to merger: ${fmt(t, 3)} s (${t / yr >= 0.01 ? fmt(t / yr, 3) + ' yr' : 'well under a year'})\nGW frequency at last stable orbit: ${fmt(fISCO, 1)} Hz\nGravitational-wave luminosity: ${fmt(lum, 3)} W`;
  } });

  // 8. Sonar / radar ranging
  add({ id: 'b18-qt-physics-sonar-radar', group: G, cat: 'physics', name: 'Sonar & Radar Ranging Calculator', desc: 'Convert echo delay to range, then add Doppler shift and range resolution.', fields: [
    { k: 'time', l: 'Echo Delay (ms)', t: 'number', v: '120' },
    { k: 'speed', l: 'Wave Speed (m/s)', t: 'number', v: '1500' },
    { k: 'closing', l: 'Target Closing Speed (m/s)', t: 'number', v: '10' },
    { k: 'freq', l: 'Carrier Frequency (kHz)', t: 'number', v: '50' },
    { k: 'bw', l: 'Bandwidth (kHz)', t: 'number', v: '1' }
  ], run: (v) => {
    const t = pos(v.time, 120) / 1000, c = pos(v.speed, 1500);
    const range = c * t / 2;
    const f = pos(v.freq, 50) * 1000;
    const vc = clamp(num(v.closing, 10), -c * 0.5, c * 0.5);
    const doppler = 2 * vc * f / c;
    const res = c / (2 * pos(v.bw, 1) * 1000);
    return `Target range: ${fmt(range, 2)} m (${fmt(range / 1852, 3)} nmi)\nRound-trip time: ${fmt(t * 1000, 2)} ms\nWavelength: ${fmt(c / f, 3)} m\nDoppler shift: ${fmt(doppler, 1)} Hz (${vc >= 0 ? 'closing' : 'opening'})\nRange resolution: ${fmt(res, 2)} m\nTwo-way spreading loss at range: ${fmt(40 * log10safe(range), 1)} dB`;
  } });

  // 9. Geomagnetism
  add({ id: 'b18-qt-physics-geomagnetism', group: G, cat: 'physics', name: 'Geomagnetic Field Component Calculator', desc: 'Combine horizontal and vertical field strengths into total intensity, inclination and true-north bearing.', fields: [
    { k: 'h', l: 'Horizontal Intensity H (µT)', t: 'number', v: '30' },
    { k: 'z', l: 'Vertical Intensity Z (µT)', t: 'number', v: '40' },
    { k: 'dec', l: 'Declination (° east)', t: 'number', v: '-1.2' }
  ], run: (v) => {
    const H = Math.abs(num(v.h, 30)), Z = num(v.z, 40);
    const F = Math.sqrt(H * H + Z * Z);
    const inc = Math.atan2(Z, H) * 180 / Math.PI;
    const dec = clamp(num(v.dec, -1.2), -180, 180);
    const nComp = H * Math.cos(dec * Math.PI / 180);
    const eComp = H * Math.sin(dec * Math.PI / 180);
    return `Total field F: ${fmt(F, 2)} µT (${fmt(F * 1e5, 0)} nT)\nInclination (dip): ${fmt(inc, 1)}°\nDeclination: ${fmt(dec, 1)}° ${dec >= 0 ? 'east' : 'west'}\nNorth component: ${fmt(nComp, 2)} µT\nEast component: ${fmt(eComp, 2)} µT\nCompass correction to true north: ${fmt(-dec, 1)}°\nField direction: ${Z >= 0 ? 'downward (northern hemisphere style)' : 'upward (southern hemisphere style)'}`;
  } });

  // 10. Superconductivity
  add({ id: 'b18-qt-physics-superconductivity', group: G, cat: 'physics', name: 'Superconductor Critical Field Calculator', desc: 'Apply the two-fluid critical-field law to find field tolerance, condensation energy and temperature margin.', fields: [
    { k: 'tc', l: 'Critical Temperature Tc (K)', t: 'number', v: '9.25' },
    { k: 'temp', l: 'Operating Temperature (K)', t: 'number', v: '4.2' },
    { k: 'bc0', l: 'Zero-T Critical Field Bc(0) (T)', t: 'number', v: '0.2' },
    { k: 'depth', l: 'London Penetration Depth (nm)', t: 'number', v: '39' }
  ], run: (v) => {
    const Tc = pos(v.tc, 9.25), T = clamp(num(v.temp, 4.2), 0, Tc);
    const Bc0 = pos(v.bc0, 0.2);
    const t = T / Tc;
    const Bc = Bc0 * (1 - t * t);
    const u = Bc * Bc / (2 * mu0);
    const lam = pos(v.depth, 39) * 1e-9;
    return `Reduced temperature t = T/Tc: ${fmt(t, 4)}\nCritical field at ${fmt(T, 2)} K: ${fmt(Bc, 4)} T\nCondensation energy density: ${fmt(u, 1)} J/m³\nTemperature margin to Tc: ${fmt(Tc - T, 2)} K\nField for half the condensation energy: ${fmt(Bc / Math.SQRT2, 4)} T\nLondon penetration depth: ${fmt(lam * 1e9, 1)} nm\nSuperfluid density proxy (1-t⁴): ${fmt(1 - Math.pow(t, 4), 4)}`;
  } });

  // 11. Gravity assist
  add({ id: 'b18-qt-physics-gravity-assist', group: G, cat: 'physics', name: 'Gravity Assist Flyby Calculator', desc: 'Compute flyby turning angle and maximum heliocentric speed change from planet mass, altitude and excess velocity.', fields: [
    { k: 'vinf', l: 'Incoming v∞ (km/s)', t: 'number', v: '7' },
    { k: 'planetV', l: 'Planet Orbital Speed (km/s)', t: 'number', v: '13.1' },
    { k: 'mass', l: 'Planet Mass (M♃)', t: 'number', v: '1' },
    { k: 'radius', l: 'Planet Radius (km)', t: 'number', v: '69911' },
    { k: 'alt', l: 'Flyby Altitude (km)', t: 'number', v: '100000' }
  ], run: (v) => {
    const vinf = pos(v.vinf, 7) * 1000, vp = pos(v.planetV, 13.1) * 1000;
    const GM = 1.26686534e17 * pos(v.mass, 1);
    const rp = (pos(v.radius, 69911) + Math.max(0, num(v.alt, 100000))) * 1000;
    const ratio = clamp(rp * vinf * vinf / GM, 0, 1e12);
    const delta = 2 * Math.asin(clamp(1 / (1 + ratio), -1, 1));
    const dv = 2 * vinf * Math.sin(delta / 2);
    return `Hyperbolic excess speed: ${fmt(vinf / 1000, 2)} km/s\nPeriapsis radius: ${fmt(rp / 1000, 0)} km\nTurning angle δ: ${fmt(delta * 180 / Math.PI, 1)}°\nMaximum speed change: ${fmt(dv / 1000, 2)} km/s\nOutbound heliocentric range: ${fmt(Math.max(0, vp - dv) / 1000, 1)} to ${fmt((vp + dv) / 1000, 1)} km/s\nEnergy gain per unit mass: ${fmt(0.5 * ((vp + dv) * (vp + dv) - (vp - dv) * (vp - dv)) / 1e6, 1)} MJ/kg`;
  } });

  // 12. Wire sizing
  add({ id: 'b18-qt-physics-wire-sizing', group: G, cat: 'physics', name: 'Cable Voltage-Drop & Wire Sizing Calculator', desc: 'Size a copper or aluminium conductor for a permitted voltage drop and report real losses.', fields: [
    { k: 'current', l: 'Load Current (A)', t: 'number', v: '20' },
    { k: 'length', l: 'One-Way Run (m)', t: 'number', v: '30' },
    { k: 'voltage', l: 'Supply Voltage (V)', t: 'number', v: '230' },
    { k: 'drop', l: 'Allowed Drop (%)', t: 'number', v: '3' },
    { k: 'metal', l: 'Conductor', t: 'select', v: 'copper', opts: [{ v: 'copper', l: 'Copper (1.724e-8 Ω·m)' }, { v: 'aluminium', l: 'Aluminium (2.82e-8 Ω·m)' }] }
  ], run: (v) => {
    const I = pos(v.current, 20), L = pos(v.length, 30), V = pos(v.voltage, 230);
    const dropPct = clamp(num(v.drop, 3), 0.1, 20);
    const rho = v.metal === 'aluminium' ? 2.82e-8 : 1.724e-8;
    const allowed = V * dropPct / 100;
    const areaReq = 2 * rho * L * I / allowed;
    const sizes = [1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];
    let chosen = sizes[sizes.length - 1];
    for (let i = 0; i < sizes.length; i += 1) { if (sizes[i] >= areaReq * 1e6) { chosen = sizes[i]; break; } }
    const R = 2 * rho * L / (chosen * 1e-6);
    const vd = I * R;
    return `Minimum conductor area: ${fmt(areaReq * 1e6, 2)} mm²\nNext standard size: ${fmt(chosen, 1)} mm²\nLoop resistance: ${fmt(R, 4)} Ω\nActual voltage drop: ${fmt(vd, 2)} V (${fmt(vd / V * 100, 2)} %)\nPower lost in cable: ${fmt(I * I * R, 1)} W\nLoad power delivered: ${fmt(V * I - I * I * R, 0)} W\nConductor material: ${v.metal === 'aluminium' ? 'aluminium' : 'copper'}`;
  } });

  // 13. Heat pump
  add({ id: 'b18-qt-physics-heat-pump', group: G, cat: 'physics', name: 'Heat Pump COP & Running Cost Calculator', desc: 'Compare Carnot and real COP, then size compressor power and annual heating cost.', fields: [
    { k: 'tout', l: 'Outdoor Temperature (°C)', t: 'number', v: '5' },
    { k: 'tin', l: 'Indoor Temperature (°C)', t: 'number', v: '21' },
    { k: 'load', l: 'Heating Load (kW)', t: 'number', v: '8' },
    { k: 'frac', l: 'Fraction of Carnot COP', t: 'number', v: '0.45' },
    { k: 'hours', l: 'Annual Running Hours', t: 'number', v: '1800' },
    { k: 'price', l: 'Electricity Price (₹/kWh)', t: 'number', v: '8' }
  ], run: (v) => {
    const To = clamp(num(v.tout, 5), -40, 30), Ti = clamp(num(v.tin, 21), 5, 40);
    const dT = Math.max(1, Ti - To);
    const carnot = (Ti + 273.15) / dT;
    const real = Math.max(1, carnot * clamp(num(v.frac, 0.45), 0.1, 0.9));
    const load = pos(v.load, 8);
    const power = load / real;
    const hours = clamp(num(v.hours, 1800), 1, 8760);
    const energy = power * hours;
    return `Carnot heating COP: ${fmt(carnot, 2)}\nReal heating COP: ${fmt(real, 2)}\nCompressor electrical power: ${fmt(power, 2)} kW\nHeat delivered: ${fmt(load, 2)} kW (${fmt(load * 3412.14, 0)} BTU/h)\nAnnual electricity: ${fmt(energy, 0)} kWh\nAnnual running cost: ₹${fmt(energy * pos(v.price, 8), 0)}\nEnergy ratio vs resistance heater: ${fmt(real, 2)}×`;
  } });

  // 14. Brachistochrone
  add({ id: 'b18-qt-physics-brachistochrone', group: G, cat: 'physics', name: 'Brachistochrone Descent-Time Calculator', desc: 'Solve the cycloid descent and compare its travel time with a straight inclined ramp.', fields: [
    { k: 'span', l: 'Horizontal Span (m)', t: 'number', v: '10' },
    { k: 'drop', l: 'Vertical Drop (m)', t: 'number', v: '5' },
    { k: 'grav', l: 'Gravity (m/s²)', t: 'number', v: '9.81' }
  ], run: (v) => {
    const X = pos(v.span, 10), H = pos(v.drop, 5), g = pos(v.grav, 9.81);
    const target = clamp(H / X, 1e-4, 50);
    let lo = 1e-5, hi = 2 * Math.PI - 1e-5, theta = 1;
    for (let i = 0; i < 90; i += 1) {
      theta = 0.5 * (lo + hi);
      const ratio = (1 - Math.cos(theta)) / (theta - Math.sin(theta));
      if (ratio > target) lo = theta; else hi = theta;
    }
    const R = H / (1 - Math.cos(theta));
    const tCycloid = Math.sqrt(R / g) * theta;
    const Lstraight = Math.sqrt(X * X + H * H);
    const tStraight = Lstraight * Math.sqrt(2 / (g * H));
    const vEnd = Math.sqrt(2 * g * H);
    return `Cycloid parameter θ: ${fmt(theta, 4)} rad (${fmt(theta * 180 / Math.PI, 1)}°)\nGenerating radius R: ${fmt(R, 3)} m\nBrachistochrone time: ${fmt(tCycloid, 3)} s\nStraight-ramp time: ${fmt(tStraight, 3)} s\nTime saved by the curve: ${fmt((tStraight - tCycloid) * 1000, 0)} ms (${fmt((1 - tCycloid / tStraight) * 100, 1)} %)\nFinal speed at the bottom: ${fmt(vEnd, 2)} m/s`;
  } });

  // 15. Fission reactor
  add({ id: 'b18-qt-physics-fission-reactor', group: G, cat: 'physics', name: 'Fission Reactor Fuel & Burnup Calculator', desc: 'Relate thermal power to fission rate, uranium consumption, fuel load and waste heat.', fields: [
    { k: 'power', l: 'Thermal Power (MW)', t: 'number', v: '1000' },
    { k: 'eff', l: 'Thermal Efficiency (%)', t: 'number', v: '33' },
    { k: 'burnup', l: 'Fuel Burnup (GWd/tU)', t: 'number', v: '45' },
    { k: 'enrich', l: 'U-235 Enrichment (%)', t: 'number', v: '4.5' }
  ], run: (v) => {
    const P = pos(v.power, 1000) * 1e6;
    const eff = clamp(num(v.eff, 33), 5, 60) / 100;
    const Eper = 200 * 1e6 * qe;
    const rate = P / Eper;
    const m235 = rate * 86400 * 365 * 235 * 1.66053906660e-27;
    const burnup = pos(v.burnup, 45);
    const fuel = P / 1e6 * 365 / (burnup * 1000);
    return `Fission rate: ${fmt(rate, 3)} fissions/s\nEnergy per fission: ${fmt(Eper * 1e12, 2)} pJ (200 MeV)\nU-235 consumed: ${fmt(m235, 1)} kg/yr\nFuel load at ${fmt(burnup, 0)} GWd/t: ${fmt(fuel, 2)} tU/yr\nElectric output: ${fmt(P * eff / 1e6, 1)} MW\nWaste heat to environment: ${fmt(P * (1 - eff) / 1e6, 1)} MW\nEnrichment specified: ${fmt(clamp(num(v.enrich, 4.5), 0.7, 100), 2)} % U-235\nU-235 loaded in fresh fuel: ${fmt(fuel * clamp(num(v.enrich, 4.5), 0.7, 100) / 100 * 1000, 0)} kg/yr`;
  } });

  // 16. Polarization
  add({ id: 'b18-qt-physics-polarization', group: G, cat: 'physics', name: 'Polarizer Malus Law & Brewster Angle Tool', desc: 'Track intensity through a polarizer and find the Brewster angle and s-polarized reflection.', fields: [
    { k: 'i0', l: 'Incident Intensity (W/m²)', t: 'number', v: '1000' },
    { k: 'angle', l: 'Analyser Angle from Polarizer (°)', t: 'number', v: '30' },
    { k: 'n', l: 'Reflecting Medium Index n', t: 'number', v: '1.5' }
  ], run: (v) => {
    const I0 = Math.max(1e-9, Math.abs(num(v.i0, 1000)));
    const th = clamp(num(v.angle, 30), 0, 180);
    const I = I0 * Math.cos(th * Math.PI / 180) ** 2;
    const n = clamp(num(v.n, 1.5), 1.001, 4);
    const brew = Math.atan(n) * 180 / Math.PI;
    const rs = Math.pow((n * n - 1) / (n * n + 1), 2);
    return `Transmitted intensity: ${fmt(I, 2)} W/m²\nTransmission fraction: ${fmt(I / I0 * 100, 2)} %\nContrast ratio at this angle: ${fmt(1 / Math.max(1e-12, Math.cos(th * Math.PI / 180) ** 2), 2)}:1\nBrewster angle: ${fmt(brew, 2)}° from normal\nReflected s-polarization at Brewster: ${fmt(rs * 100, 2)} %\nReflected p-polarization at Brewster: 0 % (ideal interface)\nPolarization after the analyser: linear along its transmission axis`;
  } });

  // 17. Microscope
  add({ id: 'b18-qt-physics-microscope', group: G, cat: 'physics', name: 'Compound Microscope Resolution & Magnification', desc: 'Calculate Abbe resolution, total magnification and the useful magnification ceiling.', fields: [
    { k: 'na', l: 'Objective Numerical Aperture', t: 'number', v: '1.25' },
    { k: 'lambda', l: 'Wavelength (nm)', t: 'number', v: '550' },
    { k: 'tube', l: 'Tube Length (mm)', t: 'number', v: '160' },
    { k: 'fobj', l: 'Objective Focal Length (mm)', t: 'number', v: '4' },
    { k: 'eye', l: 'Eyepiece Magnification (×)', t: 'number', v: '10' }
  ], run: (v) => {
    const NA = clamp(num(v.na, 1.25), 0.05, 1.6);
    const lam = pos(v.lambda, 550) * 1e-9;
    const d = 0.61 * lam / NA;
    const M = (pos(v.tube, 160) / pos(v.fobj, 4)) * pos(v.eye, 10);
    return `Abbe resolution limit: ${fmt(d * 1e6, 3)} nm (${fmt(d * 1e9, 0)} Å)\nObjective magnification: ${fmt(pos(v.tube, 160) / pos(v.fobj, 4), 1)}×\nTotal magnification: ${fmt(M, 0)}×\nUseful magnification ceiling (1000×NA): ${fmt(1000 * NA, 0)}×\nDepth of field estimate: ${fmt(lam / (2 * NA * NA) * 1e6, 2)} µm\nAcceptance half-angle: ${fmt(Math.asin(clamp(NA / 1.515, -1, 1)) * 180 / Math.PI, 1)}° in oil`;
  } });

  // 18. Ripple tank
  add({ id: 'b18-qt-physics-ripple-tank', group: G, cat: 'physics', name: 'Ripple Tank Wave & Interference Calculator', desc: 'Use shallow-water dispersion to find wavelength, speed and two-source fringe spacing.', fields: [
    { k: 'freq', l: 'Ripple Frequency (Hz)', t: 'number', v: '10' },
    { k: 'depth', l: 'Water Depth (mm)', t: 'number', v: '5' },
    { k: 'sep', l: 'Source Separation (mm)', t: 'number', v: '30' },
    { k: 'screen', l: 'Observation Distance (mm)', t: 'number', v: '100' }
  ], run: (v) => {
    const f = pos(v.freq, 10), d = pos(v.depth, 5) / 1000;
    const D = pos(v.screen, 100) / 1000, s = pos(v.sep, 30) / 1000;
    const speed = Math.sqrt(g0 * d);
    const lam = speed / f;
    const beta = lam * D / s;
    const ratio = lam / s;
    const angle = ratio <= 1 ? Math.asin(ratio) * 180 / Math.PI : NaN;
    return `Shallow-water speed: ${fmt(speed, 4)} m/s\nWavelength: ${fmt(lam * 1000, 2)} mm\nRegime check d/λ: ${fmt(d / lam, 3)} ${d / lam < 0.5 ? '(shallow-water valid)' : '(deep-water correction needed)'}\nFringe spacing at ${fmt(D * 1000, 0)} mm: ${fmt(beta * 1000, 2)} mm\nFirst-order angle: ${Number.isFinite(angle) ? fmt(angle, 1) + '°' : 'no propagating order (λ > source spacing)'}\nPattern fringe count across 100 mm: ${fmt(100 / Math.max(0.01, beta * 1000), 1)}`;
  } });

  // 19. Pipe acoustics
  add({ id: 'b18-qt-physics-pipe-acoustics', group: G, cat: 'physics', name: 'Organ Pipe Harmonic Calculator', desc: 'Compute open or stopped pipe resonances with end correction and temperature-adjusted sound speed.', fields: [
    { k: 'length', l: 'Pipe Length (m)', t: 'number', v: '0.5' },
    { k: 'temp', l: 'Air Temperature (°C)', t: 'number', v: '20' },
    { k: 'radius', l: 'Pipe Radius (m)', t: 'number', v: '0.02' },
    { k: 'n', l: 'Harmonic Number n', t: 'number', v: '1' },
    { k: 'type', l: 'Pipe Type', t: 'select', v: 'open', opts: [{ v: 'open', l: 'Open at both ends' }, { v: 'closed', l: 'Stopped at one end' }] }
  ], run: (v) => {
    const L = pos(v.length, 0.5), T = clamp(num(v.temp, 20), -40, 60);
    const r = pos(v.radius, 0.02);
    const n = Math.max(1, Math.round(clamp(num(v.n, 1), 1, 40)));
    const speed = 331.3 + 0.606 * T;
    const Leff = L + 0.6 * r;
    const open = v.type !== 'closed';
    const fn = open ? n * speed / (2 * Leff) : (2 * n - 1) * speed / (4 * Leff);
    const f1 = open ? speed / (2 * Leff) : speed / (4 * Leff);
    return `Speed of sound: ${fmt(speed, 1)} m/s\nEffective length: ${fmt(Leff, 4)} m (end correction ${fmt(0.6 * r * 1000, 1)} mm)\nFundamental: ${fmt(f1, 2)} Hz\nHarmonic ${n}: ${fmt(fn, 2)} Hz\nWavelength in pipe: ${fmt(speed / fn, 4)} m\nNext harmonic: ${fmt(open ? (n + 1) * f1 : (2 * n + 1) * f1, 2)} Hz\nHarmonic series: ${open ? 'all integers' : 'odd integers only'}`;
  } });

  // 20. Neutron star
  add({ id: 'b18-qt-physics-neutron-star', group: G, cat: 'physics', name: 'Neutron Star Structure Calculator', desc: 'Estimate density, surface gravity, escape speed and spin limit for a neutron star.', fields: [
    { k: 'mass', l: 'Mass (M☉)', t: 'number', v: '1.4' },
    { k: 'radius', l: 'Radius (km)', t: 'number', v: '10' },
    { k: 'period', l: 'Spin Period (ms)', t: 'number', v: '1.4' }
  ], run: (v) => {
    const M = pos(v.mass, 1.4) * Msun, R = pos(v.radius, 10) * 1000;
    const rho = M / ((4 / 3) * Math.PI * R * R * R);
    const gs = GC * M / (R * R);
    const vesc = Math.sqrt(2 * GC * M / R);
    const fmax = Math.sqrt(GC * M / (R * R * R)) / (2 * Math.PI);
    const fspin = 1000 / pos(v.period, 1.4);
    return `Mean density: ${fmt(rho / 1000, 3)} g/cm³ (${fmt(rho / 1e17, 2)} ×10¹⁷ kg/m³)\nSurface gravity: ${fmt(gs, 3)} m/s² (${fmt(gs / g0, 0)} g)\nEscape speed: ${fmt(vesc / 1e6, 2)} ×10⁶ m/s (${fmt(vesc / cL, 3)} c)\nMass–radius compactness GM/Rc²: ${fmt(GC * M / (R * cL * cL), 3)}\nKeplerian spin limit: ${fmt(fmax, 1)} Hz\nActual spin frequency: ${fmt(fspin, 1)} Hz (${fmt(fspin / fmax * 100, 1)} % of limit)\nMoment of inertia (0.4MR²): ${fmt(0.4 * M * R * R, 3)} kg·m²`;
  } });

  // 21. GPS relativity
  add({ id: 'b18-qt-physics-gps', group: G, cat: 'physics', name: 'GPS Relativistic Clock Correction Tool', desc: 'Quantify special and general relativistic clock shifts and the position error from a timing slip.', fields: [
    { k: 'alt', l: 'Orbit Altitude (km)', t: 'number', v: '20200' },
    { k: 'timing', l: 'Timing Error (ns)', t: 'number', v: '10' }
  ], run: (v) => {
    const alt = pos(v.alt, 20200) * 1000;
    const r = eRadius + alt;
    const vorb = Math.sqrt(GC * eMass / r);
    const sr = -(vorb * vorb / (2 * cL * cL)) * 86400 * 1e6;
    const gr = (GC * eMass / (cL * cL)) * (1 / eRadius - 1 / r) * 86400 * 1e6;
    const net = gr + sr;
    const err = pos(v.timing, 10) * 1e-9 * cL;
    return `Orbital radius: ${fmt(r / 1000, 0)} km\nOrbital speed: ${fmt(vorb, 0)} m/s\nSpecial-relativity loss: ${fmt(sr, 2)} µs/day\nGravitational gain: ${fmt(gr, 2)} µs/day\nNet clock offset: ${fmt(net, 2)} µs/day (satellite runs fast)\nEquivalent range drift: ${fmt(net * 1e-6 * cL, 0)} m/day\nPosition error from ${fmt(pos(v.timing, 10), 1)} ns: ${fmt(err, 2)} m\nOrbital period: ${fmt(2 * Math.PI * r / vorb / 3600, 3)} h`;
  } });

  // 22. Space elevator
  add({ id: 'b18-qt-physics-space-elevator', group: G, cat: 'physics', name: 'Space Elevator Tether Stress & Taper Tool', desc: 'Find geostationary height, specific energy and the exponential tether taper ratio.', fields: [
    { k: 'sigma', l: 'Tether Strength (GPa)', t: 'number', v: '50' },
    { k: 'rho', l: 'Tether Density (kg/m³)', t: 'number', v: '1300' },
    { k: 'payload', l: 'Payload Mass (kg)', t: 'number', v: '1000' }
  ], run: (v) => {
    const omega = 7.2921159e-5;
    const rGeo = Math.cbrt(GC * eMass / (omega * omega));
    const dPhi = GC * eMass * (1 / eRadius - 1 / rGeo) - 0.5 * omega * omega * (rGeo * rGeo - eRadius * eRadius);
    const sig = pos(v.sigma, 50) * 1e9, rho = pos(v.rho, 1300);
    const exponent = rho * dPhi / sig;
    const taper = Math.exp(clamp(exponent, 0, 700));
    const vGeo = omega * rGeo;
    return `Geostationary radius: ${fmt(rGeo / 1000, 0)} km (altitude ${fmt((rGeo - eRadius) / 1000, 0)} km)\nSpecific energy to GEO: ${fmt(dPhi / 1e6, 1)} MJ/kg\nTether tension exponent ρΔΦ/σ: ${fmt(exponent, 3)}\nTaper ratio A(surface)/A(GEO): ${fmt(taper, 2)}\nCharacteristic length σ/(ρg₀): ${fmt(sig / (rho * g0) / 1000, 0)} km\nOrbital speed at GEO: ${fmt(vGeo, 0)} m/s\nPayload weight at surface: ${fmt(pos(v.payload, 1000) * g0 / 1000, 2)} kN`;
  } });

  // 23. Reentry
  add({ id: 'b18-qt-physics-reentry', group: G, cat: 'physics', name: 'Atmospheric Reentry Heating Calculator', desc: 'Estimate stagnation heat flux, deceleration load and equilibrium wall temperature during entry.', fields: [
    { k: 'speed', l: 'Entry Speed (km/s)', t: 'number', v: '7.8' },
    { k: 'alt', l: 'Altitude (km)', t: 'number', v: '80' },
    { k: 'beta', l: 'Ballistic Coefficient (kg/m²)', t: 'number', v: '500' },
    { k: 'nose', l: 'Nose Radius (m)', t: 'number', v: '1' }
  ], run: (v) => {
    const speed = pos(v.speed, 7.8) * 1000;
    const alt = clamp(num(v.alt, 80), 0, 120);
    const beta = pos(v.beta, 500), rn = pos(v.nose, 1);
    const rho = 1.225 * Math.exp(-alt / 8.5);
    const q = 1.83e-4 * Math.sqrt(rho / rn) * Math.pow(speed, 3);
    const decel = rho * speed * speed / (2 * beta);
    const Tstag = speed * speed / (2 * 1000);
    const qdyn = 0.5 * rho * speed * speed;
    return `Atmospheric density: ${sci(rho, 3)} kg/m³\nStagnation heat flux: ${fmt(q / 1e4, 1)} W/cm² (${fmt(q / 1e6, 2)} MW/m²)\nDeceleration: ${fmt(decel, 2)} m/s² (${fmt(decel / g0, 2)} g)\nStagnation temperature: ${fmt(Tstag, 0)} K (${fmt(Tstag - 273.15, 0)} °C)\nDynamic pressure: ${fmt(qdyn / 1000, 2)} kPa\nRadiative equilibrium wall temp: ${fmt(Math.pow(q / sigSB, 0.25), 0)} K\nEntry kinetic energy per kg: ${fmt(speed * speed / 2e6, 2)} MJ/kg`;
  } });

  // 24. Fusion
  add({ id: 'b18-qt-physics-fusion', group: G, cat: 'physics', name: 'D-T Fusion Lawson Criterion Calculator', desc: 'Evaluate triple product, fusion power density and ignition margin for a deuterium–tritium plasma.', fields: [
    { k: 'density', l: 'Ion Density (10²⁰ m⁻³)', t: 'number', v: '10' },
    { k: 'temp', l: 'Temperature (keV)', t: 'number', v: '20' },
    { k: 'tau', l: 'Confinement Time (s)', t: 'number', v: '1' },
    { k: 'q', l: 'External Heating (MW)', t: 'number', v: '10' },
    { k: 'vol', l: 'Plasma Volume (m³)', t: 'number', v: '100' }
  ], run: (v) => {
    const n = pos(v.density, 10) * 1e20;
    const T = clamp(num(v.temp, 20), 0.1, 100);
    const tau = pos(v.tau, 1);
    const triple = n * T * tau;
    const sigv = 1.1e-24 * T * T;
    const Pfus = 0.25 * n * n * sigv * 17.6e6 * qe;
    const vol = pos(v.vol, 100);
    const Pnet = Pfus * vol - pos(v.q, 10) * 1e6;
    return `Ion density: ${fmt(n, 2)} m⁻³\nTriple product nTτ: ${fmt(triple, 3)} keV·s/m³\nLawson target (D-T): 3.0 ×10²¹ keV·s/m³\nIgnition margin: ${fmt(triple / 3e21, 3)}×\nReactivity ⟨σv⟩: ${sci(sigv, 3)} m³/s\nFusion power density: ${fmt(Pfus / 1e6, 2)} MW/m³\nTotal fusion power: ${fmt(Pfus * vol / 1e6, 1)} MW\nNet power after heating: ${fmt(Pnet / 1e6, 1)} MW`;
  } });

  // 25. MRI
  add({ id: 'b18-qt-physics-mri', group: G, cat: 'physics', name: 'MRI Larmor Frequency & Gradient Calculator', desc: 'Compute proton resonance, pixel bandwidth and slice-select gradient timing for an MRI scan.', fields: [
    { k: 'b0', l: 'Main Field B₀ (T)', t: 'number', v: '1.5' },
    { k: 'grad', l: 'Gradient Strength (mT/m)', t: 'number', v: '10' },
    { k: 'fov', l: 'Field of View (cm)', t: 'number', v: '24' },
    { k: 'matrix', l: 'Matrix Size', t: 'number', v: '256' }
  ], run: (v) => {
    const B0 = pos(v.b0, 1.5), Gx = pos(v.grad, 10) * 1e-3;
    const fov = pos(v.fov, 24) / 100, N = Math.max(32, Math.round(pos(v.matrix, 256)));
    const gamma = 42.57747892e6;
    const f0 = gamma * B0;
    const pix = fov / N;
    const bw = gamma * Gx * pix;
    const tSlice = 1 / Math.max(1, bw * 4);
    return `Larmor frequency: ${fmt(f0 / 1e6, 3)} MHz\nProton gyromagnetic ratio: 42.577 MHz/T\nPixel size: ${fmt(pix * 1000, 3)} mm\nBandwidth per pixel: ${fmt(bw, 1)} Hz\nTotal readout time for ${fmt(N, 0)} pixels: ${fmt(N / Math.max(1, bw) * 1e3, 1)} ms at ${fmt(bw, 0)} Hz/px\nSlice-select RF duration (4 cycles): ${fmt(tSlice * 1e6, 1)} µs\nGradient slew needed for 1 ms ramp: ${fmt(Gx / 1e-3, 1)} T/m/s`;
  } });

  // 26. Hydropower
  add({ id: 'b18-qt-physics-hydropower', group: G, cat: 'physics', name: 'Hydropower Output & Revenue Calculator', desc: 'Convert flow and head into hydraulic and electric power, annual energy and revenue.', fields: [
    { k: 'flow', l: 'Flow Rate (m³/s)', t: 'number', v: '20' },
    { k: 'head', l: 'Gross Head (m)', t: 'number', v: '50' },
    { k: 'eff', l: 'Plant Efficiency (%)', t: 'number', v: '88' },
    { k: 'hours', l: 'Generation Hours/Day', t: 'number', v: '8' },
    { k: 'price', l: 'Tariff (₹/kWh)', t: 'number', v: '6' }
  ], run: (v) => {
    const Q = pos(v.flow, 20), H = pos(v.head, 50);
    const eff = clamp(num(v.eff, 88), 10, 100) / 100;
    const Ph = rhoWater * g0 * Q * H;
    const Pe = Ph * eff;
    const hours = clamp(num(v.hours, 8), 0.1, 24);
    const annual = Pe / 1000 * hours * 365;
    return `Hydraulic power: ${fmt(Ph / 1e6, 3)} MW\nElectric power: ${fmt(Pe / 1e6, 3)} MW\nAnnual energy: ${fmt(annual / 1e6, 1)} GWh\nAnnual revenue: ₹${fmt(annual * pos(v.price, 6) / 1e7, 2)} crore\nWater mass flow: ${fmt(Q * rhoWater, 0)} kg/s\nEnergy per cubic metre: ${fmt(rhoWater * g0 * H * eff / 3.6e6, 4)} kWh/m³\nCapacity factor at ${fmt(hours, 1)} h/day: ${fmt(hours / 24 * 100, 1)} %`;
  } });

  // 27. Power grid
  add({ id: 'b18-qt-physics-power-grid', group: G, cat: 'physics', name: 'Transmission Line Loss & Regulation Calculator', desc: 'Estimate three-phase current, line losses and voltage regulation from load and line impedance.', fields: [
    { k: 'load', l: 'Load (MW)', t: 'number', v: '100' },
    { k: 'voltage', l: 'Line Voltage (kV)', t: 'number', v: '220' },
    { k: 'r', l: 'Line Resistance (Ω)', t: 'number', v: '2' },
    { k: 'x', l: 'Line Reactance (Ω)', t: 'number', v: '5' },
    { k: 'pf', l: 'Power Factor', t: 'number', v: '0.95' }
  ], run: (v) => {
    const P = pos(v.load, 100) * 1e6, V = pos(v.voltage, 220) * 1000;
    const R = Math.abs(num(v.r, 2)), X = Math.abs(num(v.x, 5));
    const pf = clamp(num(v.pf, 0.95), 0.1, 1);
    const sinp = Math.sqrt(1 - pf * pf);
    const I = P / (Math.sqrt(3) * V * pf);
    const loss = 3 * I * I * R;
    const Vph = V / Math.sqrt(3);
    const reg = I * (R * pf + X * sinp) / Vph;
    return `Line current: ${fmt(I, 1)} A\nReal power loss: ${fmt(loss / 1e6, 2)} MW (${fmt(loss / P * 100, 2)} %)\nReactive power: ${fmt(P * sinp / 1e6, 1)} MVAr\nVoltage regulation: ${fmt(reg * 100, 2)} %\nReceiving-end voltage: ${fmt(V * (1 - reg) / 1000, 2)} kV\nThree-phase fault level V²/|Z|: ${fmt(V * V / Math.max(1, Math.hypot(R, X)) / 1e6, 0)} MVA
Line X/R ratio: ${fmt(X / Math.max(0.01, R), 1)}\nLine efficiency: ${fmt((1 - loss / P) * 100, 2)} %`;
  } });

  // 28. Wind tunnel
  add({ id: 'b18-qt-physics-wind-tunnel', group: G, cat: 'physics', name: 'Wind Tunnel Similarity Calculator', desc: 'Check Reynolds number, Mach number and dynamic pressure for a scaled wind-tunnel model.', fields: [
    { k: 'speed', l: 'Tunnel Speed (m/s)', t: 'number', v: '50' },
    { k: 'scale', l: 'Model Scale (1:n)', t: 'number', v: '10' },
    { k: 'chord', l: 'Model Chord (m)', t: 'number', v: '0.5' },
    { k: 'rho', l: 'Air Density (kg/m³)', t: 'number', v: '1.225' },
    { k: 'mu', l: 'Dynamic Viscosity (µPa·s)', t: 'number', v: '18.1' }
  ], run: (v) => {
    const U = pos(v.speed, 50), scale = pos(v.scale, 10), L = pos(v.chord, 0.5);
    const rho = pos(v.rho, 1.225), mu = pos(v.mu, 18.1) * 1e-6;
    const Re = rho * U * L / mu;
    const q = 0.5 * rho * U * U;
    const mach = U / 343;
    return `Reynolds number: ${fmt(Re / 1e6, 2)} million\nFull-scale equivalent Re: ${fmt(Re * scale / 1e6, 2)} million\nMach number: ${fmt(mach, 3)} (${mach < 0.3 ? 'incompressible' : 'compressibility matters'})\nDynamic pressure: ${fmt(q, 1)} Pa\nModel chord: ${fmt(L, 2)} m, full-scale chord: ${fmt(L * scale, 2)} m\nSpeed for full-scale Re at model size: ${fmt(U * scale, 1)} m/s\nStagnation pressure rise: ${fmt(q * (1 + 0.25 * mach * mach), 1)} Pa`;
  } });

  // 29. Truss
  add({ id: 'b18-qt-physics-truss', group: G, cat: 'physics', name: 'Triangular Truss Member Force Calculator', desc: 'Resolve support reactions and chord forces for a symmetric apex-loaded pin-jointed truss.', fields: [
    { k: 'load', l: 'Apex Load (kN)', t: 'number', v: '10' },
    { k: 'span', l: 'Span (m)', t: 'number', v: '6' },
    { k: 'height', l: 'Height (m)', t: 'number', v: '2' },
    { k: 'area', l: 'Member Area (cm²)', t: 'number', v: '10' }
  ], run: (v) => {
    const P = pos(v.load, 10) * 1000, S = pos(v.span, 6), H = pos(v.height, 2);
    const theta = Math.atan2(H, S / 2);
    const member = P / (2 * Math.sin(theta));
    const length = Math.hypot(S / 2, H);
    const stress = member / (pos(v.area, 10) * 1e-4);
    return `Support reactions: ${fmt(P / 2000, 2)} kN each\nDiagonal angle: ${fmt(theta * 180 / Math.PI, 2)}°\nDiagonal member force: ${fmt(member / 1000, 2)} kN (compression)\nBottom chord force: ${fmt(P / 2 / Math.tan(theta) / 1000, 2)} kN (tension)\nDiagonal length: ${fmt(length, 3)} m\nMember stress: ${fmt(stress / 1e6, 2)} MPa\nUtilisation vs 250 MPa steel: ${fmt(stress / 250e6 * 100, 1)} %`;
  } });

  // 30. Sky chart
  add({ id: 'b18-qt-physics-sky-chart', group: G, cat: 'physics', name: 'Alt-Az Sky Position Calculator', desc: 'Convert right ascension and declination into altitude and azimuth for an observer and local sidereal time.', fields: [
    { k: 'ra', l: 'Right Ascension (h)', t: 'number', v: '5.5' },
    { k: 'dec', l: 'Declination (°)', t: 'number', v: '-5' },
    { k: 'lat', l: 'Observer Latitude (° N)', t: 'number', v: '25.34' },
    { k: 'lst', l: 'Local Sidereal Time (h)', t: 'number', v: '10.5' }
  ], run: (v) => {
    const ra = num(v.ra, 5.5), dec = num(v.dec, -5), lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
    const lst = num(v.lst, 10.5);
    const H = ((lst - ra) * 15 % 360 + 540) % 360 - 180;
    const dr = dec * Math.PI / 180, pr = lat * Math.PI / 180, hr = H * Math.PI / 180;
    const sinAlt = Math.sin(dr) * Math.sin(pr) + Math.cos(dr) * Math.cos(pr) * Math.cos(hr);
    const alt = Math.asin(clamp(sinAlt, -1, 1));
    const cosAlt = Math.cos(alt);
    let az = 0;
    if (Math.abs(cosAlt) > 1e-6) {
      const cosA = (Math.sin(dr) - Math.sin(pr) * sinAlt) / (Math.cos(pr) * cosAlt);
      az = Math.acos(clamp(cosA, -1, 1));
      if (Math.sin(hr) > 0) az = 2 * Math.PI - az;
    }
    return `Hour angle: ${fmt(H, 2)}°\nAltitude: ${fmt(alt * 180 / Math.PI, 2)}°\nAzimuth (from north, eastward): ${fmt(az * 180 / Math.PI, 2)}°\nAir mass at this altitude: ${fmt(alt > 0.01 ? 1 / Math.max(0.02, Math.sin(alt)) : 0, 2)}\nVisibility: ${alt > 0 ? 'above the horizon' : 'below the horizon'}\nZenith distance: ${fmt(90 - alt * 180 / Math.PI, 2)}°`;
  } });

  // 31. Sundial
  add({ id: 'b18-qt-physics-sundial', group: G, cat: 'physics', name: 'Sundial Shadow Length & Direction Tool', desc: 'Use solar declination and hour angle to predict gnomon shadow length, altitude and bearing.', fields: [
    { k: 'lat', l: 'Latitude (° N)', t: 'number', v: '25.34' },
    { k: 'doy', l: 'Day of Year', t: 'number', v: '355' },
    { k: 'solar', l: 'Solar Time (h)', t: 'number', v: '15' },
    { k: 'gnomon', l: 'Gnomon Height (cm)', t: 'number', v: '10' }
  ], run: (v) => {
    const lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
    const n = clamp(Math.round(num(v.doy, 355)), 1, 366);
    const st = ((num(v.solar, 15) % 24) + 24) % 24;
    const dec = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365);
    const H = 15 * (st - 12);
    const dr = dec * Math.PI / 180, pr = lat * Math.PI / 180, hr = H * Math.PI / 180;
    const sinAlt = Math.sin(dr) * Math.sin(pr) + Math.cos(dr) * Math.cos(pr) * Math.cos(hr);
    const alt = Math.asin(clamp(sinAlt, -1, 1)) * 180 / Math.PI;
    const cosAlt = Math.cos(alt * Math.PI / 180);
    let az = 0;
    if (cosAlt > 1e-6) {
      const cosA = (Math.sin(dr) - Math.sin(pr) * Math.sin(alt * Math.PI / 180)) / (Math.cos(pr) * cosAlt);
      az = Math.acos(clamp(cosA, -1, 1)) * 180 / Math.PI;
      if (H > 0) az = 360 - az;
    }
    const shadow = alt > 0.1 ? pos(v.gnomon, 10) / Math.tan(alt * Math.PI / 180) : 0;
    return `Solar declination: ${fmt(dec, 2)}°\nHour angle: ${fmt(H, 1)}°\nSolar altitude: ${fmt(alt, 2)}°\nSolar azimuth: ${fmt(az, 1)}° from north\nShadow length: ${alt > 0.1 ? fmt(shadow, 1) + ' cm' : 'Sun too low / below horizon'}\nShadow bearing: ${fmt((az + 180) % 360, 1)}°\nAnalemma-free clock check: ${fmt(st, 2)} h solar`;
  } });

  // 32. Wireless power
  add({ id: 'b18-qt-physics-wireless-power', group: G, cat: 'physics', name: 'Wireless Power Transfer Link Budget', desc: 'Apply the Friis equation to a wireless power link and report received power and efficiency.', fields: [
    { k: 'power', l: 'Transmit Power (W)', t: 'number', v: '5' },
    { k: 'freq', l: 'Frequency (MHz)', t: 'number', v: '915' },
    { k: 'dist', l: 'Separation (m)', t: 'number', v: '2' },
    { k: 'gt', l: 'Transmit Gain (dBi)', t: 'number', v: '6' },
    { k: 'gr', l: 'Receive Gain (dBi)', t: 'number', v: '6' }
  ], run: (v) => {
    const Pt = pos(v.power, 5), f = pos(v.freq, 915) * 1e6, d = Math.max(0.05, pos(v.dist, 2));
    const Gt = clamp(num(v.gt, 6), -10, 40), Gr = clamp(num(v.gr, 6), -10, 40);
    const lam = cL / f;
    const fspl = 20 * log10safe(4 * Math.PI * d / lam);
    const Pr = Pt * Math.pow(10, Gt / 10) * Math.pow(10, Gr / 10) * Math.pow(lam / (4 * Math.PI * d), 2);
    return `Wavelength: ${fmt(lam * 100, 2)} cm\nFree-space path loss: ${fmt(fspl, 2)} dB\nReceived power: ${fmt(Pr * 1000, 3)} mW (${fmt(10 * log10safe(Pr * 1000), 2)} dBm)\nLink efficiency: ${fmt(Pr / Pt * 100, 3)} %\nEffective aperture: ${fmt(Math.pow(10, Gr / 10) * lam * lam / (4 * Math.PI) * 1e4, 2)} cm²\nReactive near-field boundary λ/2π: ${fmt(lam / (2 * Math.PI), 3)} m`;
  } });

  // 33. Microwave oven
  add({ id: 'b18-qt-physics-microwave-oven', group: G, cat: 'physics', name: 'Microwave Heating Time Calculator', desc: 'Estimate the energy and time to heat a food mass, plus power density and penetration depth.', fields: [
    { k: 'power', l: 'Microwave Power (W)', t: 'number', v: '900' },
    { k: 'mass', l: 'Food Mass (g)', t: 'number', v: '250' },
    { k: 'cp', l: 'Specific Heat (kJ/kg·K)', t: 'number', v: '4.18' },
    { k: 't0', l: 'Initial Temperature (°C)', t: 'number', v: '20' },
    { k: 't1', l: 'Target Temperature (°C)', t: 'number', v: '80' },
    { k: 'eff', l: 'Absorption Efficiency (%)', t: 'number', v: '70' }
  ], run: (v) => {
    const P = pos(v.power, 900), m = pos(v.mass, 250) / 1000;
    const cp = pos(v.cp, 4.18) * 1000;
    const dT = Math.max(0, num(v.t1, 80) - num(v.t0, 20));
    const eff = clamp(num(v.eff, 70), 5, 100) / 100;
    const E = m * cp * dT;
    const t = E / (P * eff);
    const depth = 1.4;
    return `Energy absorbed: ${fmt(E / 1000, 1)} kJ\nMagnetron energy input: ${fmt(E / eff / 1000, 1)} kJ\nHeating time: ${fmt(t, 0)} s (${fmt(t / 60, 2)} min)\nTemperature rise: ${fmt(dT, 1)} K\nPower density (25 L cavity): ${fmt(P / 25, 1)} W/L\nWater penetration depth at 2.45 GHz: ${fmt(depth, 2)} cm\nStanding-wave half-wavelength: ${fmt(cL / 2.45e9 * 100 / 2, 2)} cm`;
  } });

  // 34. Tesla coil
  add({ id: 'b18-qt-physics-tesla-coil', group: G, cat: 'physics', name: 'Tesla Coil Resonance & Output Calculator', desc: 'Find primary and secondary resonance, voltage gain and expected spark length for a spark-gap coil.', fields: [
    { k: 'cp', l: 'Primary Capacitance (nF)', t: 'number', v: '20' },
    { k: 'lp', l: 'Primary Inductance (µH)', t: 'number', v: '50' },
    { k: 'ls', l: 'Secondary Inductance (mH)', t: 'number', v: '20' },
    { k: 'cs', l: 'Secondary Capacitance (pF)', t: 'number', v: '15' },
    { k: 'vin', l: 'Primary Voltage (kV)', t: 'number', v: '10' },
    { k: 'eff', l: 'Energy Transfer Efficiency (%)', t: 'number', v: '60' }
  ], run: (v) => {
    const Cp = pos(v.cp, 20) * 1e-9, Lp = pos(v.lp, 50) * 1e-6;
    const Ls = pos(v.ls, 20) * 1e-3, Cs = pos(v.cs, 15) * 1e-12;
    const fp = 1 / (2 * Math.PI * Math.sqrt(Lp * Cp));
    const fs = 1 / (2 * Math.PI * Math.sqrt(Ls * Cs));
    const eff = clamp(num(v.eff, 60), 5, 95) / 100;
    const vs = pos(v.vin, 10) * 1000 * Math.sqrt(Cp / Cs) * Math.sqrt(eff);
    return `Primary resonance: ${fmt(fp / 1000, 2)} kHz\nSecondary resonance: ${fmt(fs / 1000, 2)} kHz\nTuning ratio fs/fp: ${fmt(fs / fp, 3)}\nIdeal voltage gain √(Cp/Cs): ${fmt(Math.sqrt(Cp / Cs), 1)}×\nSecondary peak voltage: ${fmt(vs / 1000, 1)} kV\nSpark length estimate (0.5 mm/kV): ${fmt(vs / 1000 * 0.5, 0)} mm\nPrimary stored energy: ${fmt(0.5 * Cp * Math.pow(pos(v.vin, 10) * 1000, 2), 1)} J`;
  } });

  // 35. Loudspeaker
  add({ id: 'b18-qt-physics-loudspeaker', group: G, cat: 'physics', name: 'Loudspeaker SPL & Excursion Calculator', desc: 'Predict sound pressure level from sensitivity and power, then check displacement limits.', fields: [
    { k: 'sens', l: 'Sensitivity (dB/W/m)', t: 'number', v: '88' },
    { k: 'power', l: 'Amplifier Power (W)', t: 'number', v: '50' },
    { k: 'dist', l: 'Listening Distance (m)', t: 'number', v: '3' },
    { k: 'dia', l: 'Cone Diameter (cm)', t: 'number', v: '15' },
    { k: 'xmax', l: 'Xmax (mm)', t: 'number', v: '5' }
  ], run: (v) => {
    const sens = clamp(num(v.sens, 88), 60, 120), P = pos(v.power, 50), d = pos(v.dist, 3);
    const dia = pos(v.dia, 15) / 100, x = pos(v.xmax, 5) / 1000;
    const spl = sens + 10 * log10safe(P) - 20 * log10safe(d);
    const Sd = Math.PI * (dia / 2) ** 2;
    const pMax = rhoAir * 343 * Sd * 100 * x / Math.SQRT2;
    const splMax = 20 * log10safe(pMax / 2e-5);
    return `SPL at ${fmt(d, 1)} m: ${fmt(spl, 1)} dB\nElectrical power: ${fmt(P, 1)} W\nCone area: ${fmt(Sd * 1e4, 1)} cm²\nDisplacement-limited SPL at 100 Hz: ${fmt(splMax, 1)} dB\nPeak volume displacement: ${fmt(Sd * x * 1e6, 1)} cm³\nPower needed for 90 dB at this distance: ${fmt(Math.pow(10, (90 - sens + 20 * log10safe(d)) / 10), 1)} W\nRadiated acoustic power at 1 m: ${fmt(pMax * pMax / (2 * rhoAir * 343) * 4 * Math.PI, 3)} W`;
  } });

  // 36. Trebuchet
  add({ id: 'b18-qt-physics-trebuchet', group: G, cat: 'physics', name: 'Counterweight Trebuchet Range Calculator', desc: 'Convert counterweight drop energy into projectile speed, range and momentum.', fields: [
    { k: 'mass', l: 'Counterweight Mass (kg)', t: 'number', v: '500' },
    { k: 'drop', l: 'Counterweight Drop (m)', t: 'number', v: '3' },
    { k: 'proj', l: 'Projectile Mass (kg)', t: 'number', v: '10' },
    { k: 'eff', l: 'Energy Efficiency (%)', t: 'number', v: '55' },
    { k: 'angle', l: 'Release Angle (°)', t: 'number', v: '45' }
  ], run: (v) => {
    const M = pos(v.mass, 500), H = pos(v.drop, 3), m = pos(v.proj, 10);
    const eff = clamp(num(v.eff, 55), 5, 95) / 100;
    const th = clamp(num(v.angle, 45), 5, 85);
    const E = M * g0 * H * eff;
    const speed = Math.sqrt(2 * E / m);
    const range = speed * speed * Math.sin(2 * th * Math.PI / 180) / g0;
    return `Available energy: ${fmt(M * g0 * H / 1000, 1)} kJ\nEnergy transferred: ${fmt(E / 1000, 1)} kJ\nProjectile speed: ${fmt(speed, 1)} m/s (${fmt(speed * 3.28084, 0)} ft/s)\nTheoretical range: ${fmt(range, 0)} m\nApex height: ${fmt(speed * speed * Math.sin(th * Math.PI / 180) ** 2 / (2 * g0), 1)} m\nMomentum: ${fmt(m * speed, 0)} kg·m/s\nFlight time: ${fmt(2 * speed * Math.sin(th * Math.PI / 180) / g0, 2)} s`;
  } });

  // 37. Archery
  add({ id: 'b18-qt-physics-archery', group: G, cat: 'physics', name: 'Arrow Ballistics & Energy Calculator', desc: 'Find arrow speed, kinetic energy and the gravity drop over a target distance.', fields: [
    { k: 'draw', l: 'Draw Weight (lbf)', t: 'number', v: '45' },
    { k: 'length', l: 'Draw Length (in)', t: 'number', v: '28' },
    { k: 'eff', l: 'Bow Efficiency (%)', t: 'number', v: '78' },
    { k: 'grain', l: 'Arrow Mass (grains)', t: 'number', v: '400' },
    { k: 'range', l: 'Target Distance (m)', t: 'number', v: '50' }
  ], run: (v) => {
    const F = pos(v.draw, 45) * 4.4482216, d = pos(v.length, 28) * 0.0254;
    const eff = clamp(num(v.eff, 78), 10, 100) / 100;
    const m = pos(v.grain, 400) * 6.479891e-5;
    const E = 0.5 * F * d * eff;
    const speed = Math.sqrt(2 * E / m);
    const t = pos(v.range, 50) / speed;
    const drop = 0.5 * g0 * t * t;
    return `Stored bow energy: ${fmt(0.5 * F * d, 1)} J\nArrow kinetic energy: ${fmt(E, 2)} J (${fmt(E * 0.737562, 1)} ft·lb)\nArrow speed: ${fmt(speed, 1)} m/s (${fmt(speed * 3.28084, 0)} fps)\nArrow momentum: ${fmt(m * speed, 3)} kg·m/s\nFlight time to ${fmt(pos(v.range, 50), 0)} m: ${fmt(t, 3)} s\nGravity drop: ${fmt(drop * 100, 1)} cm\nLaunch angle needed: ${fmt(Math.atan(g0 * t / (2 * speed)) * 180 / Math.PI, 2)}°`;
  } });

  // 38. Bicycle
  add({ id: 'b18-qt-physics-bicycle', group: G, cat: 'physics', name: 'Bicycle Power, Speed & Gearing Calculator', desc: 'Balance rider power against grade, rolling and aerodynamic drag, then check cadence gearing.', fields: [
    { k: 'power', l: 'Rider Power (W)', t: 'number', v: '250' },
    { k: 'mass', l: 'Rider + Bike (kg)', t: 'number', v: '80' },
    { k: 'grade', l: 'Grade (%)', t: 'number', v: '4' },
    { k: 'cda', l: 'CdA (m²)', t: 'number', v: '0.35' },
    { k: 'crr', l: 'Rolling Resistance', t: 'number', v: '0.005' },
    { k: 'ratio', l: 'Gear Ratio (chainring/cog)', t: 'number', v: '2.8' }
  ], run: (v) => {
    const P = pos(v.power, 250), m = pos(v.mass, 80);
    const grade = clamp(num(v.grade, 4), -20, 30) / 100;
    const cda = pos(v.cda, 0.35), crr = clamp(num(v.crr, 0.005), 0.0005, 0.05);
    const theta = Math.atan(grade);
    const resist = m * g0 * (Math.sin(theta) + crr * Math.cos(theta));
    let lo = 0.1, hi = 40, speed = 1;
    for (let i = 0; i < 80; i += 1) {
      speed = 0.5 * (lo + hi);
      const need = resist * speed + 0.5 * rhoAir * cda * speed ** 3;
      if (need > P) hi = speed; else lo = speed;
    }
    const cadence = 85, wheel = 2.105;
    const geared = cadence / 60 * pos(v.ratio, 2.8) * wheel;
    const pG = m * g0 * Math.sin(theta) * speed, pR = m * g0 * crr * Math.cos(theta) * speed, pA = 0.5 * rhoAir * cda * speed ** 3;
    return `Equilibrium speed: ${fmt(speed * 3.6, 1)} km/h\nGravity component: ${fmt(pG, 0)} W\nRolling resistance: ${fmt(pR, 0)} W\nAerodynamic drag: ${fmt(pA, 0)} W\nSpeed at 85 rpm in this gear: ${fmt(geared * 3.6, 1)} km/h\nCadence for ${fmt(speed * 3.6, 1)} km/h: ${fmt(speed / (pos(v.ratio, 2.8) * wheel) * 60, 0)} rpm\nPower-to-weight: ${fmt(P / m, 2)} W/kg`;
  } });

  // 39. Sailing
  add({ id: 'b18-qt-physics-sailing', group: G, cat: 'physics', name: 'Sailing Apparent Wind & Drive Calculator', desc: 'Combine true wind and boat speed into apparent wind, sail drive and heeling force.', fields: [
    { k: 'tw', l: 'True Wind Speed (kn)', t: 'number', v: '15' },
    { k: 'angle', l: 'True Wind Angle (° off bow)', t: 'number', v: '45' },
    { k: 'boat', l: 'Boat Speed (kn)', t: 'number', v: '6' },
    { k: 'area', l: 'Sail Area (m²)', t: 'number', v: '30' },
    { k: 'cl', l: 'Sail Lift Coefficient', t: 'number', v: '1.2' },
    { k: 'cd', l: 'Sail Drag Coefficient', t: 'number', v: '0.2' },
    { k: 'lwl', l: 'Waterline Length (m)', t: 'number', v: '9' }
  ], run: (v) => {
    const V = pos(v.tw, 15) * 0.514444, vb = pos(v.boat, 6) * 0.514444;
    const th = clamp(num(v.angle, 45), 5, 175) * Math.PI / 180;
    const A = Math.sqrt(V * V + vb * vb + 2 * V * vb * Math.cos(th));
    const beta = Math.atan2(V * Math.sin(th), V * Math.cos(th) + vb);
    const q = 0.5 * rhoAir * A * A;
    const S = pos(v.area, 30), CL = clamp(num(v.cl, 1.2), 0, 2.5), CD = clamp(num(v.cd, 0.2), 0.01, 1.5);
    const L = q * S * CL, D = q * S * CD;
    const drive = L * Math.sin(beta) - D * Math.cos(beta);
    const heel = L * Math.cos(beta) + D * Math.sin(beta);
    return `Apparent wind speed: ${fmt(A / 0.514444, 1)} kn (${fmt(A, 2)} m/s)\nApparent wind angle: ${fmt(beta * 180 / Math.PI, 1)}° off bow\nDynamic pressure: ${fmt(q, 1)} Pa\nLift force: ${fmt(L, 0)} N\nDrag force: ${fmt(D, 0)} N\nForward drive: ${fmt(drive, 0)} N\nHeeling force: ${fmt(heel, 0)} N\nHull speed (waterline ${fmt(pos(v.lwl, 9), 1)} m): ${fmt(1.34 * Math.sqrt(pos(v.lwl, 9) * 3.28084), 1)} kn`;
  } });

  // 40. Seismic isolation
  add({ id: 'b18-qt-physics-seismic-isolation', group: G, cat: 'physics', name: 'Seismic Isolation Transmissibility Calculator', desc: 'Check bearing frequency, static deflection and vibration transmission across an isolation system.', fields: [
    { k: 'mass', l: 'Supported Mass (kg)', t: 'number', v: '5000' },
    { k: 'stiff', l: 'Bearing Stiffness (kN/m)', t: 'number', v: '200' },
    { k: 'zeta', l: 'Damping Ratio', t: 'number', v: '0.1' },
    { k: 'fg', l: 'Ground Frequency (Hz)', t: 'number', v: '3' }
  ], run: (v) => {
    const m = pos(v.mass, 5000), k = pos(v.stiff, 200) * 1000;
    const zeta = clamp(num(v.zeta, 0.1), 0, 0.8), fg = pos(v.fg, 3);
    const fn = Math.sqrt(k / m) / (2 * Math.PI);
    const r = fg / fn;
    const numT = 1 + Math.pow(2 * zeta * r, 2);
    const denT = Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2);
    const T = Math.sqrt(numT / denT);
    const defl = g0 / Math.pow(2 * Math.PI * fn, 2);
    return `Isolation frequency: ${fmt(fn, 3)} Hz\nFrequency ratio r = f/fn: ${fmt(r, 2)}\nTransmissibility: ${fmt(T * 100, 1)} %\nVibration reduction: ${fmt((1 - T) * 100, 1)} %\nStatic bearing deflection: ${fmt(defl * 1000, 1)} mm\nRequired stroke for 300 mm ground motion: ${fmt(300 * T, 1)} mm\nIsolation effective: ${r > Math.SQRT2 ? 'yes (r > √2)' : 'no, amplification possible'}`;
  } });

  // 41. Harmonograph
  add({ id: 'b18-qt-physics-harmonograph', group: G, cat: 'physics', name: 'Harmonograph Pattern Calculator', desc: 'Describe a two-pendulum damped Lissajous figure: ratio, envelope and oscillation counts.', fields: [
    { k: 'f1', l: 'X Pendulum Frequency (Hz)', t: 'number', v: '2' },
    { k: 'f2', l: 'Y Pendulum Frequency (Hz)', t: 'number', v: '3' },
    { k: 'decay', l: 'Decay Rate (1/s)', t: 'number', v: '0.15' },
    { k: 'time', l: 'Drawing Time (s)', t: 'number', v: '20' },
    { k: 'amp', l: 'Amplitude (mm)', t: 'number', v: '60' },
    { k: 'phase', l: 'Phase Difference (°)', t: 'number', v: '45' }
  ], run: (v) => {
    const f1 = pos(v.f1, 2), f2 = pos(v.f2, 3);
    const dec = Math.abs(num(v.decay, 0.15));
    const t = pos(v.time, 20), A = pos(v.amp, 60);
    const g = (a, b) => { let x = a, y = b; while (y > 0.0001) { const z = x % y; x = y; y = z; } return x; };
    const div = g(Math.round(f1 * 1000), Math.round(f2 * 1000)) || 1;
    const nx = Math.round(f1 * 1000 / div), ny = Math.round(f2 * 1000 / div);
    const env = A * Math.exp(-dec * t);
    return `Frequency ratio: ${fmt(f1 / f2, 3)} (${fmt(nx, 0)}:${fmt(ny, 0)} after reduction)\nX oscillations in ${fmt(t, 1)} s: ${fmt(f1 * t, 0)}\nY oscillations in ${fmt(t, 1)} s: ${fmt(f2 * t, 0)}\nDecay time constant: ${fmt(1 / Math.max(1e-6, dec), 2)} s\nEnvelope at end: ${fmt(env, 1)} mm (${fmt(env / A * 100, 1)} % of start)\nFigure width: ${fmt(2 * A, 0)} mm, height: ${fmt(2 * A, 0)} mm\nPhase difference: ${fmt(clamp(num(v.phase, 45), 0, 360), 0)}°`;
  } });

  // 42. Non-Newtonian fluid
  add({ id: 'b18-qt-physics-non-newtonian', group: G, cat: 'physics', name: 'Power-Law Non-Newtonian Flow Calculator', desc: 'Compute shear rate, apparent viscosity and Reynolds number for a power-law fluid in a pipe.', fields: [
    { k: 'K', l: 'Consistency Index K (Pa·sⁿ)', t: 'number', v: '10' },
    { k: 'n', l: 'Flow Index n', t: 'number', v: '0.4' },
    { k: 'rho', l: 'Density (kg/m³)', t: 'number', v: '1100' },
    { k: 'dia', l: 'Pipe Diameter (mm)', t: 'number', v: '50' },
    { k: 'vel', l: 'Mean Velocity (m/s)', t: 'number', v: '1.5' }
  ], run: (v) => {
    const K = pos(v.K, 10), n = clamp(num(v.n, 0.4), 0.05, 1.5);
    const rho = pos(v.rho, 1100), D = pos(v.dia, 50) / 1000, U = pos(v.vel, 1.5);
    const gamma = 8 * U / D * (3 * n + 1) / (4 * n);
    const tau = K * Math.pow(gamma, n);
    const mu = safeDiv(tau, gamma, 0);
    const Re = rho * U * D / Math.max(1e-9, mu);
    return `Wall shear rate: ${fmt(gamma, 1)} s⁻¹\nWall shear stress: ${fmt(tau, 2)} Pa\nApparent viscosity: ${fmt(mu, 3)} Pa·s\nGeneralised Reynolds number: ${fmt(Re, 0)}\nFlow regime: ${Re < 2100 ? 'laminar' : 'transitional or turbulent'}\nPressure gradient per metre: ${fmt(4 * tau / D / 1000, 2)} kPa/m\nFluid class: ${n < 0.95 ? 'shear-thinning' : n > 1.05 ? 'shear-thickening' : 'near-Newtonian'}`;
  } });

  // 43. Vernier caliper
  add({ id: 'b18-qt-physics-vernier-caliper', group: G, cat: 'physics', name: 'Vernier Caliper Reading Calculator', desc: 'Combine main-scale, vernier and zero-error readings into a corrected measurement in mm and cm.', fields: [
    { k: 'main', l: 'Main Scale Reading (mm)', t: 'number', v: '12' },
    { k: 'vernier', l: 'Coinciding Vernier Division', t: 'number', v: '7' },
    { k: 'divisions', l: 'Vernier Divisions', t: 'number', v: '50' },
    { k: 'zero', l: 'Zero Error (mm)', t: 'number', v: '0.02' },
    { k: 'sign', l: 'Zero Error Sign', t: 'select', v: 'positive', opts: [{ v: 'positive', l: 'Positive (reads high)' }, { v: 'negative', l: 'Negative (reads low)' }] }
  ], run: (v) => {
    const main = num(v.main, 12);
    const div = Math.max(1, Math.round(clamp(num(v.divisions, 50), 2, 200)));
    const vern = clamp(Math.round(num(v.vernier, 7)), 0, div);
    const lc = 1 / div;
    const zero = num(v.zero, 0.02) * (v.sign === 'negative' ? -1 : 1);
    const raw = main + vern * lc;
    const corrected = raw - zero;
    return `Least count: ${fmt(lc, 3)} mm\nVernier contribution: ${fmt(vern * lc, 3)} mm\nRaw reading: ${fmt(raw, 3)} mm\nZero correction: ${fmt(-zero, 3)} mm\nCorrected reading: ${fmt(corrected, 3)} mm\nIn centimetres: ${fmt(corrected / 10, 4)} cm\nResolution as fraction of main scale: 1/${fmt(div, 0)}`;
  } });

  // 44. Ticker tape
  add({ id: 'b18-qt-physics-ticker-tape', group: G, cat: 'physics', name: 'Ticker-Tape Motion Analyser', desc: 'Turn a row of dot positions into interval velocities, acceleration and average speed.', fields: [
    { k: 'freq', l: 'Ticker Frequency (Hz)', t: 'number', v: '50' },
    { k: 'dots', l: 'Dot Positions (cm, comma separated)', t: 'textarea', v: '1.2, 2.4, 4.0, 6.0, 8.4', rows: 3 }
  ], run: (v) => {
    const f = pos(v.freq, 50), dt = 1 / f;
    const xs = numList(v.dots);
    if (xs.length < 3) return `Need at least 3 dot positions.\nReceived: ${fmt(xs.length, 0)} valid numbers.\nInterval: ${fmt(dt, 4)} s`;
    const vel = [];
    for (let i = 1; i < xs.length; i += 1) vel.push((xs[i] - xs[i - 1]) / dt);
    const acc = [];
    for (let i = 1; i < vel.length; i += 1) acc.push((vel[i] - vel[i - 1]) / dt);
    const avgA = acc.reduce((a, b) => a + b, 0) / acc.length;
    return `Dots used: ${fmt(xs.length, 0)} at ${fmt(f, 0)} Hz\nTime interval per gap: ${fmt(dt, 4)} s\nVelocities (cm/s): ${vel.map((x) => fmt(x, 1)).join(', ')}\nMean velocity: ${fmt(vel.reduce((a, b) => a + b, 0) / vel.length / 100, 3)} m/s\nAccelerations (cm/s²): ${acc.map((x) => fmt(x, 0)).join(', ')}\nMean acceleration: ${fmt(avgA / 100, 3)} m/s²\nTotal displacement: ${fmt(xs[xs.length - 1] - xs[0], 2)} cm`;
  } });

  // 45. Meter conversion
  add({ id: 'b18-qt-physics-meter-conversion', group: G, cat: 'physics', name: 'Galvanometer to Ammeter & Voltmeter Converter', desc: 'Size the shunt and series multiplier that extend a moving-coil meter to new ranges.', fields: [
    { k: 'rg', l: 'Meter Resistance (Ω)', t: 'number', v: '50' },
    { k: 'ig', l: 'Full-Scale Current (mA)', t: 'number', v: '1' },
    { k: 'iamps', l: 'Target Ammeter Range (A)', t: 'number', v: '5' },
    { k: 'volts', l: 'Target Voltmeter Range (V)', t: 'number', v: '10' }
  ], run: (v) => {
    const Rg = pos(v.rg, 50), Ig = pos(v.ig, 1) / 1000;
    const I = pos(v.iamps, 5), V = pos(v.volts, 10);
    const shunt = Ig * Rg / Math.max(1e-12, I - Ig);
    const series = V / Ig - Rg;
    return `Meter full-scale voltage: ${fmt(Ig * Rg * 1000, 2)} mV\nShunt resistance for ${fmt(I, 2)} A: ${fmt(shunt * 1000, 3)} mΩ\nMultiplier resistance for ${fmt(V, 1)} V: ${fmt(series, 0)} Ω\nTotal voltmeter resistance: ${fmt(series + Rg, 0)} Ω\nShunt current at full scale: ${fmt(I - Ig, 3)} A\nShunt power dissipation: ${fmt(Ig * Ig * shunt * 1e9, 1)} nW\nAmmeter burden voltage: ${fmt(I * shunt * 1000, 2)} mV`;
  } });

  // 46. Conveyor belt
  add({ id: 'b18-qt-physics-conveyor-belt', group: G, cat: 'physics', name: 'Conveyor Belt Power & Tension Calculator', desc: 'Estimate drive power, belt tension and pulley torque for a loaded inclined conveyor.', fields: [
    { k: 'rate', l: 'Throughput (t/h)', t: 'number', v: '200' },
    { k: 'length', l: 'Conveyor Length (m)', t: 'number', v: '50' },
    { k: 'lift', l: 'Lift Height (m)', t: 'number', v: '5' },
    { k: 'speed', l: 'Belt Speed (m/s)', t: 'number', v: '1.5' },
    { k: 'mu', l: 'Friction Coefficient', t: 'number', v: '0.02' },
    { k: 'pulley', l: 'Pulley Diameter (mm)', t: 'number', v: '400' }
  ], run: (v) => {
    const md = pos(v.rate, 200) / 3.6, L = pos(v.length, 50), H = pos(v.lift, 5);
    const U = pos(v.speed, 1.5), mu = clamp(num(v.mu, 0.02), 0.001, 0.3);
    const Pg = md * g0 * H, Pf = md * g0 * mu * L, Pk = 0.5 * md * U * U;
    const Pt = Pg + Pf + Pk;
    const T = Pt / U;
    const torque = T * (pos(v.pulley, 400) / 2000);
    return `Mass flow: ${fmt(md, 2)} kg/s\nLift power: ${fmt(Pg / 1000, 2)} kW\nFriction power: ${fmt(Pf / 1000, 2)} kW\nAcceleration power: ${fmt(Pk / 1000, 2)} kW\nTotal drive power: ${fmt(Pt / 1000, 2)} kW\nBelt tension: ${fmt(T / 1000, 2)} kN\nPulley torque: ${fmt(torque, 0)} N·m\nSpecific energy: ${fmt(Pt / Math.max(0.01, md) / 1000, 3)} kJ/kg`;
  } });

  // 47. Oscilloscope
  add({ id: 'b18-qt-physics-oscilloscope', group: G, cat: 'physics', name: 'Oscilloscope Trace Measurement Tool', desc: 'Read amplitude, period and frequency from time-base and volt-per-division settings.', fields: [
    { k: 'vdiv', l: 'Volts per Division (V)', t: 'number', v: '0.5' },
    { k: 'vpp', l: 'Vertical Divisions (peak-peak)', t: 'number', v: '4' },
    { k: 'tdiv', l: 'Time per Division (µs)', t: 'number', v: '1' },
    { k: 'periodDiv', l: 'Horizontal Divisions per Cycle', t: 'number', v: '5' },
    { k: 'probe', l: 'Probe Attenuation (×)', t: 'number', v: '10' },
    { k: 'bw', l: 'Scope Bandwidth (MHz)', t: 'number', v: '100' }
  ], run: (v) => {
    const vdiv = pos(v.vdiv, 0.5), vppDiv = pos(v.vpp, 4), tdiv = pos(v.tdiv, 1);
    const pdiv = pos(v.periodDiv, 5), probe = pos(v.probe, 10), bw = pos(v.bw, 100);
    const Vpp = vdiv * vppDiv * probe;
    const T = tdiv * pdiv * 1e-6;
    return `Peak-to-peak voltage: ${fmt(Vpp, 2)} V\nPeak voltage: ${fmt(Vpp / 2, 2)} V\nRMS (sine): ${fmt(Vpp / (2 * Math.SQRT2), 3)} V\nPeriod: ${fmt(T * 1e6, 2)} µs\nFrequency: ${fmt(1 / T / 1000, 3)} kHz\nScope rise time (0.35/BW): ${fmt(0.35 / (bw * 1e6) * 1e9, 2)} ns\nSample rate for 10 points/cycle: ${fmt(10 / T / 1e6, 1)} MSa/s\nADC step at this setting: ${fmt(vdiv * probe * 8 / 256 * 1000, 2)} mV per 8-bit LSB`;
  } });

  // 48. Transistor bias
  add({ id: 'b18-qt-physics-transistor', group: G, cat: 'physics', name: 'BJT Base Bias & Operating Point Calculator', desc: 'Find base current, collector current, saturation state and dissipation for a common-emitter stage.', fields: [
    { k: 'vbb', l: 'Base Supply Vbb (V)', t: 'number', v: '5' },
    { k: 'rb', l: 'Base Resistor (kΩ)', t: 'number', v: '100' },
    { k: 'vcc', l: 'Collector Supply Vcc (V)', t: 'number', v: '12' },
    { k: 'rc', l: 'Collector Resistor (kΩ)', t: 'number', v: '2' },
    { k: 'hfe', l: 'Current Gain hFE', t: 'number', v: '150' },
    { k: 'vbe', l: 'Base-Emitter Drop (V)', t: 'number', v: '0.7' }
  ], run: (v) => {
    const Vbb = Math.max(0, num(v.vbb, 5)), Rb = pos(v.rb, 100) * 1000;
    const Vcc = pos(v.vcc, 12), Rc = pos(v.rc, 2) * 1000;
    const hfe = clamp(num(v.hfe, 150), 1, 2000), Vbe = clamp(num(v.vbe, 0.7), 0.1, 1.2);
    const Ib = Math.max(0, Vbb - Vbe) / Rb;
    const IcSat = (Vcc - 0.2) / Rc;
    const IcActive = hfe * Ib;
    const sat = IcActive > IcSat;
    const Ic = sat ? IcSat : IcActive;
    const Vce = sat ? 0.2 : Vcc - Ic * Rc;
    return `Base current: ${fmt(Ib * 1e6, 2)} µA\nPredicted active collector current: ${fmt(IcActive * 1000, 3)} mA\nSaturation current ceiling: ${fmt(IcSat * 1000, 3)} mA\nActual collector current: ${fmt(Ic * 1000, 3)} mA\nOperating region: ${sat ? 'saturated' : 'active'}\nVce: ${fmt(Vce, 2)} V\nCollector dissipation: ${fmt(Vce * Ic * 1000, 2)} mW\nEffective gain in circuit: ${fmt(Ic / Math.max(1e-12, Ib), 0)}`;
  } });

  // 49. Sampling
  add({ id: 'b18-qt-physics-sampling', group: G, cat: 'physics', name: 'Sampling, Aliasing & Quantisation Calculator', desc: 'Check Nyquist compliance, alias frequency, resolution and theoretical signal-to-noise ratio.', fields: [
    { k: 'signal', l: 'Signal Frequency (Hz)', t: 'number', v: '440' },
    { k: 'fs', l: 'Sample Rate (Hz)', t: 'number', v: '1000' },
    { k: 'bits', l: 'Bit Depth', t: 'number', v: '16' },
    { k: 'range', l: 'Full-Scale Range (V)', t: 'number', v: '5' }
  ], run: (v) => {
    const f = pos(v.signal, 440), fs = pos(v.fs, 1000);
    const bits = Math.round(clamp(num(v.bits, 16), 4, 32)), FS = pos(v.range, 5);
    const nyq = fs / 2;
    const alias = Math.abs(f - Math.round(f / fs) * fs);
    const snr = 6.02 * bits + 1.76;
    const lsb = FS / Math.pow(2, bits);
    return `Nyquist frequency: ${fmt(nyq, 1)} Hz\nNyquist status: ${f < nyq ? 'compliant' : 'aliasing occurs'}\nObserved alias frequency: ${fmt(alias, 2)} Hz\nSamples per signal cycle: ${fmt(fs / f, 2)}\nQuantisation step (LSB): ${fmt(lsb * 1e6, 2)} µV\nTheoretical SNR: ${fmt(snr, 2)} dB\nEffective number of bits: ${fmt((snr - 1.76) / 6.02, 1)}\nRecord length for 1 Hz resolution: ${fmt(fs, 0)} samples over 1.00 s`;
  } });

  // 50. Stern-Gerlach
  add({ id: 'b18-qt-physics-stern-gerlach', group: G, cat: 'physics', name: 'Stern-Gerlach Beam Deflection Calculator', desc: 'Estimate silver-atom thermal speed and magnetic deflection in a strong field gradient.', fields: [
    { k: 'temp', l: 'Oven Temperature (K)', t: 'number', v: '1300' },
    { k: 'grad', l: 'Field Gradient (T/m)', t: 'number', v: '100' },
    { k: 'length', l: 'Magnet Length (m)', t: 'number', v: '0.1' },
    { k: 'drift', l: 'Drift Distance to Plate (m)', t: 'number', v: '0.2' }
  ], run: (v) => {
    const T = pos(v.temp, 1300), grad = pos(v.grad, 100);
    const L = pos(v.length, 0.1), D = pos(v.drift, 0.2);
    const mAg = 107.8682 * 1.66053906660e-27;
    const vx = Math.sqrt(3 * kB * T / mAg);
    const muB = 9.2740100783e-24;
    const F = muB * grad;
    const a = F / mAg;
    const t = L / vx;
    const y = 0.5 * a * t * t;
    const vy = a * t;
    const spot = 2 * (y + vy * D / vx);
    return `Mean thermal speed: ${fmt(vx, 1)} m/s\nMagnetic force per atom: ${sci(F, 3)} N\nTransverse acceleration: ${fmt(a / g0, 0)} g\nTime in magnet: ${fmt(t * 1e6, 2)} µs\nDeflection inside magnet: ${fmt(y * 1000, 3)} mm\nDeflection at plate: ${fmt((y + vy * D / vx) * 1000, 3)} mm\nBeam splitting (two spots): ${fmt(spot * 1000, 3)} mm`;
  } });

  // 51. Quantum statistics
  add({ id: 'b18-qt-physics-quantum-statistics', group: G, cat: 'physics', name: 'Fermi-Dirac & Bose-Einstein Occupation Tool', desc: 'Compare quantum and classical occupation numbers at a given energy above the chemical potential.', fields: [
    { k: 'energy', l: 'Energy Above μ (eV)', t: 'number', v: '0.05' },
    { k: 'temp', l: 'Temperature (K)', t: 'number', v: '300' },
    { k: 'degeneracy', l: 'State Degeneracy g', t: 'number', v: '2' }
  ], run: (v) => {
    const dE = num(v.energy, 0.05) * qe, T = pos(v.temp, 300);
    const g = clamp(Math.round(num(v.degeneracy, 2)), 1, 12);
    const x = dE / (kB * T);
    const fd = x > 700 ? 0 : 1 / (Math.exp(clamp(x, -700, 700)) + 1);
    const be = x > 0.0001 ? 1 / Math.expm1(Math.min(700, x)) : 0;
    const mb = x >= -50 && x < 700 ? Math.exp(-x) : 0;
    return `Reduced energy (E-μ)/kT: ${fmt(x, 3)}\nThermal energy kT: ${fmt(kB * T / qe * 1000, 1)} meV\nFermi-Dirac occupation: ${fmt(fd, 4)}\nBose-Einstein occupation: ${x > 0.0001 ? fmt(be, 4) : 'not defined below μ'}\nMaxwell-Boltzmann factor: ${x < -50 ? 'not applicable (strongly degenerate)' : fmt(mb, 4)}\nWeighted occupation (×g): ${fmt(fd * g, 4)}\nClassical limit valid: ${x > 3 ? 'yes, exp(-x) accurate' : 'no, quantum statistics required'}`;
  } });

  // 52. Pendulum and string wave
  add({ id: 'b18-qt-physics-pendulum-wave', group: G, cat: 'physics', name: 'Pendulum Period & String Wave Calculator', desc: 'Correct a pendulum period for amplitude and find wave speed, wavelength and impedance on a string.', fields: [
    { k: 'length', l: 'Pendulum Length (m)', t: 'number', v: '1' },
    { k: 'grav', l: 'Gravity (m/s²)', t: 'number', v: '9.81' },
    { k: 'amplitude', l: 'Amplitude (°)', t: 'number', v: '10' },
    { k: 'tension', l: 'String Tension (N)', t: 'number', v: '20' },
    { k: 'density', l: 'Linear Density (g/m)', t: 'number', v: '2' },
    { k: 'freq', l: 'Wave Frequency (Hz)', t: 'number', v: '5' }
  ], run: (v) => {
    const L = pos(v.length, 1), g = pos(v.grav, 9.81);
    const amp = clamp(num(v.amplitude, 10), 0, 80) * Math.PI / 180;
    const T0 = 2 * Math.PI * Math.sqrt(L / g);
    const T = T0 * (1 + amp * amp / 16);
    const Ten = pos(v.tension, 20), mu = pos(v.density, 2) / 1000;
    const c = Math.sqrt(Ten / mu);
    const f = pos(v.freq, 5);
    return `Small-angle period: ${fmt(T0, 4)} s\nAmplitude-corrected period: ${fmt(T, 4)} s (+${fmt((T / T0 - 1) * 100, 2)} %)\nPendulum frequency: ${fmt(1 / T, 4)} Hz\nString wave speed: ${fmt(c, 2)} m/s\nWavelength at ${fmt(f, 1)} Hz: ${fmt(c / f, 2)} m\nString impedance: ${fmt(Math.sqrt(Ten * mu), 3)} kg/s\nFundamental of ${fmt(L, 2)} m string: ${fmt(c / (2 * L), 2)} Hz`;
  } });

  // 53. Hurricane
  add({ id: 'b18-qt-physics-hurricane', group: G, cat: 'physics', name: 'Tropical Cyclone Intensity Calculator', desc: 'Estimate maximum winds from pressure deficit, Saffir-Simpson category and storm surge height.', fields: [
    { k: 'central', l: 'Central Pressure (hPa)', t: 'number', v: '950' },
    { k: 'ambient', l: 'Ambient Pressure (hPa)', t: 'number', v: '1010' },
    { k: 'lat', l: 'Latitude (°)', t: 'number', v: '18' },
    { k: 'rmw', l: 'Radius of Max Wind (km)', t: 'number', v: '40' },
    { k: 'translation', l: 'Translation Speed (km/h)', t: 'number', v: '20' }
  ], run: (v) => {
    const Pc = clamp(num(v.central, 950), 850, 1015);
    const Pa = clamp(num(v.ambient, 1010), 990, 1030);
    const dP = Math.max(0, Pa - Pc);
    const vms = 6.3 * Math.sqrt(dP);
    const kt = vms * 1.94384;
    const cats = [[137, 'Category 5'], [113, 'Category 4'], [96, 'Category 3'], [83, 'Category 2'], [64, 'Category 1'], [34, 'Tropical storm'], [0, 'Tropical depression']];
    let cat = 'Tropical depression';
    for (let i = 0; i < cats.length; i += 1) { if (kt >= cats[i][0]) { cat = cats[i][1]; break; } }
    const lat = clamp(num(v.lat, 18), 0, 60);
    const fCor = 2 * 7.2921159e-5 * Math.sin(lat * Math.PI / 180);
    const r = pos(v.rmw, 40) * 1000;
    const grad = Math.sqrt(dP * 100 / 1.15);
    const surge = dP * 0.01 + pos(v.translation, 20) / 3.6 * 0.15;
    return `Pressure deficit: ${fmt(dP, 1)} hPa\nMax sustained wind: ${fmt(vms, 1)} m/s (${fmt(kt, 0)} kt)\nSaffir-Simpson: ${cat}\nGradient-wind check √(Δp/ρ): ${fmt(grad, 1)} m/s\nCoriolis parameter: ${fmt(fCor * 1e5, 2)} ×10⁻⁵ s⁻¹\nRossby radius (v/f): ${fmt(vms / Math.max(1e-9, fCor) / 1000, 0)} km\nStorm surge estimate: ${fmt(surge, 2)} m\nCategory threshold margin: ${fmt(kt - (cats.find((c) => c[1] === cat) || [0])[0], 1)} kt`;
  } });

  // 54. Volcano
  add({ id: 'b18-qt-physics-volcano', group: G, cat: 'physics', name: 'Volcanic Eruption Mass & VEI Estimator', desc: 'Turn vent size and exit velocity into discharge rate, erupted volume, VEI and thermal energy.', fields: [
    { k: 'height', l: 'Plume Height (km)', t: 'number', v: '10' },
    { k: 'dia', l: 'Vent Diameter (m)', t: 'number', v: '30' },
    { k: 'vel', l: 'Exit Velocity (m/s)', t: 'number', v: '100' },
    { k: 'rho', l: 'Magma Density (kg/m³)', t: 'number', v: '2500' },
    { k: 'minutes', l: 'Eruption Duration (min)', t: 'number', v: '30' }
  ], run: (v) => {
    const D = pos(v.dia, 30), U = pos(v.vel, 100), rho = pos(v.rho, 2500);
    const mins = pos(v.minutes, 30);
    const A = Math.PI * (D / 2) ** 2;
    const Q = A * U;
    const md = rho * Q;
    const vol = Q * mins * 60;
    const vei = clamp(log10safe(vol) - 4, 0, 8);
    return `Vent area: ${fmt(A, 1)} m²\nVolume discharge rate: ${fmt(Q, 0)} m³/s\nMass discharge rate: ${fmt(md / 1e6, 1)} ×10⁶ kg/s\nErupted volume: ${fmt(vol / 1e6, 2)} million m³ (${fmt(vol / 1e9, 3)} km³)\nEstimated VEI: ${fmt(vei, 1)}\nPlume height given: ${fmt(pos(v.height, 10), 1)} km\nThermal energy released: ${fmt(md * mins * 60 * 1e6 / 4.184e15, 1)} Mt TNT\nAsh mass at 10% of magma: ${fmt(md * mins * 60 * 0.1 / 1e9, 2)} Mt`;
  } });

  // 55. Radio propagation
  add({ id: 'b18-qt-physics-radio-propagation', group: G, cat: 'physics', name: 'Radio Path Loss & Horizon Calculator', desc: 'Compute free-space path loss, received power and radio horizon for a VHF/UHF link.', fields: [
    { k: 'freq', l: 'Frequency (MHz)', t: 'number', v: '100' },
    { k: 'power', l: 'Transmit Power (W)', t: 'number', v: '100' },
    { k: 'gt', l: 'Tx Antenna Gain (dBi)', t: 'number', v: '10' },
    { k: 'gr', l: 'Rx Antenna Gain (dBi)', t: 'number', v: '3' },
    { k: 'dist', l: 'Link Distance (km)', t: 'number', v: '50' },
    { k: 'height', l: 'Antenna Height (m)', t: 'number', v: '30' }
  ], run: (v) => {
    const f = pos(v.freq, 100), P = pos(v.power, 100), d = pos(v.dist, 50);
    const Gt = clamp(num(v.gt, 10), -10, 50), Gr = clamp(num(v.gr, 3), -10, 50);
    const fspl = 32.44 + 20 * log10safe(f) + 20 * log10safe(d);
    const ptDbm = 10 * log10safe(P * 1000);
    const prDbm = ptDbm + Gt + Gr - fspl;
    const horizon = 3.57 * Math.sqrt(pos(v.height, 30));
    return `Wavelength: ${fmt(cL / (f * 1e6), 2)} m\nFree-space path loss: ${fmt(fspl, 1)} dB\nTransmit power: ${fmt(ptDbm, 1)} dBm\nReceived power: ${fmt(prDbm, 1)} dBm (${fmt(Math.pow(10, prDbm / 10) * 1e6, 1)} nW)\nRadio horizon per antenna: ${fmt(horizon, 1)} km\nTwo-antenna horizon: ${fmt(2 * horizon, 1)} km\nLink status at ${fmt(d, 0)} km: ${d <= 2 * horizon ? 'within line of sight' : 'beyond geometric horizon'}`;
  } });

  // 56. Household circuit
  add({ id: 'b18-qt-physics-household-circuit', group: G, cat: 'physics', name: 'Household Circuit Load & Breaker Check', desc: 'Check appliance current, breaker headroom, cable drop and wasted power on a domestic circuit.', fields: [
    { k: 'load', l: 'Total Load (W)', t: 'number', v: '3000' },
    { k: 'voltage', l: 'Supply Voltage (V)', t: 'number', v: '230' },
    { k: 'length', l: 'Cable Run (m)', t: 'number', v: '20' },
    { k: 'area', l: 'Conductor Area (mm²)', t: 'number', v: '2.5' },
    { k: 'breaker', l: 'Breaker Rating (A)', t: 'number', v: '16' },
    { k: 'pf', l: 'Power Factor', t: 'number', v: '1' }
  ], run: (v) => {
    const P = pos(v.load, 3000), V = pos(v.voltage, 230);
    const pf = clamp(num(v.pf, 1), 0.3, 1), L = pos(v.length, 20);
    const A = pos(v.area, 2.5) * 1e-6, br = pos(v.breaker, 16);
    const I = P / (V * pf);
    const R = 2 * 1.724e-8 * L / A;
    const vd = I * R;
    return `Load current: ${fmt(I, 2)} A\nBreaker loading: ${fmt(I / br * 100, 1)} % of ${fmt(br, 0)} A\nBreaker verdict: ${I > br ? 'overload — upsize breaker or split circuit' : 'within rating'}\nLoop resistance: ${fmt(R, 4)} Ω\nVoltage drop: ${fmt(vd, 2)} V (${fmt(vd / V * 100, 2)} %)\nCable power loss: ${fmt(I * I * R, 1)} W\nApparent power: ${fmt(V * I / 1000, 2)} kVA\nRecommended standard breaker: ${fmt([6, 10, 16, 20, 25, 32, 40, 50, 63].find((x) => x >= I * 1.25) || 63, 0)} A (125 % rule)`;
  } });

  // 57. RC circuit dynamics
  add({ id: 'b18-qt-physics-circuit-dynamics', group: G, cat: 'physics', name: 'RC Charge & Cutoff Dynamics Calculator', desc: 'Track capacitor voltage and current during charging, plus stored energy and cutoff frequency.', fields: [
    { k: 'r', l: 'Resistance (kΩ)', t: 'number', v: '10' },
    { k: 'c', l: 'Capacitance (µF)', t: 'number', v: '100' },
    { k: 'supply', l: 'Supply Voltage (V)', t: 'number', v: '12' },
    { k: 'time', l: 'Elapsed Time (ms)', t: 'number', v: '5' }
  ], run: (v) => {
    const R = pos(v.r, 10) * 1000, C = pos(v.c, 100) * 1e-6;
    const Vs = Math.abs(num(v.supply, 12)), t = Math.max(0, num(v.time, 5)) / 1000;
    const tau = R * C;
    const Vc = Vs * (1 - Math.exp(-t / tau));
    const I = Vs / R * Math.exp(-t / tau);
    return `Time constant τ: ${fmt(tau * 1000, 1)} ms\nCapacitor voltage at ${fmt(t * 1000, 1)} ms: ${fmt(Vc, 3)} V\nCharging current: ${fmt(I * 1e6, 1)} µA\nCharge stored: ${fmt(C * Vc * 1e6, 2)} µC\nEnergy stored: ${fmt(0.5 * C * Vc * Vc * 1e6, 2)} µJ\nFinal stored energy: ${fmt(0.5 * C * Vs * Vs * 1000, 2)} mJ\nCutoff frequency: ${fmt(1 / (2 * Math.PI * tau), 2)} Hz`;
  } });

  // 58. Railgun induction
  add({ id: 'b18-qt-physics-rail-induction', group: G, cat: 'physics', name: 'Railgun Lorentz Force & Muzzle Speed Tool', desc: 'Apply F = BIL to a rail launcher and find acceleration, exit speed and resistive loss.', fields: [
    { k: 'b', l: 'Magnetic Field (T)', t: 'number', v: '0.5' },
    { k: 'current', l: 'Current (kA)', t: 'number', v: '100' },
    { k: 'length', l: 'Rail Length (m)', t: 'number', v: '2' },
    { k: 'mass', l: 'Projectile Mass (g)', t: 'number', v: '50' },
    { k: 'res', l: 'Circuit Resistance (mΩ)', t: 'number', v: '5' }
  ], run: (v) => {
    const B = pos(v.b, 0.5), I = pos(v.current, 100) * 1000;
    const L = pos(v.length, 2), m = pos(v.mass, 50) / 1000, R = pos(v.res, 5) / 1000;
    const F = B * I * L;
    const a = F / m;
    const vExit = Math.sqrt(2 * a * L);
    const t = vExit / a;
    return `Lorentz force: ${fmt(F / 1000, 1)} kN\nAcceleration: ${fmt(a / 1e6, 2)} ×10⁶ m/s² (${fmt(a / g0, 0)} g)\nMuzzle speed: ${fmt(vExit, 0)} m/s\nKinetic energy: ${fmt(0.5 * m * vExit * vExit / 1000, 1)} kJ\nTime in rails: ${fmt(t * 1000, 3)} ms\nResistive loss: ${fmt(I * I * R / 1e6, 1)} MW\nMechanical power at exit: ${fmt(F * vExit / 1e6, 1)} MW`;
  } });

  // 59. Hall effect
  add({ id: 'b18-qt-physics-hall-effect', group: G, cat: 'physics', name: 'Hall Effect Carrier Density Calculator', desc: 'Derive Hall voltage, sheet carrier density and drift velocity from a thin conducting strip.', fields: [
    { k: 'b', l: 'Magnetic Field (T)', t: 'number', v: '1' },
    { k: 'current', l: 'Current (mA)', t: 'number', v: '10' },
    { k: 'thick', l: 'Thickness (µm)', t: 'number', v: '100' },
    { k: 'width', l: 'Width (mm)', t: 'number', v: '5' },
    { k: 'n', l: 'Carrier Density (10²² m⁻³)', t: 'number', v: '1' }
  ], run: (v) => {
    const B = pos(v.b, 1), I = pos(v.current, 10) / 1000;
    const t = pos(v.thick, 100) * 1e-6, w = pos(v.width, 5) / 1000;
    const n = pos(v.n, 1) * 1e22;
    const VH = I * B / (n * qe * t);
    const ns = n * t;
    const vd = I / (n * qe * w * t);
    return `Hall voltage: ${fmt(VH * 1000, 2)} mV\nSheet carrier density: ${fmt(ns, 3)} m⁻²\nDrift velocity: ${fmt(vd, 4)} m/s\nHall coefficient: ${sci(1 / (n * qe), 3)} m³/C\nHall field: ${fmt(VH / w, 2)} V/m\nMagnetic force on each carrier: ${sci(qe * vd * B, 3)} N`;
  } });

  // 60. Collision models
  add({ id: 'b18-qt-physics-momentum-models', group: G, cat: 'physics', name: '1D Collision & Restitution Calculator', desc: 'Solve elastic-to-perfectly-inelastic collisions with momentum and energy accounting.', fields: [
    { k: 'm1', l: 'Mass 1 (kg)', t: 'number', v: '2' },
    { k: 'u1', l: 'Velocity 1 (m/s)', t: 'number', v: '5' },
    { k: 'm2', l: 'Mass 2 (kg)', t: 'number', v: '3' },
    { k: 'u2', l: 'Velocity 2 (m/s)', t: 'number', v: '-2' },
    { k: 'e', l: 'Restitution Coefficient e', t: 'number', v: '0.6' }
  ], run: (v) => {
    const m1 = pos(v.m1, 2), m2 = pos(v.m2, 3);
    const u1 = num(v.u1, 5), u2 = num(v.u2, -2);
    const e = clamp(num(v.e, 0.6), 0, 1);
    const M = m1 + m2;
    const v1 = (m1 * u1 + m2 * u2 - e * m2 * (u1 - u2)) / M;
    const v2 = (m1 * u1 + m2 * u2 + e * m1 * (u1 - u2)) / M;
    const p = m1 * u1 + m2 * u2;
    const k0 = 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
    const k1 = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
    return `Final velocity 1: ${fmt(v1, 3)} m/s\nFinal velocity 2: ${fmt(v2, 3)} m/s\nTotal momentum before: ${fmt(p, 3)} kg·m/s\nTotal momentum after: ${fmt(m1 * v1 + m2 * v2, 3)} kg·m/s\nKinetic energy before: ${fmt(k0, 2)} J\nKinetic energy after: ${fmt(k1, 2)} J\nEnergy lost: ${fmt(k0 - k1, 2)} J (${fmt((1 - k1 / Math.max(1e-9, k0)) * 100, 1)} %)\nRelative speed after/before: ${fmt(e, 2)}\nCollision type: ${e > 0.99 ? 'elastic' : e < 0.01 ? 'perfectly inelastic' : 'partially elastic'}`;
  } });

  // 61. Gas column
  add({ id: 'b18-qt-physics-gas-column', group: G, cat: 'physics', name: 'Isothermal Atmosphere Column Calculator', desc: 'Find scale height, pressure, density and overlying mass fraction for an air column.', fields: [
    { k: 'p0', l: 'Surface Pressure (kPa)', t: 'number', v: '101.325' },
    { k: 'temp', l: 'Temperature (K)', t: 'number', v: '288' },
    { k: 'mm', l: 'Molar Mass (g/mol)', t: 'number', v: '28.97' },
    { k: 'height', l: 'Height (m)', t: 'number', v: '1000' }
  ], run: (v) => {
    const P0 = pos(v.p0, 101.325) * 1000, T = pos(v.temp, 288);
    const M = pos(v.mm, 28.97) / 1000, h = Math.max(0, num(v.height, 1000));
    const H = Rgas * T / (M * g0);
    const P = P0 * Math.exp(-h / H);
    const rho = P * M / (Rgas * T);
    return `Scale height H: ${fmt(H, 1)} m\nPressure at ${fmt(h, 0)} m: ${fmt(P / 1000, 3)} kPa (${fmt(P / P0 * 100, 2)} % of surface)\nDensity at that height: ${fmt(rho, 4)} kg/m³\nFraction of atmosphere above: ${fmt(P / P0 * 100, 2)} %\nTotal column mass: ${fmt(P0 / g0, 0)} kg/m²\nMass above ${fmt(h, 0)} m: ${fmt(P / g0, 0)} kg/m²\nPressure e-folding height: ${fmt(H, 0)} m`;
  } });

  // 62. Wave graphs
  add({ id: 'b18-qt-physics-wave-graphs', group: G, cat: 'physics', name: 'Wave Superposition & Beat Calculator', desc: 'Add two sinusoidal waves, find the resultant at a moment and the beat envelope period.', fields: [
    { k: 'a1', l: 'Amplitude 1', t: 'number', v: '1' },
    { k: 'f1', l: 'Frequency 1 (Hz)', t: 'number', v: '2' },
    { k: 'a2', l: 'Amplitude 2', t: 'number', v: '1' },
    { k: 'f2', l: 'Frequency 2 (Hz)', t: 'number', v: '2.1' },
    { k: 'phase', l: 'Phase of Wave 2 (°)', t: 'number', v: '90' },
    { k: 'time', l: 'Sample Time (s)', t: 'number', v: '0.25' }
  ], run: (v) => {
    const a1 = Math.abs(num(v.a1, 1)), a2 = Math.abs(num(v.a2, 1));
    const f1 = pos(v.f1, 2), f2 = pos(v.f2, 2.1);
    const ph = num(v.phase, 90) * Math.PI / 180, t = Math.max(0, num(v.time, 0.25));
    const y1 = a1 * Math.sin(2 * Math.PI * f1 * t);
    const y2 = a2 * Math.sin(2 * Math.PI * f2 * t + ph);
    const beat = Math.abs(f1 - f2);
    const res = Math.sqrt(a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(ph));
    return `Wave 1 at t = ${fmt(t, 3)} s: ${fmt(y1, 4)}\nWave 2 at t = ${fmt(t, 3)} s: ${fmt(y2, 4)}\nSuperposed displacement: ${fmt(y1 + y2, 4)}\nResultant amplitude (equal frequency): ${fmt(res, 4)}\nResultant phase: ${fmt(Math.atan2(a2 * Math.sin(ph), a1 + a2 * Math.cos(ph)) * 180 / Math.PI, 1)}°\nBeat frequency: ${fmt(beat, 3)} Hz\nBeat period: ${beat > 1e-9 ? fmt(1 / beat, 2) + ' s' : 'no beats (equal frequencies)'}\nEnvelope peak: ${fmt(a1 + a2, 3)}`;
  } });

  // 63. Heating curve
  add({ id: 'b18-qt-physics-heating-curve', group: G, cat: 'physics', name: 'Ice-to-Steam Heating Curve Calculator', desc: 'Add sensible and latent heat stages to find total energy and time for a heater to boil ice.', fields: [
    { k: 'mass', l: 'Ice Mass (kg)', t: 'number', v: '1' },
    { k: 't0', l: 'Initial Temperature (°C)', t: 'number', v: '-10' },
    { k: 'power', l: 'Heater Power (W)', t: 'number', v: '1000' },
    { k: 'eff', l: 'Heater Efficiency (%)', t: 'number', v: '90' }
  ], run: (v) => {
    const m = pos(v.mass, 1), T0 = clamp(num(v.t0, -10), -50, 0);
    const P = pos(v.power, 1000), eff = clamp(num(v.eff, 90), 10, 100) / 100;
    const q1 = m * 2090 * (0 - T0);
    const q2 = m * 334000;
    const q3 = m * 4186 * 100;
    const q4 = m * 2260000;
    const total = q1 + q2 + q3 + q4;
    const tHeat = total / (P * eff);
    return `Warm ice to 0 °C: ${fmt(q1 / 1000, 1)} kJ\nMelt ice at 0 °C: ${fmt(q2 / 1000, 1)} kJ\nHeat water to 100 °C: ${fmt(q3 / 1000, 1)} kJ\nBoil water to steam: ${fmt(q4 / 1000, 1)} kJ\nTotal energy: ${fmt(total / 1000, 1)} kJ (${fmt(total / 3.6e6, 3)} kWh)\nTotal heating time: ${fmt(tHeat / 60, 1)} min\nBoiling stage alone: ${fmt(q4 / (P * eff) / 60, 1)} min`;
  } });

  // 64. Cavendish
  add({ id: 'b18-qt-physics-cavendish', group: G, cat: 'physics', name: 'Cavendish Torsion Balance G Calculator', desc: 'Recover the gravitational constant from rod geometry, masses, period and twist angle.', fields: [
    { k: 'arm', l: 'Rod Length (m)', t: 'number', v: '1.83' },
    { k: 'big', l: 'Large Mass (kg)', t: 'number', v: '158' },
    { k: 'small', l: 'Small Mass (kg)', t: 'number', v: '0.73' },
    { k: 'sep', l: 'Mass Separation (m)', t: 'number', v: '0.225' },
    { k: 'period', l: 'Torsion Period (s)', t: 'number', v: '800' },
    { k: 'twist', l: 'Twist Angle (rad)', t: 'number', v: '0.0037' }
  ], run: (v) => {
    const b = pos(v.arm, 1.83), M = pos(v.big, 158), mm = pos(v.small, 0.73);
    const r = pos(v.sep, 0.225), T = pos(v.period, 800), th = pos(v.twist, 0.0037);
    const I = mm * b * b / 2;
    const k = 4 * Math.PI * Math.PI * I / (T * T);
    const torque = k * th;
    const F = torque / b;
    const Gmeas = F * r * r / (M * mm);
    return `Moment of inertia of rod: ${fmt(I, 3)} kg·m²\nTorsion constant: ${sci(k, 3)} N·m/rad\nRestoring torque: ${sci(torque, 3)} N·m\nGravitational force: ${fmt(F * 1e9, 1)} nN\nMeasured G: ${sci(Gmeas, 3)} m³/kg·s²\nAccepted G: 6.6743 ×10⁻¹¹ m³/kg·s²\nRelative error: ${fmt((Gmeas / GC - 1) * 100, 2)} %\nSmall-mass acceleration: ${sci(F / mm, 3)} m/s²`;
  } });

  // 65. Oil drop
  add({ id: 'b18-qt-physics-oil-drop', group: G, cat: 'physics', name: 'Millikan Oil-Drop Charge Calculator', desc: 'Use terminal fall speed and balance voltage to find droplet radius and quantised charge.', fields: [
    { k: 'voltage', l: 'Plate Voltage (V)', t: 'number', v: '500' },
    { k: 'gap', l: 'Plate Separation (mm)', t: 'number', v: '5' },
    { k: 'fall', l: 'Fall Distance (mm)', t: 'number', v: '2' },
    { k: 'time', l: 'Fall Time (s)', t: 'number', v: '10' },
    { k: 'rho', l: 'Oil Density (kg/m³)', t: 'number', v: '900' }
  ], run: (v) => {
    const V = pos(v.voltage, 500), d = pos(v.gap, 5) / 1000;
    const s = pos(v.fall, 2) / 1000, t = pos(v.time, 10);
    const rhoA = 1.2, rho = Math.max(rhoA + 100, pos(v.rho, 900)), eta = 1.81e-5;
    const vt = s / t;
    const r = Math.sqrt(9 * eta * vt / (2 * (rho - rhoA) * g0));
    const vol = (4 / 3) * Math.PI * r ** 3;
    const m = vol * (rho - rhoA);
    const E = V / d;
    const q = m * g0 / Math.max(1e-9, E);
    const n = q / qe;
    return `Terminal speed: ${fmt(vt * 1000, 3)} mm/s\nDroplet radius: ${fmt(r * 1e6, 3)} µm\nDroplet mass (buoyancy corrected): ${fmt(m * 1e15, 3)} ×10⁻¹⁵ kg\nElectric field: ${fmt(E / 1000, 1)} kV/m\nDroplet charge: ${sci(q, 3)} C\nElementary charges: ${fmt(n, 2)} e\nNearest integer charge: ${fmt(Math.round(n), 0)} e\nCharge error vs integer: ${fmt(Math.abs(n - Math.round(n)) * 100, 1)} % of e`;
  } });

  // 66. Rutherford scattering
  add({ id: 'b18-qt-physics-rutherford', group: G, cat: 'physics', name: 'Rutherford Scattering & Closest Approach Tool', desc: 'Compute impact parameter, distance of closest approach and differential cross-section for alpha scattering.', fields: [
    { k: 'energy', l: 'Alpha Energy (MeV)', t: 'number', v: '5' },
    { k: 'z', l: 'Target Atomic Number Z', t: 'number', v: '79' },
    { k: 'angle', l: 'Scattering Angle (°)', t: 'number', v: '90' }
  ], run: (v) => {
    const E = pos(v.energy, 5) * 1e6 * qe;
    const Z = clamp(num(v.z, 79), 1, 120);
    const th = clamp(num(v.angle, 90), 1, 179) * Math.PI / 180;
    const kZe2 = 8.9875517923e9 * Z * qe * qe;
    const rmin = 2 * kZe2 / E;
    const b = (kZe2 / E) / Math.tan(th / 2);
    const dsdo = Math.pow(kZe2 / (4 * E), 2) / Math.pow(Math.sin(th / 2), 4);
    return `Distance of closest approach: ${fmt(rmin * 1e15, 2)} fm\nImpact parameter b: ${fmt(b * 1e15, 2)} fm\nDifferential cross-section: ${fmt(dsdo * 1e28, 3)} barn/sr\nCross-section in mb/sr: ${fmt(dsdo * 1e31, 2)}\nNuclear radius estimate (1.2 A^⅓): ${fmt(1.2 * Math.cbrt(Z * 2), 2)} fm\nRatio r_min/R_nucleus: ${fmt(rmin / (1.2 * Math.cbrt(Z * 2) * 1e-15), 2)}\nKinetic energy: ${fmt(E / qe / 1e6, 2)} MeV`;
  } });

  // 67. Franck-Hertz
  add({ id: 'b18-qt-physics-franck-hertz', group: G, cat: 'physics', name: 'Franck-Hertz Excitation Energy Analyser', desc: 'Read peak spacing as an atomic excitation energy and get the emitted photon wavelength.', fields: [
    { k: 'spacing', l: 'Peak Spacing (V)', t: 'number', v: '4.9' },
    { k: 'first', l: 'First Peak Voltage (V)', t: 'number', v: '4.9' },
    { k: 'sweep', l: 'Sweep Voltage (V)', t: 'number', v: '15' }
  ], run: (v) => {
    const dV = pos(v.spacing, 4.9), V1 = pos(v.first, 4.9), Vs = pos(v.sweep, 15);
    const lam = 1239.841984 / dV;
    const f = cL / (lam * 1e-9);
    const vEl = Math.sqrt(2 * dV * qe / me);
    return `Excitation energy: ${fmt(dV, 3)} eV\nFirst peak position: ${fmt(V1, 2)} V\nPhoton wavelength: ${fmt(lam, 1)} nm\nPhoton frequency: ${fmt(f / 1e14, 3)} ×10¹⁴ Hz\nElectron speed at threshold: ${fmt(vEl / 1e6, 3)} ×10⁶ m/s\nExpected peaks below ${fmt(Vs, 1)} V: ${fmt(Math.floor(Vs / dV), 0)}\nPeak voltages: ${fmt(V1, 1)}, ${fmt(V1 + dV, 1)}, ${fmt(V1 + 2 * dV, 1)} V`;
  } });

  // 68. Speed of light
  add({ id: 'b18-qt-physics-speed-of-light', group: G, cat: 'physics', name: 'Fizeau Toothed-Wheel Light Speed Calculator', desc: 'Measure c from wheel rotation, tooth count and mirror distance, with error against the accepted value.', fields: [
    { k: 'dist', l: 'Mirror Distance (m)', t: 'number', v: '8633' },
    { k: 'teeth', l: 'Wheel Teeth', t: 'number', v: '720' },
    { k: 'rate', l: 'Rotation Rate (rev/s)', t: 'number', v: '12.6' }
  ], run: (v) => {
    const d = pos(v.dist, 8633), N = pos(v.teeth, 720), f = pos(v.rate, 12.6);
    const cMeas = 4 * d * N * f;
    const tTrip = 2 * d / cMeas;
    return `Measured light speed: ${fmt(cMeas / 1000, 0)} km/s\nIn scientific notation: ${sci(cMeas, 3)} m/s\nAccepted value: 299,792.458 km/s\nRelative error: ${fmt((cMeas / cL - 1) * 100, 2)} %\nRound-trip time: ${fmt(tTrip * 1e6, 3)} µs\nTooth transit time: ${fmt(1 / (2 * N * f) * 1e6, 3)} µs\nWheel angular speed: ${fmt(2 * Math.PI * f, 1)} rad/s`;
  } });

  // 69. Holography
  add({ id: 'b18-qt-physics-holography', group: G, cat: 'physics', name: 'Hologram Fringe & Resolution Calculator', desc: 'Find interference fringe pitch, film resolution demand and coherence depth for a hologram.', fields: [
    { k: 'lambda', l: 'Laser Wavelength (nm)', t: 'number', v: '532' },
    { k: 'angle', l: 'Reference Beam Angle (°)', t: 'number', v: '30' },
    { k: 'size', l: 'Plate Size (cm)', t: 'number', v: '10' },
    { k: 'linewidth', l: 'Laser Linewidth (nm)', t: 'number', v: '0.01' }
  ], run: (v) => {
    const lam = pos(v.lambda, 532) * 1e-9;
    const th = clamp(num(v.angle, 30), 1, 170) * Math.PI / 180;
    const L = pos(v.size, 10) / 100, dl = pos(v.linewidth, 0.01) * 1e-9;
    const fringe = lam / (2 * Math.sin(th / 2));
    const coh = lam * lam / dl;
    return `Fringe spacing: ${fmt(fringe * 1e6, 3)} µm\nFilm resolution needed: ${fmt(1 / fringe / 1000, 0)} lines/mm\nCoherence length: ${fmt(coh * 1000, 1)} mm\nMaximum object depth: ${fmt(coh / 2 * 1000, 1)} mm\nDiffraction angle at readout: ${fmt(Math.asin(clamp(lam / fringe, -1, 1)) * 180 / Math.PI, 1)}°\nNumber of fringes across plate: ${fmt(L / fringe, 0)}\nPlate area: ${fmt(L * L * 1e4, 0)} cm²`;
  } });

  // 70. Vertical circle
  add({ id: 'b18-qt-physics-vertical-circle', group: G, cat: 'physics', name: 'Vertical Circle Tension Calculator', desc: 'Check string tension at top and bottom of a vertical loop and the minimum speed to stay taut.', fields: [
    { k: 'mass', l: 'Mass (kg)', t: 'number', v: '0.5' },
    { k: 'radius', l: 'Radius (m)', t: 'number', v: '1.2' },
    { k: 'speed', l: 'Speed at Top (m/s)', t: 'number', v: '4' }
  ], run: (v) => {
    const m = pos(v.mass, 0.5), r = pos(v.radius, 1.2), vt = Math.max(0, num(v.speed, 4));
    const minTop = Math.sqrt(g0 * r);
    const Ttop = m * vt * vt / r - m * g0;
    const vb2 = vt * vt + 4 * g0 * r;
    const Tbot = m * vb2 / r + m * g0;
    return `Minimum speed at top: ${fmt(minTop, 2)} m/s\nTension at top: ${fmt(Ttop, 2)} N\nSpeed at bottom: ${fmt(Math.sqrt(vb2), 2)} m/s\nTension at bottom: ${fmt(Tbot, 2)} N\nTension difference: ${fmt(Tbot - Ttop, 2)} N\nStatus: ${Ttop >= 0 ? 'string stays taut' : 'string would slacken before the top'}\nCentripetal acceleration at top: ${fmt(vt * vt / r, 1)} m/s²`;
  } });

  // 71. Celestial mechanics exam
  add({ id: 'b18-qt-physics-celestial-exam', group: G, cat: 'physics', name: 'Hohmann Transfer & Orbital Motion Exam Tool', desc: 'Compute circular speeds, escape speed and a two-burn Hohmann transfer between planetary orbits.', fields: [
    { k: 'r1', l: 'Departure Orbit (AU)', t: 'number', v: '1.0' },
    { k: 'r2', l: 'Target Orbit (AU)', t: 'number', v: '1.52' },
    { k: 'mu', l: 'Central Mass (M☉)', t: 'number', v: '1.0' }
  ], run: (v) => {
    const r1 = pos(v.r1, 1) * AU, r2 = pos(v.r2, 1.52) * AU;
    const mu = pos(v.mu, 1) * 1.32712440018e20;
    const v1 = Math.sqrt(mu / r1), v2 = Math.sqrt(mu / r2);
    const vEsc = Math.sqrt(2 * mu / r1);
    const aT = (r1 + r2) / 2;
    const dv1 = v1 * (Math.sqrt(2 * r2 / (r1 + r2)) - 1);
    const dv2 = v2 * (1 - Math.sqrt(2 * r1 / (r1 + r2)));
    const tof = Math.PI * Math.sqrt(aT * aT * aT / mu);
    return `Departure circular speed: ${fmt(v1 / 1000, 2)} km/s\nTarget circular speed: ${fmt(v2 / 1000, 2)} km/s\nEscape speed at departure: ${fmt(vEsc / 1000, 2)} km/s\nTransfer semi-major axis: ${fmt(aT / AU, 3)} AU\nFirst burn Δv₁: ${fmt(dv1 / 1000, 3)} km/s\nSecond burn Δv₂: ${fmt(dv2 / 1000, 3)} km/s\nTotal Δv: ${fmt((dv1 + dv2) / 1000, 3)} km/s\nTime of flight: ${fmt(tof / 86400, 1)} days`;
  } });

  // 72. Connected bodies
  add({ id: 'b18-qt-physics-connected-bodies', group: G, cat: 'physics', name: 'Pulley & Incline Connected Bodies Solver', desc: 'Resolve acceleration and string tension for a hanging mass pulling a block up a rough incline.', fields: [
    { k: 'm1', l: 'Hanging Mass (kg)', t: 'number', v: '5' },
    { k: 'm2', l: 'Incline Mass (kg)', t: 'number', v: '3' },
    { k: 'angle', l: 'Incline Angle (°)', t: 'number', v: '20' },
    { k: 'mu', l: 'Friction Coefficient', t: 'number', v: '0.1' }
  ], run: (v) => {
    const m1 = pos(v.m1, 5), m2 = pos(v.m2, 3);
    const th = clamp(num(v.angle, 20), 0, 85) * Math.PI / 180;
    const mu = clamp(num(v.mu, 0.1), 0, 1);
    const drive = m1 * g0 - m2 * g0 * Math.sin(th);
    const fric = mu * m2 * g0 * Math.cos(th);
    const net = Math.abs(drive) > fric ? drive - Math.sign(drive) * fric : 0;
    const a = net / (m1 + m2);
    const T = m1 * (g0 - a);
    return `Gravity drive: ${fmt(drive, 2)} N\nFriction limit: ${fmt(fric, 2)} N\nNet force: ${fmt(net, 2)} N\nAcceleration: ${fmt(a, 3)} m/s²\nString tension: ${fmt(T, 2)} N\nDirection: ${net > 0 ? 'hanging mass descends' : net < 0 ? 'block slides up the incline' : 'system stays at rest'}\nNormal force on incline: ${fmt(m2 * g0 * Math.cos(th), 2)} N`;
  } });

  // 73. Vehicle startup
  add({ id: 'b18-qt-physics-vehicle-startup', group: G, cat: 'physics', name: 'Vehicle Launch & 0-100 km/h Simulator', desc: 'Integrate traction-limited acceleration and drag to predict 0-100 time, distance and top speed.', fields: [
    { k: 'mass', l: 'Vehicle Mass (kg)', t: 'number', v: '1500' },
    { k: 'power', l: 'Engine Power (kW)', t: 'number', v: '100' },
    { k: 'mu', l: 'Tyre Friction Coefficient', t: 'number', v: '0.9' },
    { k: 'cda', l: 'CdA (m²)', t: 'number', v: '0.7' },
    { k: 'target', l: 'Target Speed (km/h)', t: 'number', v: '100' }
  ], run: (v) => {
    const m = pos(v.mass, 1500), P = pos(v.power, 100) * 1000;
    const mu = clamp(num(v.mu, 0.9), 0.1, 1.5), cda = pos(v.cda, 0.7);
    const target = pos(v.target, 100) / 3.6;
    const Fmax = mu * m * g0;
    const amax = Fmax / m;
    let speed = 0.1, dist = 0, time = 0, peak = 0;
    const dt = 0.002;
    for (let i = 0; i < 60000 && speed < target; i += 1) {
      const traction = Math.min(P / Math.max(0.5, speed), Fmax);
      const drag = 0.5 * rhoAir * cda * speed * speed;
      const roll = 0.012 * m * g0;
      const acc = Math.max(0, (traction - drag - roll) / m);
      peak = Math.max(peak, acc);
      speed += acc * dt; dist += speed * dt; time += dt;
      if (acc <= 0.0001) break;
    }
    let lo = 1, hi = 150;
    for (let i = 0; i < 80; i += 1) {
      const s = 0.5 * (lo + hi);
      if (P / s - 0.5 * rhoAir * cda * s * s - 0.012 * m * g0 > 0) lo = s; else hi = s;
    }
    return `Traction-limited acceleration: ${fmt(amax, 2)} m/s²\nPeak acceleration in run: ${fmt(peak, 2)} m/s²\n0-${fmt(target * 3.6, 0)} km/h time: ${fmt(time, 2)} s\nDistance covered: ${fmt(dist, 1)} m\nPower-limited top speed: ${fmt(hi * 3.6, 0)} km/h\nSpeed at 1 s: ${fmt(Math.min(target, amax * 1) * 3.6, 1)} km/h (no drag)\nLaunch momentum at target: ${fmt(m * target, 0)} kg·m/s`;
  } });

  // 74. Deflection tube
  add({ id: 'b18-qt-physics-deflection-tube', group: G, cat: 'physics', name: 'CRT Electron Deflection Calculator', desc: 'Trace an electron through the deflection plates and onto the screen of a cathode-ray tube.', fields: [
    { k: 'va', l: 'Accelerating Voltage (V)', t: 'number', v: '1000' },
    { k: 'vp', l: 'Plate Voltage (V)', t: 'number', v: '200' },
    { k: 'plate', l: 'Plate Length (cm)', t: 'number', v: '4' },
    { k: 'gap', l: 'Plate Separation (cm)', t: 'number', v: '2' },
    { k: 'drift', l: 'Plate-to-Screen (cm)', t: 'number', v: '20' }
  ], run: (v) => {
    const Va = pos(v.va, 1000), Vp = num(v.vp, 200);
    const L = pos(v.plate, 4) / 100, d = pos(v.gap, 2) / 100, D = pos(v.drift, 20) / 100;
    const vx = Math.sqrt(2 * qe * Va / me);
    const E = Vp / d;
    const a = qe * E / me;
    const t = L / vx;
    const y = 0.5 * a * t * t;
    const vy = a * t;
    const screen = y + vy * D / vx;
    return `Electron speed: ${fmt(vx / 1e6, 3)} ×10⁶ m/s\nDeflecting field: ${fmt(E / 1000, 2)} kV/m\nTransverse acceleration: ${fmt(a / 1e15, 2)} ×10¹⁵ m/s²\nTime between plates: ${fmt(t * 1e9, 1)} ns\nDeflection inside plates: ${fmt(y * 1000, 2)} mm\nExit angle: ${fmt(Math.atan2(vy, vx) * 180 / Math.PI, 2)}°\nSpot displacement on screen: ${fmt(screen * 1000, 1)} mm\nScreen sensitivity: ${fmt(safeDiv(screen, Vp, 0) * 1000, 2)} mm/V`;
  } });

  // 75. Bounded magnetic field
  add({ id: 'b18-qt-physics-bounded-magnetic-field', group: G, cat: 'physics', name: 'Charged Particle Gyroradius Calculator', desc: 'Find gyroradius, cyclotron period and helical pitch for a proton moving in a uniform field.', fields: [
    { k: 'b', l: 'Magnetic Field (T)', t: 'number', v: '0.5' },
    { k: 'speed', l: 'Speed (10⁶ m/s)', t: 'number', v: '1' },
    { k: 'pitch', l: 'Pitch Angle (°)', t: 'number', v: '30' },
    { k: 'charge', l: 'Charge State', t: 'number', v: '1' }
  ], run: (v) => {
    const B = pos(v.b, 0.5), speed = pos(v.speed, 1) * 1e6;
    const alpha = clamp(num(v.pitch, 30), 0, 90) * Math.PI / 180;
    const q = pos(v.charge, 1) * qe;
    const vPerp = speed * Math.sin(alpha), vPar = speed * Math.cos(alpha);
    const r = mp * vPerp / (q * B);
    const T = 2 * Math.PI * mp / (q * B);
    const f = 1 / T;
    return `Velocity perpendicular: ${fmt(vPerp / 1e6, 3)} ×10⁶ m/s\nVelocity parallel: ${fmt(vPar / 1e6, 3)} ×10⁶ m/s\nGyroradius: ${fmt(r * 1000, 2)} mm\nCyclotron period: ${fmt(T * 1e9, 1)} ns\nCyclotron frequency: ${fmt(f / 1e6, 2)} MHz\nHelical pitch: ${fmt(vPar * T * 1000, 1)} mm\nKinetic energy: ${fmt(0.5 * mp * speed * speed / qe / 1000, 1)} keV`;
  } });

  // 76. Combined fields
  add({ id: 'b18-qt-physics-combined-fields', group: G, cat: 'physics', name: 'Crossed E & B Velocity Selector Tool', desc: 'Balance electric and magnetic forces to select a speed, then check the resulting ion path.', fields: [
    { k: 'e', l: 'Electric Field (V/m)', t: 'number', v: '2000' },
    { k: 'b', l: 'Magnetic Field (T)', t: 'number', v: '0.001' },
    { k: 'mass', l: 'Ion Mass (u)', t: 'number', v: '1' },
    { k: 'charge', l: 'Ion Charge (e)', t: 'number', v: '1' }
  ], run: (v) => {
    const E = pos(v.e, 2000), B = pos(v.b, 0.001);
    const m = pos(v.mass, 1) * 1.66053906660e-27, q = pos(v.charge, 1) * qe;
    const vSel = E / B;
    const r = m * vSel / (q * B);
    const ke = 0.5 * m * vSel * vSel;
    return `Selected speed v = E/B: ${fmt(vSel / 1e6, 3)} ×10⁶ m/s\nKinetic energy: ${fmt(ke / qe / 1000, 2)} keV\nIon gyroradius after selector: ${r >= 1 ? fmt(r, 2) + ' m' : fmt(r * 1000, 2) + ' mm'}\nCyclotron frequency: ${fmt(q * B / (2 * Math.PI * m) / 1e3, 2)} kHz\nElectric force: ${sci(q * E, 3)} N\nMagnetic force at selected speed: ${sci(q * vSel * B, 3)} N\nSpeed selection tolerance for 1 % field error: ${fmt(vSel * 0.01 / 1000, 2)} km/s`;
  } });

  // 77. Solar sail
  add({ id: 'b18-qt-physics-solar-sail', group: G, cat: 'physics', name: 'Solar Sail Thrust & Delta-V Calculator', desc: 'Convert solar flux and sail reflectivity into thrust, acceleration and velocity gain over time.', fields: [
    { k: 'area', l: 'Sail Area (m²)', t: 'number', v: '1000' },
    { k: 'mass', l: 'Spacecraft Mass (kg)', t: 'number', v: '500' },
    { k: 'au', l: 'Distance from Sun (AU)', t: 'number', v: '1' },
    { k: 'refl', l: 'Reflectivity (0-1)', t: 'number', v: '0.9' },
    { k: 'days', l: 'Thrusting Time (days)', t: 'number', v: '30' }
  ], run: (v) => {
    const A = pos(v.area, 1000), m = pos(v.mass, 500);
    const r = pos(v.au, 1), R = clamp(num(v.refl, 0.9), 0, 1);
    const days = pos(v.days, 30);
    const flux = 1361 / (r * r);
    const F = (1 + R) * flux / cL * A;
    const a = F / m;
    const dv = a * days * 86400;
    return `Solar flux at ${fmt(r, 2)} AU: ${fmt(flux, 1)} W/m²\nRadiation pressure: ${fmt((1 + R) * flux / cL * 1e6, 3)} µPa\nThrust: ${fmt(F * 1000, 2)} mN\nAcceleration: ${fmt(a * 1000, 3)} mm/s²\nΔv over ${fmt(days, 0)} days: ${fmt(dv, 1)} m/s\nThrust per square metre: ${fmt(F / A * 1e6, 3)} µN/m²\nCharacteristic acceleration at 1 AU: ${fmt((1 + R) * flux * A / (cL * m) * 1000, 3)} mm/s²`;
  } });

  // 78. Density lab
  add({ id: 'b18-qt-physics-density-lab', group: G, cat: 'physics', name: 'Density & Buoyancy Lab Calculator', desc: 'Find density, specific gravity, buoyant force and apparent weight from mass and volume.', fields: [
    { k: 'mass', l: 'Sample Mass (g)', t: 'number', v: '250' },
    { k: 'volume', l: 'Sample Volume (mL)', t: 'number', v: '100' },
    { k: 'liquid', l: 'Liquid Density (g/cm³)', t: 'number', v: '1.0' },
    { k: 'dm', l: 'Mass Uncertainty (±g)', t: 'number', v: '0.1' },
    { k: 'dv', l: 'Volume Uncertainty (±mL)', t: 'number', v: '0.5' }
  ], run: (v) => {
    const m = pos(v.mass, 250), V = pos(v.volume, 100), rl = pos(v.liquid, 1);
    const rho = m / V;
    const dm = Math.abs(num(v.dm, 0.1)), dv = Math.abs(num(v.dv, 0.5));
    const rel = Math.sqrt(Math.pow(dm / m, 2) + Math.pow(dv / V, 2));
    const weight = m / 1000 * g0;
    const buoy = rl * 1000 * (V / 1e6) * g0;
    return `Density: ${fmt(rho, 3)} g/cm³ (${fmt(rho * 1000, 0)} kg/m³)\nSpecific gravity: ${fmt(rho, 3)}\nUncertainty: ±${fmt(rho * rel, 3)} g/cm³ (±${fmt(rel * 100, 2)} %)\nWeight in air: ${fmt(weight, 3)} N\nBuoyant force in liquid: ${fmt(buoy, 3)} N\nApparent weight: ${fmt(weight - buoy, 3)} N\nFloat or sink: ${rho < rl ? 'floats' : rho > rl ? 'sinks' : 'neutrally buoyant'}\nDisplaced volume when floating: ${fmt(Math.min(V, m / rl), 1)} mL`;
  } });

  // 79. Electromagnet
  add({ id: 'b18-qt-physics-electromagnet', group: G, cat: 'physics', name: 'Electromagnet Coil & Holding Force Calculator', desc: 'Design a cored solenoid and estimate field, inductance, stored energy and holding force.', fields: [
    { k: 'turns', l: 'Turns N', t: 'number', v: '500' },
    { k: 'current', l: 'Current (A)', t: 'number', v: '2' },
    { k: 'length', l: 'Core Length (cm)', t: 'number', v: '20' },
    { k: 'dia', l: 'Core Diameter (cm)', t: 'number', v: '2' },
    { k: 'mur', l: 'Relative Permeability', t: 'number', v: '2000' },
    { k: 'gap', l: 'Air Gap (mm)', t: 'number', v: '1' }
  ], run: (v) => {
    const N = pos(v.turns, 500), I = pos(v.current, 2);
    const Lc = pos(v.length, 20) / 100, D = pos(v.dia, 2) / 100;
    const mur = clamp(num(v.mur, 2000), 1, 100000), gap = Math.max(0, num(v.gap, 1)) / 1000;
    const A = Math.PI * (D / 2) ** 2;
    const B = mu0 * mur * N * I / (Lc + mur * gap);
    const H = N * I / Lc;
    const L = N * N * mu0 * mur * A / (Lc + mur * gap);
    return `Magnetomotive force: ${fmt(N * I, 0)} A·turns\nCore field H: ${fmt(H, 0)} A/m\nAir-gap flux density B: ${fmt(B, 3)} T\nCore cross-section: ${fmt(A * 1e4, 2)} cm²\nHolding force: ${fmt(B * B * A / (2 * mu0), 0)} N\nInductance: ${fmt(L * 1000, 1)} mH\nStored energy: ${fmt(0.5 * L * I * I, 3)} J\nAmpere-turns per cm: ${fmt(N * I / (Lc * 100), 1)}`;
  } });

  // 80. Ohm's law lab
  add({ id: 'b18-qt-physics-ohm-law-lab', group: G, cat: 'physics', name: 'Ohm\'s Law Series & Parallel Lab', desc: 'Solve current, voltage and power for one or two resistors in series or parallel.', fields: [
    { k: 'voltage', l: 'Supply Voltage (V)', t: 'number', v: '12' },
    { k: 'r1', l: 'Resistor R1 (Ω)', t: 'number', v: '6' },
    { k: 'r2', l: 'Resistor R2 (Ω)', t: 'number', v: '3' },
    { k: 'mode', l: 'Connection', t: 'select', v: 'series', opts: [{ v: 'series', l: 'Series' }, { v: 'parallel', l: 'Parallel' }] }
  ], run: (v) => {
    const V = pos(v.voltage, 12), R1 = pos(v.r1, 6), R2 = pos(v.r2, 3);
    const series = v.mode !== 'parallel';
    const Req = series ? R1 + R2 : 1 / (1 / R1 + 1 / R2);
    const I = V / Req;
    const P = V * I;
    const I1 = series ? I : V / R1;
    const I2 = series ? I : V / R2;
    return `Equivalent resistance: ${fmt(Req, 3)} Ω\nTotal current: ${fmt(I, 3)} A\nTotal power: ${fmt(P, 2)} W\nR1 voltage: ${fmt(I1 * R1, 3)} V, current ${fmt(I1, 3)} A\nR2 voltage: ${fmt(I2 * R2, 3)} V, current ${fmt(I2, 3)} A\nR1 power: ${fmt(I1 * I1 * R1, 2)} W\nR2 power: ${fmt(I2 * I2 * R2, 2)} W\nConnection: ${series ? 'series (same current)' : 'parallel (same voltage)'}`;
  } });

  // 81. Plane mirror
  add({ id: 'b18-qt-physics-plane-mirror', group: G, cat: 'physics', name: 'Plane Mirror Image & Viewing Calculator', desc: 'Locate a virtual image, size a wall mirror for a full view and quantify mirror rotation.', fields: [
    { k: 'dist', l: 'Object Distance (cm)', t: 'number', v: '50' },
    { k: 'height', l: 'Object Height (cm)', t: 'number', v: '170' },
    { k: 'mirror', l: 'Mirror Height (cm)', t: 'number', v: '20' },
    { k: 'rotate', l: 'Mirror Rotation (°)', t: 'number', v: '10' }
  ], run: (v) => {
    const d = pos(v.dist, 50), H = pos(v.height, 170), mh = pos(v.mirror, 20);
    const rot = clamp(num(v.rotate, 10), -45, 45);
    const dImage = d;
    const minMirror = H / 2;
    return `Image distance behind mirror: ${fmt(dImage, 1)} cm\nImage type: virtual, upright, same size\nMagnification: 1.00×\nMinimum mirror height for full view: ${fmt(minMirror, 1)} cm\nMirror used covers: ${fmt(mh / H * 100, 1)} % of body height\nReflected ray rotation for ${fmt(rot, 1)}° mirror turn: ${fmt(2 * rot, 1)}°\nAngular size of image at ${fmt(d, 0)} cm: ${fmt(2 * Math.atan(H / (2 * d)) * 180 / Math.PI, 1)}°\nImage-to-object separation: ${fmt(2 * d, 0)} cm`;
  } });

  // 82. Lens lab
  add({ id: 'b18-qt-physics-lens-lab', group: G, cat: 'physics', name: 'Thin Lens Image & Magnification Calculator', desc: 'Use the thin-lens equation to locate real or virtual images and report magnification and power.', fields: [
    { k: 'f', l: 'Focal Length (cm)', t: 'number', v: '10' },
    { k: 'u', l: 'Object Distance (cm)', t: 'number', v: '15' },
    { k: 'h', l: 'Object Height (cm)', t: 'number', v: '5' },
    { k: 'type', l: 'Lens Type', t: 'select', v: 'convex', opts: [{ v: 'convex', l: 'Converging (convex)' }, { v: 'concave', l: 'Diverging (concave)' }] }
  ], run: (v) => {
    const f = (v.type === 'concave' ? -1 : 1) * pos(v.f, 10);
    const u = pos(v.u, 15), h = pos(v.h, 5);
    const denom = 1 / f - 1 / u;
    if (Math.abs(denom) < 1e-9) {
      return `Focal length: ${fmt(f, 2)} cm\nObject distance: ${fmt(u, 2)} cm\nObject sits at the focal point: emergent rays are parallel.\nImage distance: no finite image (rays meet only at infinite distance)\nMagnification: not defined for this object position\nLens power: ${fmt(100 / f, 2)} dioptres\nPractical note: move the object slightly to form a measurable image`;
    }
    const img = 1 / denom;
    const mag = -img / u;
    return `Focal length: ${sci(f, 2)} cm\nObject distance: ${sci(u, 2)} cm\nImage distance: ${sci(img, 2)} cm (${img > 0 ? 'real, opposite side' : 'virtual, same side'})\nMagnification: ${fmt(mag, 3)}×\nImage height: ${fmt(mag * h, 2)} cm (${mag < 0 ? 'inverted' : 'upright'})\nLens power: ${fmt(100 / f, 2)} dioptres\nImage type: ${img > 0 ? 'real and inverted' : 'virtual and upright'}\nObject-image separation: ${fmt(Math.abs(u + img), 2)} cm`;
  } });
})();
