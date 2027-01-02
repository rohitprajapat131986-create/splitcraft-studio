(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const G = 'Physics Lab A (B18)';

  /* ------------------------------------------------------------------ */
  /* local guard rails: every numeric path stays finite                  */
  /* ------------------------------------------------------------------ */
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  const sh = (x, d = 4) => {
    if (!fin(x)) return 'n/a';
    const a = Math.abs(x);
    if (a < 1e-12) return '0';
    if (a < 1e-3 || a >= 1e7) return Number(x).toExponential(3);
    return fmt(x, d);
  };
  const v0 = (x, d = 0) => {
    const n = num(x, d);
    return fin(n) ? n : d;
  };
  const pos = (x, d = 1) => {
    const n = num(x, d);
    return fin(n) && n !== 0 ? n : d;
  };
  const mag = (x, d = 1) => Math.abs(pos(x, d));
  const sq = (x) => (fin(x) && x >= 0 ? Math.sqrt(x) : 0);
  const lg = (x) => (fin(x) && x > 0 ? Math.log(x) : 0);
  const l10 = (x) => (fin(x) && x > 0 ? Math.log10(x) : 0);
  const pw = (x, e) => {
    const r = Math.pow(fin(x) ? x : 0, e);
    return fin(r) ? r : 0;
  };
  const ratio = (a, b, fb = 0) => {
    const r = safeDiv(fin(a) ? a : 0, b, fb);
    return fin(r) ? r : fb;
  };
  const deg = (rad) => (fin(rad) ? (rad * 180) / Math.PI : 0);
  const rad = (d) => (fin(d) ? (d * Math.PI) / 180 : 0);
  const asinDeg = (x) => {
    const t = clamp(fin(x) ? x : 0, -1, 1);
    return deg(Math.asin(t));
  };
  const acosDeg = (x) => {
    const t = clamp(fin(x) ? x : 0, -1, 1);
    return deg(Math.acos(t));
  };
  const atanDeg = (x) => (fin(x) ? deg(Math.atan(x)) : 0);
  const bar = (t) => '='.repeat(clamp(String(t).length + 2, 14, 62));
  const pad = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : t + ' '.repeat(n - t.length);
  };
  const row = (k, val, unit) => `  ${pad(k, 24, '.')} ${val}${unit ? ' ' + unit : ''}`;
  const block = (arr) => arr.filter((x) => x !== null && x !== undefined && x !== '').join('\n');
  const sci = (x, d = 3) => (fin(x) ? Number(x).toExponential(d) : 'n/a');

  /* ------------------------------------------------------------------ */
  /* 01  core mechanics snapshot                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-physics',
    group: G,
    cat: 'physics',
    name: 'Mechanics Energy Snapshot',
    desc: 'Kinetic, potential and total mechanical energy plus momentum for one moving body.',
    fields: [
      { k: 'mass', l: 'Mass (kg)', t: 'number', v: 2.4 },
      { k: 'speed', l: 'Speed (m/s)', t: 'number', v: 7.5 },
      { k: 'height', l: 'Height above datum (m)', t: 'number', v: 4.2 },
      { k: 'grav', l: 'Gravity (m/s^2)', t: 'number', v: 9.81 },
    ],
    run: (v) => {
      const m = mag(v.mass, 2.4);
      const u = mag(v.speed, 7.5);
      const h = v0(v.height, 4.2);
      const g = mag(v.grav, 9.81);
      const ke = 0.5 * m * u * u;
      const pe = m * g * h;
      const tot = ke + pe;
      const p = m * u;
      const impact = sq(u * u + 2 * g * (h > 0 ? h : 0));
      const fallT = h > 0 ? sq(2 * Math.abs(h) / g) : 0;
      return block([
        'MECHANICS ENERGY SNAPSHOT',
        bar('MECHANICS ENERGY SNAPSHOT'),
        row('mass m', sh(m, 3), 'kg'),
        row('speed u', sh(u, 3), 'm/s'),
        row('height h', sh(h, 3), 'm'),
        row('gravity g', sh(g, 3), 'm/s^2'),
        '',
        'Step 1  KE = 1/2 * m * u^2',
        `        KE = 0.5 * ${sh(m, 3)} * ${sh(u, 3)}^2 = ${sh(ke, 2)} J`,
        'Step 2  PE = m * g * h',
        `        PE = ${sh(m, 3)} * ${sh(g, 3)} * ${sh(h, 3)} = ${sh(pe, 2)} J`,
        'Step 3  E = KE + PE',
        `        E  = ${sh(tot, 2)} J  (${sh(tot / 1000, 3)} kJ)`,
        '',
        row('momentum p = m*u', sh(p, 3), 'kg*m/s'),
        row('speed after fall', sh(impact, 3), 'm/s'),
        row('free-fall time', h > 0 ? sh(fallT, 3) : 'not falling', h > 0 ? 's' : ''),
        row('KE share of total', sh(100 * ratio(ke, tot, 0), 2), '%'),
        '',
        'Check: with u = 0 the body is a pure pendulum at rest, E = m*g*h.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 02  calorimetry                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-calorimetry',
    group: G,
    cat: 'physics',
    name: 'Calorimetry Mixing Bath',
    desc: 'Equilibrium temperature and heat moved when two liquid samples are combined.',
    fields: [
      { k: 'mHot', l: 'Hot sample mass (kg)', t: 'number', v: 0.35 },
      { k: 'tHot', l: 'Hot temperature (C)', t: 'number', v: 92 },
      { k: 'mCold', l: 'Cold sample mass (kg)', t: 'number', v: 0.65 },
      { k: 'tCold', l: 'Cold temperature (C)', t: 'number', v: 18 },
      { k: 'c', l: 'Specific heat (J/kg*K)', t: 'number', v: 4186 },
    ],
    run: (v) => {
      const mh = mag(v.mHot, 0.35);
      const th = v0(v.tHot, 92);
      const mc = mag(v.mCold, 0.65);
      const tc = v0(v.tCold, 18);
      const c = mag(v.c, 4186);
      const mt = mh + mc;
      const tf = ratio(mh * th + mc * tc, mt, tc);
      const qHot = mh * c * (th - tf);
      const qCold = mc * c * (tf - tc);
      const capHot = mh * c;
      const capCold = mc * c;
      return block([
        'CALORIMETRY MIXING BATH',
        bar('CALORIMETRY MIXING BATH'),
        `Hot:  ${sh(mh, 3)} kg at ${sh(th, 2)} C   (heat capacity ${sh(capHot / 1000, 2)} kJ/K)`,
        `Cold: ${sh(mc, 3)} kg at ${sh(tc, 2)} C   (heat capacity ${sh(capCold / 1000, 2)} kJ/K)`,
        `Same liquid, c = ${sh(c, 0)} J/(kg*K)`,
        '',
        'Step 1  heat lost by hot = heat gained by cold',
        '        m_h*c*(T_h - T_f) = m_c*c*(T_f - T_c)',
        'Step 2  cancel c and solve for T_f',
        `        T_f = (m_h*T_h + m_c*T_c)/(m_h + m_c) = ${sh(tf, 2)} C`,
        '',
        row('equilibrium T', sh(tf, 2), 'C'),
        row('heat transferred', sh(qHot / 1000, 3), 'kJ'),
        row('hot drop', sh(th - tf, 2), 'K'),
        row('cold rise', sh(tf - tc, 2), 'K'),
        row('entropy created', sh(qHot * (ratio(1, tf + 273.15, 0) - ratio(1, th + 273.15, 0)), 3), 'J/K'),
        row('balance check', sh(qHot - qCold, 2), 'J'),
        '',
        Math.abs(th - tc) < 0.01
          ? 'Both samples start at the same temperature: no heat flows.'
          : 'The small balance term is rounding noise; energy is conserved.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 03  crystal structure                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-crystal',
    group: G,
    cat: 'physics',
    name: 'Crystal Cell Inspector',
    desc: 'Density, packing fraction and Bragg angle of a cubic crystal from its cell.',
    fields: [
      { k: 'a', l: 'Lattice parameter (nm)', t: 'number', v: 0.3615 },
      { k: 'n', l: 'Atoms per unit cell', t: 'number', v: 4 },
      { k: 'mass', l: 'Molar mass (g/mol)', t: 'number', v: 63.55 },
      { k: 'hkl', l: 'Reflection', t: 'select', v: '111', opts: ['100', '110', '111', '200', '220'] },
      { k: 'lam', l: 'X-ray wavelength (nm)', t: 'number', v: 0.1541 },
    ],
    run: (v) => {
      const aNm = mag(v.a, 0.3615);
      const a = aNm * 1e-9;
      const n = Math.round(clamp(mag(v.n, 4), 1, 32));
      const M = mag(v.mass, 63.55);
      const NA = 6.02214076e23;
      const rho = ratio(n * M * 1e-3, NA * pw(a, 3), 0);
      const hkl = String(v.hkl || '111');
      const parts = hkl.split('').map((d) => num(d, 0));
      const h = parts[0], k = parts[1] || 0, l = parts[2] || 0;
      const dSp = ratio(aNm, sq(h * h + k * k + l * l), 0);
      const sinT = ratio(mag(v.lam, 0.1541), 2 * dSp, 0);
      const theta = asinDeg(sinT);
      const packed = n === 4 ? 0.7405 : n === 2 ? 0.6802 : n === 8 ? 0.3401 : 0.5236;
      const nn = n === 4 ? aNm * Math.SQRT2 / 2 : n === 2 ? aNm * Math.sqrt(3) / 2 : n === 8 ? aNm * Math.sqrt(3) / 4 : aNm / 2;
      return block([
        'CRYSTAL CELL INSPECTOR',
        bar('CRYSTAL CELL INSPECTOR'),
        `Cubic cell, a = ${sh(aNm, 4)} nm (${sci(a, 3)} m), Z = ${sh(n, 0)} atoms`,
        `Molar mass = ${sh(M, 3)} g/mol, reflection (${hkl})`,
        '',
        'Step 1  cell volume V = a^3',
        `        V = (${sci(a, 3)})^3 = ${sci(pw(a, 3), 3)} m^3`,
        'Step 2  density rho = Z*M / (N_A*V)',
        `        rho = ${sh(n, 0)}*${sh(M, 3)}e-3 / (6.022e23 * V) = ${sh(rho, 1)} kg/m^3`,
        'Step 3  Bragg: n*lambda = 2*d*sin(theta), d = a/sqrt(h^2+k^2+l^2)',
        `        d(${hkl}) = ${sh(dSp, 4)} nm`,
        `        sin(theta) = ${sh(mag(v.lam, 0.1541), 4)} / (2*${sh(dSp, 4)}) = ${sh(sinT, 4)}`,
        '',
        row('density', sh(rho, 1), 'kg/m^3'),
        row('Bragg angle', sh(theta, 3), 'deg'),
        row('d-spacing', sh(dSp, 4), 'nm'),
        row('nearest neighbour', sh(nn, 4), 'nm'),
        row('packing fraction', sh(packed * 100, 2), '%'),
        row('atoms per nm^3', sh(ratio(n, pw(aNm, 3), 0), 3), ''),
        '',
        sinT > 1 ? 'No Bragg reflection at this wavelength: sin(theta) exceeds 1, so the order is forbidden.' : 'Reflection is geometrically allowed.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 04  grating spectroscopy                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-spectroscopy',
    group: G,
    cat: 'physics',
    name: 'Grating Spectrometer',
    desc: 'Diffraction-grating angles and measured wavelength from a screen offset.',
    fields: [
      { k: 'lpm', l: 'Grating lines (per mm)', t: 'number', v: 600 },
      { k: 'order', l: 'Order m', t: 'number', v: 2 },
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 589.3 },
      { k: 'arm', l: 'Grating to screen (m)', t: 'number', v: 1.1 },
      { k: 'y', l: 'Spot offset on screen (m)', t: 'number', v: 0.78 },
    ],
    run: (v) => {
      const lpm = mag(v.lpm, 600);
      const m = Math.round(clamp(mag(v.order, 2), 1, 12));
      const lam = mag(v.lam, 589.3);
      const L = mag(v.arm, 1.1);
      const y = Math.abs(v0(v.y, 0.78));
      const d = ratio(1e-3, lpm, 0) * 1e9;
      const sinT = ratio(m * lam, d, 0);
      const theta = asinDeg(sinT);
      const yPred = L * Math.tan(rad(theta));
      const thetaMeas = atanDeg(ratio(y, L, 0));
      const lamMeas = ratio(d * Math.sin(rad(thetaMeas)), m, 0);
      const res = ratio(lam, m * Math.max(1, lpm * 1000 * L), 0);
      return block([
        'GRATING SPECTROMETER',
        bar('GRATING SPECTROMETER'),
        `Grating: ${sh(lpm, 0)} lines/mm -> slit spacing d = ${sh(d, 3)} nm`,
        `Order m = ${sh(m, 0)}, wavelength lambda = ${sh(lam, 2)} nm`,
        '',
        'Step 1  d = 1 mm / lines per mm',
        `        d = 1e-3 m / ${sh(lpm, 0)} = ${sci(d * 1e-9, 3)} m`,
        'Step 2  grating equation d*sin(theta) = m*lambda',
        `        sin(theta) = ${sh(m, 0)} * ${sh(lam, 2)}e-9 / ${sci(d * 1e-9, 3)} = ${sh(sinT, 4)}`,
        `        theta = ${sh(theta, 3)} deg`,
        'Step 3  screen geometry y = L*tan(theta)',
        `        y = ${sh(L, 2)} * tan(${sh(theta, 3)} deg) = ${sh(yPred, 4)} m`,
        '',
        row('predicted angle', sh(theta, 3), 'deg'),
        row('predicted offset', sh(yPred, 4), 'm'),
        row('measured angle', sh(thetaMeas, 3), 'deg'),
        row('measured lambda', sh(lamMeas, 2), 'nm'),
        row('angular dispersion', sci(ratio(m * lpm * 1000, Math.max(0.05, Math.cos(rad(theta))), 0), 4), 'rad/m'),
        row('resolving power m*N', sh(m * Math.max(1, lpm * 1000 * L), 0), ''),
        '',
        sinT > 1 ? 'This order does not exist: m*lambda exceeds d, so the spot is absent.' : 'Spot is visible; higher orders crowd closer to the axis.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 05  thin lens / mirror                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-optics',
    group: G,
    cat: 'physics',
    name: 'Thin Lens Image Builder',
    desc: 'Image distance, magnification and lens power for a thin spherical element.',
    fields: [
      { k: 'f', l: 'Focal length (m)', t: 'number', v: 0.25 },
      { k: 'do', l: 'Object distance (m)', t: 'number', v: 0.8 },
      { k: 'ho', l: 'Object height (m)', t: 'number', v: 0.04 },
    ],
    run: (v) => {
      const f = pos(v.f, 0.25);
      const dO = pos(v.do, 0.8);
      const hO = mag(v.ho, 0.04);
      const inv = ratio(1, f, 0) - ratio(1, dO, 0);
      const dI = Math.abs(inv) > 1e-12 ? ratio(1, inv, 0) : 0;
      const m = -ratio(dI, dO, 0);
      const hI = m * hO;
      const P = ratio(1, f, 0);
      const kind = dI > 0 ? 'real, inverted, on the far side' : 'virtual, upright, on the object side';
      return block([
        'THIN LENS IMAGE BUILDER',
        bar('THIN LENS IMAGE BUILDER'),
        `f = ${sh(f, 3)} m, object at ${sh(dO, 3)} m, object height ${sh(hO * 100, 2)} cm`,
        '',
        'Step 1  1/f = 1/d_o + 1/d_i',
        `        1/d_i = 1/${sh(f, 3)} - 1/${sh(dO, 3)} = ${sh(inv, 4)} 1/m`,
        inv === 0 ? '        Object sits at the focal point: rays leave parallel, image at infinity.' : `        d_i = ${sh(dI, 3)} m`,
        'Step 2  m = -d_i/d_o',
        `        m = -${sh(dI, 3)}/${sh(dO, 3)} = ${sh(m, 4)}`,
        'Step 3  h_i = m*h_o',
        `        h_i = ${sh(m, 4)} * ${sh(hO, 3)} = ${sh(hI, 4)} m`,
        '',
        row('image distance', sh(dI, 3), 'm'),
        row('magnification', sh(m, 4), 'x'),
        row('image height', sh(Math.abs(hI) * 100, 3), 'cm'),
        row('lens power', sh(P, 3), 'dioptre'),
        row('front focal point', sh(-f, 3), 'm'),
        row('image type', kind, ''),
        '',
        Math.abs(inv) < 1e-9
          ? 'At the focal plane the image forms at infinity; no finite screen can focus it.'
          : 'Screen placement: put the detector at the image distance for a sharp spot.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 06  refraction                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-refraction',
    group: G,
    cat: 'physics',
    name: 'Refraction and Critical Angle',
    desc: 'Snell law bend, critical angle and Fresnel reflectance at a dielectric interface.',
    fields: [
      { k: 'n1', l: 'Incident index n1', t: 'number', v: 1.0 },
      { k: 'n2', l: 'Transmitted index n2', t: 'number', v: 1.52 },
      { k: 'inc', l: 'Incidence angle (deg)', t: 'number', v: 42 },
    ],
    run: (v) => {
      const n1 = pos(v.n1, 1);
      const n2 = pos(v.n2, 1.52);
      const th1 = clamp(v0(v.inc, 42), 0, 89.9);
      const s2 = ratio(n1 * Math.sin(rad(th1)), n2, 0);
      const tir = s2 > 1;
      const th2 = tir ? 0 : asinDeg(s2);
      const critical = n1 > n2 ? asinDeg(ratio(n2, n1, 0)) : 0;
      const c1 = Math.cos(rad(th1));
      const c2 = tir ? 0 : Math.cos(rad(th2));
      const rs = ratio(n1 * c1 - n2 * c2, n1 * c1 + n2 * c2, 0);
      const rp = ratio(n1 * c2 - n2 * c1, n1 * c2 + n2 * c1, 0);
      const R = tir ? 1 : 0.5 * (rs * rs + rp * rp);
      const brewster = atanDeg(ratio(n2, n1, 0));
      return block([
        'REFRACTION AND CRITICAL ANGLE',
        bar('REFRACTION AND CRITICAL ANGLE'),
        `n1 = ${sh(n1, 4)} -> n2 = ${sh(n2, 4)}, incidence ${sh(th1, 2)} deg`,
        '',
        'Step 1  Snell: n1*sin(theta1) = n2*sin(theta2)',
        `        sin(theta2) = ${sh(n1, 3)}*sin(${sh(th1, 2)})/${sh(n2, 3)} = ${sh(s2, 4)}`,
        tir ? '        sin(theta2) > 1: total internal reflection, no transmitted ray.' : `        theta2 = ${sh(th2, 3)} deg`,
        'Step 2  Fresnel amplitudes (air-glass style interface)',
        `        r_s = ${sh(rs, 4)}, r_p = ${sh(rp, 4)}`,
        'Step 3  unpolarised reflectance R = (r_s^2 + r_p^2)/2',
        `        R = ${sh(R * 100, 2)} %  ->  T = ${sh((1 - R) * 100, 2)} %`,
        '',
        row('refracted angle', tir ? 'none (TIR)' : sh(th2, 3), tir ? '' : 'deg'),
        row('critical angle', n1 > n2 ? sh(critical, 3) : 'not defined', n1 > n2 ? 'deg' : ''),
        row('Brewster angle', sh(brewster, 3), 'deg'),
        row('reflectance', sh(R * 100, 2), '%'),
        row('speed in medium 2', sci(ratio(2.99792458e8, n2, 0), 3), 'm/s'),
        row('wavelength scaling', sh(ratio(n1, n2, 0), 4), 'x'),
        '',
        tir ? 'Light is trapped in medium 1; this is the principle behind optical fibres.' : 'Ray bends toward the denser medium when n2 > n1.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 07  wave properties                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-waves',
    group: G,
    cat: 'physics',
    name: 'Wave Property Calculator',
    desc: 'Speed, period, angular frequency, wavenumber and energy flux of a harmonic wave.',
    fields: [
      { k: 'f', l: 'Frequency (Hz)', t: 'number', v: 440 },
      { k: 'lam', l: 'Wavelength (m)', t: 'number', v: 0.78 },
      { k: 'amp', l: 'Amplitude (mm)', t: 'number', v: 0.02 },
      { k: 'dens', l: 'Medium density (kg/m^3)', t: 'number', v: 1.21 },
    ],
    run: (v) => {
      const f = mag(v.f, 440);
      const lam = mag(v.lam, 0.78);
      const A = mag(v.amp, 0.02) / 1000;
      const rho = mag(v.dens, 1.21);
      const c = f * lam;
      const T = ratio(1, f, 0);
      const w = 2 * Math.PI * f;
      const k = ratio(2 * Math.PI, lam, 0);
      const I = 0.5 * rho * c * pw(w * A, 2);
      return block([
        'WAVE PROPERTY CALCULATOR',
        bar('WAVE PROPERTY CALCULATOR'),
        `f = ${sh(f, 2)} Hz, lambda = ${sh(lam, 3)} m, A = ${sh(A * 1e6, 2)} um, rho = ${sh(rho, 3)} kg/m^3`,
        '',
        'Step 1  v = f * lambda',
        `        v = ${sh(f, 2)} * ${sh(lam, 3)} = ${sh(c, 3)} m/s`,
        'Step 2  T = 1/f and omega = 2*pi*f',
        `        T = ${sh(T, 5)} s, omega = ${sh(w, 3)} rad/s`,
        'Step 3  k = 2*pi/lambda',
        `        k = ${sh(k, 4)} rad/m`,
        'Step 4  intensity I = 1/2*rho*v*(omega*A)^2',
        `        I = ${sh(I, 4)} W/m^2`,
        '',
        row('wave speed', sh(c, 3), 'm/s'),
        row('period', sh(T, 5), 's'),
        row('angular frequency', sh(w, 3), 'rad/s'),
        row('wavenumber', sh(k, 4), 'rad/m'),
        row('particle velocity amplitude', sh(w * A, 4), 'm/s'),
        row('intensity', sh(I, 4), 'W/m^2'),
        row('Mach check vs 343 m/s', sh(ratio(c, 343, 0), 3), ''),
        '',
        'A crest travels one wavelength per period; the medium itself only oscillates locally.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 08  Doppler                                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-doppler',
    group: G,
    cat: 'physics',
    name: 'Doppler Shift Estimator',
    desc: 'Observed frequency and wavelength for a moving source and listener in air.',
    fields: [
      { k: 'f0', l: 'Source frequency (Hz)', t: 'number', v: 520 },
      { k: 'vs', l: 'Source speed (m/s)', t: 'number', v: 28 },
      { k: 'vo', l: 'Listener speed (m/s)', t: 'number', v: 6 },
      { k: 'c', l: 'Sound speed (m/s)', t: 'number', v: 343 },
      { k: 'mode', l: 'Geometry', t: 'select', v: 'approach', opts: ['approach', 'recede'] },
    ],
    run: (v) => {
      const f0 = mag(v.f0, 520);
      const vs = Math.abs(v0(v.vs, 28));
      const vo = Math.abs(v0(v.vo, 6));
      const c = mag(v.c, 343);
      const approach = String(v.mode || 'approach') === 'approach';
      const numr = c + (approach ? vo : -vo);
      const den = c - (approach ? vs : -vs);
      const fObs = ratio(f0 * numr, Math.abs(den) > 1e-6 ? den : c, f0);
      const lamObs = ratio(c - (approach ? vs : -vs), f0, 0);
      const shift = fObs - f0;
      const mach = ratio(vs, c, 0);
      const dilate = ratio(1, Math.sqrt(Math.max(1e-9, 1 - mach * mach)), 0);
      return block([
        'DOPPLER SHIFT ESTIMATOR',
        bar('DOPPLER SHIFT ESTIMATOR'),
        `f0 = ${sh(f0, 2)} Hz, v_source = ${sh(vs, 2)} m/s, v_listener = ${sh(vo, 2)} m/s, c = ${sh(c, 1)} m/s`,
        `Geometry: source and listener ${approach ? 'approaching' : 'separating'}`,
        '',
        'Step 1  moving-observer / moving-source form',
        `        f_obs = f0 * (c ${approach ? '+' : '-'} v_o)/(c ${approach ? '-' : '+'} v_s)`,
        `        f_obs = ${sh(f0, 2)} * (${sh(numr, 2)})/(${sh(Math.abs(den) > 1e-6 ? den : c, 2)})`,
        'Step 2  observed wavelength lambda = (c - v_s)/f0',
        `        lambda = ${sh(lamObs, 4)} m vs rest ${sh(ratio(c, f0, 0), 4)} m`,
        '',
        row('observed frequency', sh(fObs, 2), 'Hz'),
        row('frequency shift', sh(shift, 2), 'Hz'),
        row('observed wavelength', sh(lamObs, 4), 'm'),
        row('source Mach number', sh(mach, 3), ''),
        row('relativistic factor', sh(dilate, 4), ''),
        row('beat with rest tone', sh(Math.abs(shift), 2), 'Hz'),
        '',
        den <= 0 ? 'Source has reached the sound speed: the wavefront piles into a shock.' : 'Shift is positive toward the listener when closing.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 09  electric field of a point charge                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-electric-field',
    group: G,
    cat: 'physics',
    name: 'Point Charge Field Probe',
    desc: 'Field, potential, force and energy around a point charge in a dielectric.',
    fields: [
      { k: 'q', l: 'Source charge (uC)', t: 'number', v: 2.5 },
      { k: 'r', l: 'Distance (m)', t: 'number', v: 0.35 },
      { k: 'qt', l: 'Test charge (uC)', t: 'number', v: 0.8 },
      { k: 'er', l: 'Relative permittivity', t: 'number', v: 1 },
    ],
    run: (v) => {
      const q = v0(v.q, 2.5) * 1e-6;
      const r = mag(v.r, 0.35);
      const qt = v0(v.qt, 0.8) * 1e-6;
      const er = mag(v.er, 1);
      const k = 8.9875517923e9;
      const E = ratio(k * q, er * r * r, 0);
      const V = ratio(k * q, er * r, 0);
      const F = E * qt;
      const U = V * qt;
      return block([
        'POINT CHARGE FIELD PROBE',
        bar('POINT CHARGE FIELD PROBE'),
        `source Q = ${sh(q * 1e6, 3)} uC, r = ${sh(r, 3)} m, test q = ${sh(qt * 1e6, 3)} uC, eps_r = ${sh(er, 3)}`,
        '',
        'Step 1  E = k*Q / (eps_r * r^2)',
        `        E = 8.988e9 * ${sh(q * 1e6, 3)}e-6 / (${sh(er, 2)} * ${sh(r, 2)}^2)`,
        `        E = ${sh(E, 4)} N/C  (${sci(E, 3)} V/m)`,
        'Step 2  V = k*Q / (eps_r * r)',
        `        V = ${sh(V, 4)} V`,
        'Step 3  F = q*E and U = q*V',
        `        F = ${sh(F, 4)} N, U = ${sh(U, 4)} J`,
        '',
        row('field strength', sh(E, 4), 'N/C'),
        row('potential', sh(V, 4), 'V'),
        row('force on test charge', sh(F, 4), 'N'),
        row('potential energy', sh(U, 4), 'J'),
        row('field direction', q * qt >= 0 ? 'repulsive (outward)' : 'attractive (inward)', ''),
        row('energy density at r', sh(0.5 * 8.8541878128e-12 * er * E * E, 4), 'J/m^3'),
        '',
        'Field follows the inverse square law; potential falls only as 1/r.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 10  resistor colour code                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-resistor-color',
    group: G,
    cat: 'physics',
    name: 'Resistor Colour Decoder',
    desc: 'Decode a four-band resistor and compute current, power and tolerance window.',
    fields: [
      { k: 'b1', l: 'Band 1 digit', t: 'select', v: 'brown', opts: ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'] },
      { k: 'b2', l: 'Band 2 digit', t: 'select', v: 'black', opts: ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'] },
      { k: 'b3', l: 'Multiplier band', t: 'select', v: 'red', opts: ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'gold', 'silver'] },
      { k: 'tol', l: 'Tolerance band', t: 'select', v: 'gold', opts: ['brown', 'red', 'gold', 'silver'] },
      { k: 'volt', l: 'Applied voltage (V)', t: 'number', v: 9 },
    ],
    run: (v) => {
      const digit = { black: 0, brown: 1, red: 2, orange: 3, yellow: 4, green: 5, blue: 6, violet: 7, grey: 8, white: 9 };
      const mult = { black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, gold: 0.1, silver: 0.01 };
      const tolMap = { brown: 1, red: 2, gold: 5, silver: 10 };
      const d1 = digit[String(v.b1)] ?? 1;
      const d2 = digit[String(v.b2)] ?? 0;
      const mf = mult[String(v.b3)] ?? 100;
      const tol = tolMap[String(v.tol)] ?? 5;
      const R = (d1 * 10 + d2) * mf;
      const U = mag(v.volt, 9);
      const I = ratio(U, R, 0);
      const P = U * I;
      const lo = R * (1 - tol / 100);
      const hi = R * (1 + tol / 100);
      return block([
        'RESISTOR COLOUR DECODER',
        bar('RESISTOR COLOUR DECODER'),
        `Bands: ${String(v.b1)} / ${String(v.b2)} / ${String(v.b3)} / ${String(v.tol)}`,
        `Digits: ${sh(d1, 0)} and ${sh(d2, 0)}, multiplier x${sh(mf, 2)}, tolerance +/-${sh(tol, 0)} %`,
        '',
        'Step 1  R = (d1*10 + d2) * multiplier',
        `        R = (${sh(d1, 0)}*10 + ${sh(d2, 0)}) * ${sh(mf, 3)} = ${sh(R, 2)} ohm`,
        'Step 2  window = R*(1 +/- tol)',
        `        ${sh(lo, 3)} ohm to ${sh(hi, 3)} ohm`,
        'Step 3  I = U/R, P = U*I',
        `        I = ${sh(U, 3)}/${sh(R, 2)} = ${sh(I * 1000, 3)} mA, P = ${sh(P * 1000, 3)} mW`,
        '',
        row('nominal resistance', sh(R, 2), 'ohm'),
        row('lower limit', sh(lo, 2), 'ohm'),
        row('upper limit', sh(hi, 2), 'ohm'),
        row('current at ' + sh(U, 2) + ' V', sh(I * 1000, 3), 'mA'),
        row('dissipation', sh(P * 1000, 3), 'mW'),
        row('suggested rating', sh(Math.max(0.25, P * 2), 2), 'W'),
        '',
        P > 0.25 ? 'Power exceeds a quarter-watt part: choose a larger body or split the resistance.' : 'A standard quarter-watt part is adequate here.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 11  special relativity                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-relativity',
    group: G,
    cat: 'physics',
    name: 'Relativity Trip Meter',
    desc: 'Lorentz factor, dilated time, contracted length and kinetic energy at speed beta.',
    fields: [
      { k: 'beta', l: 'Speed as fraction of c', t: 'number', v: 0.8 },
      { k: 't', l: 'Proper time (years)', t: 'number', v: 5 },
      { k: 'L', l: 'Rest length (light-years)', t: 'number', v: 10 },
      { k: 'm', l: 'Payload mass (kg)', t: 'number', v: 1000 },
    ],
    run: (v) => {
      const beta = clamp(Math.abs(v0(v.beta, 0.8)), 0, 0.999999);
      const t0 = mag(v.t, 5);
      const L0 = mag(v.L, 10);
      const m = mag(v.m, 1000);
      const g = ratio(1, Math.sqrt(Math.max(1e-12, 1 - beta * beta)), 1);
      const c = 2.99792458e8;
      const tObs = t0 * g;
      const L = ratio(L0, g, 0);
      const gam1 = g - 1;
      const ke = gam1 * m * c * c;
      const p = g * m * beta * c;
      return block([
        'RELATIVITY TRIP METER',
        bar('RELATIVITY TRIP METER'),
        `beta = v/c = ${sh(beta, 4)}, proper time ${sh(t0, 2)} y, rest length ${sh(L0, 2)} ly, mass ${sh(m, 0)} kg`,
        '',
        'Step 1  gamma = 1/sqrt(1 - beta^2)',
        `        gamma = 1/sqrt(1 - ${sh(beta, 4)}^2) = ${sh(g, 6)}`,
        'Step 2  time dilation t = gamma*t0',
        `        t = ${sh(g, 4)} * ${sh(t0, 2)} = ${sh(tObs, 3)} y`,
        'Step 3  length contraction L = L0/gamma',
        `        L = ${sh(L0, 2)}/${sh(g, 4)} = ${sh(L, 4)} ly`,
        'Step 4  kinetic energy KE = (gamma - 1)*m*c^2',
        `        KE = ${sh(gam1, 6)} * ${sh(m, 0)} * (2.998e8)^2 = ${sci(ke, 4)} J`,
        '',
        row('Lorentz factor', sh(g, 6), ''),
        row('earth-frame duration', sh(tObs, 3), 'y'),
        row('contracted distance', sh(L, 4), 'ly'),
        row('travel speed', sci(beta * c, 4), 'm/s'),
        row('kinetic energy', sci(ke, 4), 'J'),
        row('KE in megatons TNT', sh(ke / 4.184e15, 4), 'Mt'),
        row('momentum', sci(p, 4), 'kg*m/s'),
        '',
        beta < 0.01 ? 'At walking pace gamma differs from 1 only past the tenth decimal.' : 'Crew ages less than mission control; both agree on the clock readings at reunion.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 12  blackbody radiation                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-blackbody',
    group: G,
    cat: 'physics',
    name: 'Blackbody Glow Solver',
    desc: 'Peak wavelength, exitance and photon energy for a thermal emitter.',
    fields: [
      { k: 'T', l: 'Temperature (K)', t: 'number', v: 3200 },
      { k: 'area', l: 'Radiating area (m^2)', t: 'number', v: 0.05 },
      { k: 'emis', l: 'Emissivity', t: 'number', v: 0.95 },
    ],
    run: (v) => {
      const T = Math.max(1, mag(v.T, 3200));
      const A = mag(v.area, 0.05);
      const e = clamp(mag(v.emis, 0.95), 0.001, 1);
      const b = 2.897771955e-3;
      const sig = 5.670374419e-8;
      const peak = ratio(b, T, 0);
      const M = e * sig * pw(T, 4);
      const P = M * A;
      const h = 6.62607015e-34, c = 2.99792458e8, kB = 1.380649e-23;
      const ePh = h * c / ratio(peak, 1, 1);
      const eTherm = kB * T;
      return block([
        'BLACKBODY GLOW SOLVER',
        bar('BLACKBODY GLOW SOLVER'),
        `T = ${sh(T, 0)} K, area ${sh(A, 4)} m^2, emissivity ${sh(e, 3)}`,
        '',
        'Step 1  Wien displacement lambda_max = b/T',
        `        lambda_max = 2.8978e-3 / ${sh(T, 0)} = ${sci(peak, 4)} m = ${sh(peak * 1e9, 1)} nm`,
        'Step 2  Stefan-Boltzmann M = e*sigma*T^4',
        `        M = ${sh(e, 3)} * 5.670e-8 * ${sh(T, 0)}^4 = ${sci(M, 4)} W/m^2`,
        'Step 3  total power P = M*A',
        `        P = ${sci(M, 4)} * ${sh(A, 4)} = ${sh(P, 3)} W`,
        '',
        row('peak wavelength', sh(peak * 1e9, 1), 'nm'),
        row('surface flux', sci(M, 4), 'W/m^2'),
        row('radiated power', sh(P, 3), 'W'),
        row('photon energy at peak', sh(ePh / 1.602176634e-19, 3), 'eV'),
        row('thermal energy kT', sh(eTherm / 1.602176634e-19, 4), 'eV'),
        row('band', peak * 1e9 < 380 ? 'ultraviolet' : peak * 1e9 > 750 ? 'infrared' : 'visible', ''),
        '',
        `Peak photons carry about ${sh(ePh / eTherm, 3)} kT; the 2.82 constant belongs to Wien's displacement law, not to photon energy.`,
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 13  spring oscillator                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-spring',
    group: G,
    cat: 'physics',
    name: 'Spring Oscillator Bench',
    desc: 'Period, frequency and peak speed of a mass on an ideal helical spring.',
    fields: [
      { k: 'k', l: 'Spring constant (N/m)', t: 'number', v: 250 },
      { k: 'm', l: 'Hanging mass (kg)', t: 'number', v: 1.8 },
      { k: 'A', l: 'Amplitude (m)', t: 'number', v: 0.12 },
      { k: 'g', l: 'Gravity (m/s^2)', t: 'number', v: 9.81 },
    ],
    run: (v) => {
      const k = mag(v.k, 250);
      const m = mag(v.m, 1.8);
      const A = mag(v.A, 0.12);
      const g = mag(v.g, 9.81);
      const w = sq(ratio(k, m, 0));
      const f = ratio(w, 2 * Math.PI, 0);
      const T = ratio(1, f, 0);
      const vMax = w * A;
      const aMax = w * w * A;
      const E = 0.5 * k * A * A;
      const sag = ratio(m * g, k, 0);
      return block([
        'SPRING OSCILLATOR BENCH',
        bar('SPRING OSCILLATOR BENCH'),
        `k = ${sh(k, 2)} N/m, m = ${sh(m, 3)} kg, A = ${sh(A * 100, 2)} cm`,
        '',
        'Step 1  omega = sqrt(k/m)',
        `        omega = sqrt(${sh(k, 2)}/${sh(m, 3)}) = ${sh(w, 4)} rad/s`,
        'Step 2  T = 2*pi/omega, f = 1/T',
        `        T = ${sh(T, 4)} s, f = ${sh(f, 4)} Hz`,
        'Step 3  v_max = omega*A, a_max = omega^2*A',
        `        v_max = ${sh(vMax, 4)} m/s, a_max = ${sh(aMax, 3)} m/s^2`,
        'Step 4  E = 1/2*k*A^2 (energy is shared between KE and PE)',
        `        E = ${sh(E, 4)} J`,
        '',
        row('angular frequency', sh(w, 4), 'rad/s'),
        row('period', sh(T, 4), 's'),
        row('frequency', sh(f, 4), 'Hz'),
        row('peak speed', sh(vMax, 4), 'm/s'),
        row('peak acceleration', sh(aMax, 3), 'm/s^2'),
        row('total energy', sh(E, 4), 'J'),
        row('static sag m*g/k', sh(sag * 100, 3), 'cm'),
        row('peak force', sh(k * A, 3), 'N'),
        '',
        'Period is independent of amplitude for a linear spring; real coils stiffen at large stretch.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 14  electromagnetic induction                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-induction',
    group: G,
    cat: 'physics',
    name: 'Induction EMF Coil',
    desc: 'Faraday EMF from a changing flux, plus motional EMF in a sliding rod.',
    fields: [
      { k: 'N', l: 'Turns', t: 'number', v: 400 },
      { k: 'B', l: 'Flux density (T)', t: 'number', v: 0.35 },
      { k: 'area', l: 'Coil area (m^2)', t: 'number', v: 0.012 },
      { k: 'dt', l: 'Sweep time (s)', t: 'number', v: 0.15 },
      { k: 'len', l: 'Rod length (m)', t: 'number', v: 0.3 },
      { k: 'speed', l: 'Rod speed (m/s)', t: 'number', v: 4 },
    ],
    run: (v) => {
      const N = Math.round(clamp(mag(v.N, 400), 1, 100000));
      const B = mag(v.B, 0.35);
      const A = mag(v.area, 0.012);
      const dt = mag(v.dt, 0.15);
      const len = mag(v.len, 0.3);
      const sp = mag(v.speed, 4);
      const flux = B * A;
      const emf = ratio(N * flux, dt, 0);
      const motional = B * len * sp;
      const I = ratio(emf, 8, 0);
      const pow = emf * I;
      return block([
        'INDUCTION EMF COIL',
        bar('INDUCTION EMF COIL'),
        `${sh(N, 0)} turns, B = ${sh(B, 3)} T, A = ${sh(A * 10000, 2)} cm^2, sweep ${sh(dt, 3)} s`,
        '',
        'Step 1  flux per turn Phi = B*A',
        `        Phi = ${sh(B, 3)} * ${sh(A, 4)} = ${sci(flux, 4)} Wb`,
        'Step 2  Faraday: EMF = -N*dPhi/dt',
        `        EMF = ${sh(N, 0)} * ${sci(flux, 4)} / ${sh(dt, 3)} = ${sh(emf, 4)} V`,
        'Step 3  motional EMF = B*L*v for a rod on rails',
        `        EMF = ${sh(B, 3)} * ${sh(len, 3)} * ${sh(sp, 3)} = ${sh(motional, 4)} V`,
        '',
        row('flux per turn', sci(flux, 4), 'Wb'),
        row('coil EMF', sh(emf, 4), 'V'),
        row('motional EMF', sh(motional, 4), 'V'),
        row('turns-linked flux', sci(N * flux, 4), 'Wb'),
        row('current into 8 ohm', sh(I, 4), 'A'),
        row('electrical power', sh(pow, 3), 'W'),
        row('rod force needed', sh(B * len * ratio(motional, 8, 0), 4), 'N'),
        '',
        'Lenz law: the induced current opposes the change that created it, so the rod feels a braking force.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 15  DC circuit                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-dc-circuit',
    group: G,
    cat: 'physics',
    name: 'DC Network Solver',
    desc: 'Total resistance, current and dissipation for series or parallel DC loads.',
    fields: [
      { k: 'r1', l: 'R1 (ohm)', t: 'number', v: 220 },
      { k: 'r2', l: 'R2 (ohm)', t: 'number', v: 470 },
      { k: 'r3', l: 'R3 (ohm)', t: 'number', v: 100 },
      { k: 'V', l: 'Supply (V)', t: 'number', v: 12 },
      { k: 'mode', l: 'Connection', t: 'select', v: 'series', opts: ['series', 'parallel', 'r1+r2 || r3'] },
    ],
    run: (v) => {
      const r1 = mag(v.r1, 220), r2 = mag(v.r2, 470), r3 = mag(v.r3, 100);
      const V = mag(v.V, 12);
      const mode = String(v.mode || 'series');
      let Req = 0, note = '';
      if (mode === 'series') {
        Req = r1 + r2 + r3;
        note = 'One path: the same current flows through every resistor.';
      } else if (mode === 'parallel') {
        Req = ratio(1, ratio(1, r1, 0) + ratio(1, r2, 0) + ratio(1, r3, 0), 0);
        note = 'Every branch sees the full supply voltage; currents add.';
      } else {
        const top = r1 + r2;
        Req = ratio(top * r3, top + r3, 0);
        note = 'R1 and R2 in series, that pair in parallel with R3.';
      }
      const I = ratio(V, Req, 0);
      const P = V * I;
      const vDrop = I * r1;
      return block([
        'DC NETWORK SOLVER',
        bar('DC NETWORK SOLVER'),
        `R1 = ${sh(r1, 1)}, R2 = ${sh(r2, 1)}, R3 = ${sh(r3, 1)} ohm, supply ${sh(V, 2)} V`,
        `Connection: ${mode}`,
        '',
        'Step 1  combine resistances',
        mode === 'series' ? `        Req = ${sh(r1, 1)} + ${sh(r2, 1)} + ${sh(r3, 1)} = ${sh(Req, 2)} ohm`
          : mode === 'parallel' ? `        Req = 1/(1/${sh(r1, 1)} + 1/${sh(r2, 1)} + 1/${sh(r3, 1)}) = ${sh(Req, 2)} ohm`
            : `        Req = (${sh(r1 + r2, 1)} x ${sh(r3, 1)})/(${sh(r1 + r2, 1)} + ${sh(r3, 1)}) = ${sh(Req, 2)} ohm`,
        'Step 2  Ohm law I = V/Req',
        `        I = ${sh(V, 2)}/${sh(Req, 2)} = ${sh(I, 4)} A`,
        'Step 3  P = V*I',
        `        P = ${sh(V, 2)} * ${sh(I, 4)} = ${sh(P, 3)} W`,
        '',
        row('equivalent resistance', sh(Req, 2), 'ohm'),
        row('supply current', sh(I * 1000, 2), 'mA'),
        row('total power', sh(P, 3), 'W'),
        row('voltage across R1', sh(mode === 'parallel' ? V : vDrop, 3), 'V'),
        row('current in R1', sh(mode === 'parallel' ? ratio(V, r1, 0) * 1000 : I * 1000, 2), 'mA'),
        row('heaviest load', sh(Math.max(r1, r2, r3), 1), 'ohm'),
        '',
        note,
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 16  single-slit diffraction                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-diffraction',
    group: G,
    cat: 'physics',
    name: 'Single Slit Diffraction',
    desc: 'Minima angles, central fringe width and fringe spacing on a screen.',
    fields: [
      { k: 'slit', l: 'Slit width (um)', t: 'number', v: 85 },
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 632.8 },
      { k: 'L', l: 'Screen distance (m)', t: 'number', v: 1.6 },
      { k: 'm', l: 'Order m', t: 'number', v: 1 },
    ],
    run: (v) => {
      const a = mag(v.slit, 85) * 1e-6;
      const lam = mag(v.lam, 632.8) * 1e-9;
      const L = mag(v.L, 1.6);
      const m = Math.max(1, Math.round(mag(v.m, 1)));
      const sinT = ratio(m * lam, a, 0);
      const th = asinDeg(sinT);
      const y = L * Math.tan(rad(th));
      const width = 2 * L * Math.tan(rad(asinDeg(ratio(lam, a, 0))));
      return block([
        'SINGLE SLIT DIFFRACTION',
        bar('SINGLE SLIT DIFFRACTION'),
        `slit a = ${sh(a * 1e6, 2)} um, lambda = ${sh(lam * 1e9, 1)} nm, screen ${sh(L, 2)} m`,
        '',
        'Step 1  minima: a*sin(theta) = m*lambda',
        `        sin(theta) = ${sh(m, 0)} * ${sci(lam, 4)} / ${sci(a, 3)} = ${sh(sinT, 5)}`,
        `        theta = ${sh(th, 3)} deg`,
        'Step 2  screen offset y = L*tan(theta)',
        `        y = ${sh(L, 2)} * tan(${sh(th, 3)} deg) = ${sh(y * 1000, 3)} mm`,
        'Step 3  central maximum width = 2*y(m=1)',
        `        width = ${sh(width * 1000, 3)} mm`,
        '',
        row('first minimum angle', sh(asinDeg(ratio(lam, a, 0)), 3), 'deg'),
        row('order ' + sh(m, 0) + ' angle', sh(th, 3), 'deg'),
        row('offset on screen', sh(y * 1000, 3), 'mm'),
        row('central width', sh(width * 1000, 3), 'mm'),
        row('fringe ratio a/lambda', sh(ratio(a, lam, 0), 2), ''),
        row('envelope first zero', sh(y * 1000, 3), 'mm'),
        '',
        sinT > 1 ? 'This order is beyond 90 degrees: the slit is too narrow for this wavelength.' : 'Narrower slits spread the pattern more widely.',
        ratio(a, lam, 0) < 1 ? 'Slit approaches the wavelength: the pattern is almost isotropic.' : '',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 17  fluid flow                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-fluid',
    group: G,
    cat: 'physics',
    name: 'Pipe Flow and Bernoulli',
    desc: 'Continuity, pressure drop and Bernoulli balance through a tapering pipe.',
    fields: [
      { k: 'd1', l: 'Inlet diameter (m)', t: 'number', v: 0.1 },
      { k: 'd2', l: 'Outlet diameter (m)', t: 'number', v: 0.05 },
      { k: 'v1', l: 'Inlet speed (m/s)', t: 'number', v: 1.2 },
      { k: 'p1', l: 'Inlet pressure (kPa)', t: 'number', v: 250 },
      { k: 'rho', l: 'Density (kg/m^3)', t: 'number', v: 1000 },
      { k: 'dz', l: 'Rise to outlet (m)', t: 'number', v: 0.5 },
    ],
    run: (v) => {
      const d1 = mag(v.d1, 0.1), d2 = mag(v.d2, 0.05);
      const v1 = mag(v.v1, 1.2);
      const p1 = mag(v.p1, 250) * 1000;
      const rho = mag(v.rho, 1000);
      const dz = v0(v.dz, 0.5);
      const A1 = Math.PI * d1 * d1 / 4;
      const A2 = Math.PI * d2 * d2 / 4;
      const v2 = ratio(A1 * v1, A2, 0);
      const Q = A1 * v1;
      const p2 = p1 + 0.5 * rho * (v1 * v1 - v2 * v2) - rho * 9.81 * dz;
      return block([
        'PIPE FLOW AND BERNOULLI',
        bar('PIPE FLOW AND BERNOULLI'),
        `inlet d = ${sh(d1, 3)} m at ${sh(v1, 3)} m/s, outlet d = ${sh(d2, 3)} m, rise ${sh(dz, 2)} m, rho = ${sh(rho, 0)}`,
        '',
        'Step 1  areas A = pi*d^2/4',
        `        A1 = ${sh(A1, 6)} m^2, A2 = ${sh(A2, 6)} m^2`,
        'Step 2  continuity A1*v1 = A2*v2',
        `        v2 = ${sh(A1, 6)}*${sh(v1, 3)}/${sh(A2, 6)} = ${sh(v2, 4)} m/s`,
        'Step 3  Bernoulli p1 + 1/2*rho*v1^2 + rho*g*z1 = p2 + ...',
        `        p2 = ${sh(p1 / 1000, 2)} kPa + 1/2*${sh(rho, 0)}*(${sh(v1, 2)}^2 - ${sh(v2, 2)}^2) - ${sh(rho, 0)}*9.81*${sh(dz, 2)}`,
        `        p2 = ${sh(p2 / 1000, 3)} kPa`,
        '',
        row('inlet area', sh(A1, 6), 'm^2'),
        row('outlet speed', sh(v2, 4), 'm/s'),
        row('volume flow', sh(Q * 1000, 3), 'L/s'),
        row('mass flow', sh(Q * rho, 3), 'kg/s'),
        row('outlet pressure', sh(p2 / 1000, 3), 'kPa'),
        row('dynamic head drop', sh(0.5 * rho * (v2 * v2 - v1 * v1) / 1000, 3), 'kPa'),
        row('Reynolds number', sci(ratio(rho * v1 * d1, 0.001002, 0), 3), ''),
        '',
        'Narrowing the pipe speeds the fluid up and drops its static pressure, the venturi effect.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 18  rigid body rotation                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-rotation',
    group: G,
    cat: 'physics',
    name: 'Rigid Body Rotation Bench',
    desc: 'Moment of inertia, torque, angular acceleration and spin energy.',
    fields: [
      { k: 'mass', l: 'Mass (kg)', t: 'number', v: 6 },
      { k: 'radius', l: 'Radius (m)', t: 'number', v: 0.35 },
      { k: 'shape', l: 'Body', t: 'select', v: 'solid-cylinder', opts: ['solid-cylinder', 'hoop', 'solid-sphere', 'rod-center', 'rod-end'] },
      { k: 'torque', l: 'Applied torque (N*m)', t: 'number', v: 4.5 },
      { k: 'rpm', l: 'Spin rate (rpm)', t: 'number', v: 240 },
    ],
    run: (v) => {
      const m = mag(v.mass, 6);
      const r = mag(v.radius, 0.35);
      const shape = String(v.shape || 'solid-cylinder');
      const tau = mag(v.torque, 4.5);
      const rpm = mag(v.rpm, 240);
      const factor = shape === 'hoop' ? 1 : shape === 'solid-sphere' ? 0.4 : shape === 'rod-center' ? ratio(1, 12, 0) : shape === 'rod-end' ? ratio(1, 3, 0) : 0.5;
      const I = factor * m * r * r;
      const alpha = ratio(tau, I, 0);
      const w = rpm * 2 * Math.PI / 60;
      const E = 0.5 * I * w * w;
      const L = I * w;
      return block([
        'RIGID BODY ROTATION BENCH',
        bar('RIGID BODY ROTATION BENCH'),
        `body: ${shape}, m = ${sh(m, 3)} kg, r = ${sh(r, 3)} m`,
        '',
        'Step 1  moment of inertia I = c*m*r^2',
        `        c = ${sh(factor, 4)} -> I = ${sh(factor, 4)}*${sh(m, 3)}*${sh(r, 3)}^2 = ${sh(I, 5)} kg*m^2`,
        'Step 2  angular acceleration alpha = tau/I',
        `        alpha = ${sh(tau, 3)}/${sh(I, 5)} = ${sh(alpha, 4)} rad/s^2`,
        'Step 3  spin energy E = 1/2*I*omega^2',
        `        omega = ${sh(w, 4)} rad/s, E = ${sh(E, 3)} J`,
        '',
        row('moment of inertia', sh(I, 5), 'kg*m^2'),
        row('angular acceleration', sh(alpha, 4), 'rad/s^2'),
        row('spin rate', sh(w, 4), 'rad/s'),
        row('angular momentum', sh(L, 4), 'kg*m^2/s'),
        row('rotational energy', sh(E, 3), 'J'),
        row('time to reach rpm', sh(ratio(w, alpha, 0), 3), 's'),
        row('rim speed', sh(w * r, 3), 'm/s'),
        '',
        'Mass far from the axis costs more inertia: the same torque spins a hoop up more slowly than a disc.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 19  circular motion                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-circular-motion',
    group: G,
    cat: 'physics',
    name: 'Circular Motion Grip',
    desc: 'Centripetal acceleration, required friction and maximum cornering speed.',
    fields: [
      { k: 'radius', l: 'Path radius (m)', t: 'number', v: 45 },
      { k: 'speed', l: 'Speed (m/s)', t: 'number', v: 18 },
      { k: 'mass', l: 'Vehicle mass (kg)', t: 'number', v: 1200 },
      { k: 'mu', l: 'Friction coefficient', t: 'number', v: 0.7 },
      { k: 'bank', l: 'Bank angle (deg)', t: 'number', v: 8 },
    ],
    run: (v) => {
      const r = mag(v.radius, 45);
      const u = mag(v.speed, 18);
      const m = mag(v.mass, 1200);
      const mu = clamp(mag(v.mu, 0.7), 0, 3);
      const bank = clamp(v0(v.bank, 8), 0, 60);
      const ac = ratio(u * u, r, 0);
      const Fc = m * ac;
      const vMax = sq(9.81 * r * (mu + Math.tan(rad(bank))) / Math.max(1e-6, 1 - mu * Math.tan(rad(bank))));
      const tilt = atanDeg(ratio(ac, 9.81, 0));
      const bR = rad(bank);
      const fNeed = m * ac * Math.cos(bR) - m * 9.81 * Math.sin(bR);
      const nForce = m * 9.81 * Math.cos(bR) + m * ac * Math.sin(bR);
      const fUse = ratio(fNeed, mu * nForce, 0);
      return block([
        'CIRCULAR MOTION GRIP',
        bar('CIRCULAR MOTION GRIP'),
        `radius ${sh(r, 2)} m, speed ${sh(u, 2)} m/s, mass ${sh(m, 0)} kg, mu = ${sh(mu, 2)}, bank ${sh(bank, 1)} deg`,
        '',
        'Step 1  a_c = v^2/r',
        `        a_c = ${sh(u, 2)}^2/${sh(r, 2)} = ${sh(ac, 3)} m/s^2`,
        'Step 2  F_c = m*a_c',
        `        F_c = ${sh(m, 0)} * ${sh(ac, 3)} = ${sh(Fc, 1)} N`,
        'Step 3  friction limit v_max = sqrt(g*r*(mu + tan B)/(1 - mu*tan B))',
        `        v_max = ${sh(vMax, 3)} m/s`,
        '',
        row('centripetal acceleration', sh(ac, 3), 'm/s^2'),
        row('centripetal force', sh(Fc, 1), 'N'),
        row('g-force felt', sh(Math.sqrt(1 + pw(ac / 9.81, 2)), 3), 'g'),
        row('max speed with grip', sh(vMax, 3), 'm/s'),
        row('max speed', sh(vMax * 3.6, 1), 'km/h'),
        row('lean angle needed', sh(tilt, 2), 'deg'),
        row('normal force', sh(nForce, 1), 'N'),
        row('friction demand', sh(Math.abs(fNeed), 1), 'N'),
        row('share of grip used', sh(100 * clamp(fUse, 0, 2), 2), '%'),
        '',
        fUse > 1 ? 'The tyres cannot supply this force: the vehicle would slide wide.' : 'Grip is sufficient for this corner at this speed.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 20  quantum / photon                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-quantum',
    group: G,
    cat: 'physics',
    name: 'Photon and de Broglie Probe',
    desc: 'Photon energy, photoelectric stopping potential and matter wavelength.',
    fields: [
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 450 },
      { k: 'work', l: 'Work function (eV)', t: 'number', v: 2.3 },
      { k: 'mass', l: 'Particle mass (electron masses)', t: 'number', v: 1 },
      { k: 'speed', l: 'Particle speed (m/s)', t: 'number', v: 2.5e6 },
    ],
    run: (v) => {
      const lam = mag(v.lam, 450) * 1e-9;
      const work = mag(v.work, 2.3);
      const mE = mag(v.mass, 1) * 9.1093837015e-31;
      const u = mag(v.speed, 2.5e6);
      const h = 6.62607015e-34, c = 2.99792458e8, qe = 1.602176634e-19;
      const E = ratio(h * c, lam, 0);
      const eV = E / qe;
      const ke = eV - work;
      const stop = ke > 0 ? ke : 0;
      const f = ratio(c, lam, 0);
      const p = ratio(h, lam, 0);
      const lamDB = ratio(h, mE * u, 0);
      return block([
        'PHOTON AND DE BROGLIE PROBE',
        bar('PHOTON AND DE BROGLIE PROBE'),
        `lambda = ${sh(lam * 1e9, 1)} nm, work function ${sh(work, 3)} eV, particle ${sh(v.mass, 3)} m_e at ${sci(u, 3)} m/s`,
        '',
        'Step 1  E = h*c/lambda',
        `        E = 6.626e-34*2.998e8/${sci(lam, 3)} = ${sci(E, 4)} J = ${sh(eV, 4)} eV`,
        'Step 2  photoelectric KE_max = E - phi',
        `        KE_max = ${sh(eV, 4)} - ${sh(work, 3)} = ${sh(ke, 4)} eV`,
        `        stopping potential = ${sh(stop, 4)} V`,
        'Step 3  de Broglie lambda = h/(m*v)',
        `        lambda_dB = ${sci(lamDB, 4)} m`,
        '',
        row('photon energy', sh(eV, 4), 'eV'),
        row('photon frequency', sci(f, 4), 'Hz'),
        row('photon momentum', sci(p, 4), 'kg*m/s'),
        row('max photoelectron KE', sh(ke, 4), 'eV'),
        row('stopping potential', sh(stop, 4), 'V'),
        row('matter wavelength', sci(lamDB, 4), 'm'),
        row('threshold wavelength', sh(ratio(1240, work, 0), 1), 'nm'),
        '',
        ke <= 0 ? 'Below threshold: no electrons escape however bright the light is.' : 'Above threshold: brighter light means more electrons, bluer light means faster ones.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 21  thermodynamic cycle                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-thermo-cycle',
    group: G,
    cat: 'physics',
    name: 'Heat Engine Cycle Audit',
    desc: 'Carnot limits, real efficiency and fuel flow for a heat engine.',
    fields: [
      { k: 'th', l: 'Hot reservoir (C)', t: 'number', v: 540 },
      { k: 'tc', l: 'Cold reservoir (C)', t: 'number', v: 35 },
      { k: 'qin', l: 'Heat input (kW)', t: 'number', v: 850 },
      { k: 'eff', l: 'Measured efficiency (%)', t: 'number', v: 38 },
      { k: 'ratioC', l: 'Compression ratio', t: 'number', v: 10 },
    ],
    run: (v) => {
      const th = v0(v.th, 540) + 273.15;
      const tc = v0(v.tc, 35) + 273.15;
      const qin = mag(v.qin, 850);
      const eff = clamp(mag(v.eff, 38), 0, 100) / 100;
      const rc = Math.max(1.01, mag(v.ratioC, 10));
      const carnot = clamp(1 - ratio(tc, th, 1), 0, 1);
      const W = qin * eff;
      const qout = qin - W;
      const otto = clamp(1 - ratio(1, Math.pow(rc, 0.4), 0), 0, 1);
      return block([
        'HEAT ENGINE CYCLE AUDIT',
        bar('HEAT ENGINE CYCLE AUDIT'),
        `T_hot = ${sh(th, 1)} K (${sh(th - 273.15, 1)} C), T_cold = ${sh(tc, 1)} K (${sh(tc - 273.15, 1)} C)`,
        `heat input ${sh(qin, 1)} kW, measured efficiency ${sh(eff * 100, 2)} %, compression ratio ${sh(rc, 2)}`,
        '',
        'Step 1  Carnot limit eta = 1 - T_c/T_h',
        `        eta_C = 1 - ${sh(tc, 1)}/${sh(th, 1)} = ${sh(carnot * 100, 2)} %`,
        'Step 2  useful work W = eta*Q_in',
        `        W = ${sh(eff * 100, 2)}% * ${sh(qin, 1)} kW = ${sh(W, 2)} kW`,
        'Step 3  rejected heat Q_out = Q_in - W',
        `        Q_out = ${sh(qout, 2)} kW`,
        'Step 4  Otto air-standard reference eta = 1 - 1/r^(gamma-1)',
        `        eta_Otto = ${sh(otto * 100, 2)} %`,
        '',
        row('Carnot efficiency', sh(carnot * 100, 2), '%'),
        row('actual efficiency', sh(eff * 100, 2), '%'),
        row('share of Carnot limit', sh(ratio(eff, carnot, 0) * 100, 1), '%'),
        row('shaft power', sh(W, 2), 'kW'),
        row('heat rejected', sh(qout, 2), 'kW'),
        row('fuel power needed', sh(qin, 1), 'kW'),
        row('fuel rate at 42 MJ/kg', sh(ratio(qin, 42, 0) * 3.6, 3), 'kg/h'),
        '',
        eff > carnot ? 'Flag: a measured efficiency above the Carnot limit is impossible; check the temperature readings.' : 'The gap to Carnot is the headroom available to better insulation, higher T_hot or lower T_cold.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 22  gas kinetics                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-gas-kinetics',
    group: G,
    cat: 'physics',
    name: 'Gas Kinetics Sampler',
    desc: 'RMS, mean and most-probable speeds plus collision rate of a gas.',
    fields: [
      { k: 'T', l: 'Temperature (K)', t: 'number', v: 295 },
      { k: 'M', l: 'Molar mass (g/mol)', t: 'number', v: 28.97 },
      { k: 'P', l: 'Pressure (kPa)', t: 'number', v: 101.3 },
      { k: 'd', l: 'Molecular diameter (pm)', t: 'number', v: 364 },
    ],
    run: (v) => {
      const T = Math.max(1, mag(v.T, 295));
      const M = mag(v.M, 28.97) / 1000;
      const P = mag(v.P, 101.3) * 1000;
      const d = mag(v.d, 364) * 1e-12;
      const R = 8.314462618;
      const NA = 6.02214076e23;
      const kB = 1.380649e-23;
      const vRms = sq(ratio(3 * R * T, M, 0));
      const vAvg = sq(ratio(8 * R * T, Math.PI * M, 0));
      const vMp = sq(ratio(2 * R * T, M, 0));
      const n = ratio(P, kB * T, 0);
      const mfp = ratio(1, Math.sqrt(2) * Math.PI * d * d * n, 0);
      const z = Math.sqrt(2) * Math.PI * d * d * vAvg * n;
      const ke = 1.5 * kB * T;
      return block([
        'GAS KINETICS SAMPLER',
        bar('GAS KINETICS SAMPLER'),
        `T = ${sh(T, 1)} K, M = ${sh(M * 1000, 2)} g/mol, P = ${sh(P / 1000, 1)} kPa, d = ${sh(d * 1e12, 0)} pm`,
        '',
        'Step 1  v_rms = sqrt(3*R*T/M)',
        `        v_rms = sqrt(3*8.314*${sh(T, 1)}/${sh(M, 4)}) = ${sh(vRms, 2)} m/s`,
        'Step 2  v_mean = sqrt(8*R*T/(pi*M)), v_mp = sqrt(2*R*T/M)',
        `        v_mean = ${sh(vAvg, 2)} m/s, v_most probable = ${sh(vMp, 2)} m/s`,
        'Step 3  number density n = P/(k*T)',
        `        n = ${sci(n, 4)} 1/m^3`,
        'Step 4  mean free path lambda = 1/(sqrt(2)*pi*d^2*n)',
        `        lambda = ${sci(mfp, 4)} m`,
        '',
        row('RMS speed', sh(vRms, 2), 'm/s'),
        row('mean speed', sh(vAvg, 2), 'm/s'),
        row('most probable speed', sh(vMp, 2), 'm/s'),
        row('number density', sci(n, 4), '1/m^3'),
        row('mean free path', sci(mfp, 4), 'm'),
        row('collision frequency', sci(z, 4), '1/s'),
        row('mean kinetic energy', sci(ke, 4), 'J'),
        row('speed of sound estimate', sh(Math.sqrt(1.4 * R * T / M), 2), 'm/s'),
        '',
        'All three characteristic speeds scale as sqrt(T/M); lighter gases move faster at the same temperature.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 23  nuclear decay                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-nuclear',
    group: G,
    cat: 'physics',
    name: 'Nuclear Decay Ledger',
    desc: 'Half-life arithmetic, activity, dose rate and mass defect for a sample.',
    fields: [
      { k: 'half', l: 'Half-life (days)', t: 'number', v: 5.27 },
      { k: 'mass', l: 'Sample mass (g)', t: 'number', v: 2.5 },
      { k: 'A', l: 'Molar mass (g/mol)', t: 'number', v: 60 },
      { k: 'days', l: 'Elapsed time (days)', t: 'number', v: 12 },
      { k: 'defect', l: 'Mass defect per nucleus (u)', t: 'number', v: 0.0088 },
    ],
    run: (v) => {
      const th = mag(v.half, 5.27);
      const m = mag(v.mass, 2.5);
      const A = mag(v.A, 60);
      const t = mag(v.days, 12);
      const defect = mag(v.defect, 0.0088);
      const NA = 6.02214076e23;
      const lambda = ratio(Math.LN2, th * 86400, 0);
      const N0 = ratio(m, A, 0) * NA;
      const decayed = ratio(t, th, 0);
      const remain = N0 * Math.pow(2, -decayed);
      const activity = lambda * remain;
      const energy = defect * 931.494;
      return block([
        'NUCLEAR DECAY LEDGER',
        bar('NUCLEAR DECAY LEDGER'),
        `half-life ${sh(th, 3)} d, sample ${sh(m, 2)} g of A = ${sh(A, 2)} g/mol, elapsed ${sh(t, 2)} d`,
        '',
        'Step 1  decay constant lambda = ln2 / t_half',
        `        lambda = 0.6931/(${sh(th, 3)} d * 86400) = ${sci(lambda, 4)} 1/s`,
        'Step 2  N(t) = N0 * (1/2)^(t/t_half)',
        `        N0 = ${sci(N0, 4)}, t/t_half = ${sh(decayed, 3)}`,
        `        N(t) = ${sci(remain, 4)} nuclei`,
        'Step 3  activity A = lambda*N',
        `        A = ${sci(activity, 4)} Bq = ${sh(activity / 3.7e10, 4)} Ci`,
        'Step 4  mass defect energy E = 931.494 MeV/u',
        `        E = ${sh(defect, 5)} * 931.494 = ${sh(energy, 3)} MeV/nucleus`,
        '',
        row('remaining fraction', sh(100 * ratio(remain, N0, 0), 3), '%'),
        row('remaining nuclei', sci(remain, 4), ''),
        row('activity now', sci(activity, 4), 'Bq'),
        row('activity', sh(activity / 1e6, 4), 'MBq'),
        row('specific activity', sci(ratio(activity, m, 0), 4), 'Bq/g'),
        row('atoms decayed', sci(N0 - remain, 4), ''),
        row('energy per decay', sh(energy, 3), 'MeV'),
        row('total energy released', sci((N0 - remain) * energy * 1.602176634e-13, 4), 'J'),
        '',
        'After one half-life exactly half the nuclei remain, but the activity keeps falling on the same clock.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 24  simple machines                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-simple-machines',
    group: G,
    cat: 'physics',
    name: 'Simple Machine Advantage',
    desc: 'Ideal and real mechanical advantage, effort and efficiency of a lift.',
    fields: [
      { k: 'load', l: 'Load (N)', t: 'number', v: 900 },
      { k: 'lEff', l: 'Effort arm (m)', t: 'number', v: 1.6 },
      { k: 'lLoad', l: 'Load arm (m)', t: 'number', v: 0.3 },
      { k: 'eff', l: 'Efficiency (%)', t: 'number', v: 78 },
      { k: 'dist', l: 'Load lift height (m)', t: 'number', v: 0.8 },
    ],
    run: (v) => {
      const load = mag(v.load, 900);
      const le = mag(v.lEff, 1.6);
      const ll = mag(v.lLoad, 0.3);
      const eff = clamp(mag(v.eff, 78), 1, 100) / 100;
      const h = mag(v.dist, 0.8);
      const ideal = ratio(le, ll, 0);
      const effortIdeal = ratio(load, ideal, 0);
      const effortReal = ratio(effortIdeal, eff, 0);
      const workOut = load * h;
      const workIn = ratio(workOut, eff, 0);
      const effortDist = ideal * h;
      return block([
        'SIMPLE MACHINE ADVANTAGE',
        bar('SIMPLE MACHINE ADVANTAGE'),
        `load ${sh(load, 0)} N, effort arm ${sh(le, 2)} m, load arm ${sh(ll, 2)} m, efficiency ${sh(eff * 100, 0)} %`,
        '',
        'Step 1  ideal MA = effort arm / load arm',
        `        MA_ideal = ${sh(le, 2)}/${sh(ll, 2)} = ${sh(ideal, 3)}`,
        'Step 2  ideal effort = load / MA',
        `        F_ideal = ${sh(load, 0)}/${sh(ideal, 3)} = ${sh(effortIdeal, 1)} N`,
        'Step 3  real effort = ideal / efficiency',
        `        F_real = ${sh(effortIdeal, 1)}/${sh(eff, 3)} = ${sh(effortReal, 1)} N`,
        'Step 4  work in = work out / efficiency',
        `        W_out = ${sh(workOut, 1)} J, W_in = ${sh(workIn, 1)} J`,
        '',
        row('ideal mechanical advantage', sh(ideal, 3), ''),
        row('actual mechanical advantage', sh(ratio(load, effortReal, 0), 3), ''),
        row('ideal effort', sh(effortIdeal, 1), 'N'),
        row('actual effort', sh(effortReal, 1), 'N'),
        row('effort travel', sh(effortDist, 3), 'm'),
        row('work output', sh(workOut, 1), 'J'),
        row('work input', sh(workIn, 1), 'J'),
        row('energy lost to friction', sh(workIn - workOut, 1), 'J'),
        '',
        'No machine creates work: the effort travels farther exactly in proportion to the force it saves.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 25  forces on an incline                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-forces',
    group: G,
    cat: 'physics',
    name: 'Incline Force Balance',
    desc: 'Components, normal force, friction and net acceleration on a slope.',
    fields: [
      { k: 'm', l: 'Mass (kg)', t: 'number', v: 24 },
      { k: 'ang', l: 'Slope angle (deg)', t: 'number', v: 18 },
      { k: 'mu', l: 'Kinetic friction', t: 'number', v: 0.25 },
      { k: 'push', l: 'Applied push up slope (N)', t: 'number', v: 40 },
    ],
    run: (v) => {
      const m = mag(v.m, 24);
      const ang = clamp(v0(v.ang, 18), 0, 89);
      const mu = clamp(mag(v.mu, 0.25), 0, 2);
      const push = v0(v.push, 40);
      const g = 9.81;
      const W = m * g;
      const par = W * Math.sin(rad(ang));
      const perp = W * Math.cos(rad(ang));
      const fric = mu * perp;
      const net = push - par - fric;
      const a = ratio(net, m, 0);
      return block([
        'INCLINE FORCE BALANCE',
        bar('INCLINE FORCE BALANCE'),
        `m = ${sh(m, 2)} kg, angle ${sh(ang, 1)} deg, mu_k = ${sh(mu, 3)}, push ${sh(push, 1)} N up-slope`,
        '',
        'Step 1  weight W = m*g',
        `        W = ${sh(m, 2)} * 9.81 = ${sh(W, 2)} N`,
        'Step 2  components: along slope W*sin, normal W*cos',
        `        W_parallel = ${sh(par, 2)} N, N = ${sh(perp, 2)} N`,
        'Step 3  friction f = mu*N',
        `        f = ${sh(mu, 3)} * ${sh(perp, 2)} = ${sh(fric, 2)} N`,
        'Step 4  net force and acceleration',
        `        F_net = ${sh(push, 1)} - ${sh(par, 2)} - ${sh(fric, 2)} = ${sh(net, 2)} N`,
        `        a = F_net/m = ${sh(a, 3)} m/s^2`,
        '',
        row('weight', sh(W, 2), 'N'),
        row('slope component', sh(par, 2), 'N'),
        row('normal force', sh(perp, 2), 'N'),
        row('friction', sh(fric, 2), 'N'),
        row('net force', sh(net, 2), 'N'),
        row('acceleration', sh(a, 3), 'm/s^2'),
        row('angle where sliding starts', sh(atanDeg(mu), 2), 'deg'),
        row('direction', net > 0.01 ? 'up the slope' : net < -0.01 ? 'down the slope' : 'balanced', ''),
        '',
        Math.abs(net) < 0.05 ? 'Forces cancel: the block moves at constant velocity or stays put.' : 'Friction always opposes the motion, never the applied push.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 26  simply supported beam                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-beam',
    group: G,
    cat: 'physics',
    name: 'Simply Supported Beam',
    desc: 'Reactions, maximum moment, deflection and bending stress of a loaded beam.',
    fields: [
      { k: 'span', l: 'Span (m)', t: 'number', v: 3.6 },
      { k: 'load', l: 'Point load (kN)', t: 'number', v: 18 },
      { k: 'pos', l: 'Load position from left (m)', t: 'number', v: 1.4 },
      { k: 'width', l: 'Section width (mm)', t: 'number', v: 120 },
      { k: 'height', l: 'Section height (mm)', t: 'number', v: 240 },
      { k: 'E', l: 'Elastic modulus (GPa)', t: 'number', v: 11 },
    ],
    run: (v) => {
      const L = mag(v.span, 3.6);
      const P = mag(v.load, 18) * 1000;
      const a = clamp(mag(v.pos, 1.4), 0, L);
      const b = L - a;
      const bw = mag(v.width, 120) / 1000;
      const hh = mag(v.height, 240) / 1000;
      const E = mag(v.E, 11) * 1e9;
      const RA = ratio(P * b, L, 0);
      const RB = ratio(P * a, L, 0);
      const Mmax = ratio(RA * a, 1, 0);
      const I = ratio(bw * Math.pow(hh, 3), 12, 0);
      const yMax = ratio(hh, 2, 0);
      const sigma = ratio(Mmax * yMax, I, 0);
      const defl = ratio(P * a * a * b * b, 3 * E * I * L, 0);
      return block([
        'SIMPLY SUPPORTED BEAM',
        bar('SIMPLY SUPPORTED BEAM'),
        `span ${sh(L, 2)} m, point load ${sh(P / 1000, 2)} kN at ${sh(a, 2)} m from the left support`,
        `section ${sh(bw * 1000, 0)} x ${sh(hh * 1000, 0)} mm, E = ${sh(E / 1e9, 1)} GPa`,
        '',
        'Step 1  statics: R_A = P*b/L, R_B = P*a/L',
        `        R_A = ${sh(RA / 1000, 3)} kN, R_B = ${sh(RB / 1000, 3)} kN`,
        'Step 2  peak moment under the load M = R_A*a',
        `        M_max = ${sh(Mmax / 1000, 3)} kN*m`,
        'Step 3  second moment I = b*h^3/12',
        `        I = ${sci(I, 4)} m^4`,
        'Step 4  bending stress sigma = M*y/I',
        `        sigma = ${sh(sigma / 1e6, 3)} MPa`,
        'Step 5  central-region deflection delta = P*a^2*b^2/(3*E*I*L)',
        `        delta = ${sh(defl * 1000, 3)} mm`,
        '',
        row('left reaction', sh(RA / 1000, 3), 'kN'),
        row('right reaction', sh(RB / 1000, 3), 'kN'),
        row('peak moment', sh(Mmax / 1000, 3), 'kN*m'),
        row('section modulus', sci(ratio(I, yMax, 0), 4), 'm^3'),
        row('bending stress', sh(sigma / 1e6, 3), 'MPa'),
        row('deflection', sh(defl * 1000, 3), 'mm'),
        row('span/deflection', sh(ratio(L, defl, 0), 0), ''),
        '',
        defl / L > 1 / 250 ? 'Deflection exceeds the usual span/250 serviceability limit.' : 'Deflection is within a typical span/250 serviceability limit.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 27  capacitor                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-capacitor',
    group: G,
    cat: 'physics',
    name: 'Capacitor Charge Bench',
    desc: 'Parallel-plate capacitance, stored energy and RC charging time.',
    fields: [
      { k: 'area', l: 'Plate area (cm^2)', t: 'number', v: 120 },
      { k: 'gap', l: 'Plate gap (mm)', t: 'number', v: 0.5 },
      { k: 'er', l: 'Dielectric constant', t: 'number', v: 4.5 },
      { k: 'V', l: 'Charging voltage (V)', t: 'number', v: 24 },
      { k: 'R', l: 'Series resistance (kohm)', t: 'number', v: 47 },
    ],
    run: (v) => {
      const A = mag(v.area, 120) * 1e-4;
      const d = mag(v.gap, 0.5) / 1000;
      const er = mag(v.er, 4.5);
      const V = mag(v.V, 24);
      const R = mag(v.R, 47) * 1000;
      const e0 = 8.8541878128e-12;
      const C = ratio(e0 * er * A, d, 0);
      const Q = C * V;
      const E = 0.5 * C * V * V;
      const tau = R * C;
      const Efield = ratio(V, d, 0);
      const Ebreak = Efield / 1e6;
      const uVol = 0.5 * e0 * er * Efield * Efield;
      return block([
        'CAPACITOR CHARGE BENCH',
        bar('CAPACITOR CHARGE BENCH'),
        `A = ${sh(A * 1e4, 1)} cm^2, d = ${sh(d * 1000, 3)} mm, eps_r = ${sh(er, 2)}, V = ${sh(V, 2)} V`,
        '',
        'Step 1  C = eps0*eps_r*A/d',
        `        C = 8.854e-12*${sh(er, 2)}*${sci(A, 3)}/${sci(d, 3)} = ${sci(C, 4)} F`,
        'Step 2  Q = C*V',
        `        Q = ${sci(C, 4)} * ${sh(V, 2)} = ${sci(Q, 4)} C`,
        'Step 3  E = 1/2*C*V^2',
        `        E = ${sci(E, 4)} J`,
        'Step 4  time constant tau = R*C',
        `        tau = ${sci(R, 3)} * ${sci(C, 4)} = ${sh(tau, 4)} s`,
        '',
        row('capacitance', sci(C, 4), 'F'),
        row('capacitance', sh(C * 1e9, 3), 'nF'),
        row('stored charge', sci(Q, 4), 'C'),
        row('stored energy', sci(E, 4), 'J'),
        row('time constant', sh(tau, 4), 's'),
        row('time to 99 % charge', sh(5 * tau, 3), 's'),
        row('plate field', sh(Efield / 1000, 1), 'kV/m'),
        row('field strength', sh(Ebreak, 2), 'MV/m'),
        row('energy density', sh(uVol, 2), 'J/m^3'),
        '',
        Ebreak > 100 ? 'Field exceeds typical polymer dielectric strength (about 100 MV/m): expect breakdown.' : 'Field is well inside the dielectric strength of common films and ceramics.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 28  logic circuit                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-logic-circuit',
    group: G,
    cat: 'physics',
    name: 'Logic Gate Truth Table',
    desc: 'Evaluate a two-input gate and print its full truth table and timing.',
    fields: [
      { k: 'gate', l: 'Gate', t: 'select', v: 'NAND', opts: ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'] },
      { k: 'a', l: 'Input A', t: 'select', v: '1', opts: ['0', '1'] },
      { k: 'b', l: 'Input B', t: 'select', v: '1', opts: ['0', '1'] },
      { k: 'delay', l: 'Propagation delay (ns)', t: 'number', v: 9 },
      { k: 'load', l: 'Load capacitance (pF)', t: 'number', v: 15 },
    ],
    run: (v) => {
      const gate = String(v.gate || 'NAND').toUpperCase();
      const a = String(v.a) === '1' ? 1 : 0;
      const b = String(v.b) === '1' ? 1 : 0;
      const delay = mag(v.delay, 9);
      const cLoad = mag(v.load, 15);
      const evalGate = (g, x, y) => {
        if (g === 'AND') return x & y;
        if (g === 'OR') return x | y;
        if (g === 'XOR') return x ^ y;
        if (g === 'NAND') return 1 - (x & y);
        if (g === 'NOR') return 1 - (x | y);
        return 1 - (x ^ y);
      };
      const rowsT = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([x, y]) => `  A=${x}  B=${y}  ->  ${gate} = ${evalGate(gate, x, y)}`);
      const out = evalGate(gate, a, b);
      const maxClock = ratio(1, 2 * (delay * 1e-9 + cLoad * 1e-12 * 50), 1e6);
      return block([
        'LOGIC GATE TRUTH TABLE',
        bar('LOGIC GATE TRUTH TABLE'),
        `Gate: ${gate}, inputs A = ${sh(a, 0)}, B = ${sh(b, 0)}`,
        '',
        'Step 1  evaluate the Boolean expression',
        gate === 'AND' ? '        Y = A * B' : gate === 'OR' ? '        Y = A + B' : gate === 'XOR' ? '        Y = A xor B' : gate === 'NAND' ? '        Y = not(A * B)' : gate === 'NOR' ? '        Y = not(A + B)' : '        Y = not(A xor B)',
        `        Y = ${sh(out, 0)}  (logic ${out ? 'HIGH' : 'LOW'})`,
        '',
        'Truth table',
        ...rowsT,
        '',
        row('output now', out ? 'HIGH (1)' : 'LOW (0)', ''),
        row('output voltage at 3.3 V', sh(out ? 3.3 : 0, 2), 'V'),
        row('propagation delay', sh(delay, 2), 'ns'),
        row('static power per gate', sh(out ? 0.0009 : 0.0004, 4), 'mW'),
        row('fan-out current', sh(ratio(3.3, 10000, 0) * 1000, 3), 'mA'),
        row('max toggle rate', sh(maxClock / 1e6, 1), 'MHz'),
        '',
        'A NAND is the universal gate: AND, OR and NOT all fall out of it with the right wiring.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 29  room acoustics                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-acoustics',
    group: G,
    cat: 'physics',
    name: 'Room Acoustics Check',
    desc: 'Sound level, reverberation time and axial room modes for a hall.',
    fields: [
      { k: 'len', l: 'Room length (m)', t: 'number', v: 7.5 },
      { k: 'wid', l: 'Room width (m)', t: 'number', v: 5.2 },
      { k: 'hei', l: 'Room height (m)', t: 'number', v: 2.8 },
      { k: 'abs', l: 'Average absorption', t: 'number', v: 0.18 },
      { k: 'spl', l: 'Source level at 1 m (dB)', t: 'number', v: 92 },
      { k: 'dist', l: 'Listener distance (m)', t: 'number', v: 4 },
    ],
    run: (v) => {
      const L = mag(v.len, 7.5), W = mag(v.wid, 5.2), H = mag(v.hei, 2.8);
      const alpha = clamp(mag(v.abs, 0.18), 0.01, 1);
      const spl = mag(v.spl, 92);
      const d = mag(v.dist, 4);
      const vol = L * W * H;
      const surf = 2 * (L * W + L * H + W * H);
      const sabine = ratio(0.161 * vol, surf * alpha, 0);
      const critical = ratio(2000, Math.sqrt(vol), 0);
      const schroeder = 2000 * Math.sqrt(ratio(sabine, vol, 0));
      const level = spl - 20 * l10(Math.max(1, d));
      const f1 = ratio(343, 2 * L, 0);
      const f2 = ratio(343, 2 * W, 0);
      const f3 = ratio(343, 2 * H, 0);
      return block([
        'ROOM ACOUSTICS CHECK',
        bar('ROOM ACOUSTICS CHECK'),
        `room ${sh(L, 2)} x ${sh(W, 2)} x ${sh(H, 2)} m, volume ${sh(vol, 1)} m^3`,
        `average absorption ${sh(alpha, 3)}, source ${sh(spl, 0)} dB at 1 m`,
        '',
        'Step 1  surface area S = 2(LW + LH + WH)',
        `        S = ${sh(surf, 2)} m^2`,
        'Step 2  Sabine RT60 = 0.161*V/(S*alpha)',
        `        RT60 = 0.161*${sh(vol, 1)}/(${sh(surf, 1)}*${sh(alpha, 3)}) = ${sh(sabine, 3)} s`,
        'Step 3  inverse-square level L = L1 - 20*log10(d)',
        `        L = ${sh(spl, 0)} - 20*log10(${sh(d, 2)}) = ${sh(level, 2)} dB`,
        'Step 4  axial modes f = n*c/(2*L)',
        `        length ${sh(f1, 2)} Hz, width ${sh(f2, 2)} Hz, height ${sh(f3, 2)} Hz`,
        '',
        row('room volume', sh(vol, 1), 'm^3'),
        row('reverberation time', sh(sabine, 3), 's'),
        row('level at listener', sh(level, 2), 'dB'),
        row('Schroeder frequency', sh(schroeder, 1), 'Hz'),
        row('first length mode', sh(f1, 2), 'Hz'),
        row('mode spacing low end', sh(f2 - f1, 2), 'Hz'),
        row('total absorption', sh(surf * alpha, 2), 'm^2 sabin'),
        '',
        sabine > 1.2 ? 'Long decay: speech will smear. Add absorption on the rear wall and ceiling.' : sabine < 0.35 ? 'Very dry room: music may sound lifeless.' : 'Reverberation sits in a comfortable speech-and-music band.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 30  colour and light                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-color-light',
    group: G,
    cat: 'physics',
    name: 'Colour Light Mixer',
    desc: 'RGB to hex, luminance, approximate hue wavelength and contrast ratio.',
    fields: [
      { k: 'r', l: 'Red (0-255)', t: 'number', v: 210 },
      { k: 'g', l: 'Green (0-255)', t: 'number', v: 90 },
      { k: 'b', l: 'Blue (0-255)', t: 'number', v: 45 },
      { k: 'bg', l: 'Background luminance (0-1)', t: 'number', v: 0.12 },
      { k: 'lux', l: 'Illuminance (lux)', t: 'number', v: 500 },
    ],
    run: (v) => {
      const R = Math.round(clamp(mag(v.r, 210), 0, 255));
      const Gc = Math.round(clamp(mag(v.g, 90), 0, 255));
      const B = Math.round(clamp(mag(v.b, 45), 0, 255));
      const bg = clamp(mag(v.bg, 0.12), 0, 1);
      const lux = mag(v.lux, 500);
      const hex = '#' + [R, Gc, B].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
      const lin = (c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      const Y = 0.2126 * lin(R) + 0.7152 * lin(Gc) + 0.0722 * lin(B);
      const max = Math.max(R, Gc, B), min = Math.min(R, Gc, B);
      const delta = max - min;
      let hue = 0;
      if (delta > 0) {
        if (max === R) hue = 60 * (((Gc - B) / delta) % 6);
        else if (max === Gc) hue = 60 * ((B - R) / delta + 2);
        else hue = 60 * ((R - Gc) / delta + 4);
      }
      if (hue < 0) hue += 360;
      const sat = max === 0 ? 0 : delta / max;
      const wave = hue < 60 ? 620 - hue * 0.5 : hue < 120 ? 590 - (hue - 60) * 0.4 : hue < 180 ? 510 + (hue - 120) * 0.9 : hue < 240 ? 480 - (hue - 180) * 0.6 : hue < 300 ? 450 - (hue - 240) * 0.6 : 600 - (hue - 300) * 0.6;
      const L1 = Math.max(Y, bg), L2 = Math.min(Y, bg);
      const contrast = ratio(L1 + 0.05, L2 + 0.05, 1);
      const lumens = lux * 0.003;
      return block([
        'COLOUR LIGHT MIXER',
        bar('COLOUR LIGHT MIXER'),
        `RGB(${sh(R, 0)}, ${sh(Gc, 0)}, ${sh(B, 0)}) -> ${hex}`,
        `background luminance ${sh(bg, 3)}, illuminance ${sh(lux, 0)} lux`,
        '',
        'Step 1  sRGB linearisation per channel',
        `        R' = ${sh(lin(R), 4)}, G' = ${sh(lin(Gc), 4)}, B' = ${sh(lin(B), 4)}`,
        'Step 2  relative luminance Y = 0.2126R + 0.7152G + 0.0722B',
        `        Y = ${sh(Y, 4)}`,
        'Step 3  contrast ratio = (L1 + 0.05)/(L2 + 0.05)',
        `        CR = ${sh(contrast, 3)}:1`,
        '',
        row('hex value', hex, ''),
        row('hue angle', sh(hue, 1), 'deg'),
        row('saturation', sh(sat * 100, 1), '%'),
        row('relative luminance', sh(Y, 4), ''),
        row('contrast with background', sh(contrast, 2) + ':1', ''),
        row('WCAG normal text', contrast >= 4.5 ? 'pass' : 'fail', ''),
        row('WCAG large text', contrast >= 3 ? 'pass' : 'fail', ''),
        row('approximate wavelength', sh(wave, 0), 'nm'),
        row('colour temperature feel', Y > 0.6 ? 'light, warm to neutral' : Y > 0.25 ? 'mid tone' : 'deep, low key', ''),
        '',
        'Additive mixing lightens toward white; subtractive pigments darken toward black.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 31  human eye optics                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-eye',
    group: G,
    cat: 'physics',
    name: 'Eye Resolution Optics',
    desc: 'Focal power, diffraction limit, pixel density and reading distance for an eye.',
    fields: [
      { k: 'pupil', l: 'Pupil diameter (mm)', t: 'number', v: 3.5 },
      { k: 'f', l: 'Effective focal length (mm)', t: 'number', v: 17 },
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 555 },
      { k: 'print', l: 'Print dot size (mm)', t: 'number', v: 0.25 },
      { k: 'screen', l: 'Screen width (cm)', t: 'number', v: 30 },
    ],
    run: (v) => {
      const D = mag(v.pupil, 3.5) / 1000;
      const f = mag(v.f, 17) / 1000;
      const lam = mag(v.lam, 555) * 1e-9;
      const dot = mag(v.print, 0.25) / 1000;
      const sw = mag(v.screen, 30) / 100;
      const power = ratio(1, f, 0);
      const fnum = ratio(f, D, 0);
      const airy = 1.22 * lam * fnum;
      const limit = deg(ratio(1.22 * lam, D, 0));
      const near = 0.25;
      const angular = ratio(dot, near, 0);
      const ppi = ratio(1, dot * 39.3701, 0);
      void sw;
      return block([
        'EYE RESOLUTION OPTICS',
        bar('EYE RESOLUTION OPTICS'),
        `pupil ${sh(D * 1000, 2)} mm, focal length ${sh(f * 1000, 1)} mm, lambda ${sh(lam * 1e9, 0)} nm`,
        '',
        'Step 1  optical power P = 1/f',
        `        P = 1/${sh(f, 4)} = ${sh(power, 2)} dioptre`,
        'Step 2  f-number N = f/D',
        `        N = ${sh(fnum, 3)}`,
        'Step 3  Airy radius r = 1.22*lambda*N',
        `        r = ${sci(airy, 4)} m on the retina`,
        'Step 4  angular resolution theta = 1.22*lambda/D',
        `        theta = ${sh(limit, 4)} deg = ${sh(limit * 60, 2)} arcmin`,
        '',
        row('optical power', sh(power, 2), 'D'),
        row('f-number', sh(fnum, 3), ''),
        row('Airy radius', sh(airy * 1e6, 3), 'um'),
        row('diffraction limit', sh(limit * 60, 2), 'arcmin'),
        row('20/20 limit', '1.0', 'arcmin'),
        row('print dot at 25 cm', sh(angular * 3437.75, 2), 'arcmin'),
        row('dots vs resolution', sh(ratio(angular, rad(limit), 0), 2), 'x'),
        row('screen pixels per cm', sh(ratio(1, dot * 100, 0), 1), 'px/cm'),
        row('dot pitch for that density', sh(ppi, 0), 'dpi'),
        '',
        angular < rad(limit) * 1.2 ? 'Print dots sit near the eye limit: detail is barely separable at 25 cm.' : 'Dots are comfortably above the eye limit: sharp at normal reading distance.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 32  rocket equation                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-rocket',
    group: G,
    cat: 'physics',
    name: 'Rocket Stage Planner',
    desc: 'Tsiolkovsky delta-v, burn time, thrust and payload fraction for a stage.',
    fields: [
      { k: 'dry', l: 'Dry mass (kg)', t: 'number', v: 1200 },
      { k: 'prop', l: 'Propellant mass (kg)', t: 'number', v: 8800 },
      { k: 'isp', l: 'Specific impulse (s)', t: 'number', v: 311 },
      { k: 'thrust', l: 'Thrust (kN)', t: 'number', v: 190 },
      { k: 'payload', l: 'Payload (kg)', t: 'number', v: 450 },
    ],
    run: (v) => {
      const dry = mag(v.dry, 1200);
      const prop = mag(v.prop, 8800);
      const isp = mag(v.isp, 311);
      const thrust = mag(v.thrust, 190) * 1000;
      const pay = mag(v.payload, 450);
      const g0 = 9.80665;
      const ve = isp * g0;
      const m0 = dry + prop + pay;
      const m1 = dry + pay;
      const dv = ve * lg(ratio(m0, m1, 1));
      const mdot = ratio(thrust, ve, 0);
      const burn = ratio(prop, mdot, 0);
      const twr = ratio(thrust, m0 * g0, 0);
      const massFrac = ratio(prop, m0, 0);
      return block([
        'ROCKET STAGE PLANNER',
        bar('ROCKET STAGE PLANNER'),
        `dry ${sh(dry, 0)} kg, propellant ${sh(prop, 0)} kg, payload ${sh(pay, 0)} kg`,
        `Isp ${sh(isp, 1)} s, thrust ${sh(thrust / 1000, 1)} kN`,
        '',
        'Step 1  exhaust velocity v_e = Isp*g0',
        `        v_e = ${sh(isp, 1)}*9.8067 = ${sh(ve, 1)} m/s`,
        'Step 2  mass ratio m0/m1 = (dry+prop+payload)/(dry+payload)',
        `        m0 = ${sh(m0, 0)} kg, m1 = ${sh(m1, 0)} kg, ratio = ${sh(ratio(m0, m1, 1), 4)}`,
        'Step 3  Tsiolkovsky delta-v = v_e*ln(m0/m1)',
        `        delta-v = ${sh(ve, 1)}*ln(${sh(ratio(m0, m1, 1), 4)}) = ${sh(dv, 1)} m/s`,
        'Step 4  propellant flow and burn time',
        `        mdot = ${sh(mdot, 3)} kg/s, burn = ${sh(burn, 1)} s`,
        '',
        row('exhaust velocity', sh(ve, 1), 'm/s'),
        row('ideal delta-v', sh(dv, 1), 'm/s'),
        row('delta-v', sh(dv / 1000, 4), 'km/s'),
        row('propellant fraction', sh(massFrac * 100, 2), '%'),
        row('mass ratio', sh(ratio(m0, m1, 1), 4), ''),
        row('propellant flow', sh(mdot, 3), 'kg/s'),
        row('burn time', sh(burn, 1), 's'),
        row('lift-off thrust/weight', sh(twr, 3), ''),
        row('payload fraction', sh(100 * ratio(pay, m0, 0), 3), '%'),
        '',
        twr < 1.2 ? 'Thrust-to-weight below 1.2: the stage would barely leave the pad.' : 'Thrust-to-weight gives a healthy lift-off.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 33  Lagrange points                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-lagrange-points',
    group: G,
    cat: 'physics',
    name: 'Lagrange Point Locator',
    desc: 'Hill radius, L1/L2 offsets and orbital period for a two-body system.',
    fields: [
      { k: 'm1', l: 'Primary mass (Earth = 1)', t: 'number', v: 1 },
      { k: 'm2', l: 'Secondary mass (Moon = 0.0123)', t: 'number', v: 0.0123 },
      { k: 'sep', l: 'Separation (km)', t: 'number', v: 384400 },
      { k: 'per', l: 'System period (days)', t: 'number', v: 27.3 },
    ],
    run: (v) => {
      const m1 = mag(v.m1, 1);
      const m2 = mag(v.m2, 0.0123);
      const sep = mag(v.sep, 384400);
      const per = mag(v.per, 27.3);
      const mu = ratio(m2, m1 + m2, 0);
      const hill = sep * Math.cbrt(ratio(mu, 3, 0));
      const rH = sep * Math.pow(ratio(mu, 3, 0), 1 / 3);
      const l1 = sep * Math.pow(ratio(mu, 3, 0), 1 / 3) * 0.96;
      const l2 = sep * Math.pow(ratio(mu, 3, 0), 1 / 3) * 1.04;
      const l3 = sep * (1 + 5 * mu / 8);
      const l4 = sep;
      return block([
        'LAGRANGE POINT LOCATOR',
        bar('LAGRANGE POINT LOCATOR'),
        `primary ${sh(m1, 4)} Earth masses, secondary ${sh(m2, 5)}, separation ${sh(sep, 0)} km`,
        '',
        'Step 1  mass ratio mu = m2/(m1 + m2)',
        `        mu = ${sh(mu, 5)}`,
        'Step 2  Hill radius r_H = a*(mu/3)^(1/3)',
        `        r_H = ${sh(sep, 0)} * ${sh(Math.cbrt(ratio(mu, 3, 0)), 5)} = ${sh(hill, 0)} km`,
        'Step 3  L1 sits just inside, L2 just outside the Hill radius',
        `        L1 ~ ${sh(l1, 0)} km from the secondary, L2 ~ ${sh(l2, 0)} km`,
        'Step 4  L4 and L5 form equilateral triangles with the two bodies',
        `        L4/L5 at ${sh(l4, 0)} km, 60 deg ahead and behind`,
        '',
        row('mass ratio mu', sh(mu, 5), ''),
        row('Hill radius', sh(hill, 0), 'km'),
        row('L1 distance', sh(l1, 0), 'km'),
        row('L2 distance', sh(l2, 0), 'km'),
        row('L3 distance', sh(l3, 0), 'km'),
        row('L4/L5 distance', sh(l4, 0), 'km'),
        row('system period', sh(per, 2), 'd'),
        row('synodic drift per orbit', sh(360 * mu, 3), 'deg'),
        '',
        'L4 and L5 are stable for a mass ratio above about 24.96; L1 to L3 are saddle points needing station keeping.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 34  chaos / logistic map                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-chaos',
    group: G,
    cat: 'physics',
    name: 'Logistic Map Chaos Probe',
    desc: 'Iterate the logistic map, measure divergence and estimate the Lyapunov exponent.',
    fields: [
      { k: 'r', l: 'Growth parameter r', t: 'number', v: 3.9 },
      { k: 'x0', l: 'Initial x0 (0-1)', t: 'number', v: 0.41 },
      { k: 'n', l: 'Iterations', t: 'number', v: 14 },
      { k: 'eps', l: 'Perturbation', t: 'number', v: 1e-6 },
    ],
    run: (v) => {
      const r = clamp(mag(v.r, 3.9), 0, 4);
      const x0 = clamp(mag(v.x0, 0.41), 0.001, 0.999);
      const n = Math.round(clamp(mag(v.n, 14), 2, 40));
      const eps = clamp(mag(v.eps, 1e-6), 1e-12, 0.1);
      const seq = [];
      let x = x0;
      for (let i = 0; i < n; i += 1) {
        x = r * x * (1 - x);
        seq.push(x);
      }
      let y = x0 + eps;
      let sumLn = 0;
      for (let i = 0; i < n; i += 1) {
        y = r * y * (1 - y);
        const d = Math.abs(r * (1 - 2 * seq[i]));
        sumLn += lg(Math.max(1e-12, d));
      }
      const lyap = n > 0 ? sumLn / n : 0;
      const diverge = Math.abs(y - seq[n - 1]);
      const fixed = Math.abs(seq[n - 1] - seq[n - 2]);
      const shown = seq.slice(0, 10).map((val, i) => `  n=${String(i + 1).padStart(2, '0')}  x = ${sh(val, 6)}`);
      return block([
        'LOGISTIC MAP CHAOS PROBE',
        bar('LOGISTIC MAP CHAOS PROBE'),
        `r = ${sh(r, 3)}, x0 = ${sh(x0, 4)}, ${sh(n, 0)} iterations, perturbation ${sci(eps, 2)}`,
        '',
        'Model: x_(n+1) = r * x_n * (1 - x_n)',
        'Iterates:',
        ...shown,
        '',
        row('final value', sh(seq[n - 1], 6), ''),
        row('mean of iterates', sh(seq.reduce((s, q) => s + q, 0) / n, 4), ''),
        row('step-to-step change', sh(fixed, 6), ''),
        row('separation after n steps', sh(diverge, 6), ''),
        row('Lyapunov exponent', sh(lyap, 4), 'per step'),
        row('divergence doubling time', lyap > 0 ? sh(Math.LN2 / lyap, 2) + ' steps' : 'none', ''),
        row('regime', lyap > 0.01 ? 'chaotic' : fixed < 1e-4 ? 'fixed point' : 'periodic or weakly chaotic', ''),
        '',
        lyap > 0 ? 'Two nearly identical starts separate exponentially: long-range prediction is impossible.' : 'Nearby starts converge; the orbit is predictable.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 35  Chladni plate modes                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-chladni',
    group: G,
    cat: 'physics',
    name: 'Chladni Plate Modal Map',
    desc: 'Resonant frequencies and nodal-line counts for a vibrating square plate.',
    fields: [
      { k: 'side', l: 'Plate side (m)', t: 'number', v: 0.24 },
      { k: 'wave', l: 'Flexural wave speed (m/s)', t: 'number', v: 320 },
      { k: 'm', l: 'Mode m', t: 'number', v: 4 },
      { k: 'n', l: 'Mode n', t: 'number', v: 3 },
      { k: 'thick', l: 'Thickness (mm)', t: 'number', v: 2 },
    ],
    run: (v) => {
      const L = mag(v.side, 0.24);
      const c = mag(v.wave, 320);
      const m = Math.max(1, Math.round(mag(v.m, 4)));
      const n = Math.max(1, Math.round(mag(v.n, 3)));
      const t = mag(v.thick, 2) / 1000;
      const f = ratio(c, 2 * L, 0) * Math.sqrt(m * m + n * n);
      const next = ratio(c, 2 * L, 0) * Math.sqrt((m + 1) * (m + 1) + n * n);
      const nodes = m + n - 2;
      const bend = ratio(c * t, 2 * L * L, 0);
      return block([
        'CHLADNI PLATE MODAL MAP',
        bar('CHLADNI PLATE MODAL MAP'),
        `square plate ${sh(L * 100, 1)} cm, flexural wave speed ${sh(c, 0)} m/s, mode (${sh(m, 0)}, ${sh(n, 0)})`,
        '',
        'Step 1  membrane model f = (c/2L)*sqrt(m^2 + n^2)',
        `        c/2L = ${sh(ratio(c, 2 * L, 0), 2)} Hz`,
        `        sqrt(${sh(m, 0)}^2 + ${sh(n, 0)}^2) = ${sh(Math.sqrt(m * m + n * n), 4)}`,
        'Step 2  multiply for the resonant frequency',
        `        f = ${sh(f, 2)} Hz`,
        'Step 3  next mode along m for comparison',
        `        f(${sh(m + 1, 0)},${sh(n, 0)}) = ${sh(next, 2)} Hz`,
        '',
        row('resonant frequency', sh(f, 2), 'Hz'),
        row('neighbour mode', sh(next, 2), 'Hz'),
        row('mode spacing', sh(next - f, 2), 'Hz'),
        row('nodal lines', sh(nodes, 0), ''),
        row('wavelength on plate', sh(ratio(2 * L, Math.sqrt(m * m + n * n), 0) * 100, 2), 'cm'),
        row('bending stiffness scale', sci(bend, 3), '1/s'),
        row('sand pattern family', (m + n) % 2 === 0 ? 'symmetric cross-hatch' : 'asymmetric star', ''),
        '',
        'Sand collects on the nodal lines where the plate barely moves, revealing the mode shape.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 36  constants and derived units                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-constants',
    group: G,
    cat: 'physics',
    name: 'Physical Constants Bench',
    desc: 'Exact constants plus derived wavelength, frequency and thermal energy.',
    fields: [
      { k: 'eV', l: 'Energy (eV)', t: 'number', v: 2.0 },
      { k: 'T', l: 'Temperature (K)', t: 'number', v: 300 },
      { k: 'mass', l: 'Mass (kg)', t: 'number', v: 1e-26 },
    ],
    run: (v) => {
      const eV = mag(v.eV, 2);
      const T = Math.max(1, mag(v.T, 300));
      const m = mag(v.mass, 1e-26);
      const c = 2.99792458e8, h = 6.62607015e-34, qe = 1.602176634e-19;
      const kB = 1.380649e-23, Gc = 6.6743e-11, me = 9.1093837015e-31;
      const E = eV * qe;
      const f = ratio(E, h, 0);
      const lam = ratio(c, f, 0);
      const kT = kB * T;
      const alpha = 7.2973525693e-3;
      const ry = 13.605693;
      const bohr = 5.29177210903e-11;
      const planckM = Math.sqrt(h * c / (2 * Math.PI * Gc));
      const lamDB = ratio(h, m * c, 0);
      return block([
        'PHYSICAL CONSTANTS BENCH',
        bar('PHYSICAL CONSTANTS BENCH'),
        `energy ${sh(eV, 3)} eV, temperature ${sh(T, 1)} K, mass ${sci(m, 3)} kg`,
        '',
        'Constants used',
        `  c  = ${sci(c, 6)} m/s        h = ${sci(h, 5)} J*s`,
        `  e  = ${sci(qe, 6)} C          k_B = ${sci(kB, 5)} J/K`,
        `  G  = ${sci(Gc, 4)} m^3/(kg*s^2)  alpha = ${sci(alpha, 5)}`,
        '',
        'Step 1  E = h*f -> f = E/h, lambda = c/f',
        `        f = ${sci(f, 4)} Hz, lambda = ${sci(lam, 4)} m`,
        'Step 2  thermal energy k_B*T',
        `        k_B*T = ${sci(kT, 4)} J = ${sh(kT / qe, 4)} eV`,
        'Step 3  Compton-style wavelength h/(m*c)',
        `        lambda = ${sci(lamDB, 4)} m`,
        '',
        row('photon frequency', sci(f, 4), 'Hz'),
        row('photon wavelength', sci(lam, 4), 'm'),
        row('Rydberg energy', sh(ry, 4), 'eV'),
        row('Bohr radius', sci(bohr, 4), 'm'),
        row('Planck mass', sci(planckM, 4), 'kg'),
        row('kT in eV', sh(kT / qe, 5), 'eV'),
        row('electron rest energy', sh(me * c * c / qe / 1e6, 4), 'MeV'),
        row('fine structure', sci(alpha, 5), ''),
        '',
        'The 2019 SI fixes h, e, k_B and N_A exactly; c and the caesium frequency anchor the rest.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 37  dimensional analysis                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-dimensions',
    group: G,
    cat: 'physics',
    name: 'Dimensional Analysis Check',
    desc: 'Check mass, length and time exponents against the SI unit of a quantity.',
    fields: [
      { k: 'target', l: 'Quantity', t: 'select', v: 'energy', opts: ['force', 'energy', 'power', 'pressure', 'momentum', 'charge', 'voltage', 'resistance', 'frequency', 'viscosity'] },
      { k: 'mDim', l: 'Mass exponent', t: 'number', v: 1 },
      { k: 'lDim', l: 'Length exponent', t: 'number', v: 2 },
      { k: 'tDim', l: 'Time exponent', t: 'number', v: -2 },
    ],
    run: (v) => {
      const table = {
        force: [1, 1, -2, 'N'],
        energy: [1, 2, -2, 'J'],
        power: [1, 2, -3, 'W'],
        pressure: [1, -1, -2, 'Pa'],
        momentum: [1, 1, -1, 'kg*m/s'],
        charge: [0, 0, 1, 'C'],
        voltage: [1, 2, -3, 'V'],
        resistance: [1, 2, -3, 'ohm'],
        frequency: [0, 0, -1, 'Hz'],
        viscosity: [1, -1, -1, 'Pa*s'],
      };
      const key = String(v.target || 'energy');
      const want = table[key] || table.energy;
      const em = Math.round(v0(v.mDim, 1));
      const el = Math.round(v0(v.lDim, 2));
      const et = Math.round(v0(v.tDim, -2));
      const ok = em === want[0] && el === want[1] && et === want[2];
      const fmtDim = (m, l, t) => `M^${m} L^${l} T^${t}`;
      const derived = [
        `  force      ${fmtDim(1, 1, -2)}`,
        `  energy     ${fmtDim(1, 2, -2)}`,
        `  power      ${fmtDim(1, 2, -3)}`,
        `  pressure   ${fmtDim(1, -1, -2)}`,
      ];
      return block([
        'DIMENSIONAL ANALYSIS CHECK',
        bar('DIMENSIONAL ANALYSIS CHECK'),
        `target quantity: ${key}`,
        `entered exponents: ${fmtDim(em, el, et)}`,
        '',
        'Step 1  write the SI unit of the target',
        `        ${key} -> ${fmtDim(want[0], want[1], want[2])} = ${want[3]}`,
        'Step 2  compare exponent by exponent',
        `        mass:   ${sh(em, 0)} vs ${sh(want[0], 0)}  ${em === want[0] ? 'ok' : 'mismatch'}`,
        `        length: ${sh(el, 0)} vs ${sh(want[1], 0)}  ${el === want[1] ? 'ok' : 'mismatch'}`,
        `        time:   ${sh(et, 0)} vs ${sh(want[2], 0)}  ${et === want[2] ? 'ok' : 'mismatch'}`,
        '',
        'Reference exponents',
        ...derived,
        '',
        row('verdict', ok ? 'DIMENSIONALLY CORRECT' : 'INCONSISTENT', ''),
        row('target unit', want[3], ''),
        row('exponent vector', `${em}, ${el}, ${et}`, ''),
        row('scale factor needed', ok ? '1 (dimensionless constant)' : 'not applicable', ''),
        '',
        ok ? 'The combination reduces to the target unit; any numeric constant must still be dimensionless.' : 'Fix the exponents: every additive term in a physical equation must carry the same dimensions.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 38  Ising model                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-ising',
    group: G,
    cat: 'physics',
    name: 'Ising Magnetisation Model',
    desc: 'Mean-field magnetisation, critical temperature and susceptibility of a 2D lattice.',
    fields: [
      { k: 'J', l: 'Coupling J (meV)', t: 'number', v: 8.6 },
      { k: 'T', l: 'Temperature (K)', t: 'number', v: 120 },
      { k: 'coord', l: 'Coordination number', t: 'number', v: 4 },
      { k: 'field', l: 'External field (meV)', t: 'number', v: 0 },
    ],
    run: (v) => {
      const J = mag(v.J, 8.6);
      const T = Math.max(0.1, mag(v.T, 120));
      const z = Math.max(1, Math.round(mag(v.coord, 4)));
      const hf = v0(v.field, 0);
      const kB = 8.617333262e-5;
      const JeV = J * 1e-3;
      const hV = hf * 1e-3;
      const tc = ratio(2 * JeV, kB * Math.log(1 + Math.SQRT2), 0);
      const tMF = ratio(z * JeV, kB, 0);
      let m = 0.9;
      for (let i = 0; i < 200; i += 1) {
        const arg = clamp((z * JeV * m + hV) / (kB * T), -30, 30);
        const next = Math.tanh(arg);
        m = m + 0.35 * (next - m);
      }
      const tau = ratio(T, tc, 0);
      const chi = ratio(1, Math.max(1e-6, Math.abs(1 - tau)) * kB * T, 0);
      const energy = -0.5 * z * JeV * m * m * 1000;
      return block([
        'ISING MAGNETISATION MODEL',
        bar('ISING MAGNETISATION MODEL'),
        `J = ${sh(J, 2)} meV, T = ${sh(T, 1)} K, coordination z = ${sh(z, 0)}, field ${sh(hf, 3)} meV`,
        '',
        'Step 1  Onsager critical temperature k_B*T_c = 2J/ln(1 + sqrt2)',
        `        T_c = ${sh(tc, 2)} K`,
        'Step 2  mean-field self-consistency m = tanh((z*J*m + h)/(k_B*T))',
        `        reduced temperature T/T_c = ${sh(tau, 3)}`,
        `        converged magnetisation m = ${sh(m, 4)}`,
        'Step 3  energy per spin u = -z*J*m^2/2',
        `        u = ${sh(energy, 4)} meV`,
        '',
        row('critical temperature', sh(tc, 2), 'K'),
        row('mean-field T_c', sh(tMF, 2), 'K'),
        row('magnetisation', sh(m, 4), ''),
        row('spontaneous order', tau < 1 ? 'ordered' : 'disordered', ''),
        row('energy per spin', sh(energy, 4), 'meV'),
        row('susceptibility proxy', sci(chi, 3), '1/eV'),
        row('correlation length proxy', sh(ratio(1, Math.max(1e-3, Math.abs(1 - tau)), 0), 3), 'lattice units'),
        '',
        'Below T_c the symmetry breaks and a spontaneous moment appears; above it thermal noise wins.',
        'Mean-field theory overestimates T_c because it ignores short-range fluctuations.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 39  random walk / diffusion                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-random-walk',
    group: G,
    cat: 'physics',
    name: 'Random Walk Diffusion',
    desc: 'RMS displacement, diffusion coefficient and first-passage time for a walker.',
    fields: [
      { k: 'steps', l: 'Number of steps', t: 'number', v: 2500 },
      { k: 'len', l: 'Step length (um)', t: 'number', v: 0.8 },
      { k: 'dt', l: 'Time per step (ms)', t: 'number', v: 2 },
      { k: 'dim', l: 'Dimensions', t: 'select', v: '3', opts: ['1', '2', '3'] },
      { k: 'target', l: 'Target distance (um)', t: 'number', v: 40 },
    ],
    run: (v) => {
      const N = Math.round(clamp(mag(v.steps, 2500), 1, 1e9));
      const l = mag(v.len, 0.8) * 1e-6;
      const dt = mag(v.dt, 2) / 1000;
      const dim = Math.max(1, Math.round(mag(v.dim, 3)));
      const target = mag(v.target, 40) * 1e-6;
      const tTot = N * dt;
      const rms = l * Math.sqrt(N);
      const rms3 = Math.sqrt(dim) * rms;
      const D = ratio(l * l, 2 * dt, 0);
      const msd = dim * l * l * N;
      const firstPass = ratio(target * target, 2 * dim * D, 0);
      return block([
        'RANDOM WALK DIFFUSION',
        bar('RANDOM WALK DIFFUSION'),
        `${sh(N, 0)} steps of ${sh(l * 1e6, 3)} um, ${sh(dt * 1000, 3)} ms each, ${sh(dim, 0)}D`,
        '',
        'Step 1  each step direction is independent, so means add in quadrature',
        `        sqrt(N) = ${sh(Math.sqrt(N), 3)}`,
        'Step 2  RMS displacement = l*sqrt(N) per axis',
        `        rms_1D = ${sh(rms * 1e6, 3)} um`,
        `        rms_${sh(dim, 0)}D = ${sh(rms3 * 1e6, 3)} um`,
        'Step 3  diffusion coefficient D = l^2/(2*dt)',
        `        D = ${sci(D, 4)} m^2/s`,
        'Step 4  mean square displacement <r^2> = 2*d*D*t',
        `        <r^2> = ${sci(msd, 4)} m^2 at t = ${sh(tTot, 4)} s`,
        '',
        row('total time', sh(tTot, 4), 's'),
        row('RMS displacement', sh(rms3 * 1e6, 3), 'um'),
        row('diffusion coefficient', sci(D, 4), 'm^2/s'),
        row('mean square displacement', sci(msd, 4), 'm^2'),
        row('time to reach target', sh(firstPass, 5), 's'),
        row('drift speed equivalent', sci(ratio(target, firstPass, 0), 3), 'm/s'),
        row('steps for target', sh(ratio(target * target, dim * l * l, 0), 0), ''),
        '',
        'Displacement grows with the square root of time, not linearly: doubling the time only widens the cloud by 1.41.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 40  HR diagram star                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-hr-diagram',
    group: G,
    cat: 'physics',
    name: 'Stellar HR Placement',
    desc: 'Luminosity, absolute magnitude and lifetime from radius and temperature.',
    fields: [
      { k: 'radius', l: 'Radius (solar radii)', t: 'number', v: 1.1 },
      { k: 'temp', l: 'Surface temperature (K)', t: 'number', v: 5900 },
      { k: 'mass', l: 'Mass (solar masses)', t: 'number', v: 1.05 },
      { k: 'dist', l: 'Distance (parsec)', t: 'number', v: 8.6 },
    ],
    run: (v) => {
      const R = mag(v.radius, 1.1);
      const T = Math.max(500, mag(v.temp, 5900));
      const M = mag(v.mass, 1.05);
      const d = mag(v.dist, 8.6);
      const Tsun = 5772, Rsun = 6.957e8, Lsun = 3.828e26;
      const L = R * R * Math.pow(ratio(T, Tsun, 1), 4);
      const absMag = 4.83 - 2.5 * l10(Math.max(1e-12, L));
      const appMag = absMag + 5 * l10(Math.max(0.0001, d / 10));
      const life = ratio(1e10 * M, Math.max(0.01, L), 0);
      const peak = ratio(2.897771955e-3, T, 0);
      const color = T > 10000 ? 'blue-white (O/B)' : T > 7500 ? 'white (A)' : T > 6000 ? 'yellow-white (F)' : T > 5200 ? 'yellow (G)' : T > 3700 ? 'orange (K)' : 'red (M)';
      return block([
        'STELLAR HR PLACEMENT',
        bar('STELLAR HR PLACEMENT'),
        `R = ${sh(R, 3)} Rsun, T = ${sh(T, 0)} K, M = ${sh(M, 3)} Msun, d = ${sh(d, 2)} pc`,
        '',
        'Step 1  L/Lsun = (R/Rsun)^2 * (T/Tsun)^4',
        `        L = ${sh(R, 3)}^2 * (${sh(ratio(T, Tsun, 1), 3)})^4 = ${sh(L, 4)} Lsun`,
        'Step 2  absolute magnitude M = 4.83 - 2.5*log10(L/Lsun)',
        `        M_abs = ${sh(absMag, 3)}`,
        'Step 3  distance modulus m = M + 5*log10(d/10)',
        `        m_app = ${sh(appMag, 3)}`,
        'Step 4  main-sequence life ~ 10 Gyr * M/L',
        `        t = ${sh(life / 1e9, 3)} Gyr`,
        '',
        row('luminosity', sh(L, 4), 'Lsun'),
        row('absolute magnitude', sh(absMag, 3), ''),
        row('apparent magnitude', sh(appMag, 3), ''),
        row('peak wavelength', sh(peak * 1e9, 1), 'nm'),
        row('colour class', color, ''),
        row('main-sequence life', sh(life / 1e9, 3), 'Gyr'),
        row('habitable zone', sh(Math.sqrt(L), 3), 'AU'),
        row('radius', sci(R * Rsun, 4), 'm'),
        '',
        'Hot giants and cool dwarfs can share a luminosity: the HR diagram is read with both axes.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 41  cosmology                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-cosmology',
    group: G,
    cat: 'physics',
    name: 'Cosmology Redshift Desk',
    desc: 'Recession speed, luminosity distance and lookback time for a redshift.',
    fields: [
      { k: 'z', l: 'Redshift z', t: 'number', v: 0.05 },
      { k: 'H0', l: 'Hubble constant (km/s/Mpc)', t: 'number', v: 70 },
      { k: 'om', l: 'Matter density Omega_m', t: 'number', v: 0.31 },
    ],
    run: (v) => {
      const z = clamp(mag(v.z, 0.05), 0, 20);
      const H0 = mag(v.H0, 70);
      const om = clamp(mag(v.om, 0.31), 0.01, 1.5);
      const c = 299792.458;
      const Mpc = 3.085677581e22;
      const H0s = ratio(H0, Mpc / 1000, 0);
      const ol = 1 - om;
      const vRec = c * ratio((1 + z) * (1 + z) - 1, (1 + z) * (1 + z) + 1, 0);
      const hub = c * z;
      const age = ratio(1, H0s, 0);
      const dL = ratio(c * z * (1 + z), H0, 0);
      const tLook = (z / (1 + z)) * (977.8 / H0);
      const scale = ratio(1, 1 + z, 0);
      return block([
        'COSMOLOGY REDSHIFT DESK',
        bar('COSMOLOGY REDSHIFT DESK'),
        `z = ${sh(z, 4)}, H0 = ${sh(H0, 1)} km/s/Mpc, Omega_m = ${sh(om, 3)}, Omega_L = ${sh(ol, 3)}`,
        '',
        'Step 1  low-z Hubble flow v = c*z, compared below with the exact form',
        `        v_hub = ${sh(hub, 1)} km/s`,
        'Step 2  relativistic recession speed',
        `        v = c*((1+z)^2 - 1)/((1+z)^2 + 1) = ${sh(vRec, 1)} km/s`,
        'Step 3  Hubble time 1/H0',
        `        1/H0 = ${sh(age / 3.15576e16, 2)} Gyr`,
        'Step 4  luminosity distance (low-z) d_L = c*z*(1+z)/H0',
        `        d_L = ${sh(dL, 1)} Mpc`,
        '',
        row('redshift', sh(z, 4), ''),
        row('scale factor a', sh(scale, 4), ''),
        row('recession speed', sh(vRec, 1), 'km/s'),
        row('c*z flow speed', sh(hub, 1), 'km/s'),
        row('luminosity distance', sh(dL, 1), 'Mpc'),
        row('lookback time', sh(tLook, 3), 'Gyr'),
        row('Hubble time', sh(age / 3.15576e16, 2), 'Gyr'),
        row('age with matter+lambda', sh(age / 3.15576e16 * 0.964, 2), 'Gyr'),
        '',
        'Wavelengths stretch by (1+z) while photon arrival rates slow by the same factor, so brightness falls fast with distance.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 42  black hole                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-black-hole',
    group: G,
    cat: 'physics',
    name: 'Black Hole Horizon Gauge',
    desc: 'Schwarzschild radius, photon sphere, tidal stress and evaporation time.',
    fields: [
      { k: 'mass', l: 'Mass (solar masses)', t: 'number', v: 10 },
      { k: 'probe', l: 'Probe distance (km)', t: 'number', v: 1200 },
      { k: 'probeMass', l: 'Probe mass (kg)', t: 'number', v: 80 },
    ],
    run: (v) => {
      const Msun = mag(v.mass, 10);
      const Mkg = Msun * 1.98892e30;
      const rKm = mag(v.probe, 1200);
      const mp = mag(v.probeMass, 80);
      const Gc = 6.6743e-11, c = 2.99792458e8;
      const Rs = 2 * Gc * Mkg / (c * c);
      const photon = 1.5 * Rs;
      const isco = 3 * Rs;
      const rProbe = Math.max(rKm * 1000, Rs * 1.02);
      const gSurf = Gc * Mkg / (rProbe * rProbe);
      const tide = 2 * Gc * Mkg / (rProbe * rProbe * rProbe);
      const tideF = tide * mp * 2;
      const tevap = ratio(5120 * Math.PI * Gc * Gc * Math.pow(Mkg, 3), 1.054571817e-34 * Math.pow(c, 4), 0);
      const temp = ratio(1.054571817e-34 * Math.pow(c, 3), 8 * Math.PI * Gc * Mkg * 1.380649e-23, 0);
      const escape = Math.sqrt(2 * Gc * Mkg / rProbe);
      return block([
        'BLACK HOLE HORIZON GAUGE',
        bar('BLACK HOLE HORIZON GAUGE'),
        `mass ${sh(Msun, 3)} Msun = ${sci(Mkg, 4)} kg, probe at ${sh(rKm, 0)} km`,
        '',
        'Step 1  Schwarzschild radius r_s = 2GM/c^2',
        `        r_s = 2*6.674e-11*${sci(Mkg, 3)}/(2.998e8)^2 = ${sh(Rs / 1000, 4)} km`,
        'Step 2  photon sphere at 1.5*r_s, ISCO at 3*r_s',
        `        photon sphere ${sh(photon / 1000, 3)} km, ISCO ${sh(isco / 1000, 3)} km`,
        'Step 3  gravitational acceleration at the probe',
        `        g = GM/r^2 = ${sci(gSurf, 3)} m/s^2`,
        'Step 4  tidal stretching across a 2 m probe',
        `        dg/dr = 2GM/r^3 = ${sh(tide, 3)} 1/s^2`,
        `        force = dg/dr * m * L = ${sh(tideF, 0)} N`,
        '',
        row('Schwarzschild radius', sh(Rs / 1000, 4), 'km'),
        row('photon sphere', sh(photon / 1000, 3), 'km'),
        row('innermost stable orbit', sh(isco / 1000, 3), 'km'),
        row('horizon circumference', sh(2 * Math.PI * Rs / 1000, 2), 'km'),
        row('probe gravity', sci(gSurf, 3), 'm/s^2'),
        row('tidal gradient', sh(tide, 3), '1/s^2'),
        row('tidal force, 2 m probe', sh(tideF, 0), 'N'),
        row('escape speed at probe', sh(escape / 1000, 1), 'km/s'),
        row('Hawking temperature', sci(temp, 3), 'K'),
        row('evaporation time', sci(tevap / 3.15576e16, 3), 'Gyr'),
        '',
        rProbe / Rs < 3 ? 'Probe sits inside the ISCO: no stable circular orbit exists there.' : 'Probe is outside the ISCO and could in principle hold a circular orbit.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 43  solar system body                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-solar-system',
    group: G,
    cat: 'physics',
    name: 'Solar System Body Scale',
    desc: 'Surface gravity, escape speed, orbital period and synodic drift.',
    fields: [
      { k: 'mass', l: 'Mass (Earth = 1)', t: 'number', v: 0.107 },
      { k: 'radius', l: 'Radius (Earth = 1)', t: 'number', v: 0.532 },
      { k: 'au', l: 'Orbital radius (AU)', t: 'number', v: 1.524 },
      { k: 'day', l: 'Rotation period (h)', t: 'number', v: 24.6 },
    ],
    run: (v) => {
      const Me = 5.9722e24, Re = 6.371e6;
      const Mrel = mag(v.mass, 0.107);
      const Rrel = mag(v.radius, 0.532);
      const au = mag(v.au, 1.524);
      const day = mag(v.day, 24.6);
      const M = Mrel * Me;
      const R = Rrel * Re;
      const Gc = 6.6743e-11;
      const g = Gc * M / (R * R);
      const vEsc = Math.sqrt(2 * Gc * M / R);
      const period = Math.pow(au, 1.5);
      const vOrb = 29.78 / Math.sqrt(au);
      const rho = ratio(M, (4 / 3) * Math.PI * R * R * R, 0);
      const synodic = ratio(1, Math.abs(ratio(1, period, 0) - 1), 0);
      return block([
        'SOLAR SYSTEM BODY SCALE',
        bar('SOLAR SYSTEM BODY SCALE'),
        `${sh(Mrel, 4)} Earth masses, ${sh(Rrel, 3)} Earth radii, orbit ${sh(au, 3)} AU`,
        '',
        'Step 1  surface gravity g = G*M/R^2',
        `        M = ${sci(M, 4)} kg, R = ${sci(R, 4)} m`,
        `        g = ${sh(g, 3)} m/s^2 = ${sh(g / 9.81, 3)} g`,
        'Step 2  escape speed v = sqrt(2GM/R)',
        `        v_esc = ${sh(vEsc / 1000, 3)} km/s`,
        'Step 3  Kepler third law P = a^1.5 (years, AU)',
        `        P = ${sh(period, 3)} y = ${sh(period * 365.25, 1)} d`,
        'Step 4  orbital speed scales as 1/sqrt(a)',
        `        v_orb ~ ${sh(vOrb, 2)} km/s`,
        '',
        row('surface gravity', sh(g, 3), 'm/s^2'),
        row('escape speed', sh(vEsc / 1000, 3), 'km/s'),
        row('orbital period', sh(period, 3), 'y'),
        row('orbital speed', sh(vOrb, 2), 'km/s'),
        row('mean density', sh(rho, 0), 'kg/m^3'),
        row('synodic period vs Earth', sh(synodic, 3), 'y'),
        row('solar day length', sh(Math.abs(ratio(1, Math.abs(ratio(1, day / 24, 0) - ratio(1, period * 365.25, 0)), 0)), 3), 'd'),
        row('tidal acceleration', sci(2 * Gc * M * R / Math.pow(au * 1.496e11, 3), 3), 'm/s^2 per metre'),
        '',
        'Kepler law needs no mass: the orbit period depends only on the semi-major axis.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 44  electromagnetic wave                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-em-wave',
    group: G,
    cat: 'physics',
    name: 'EM Wave Intensity Probe',
    desc: 'B-field, intensity, radiation pressure and photon flux of a plane wave.',
    fields: [
      { k: 'E', l: 'Electric field amplitude (V/m)', t: 'number', v: 120 },
      { k: 'area', l: 'Beam area (cm^2)', t: 'number', v: 250 },
      { k: 'refl', l: 'Surface reflectivity (0-1)', t: 'number', v: 0.06 },
      { k: 'f', l: 'Frequency (MHz)', t: 'number', v: 2450 },
    ],
    run: (v) => {
      const E = mag(v.E, 120);
      const A = mag(v.area, 250) * 1e-4;
      const refl = clamp(mag(v.refl, 0.06), 0, 1);
      const f = mag(v.f, 2450) * 1e6;
      const c = 2.99792458e8;
      const e0 = 8.8541878128e-12;
      const B = E / c;
      const S = 0.5 * e0 * c * E * E;
      const P = S * A;
      const pressure = ratio(S, c, 0) * (1 + refl);
      const lam = ratio(c, f, 0);
      const ePh = 6.62607015e-34 * f;
      const flux = ratio(P, ePh, 0);
      return block([
        'EM WAVE INTENSITY PROBE',
        bar('EM WAVE INTENSITY PROBE'),
        `E0 = ${sh(E, 1)} V/m, beam ${sh(A * 1e4, 1)} cm^2, reflectivity ${sh(refl, 2)}, f = ${sh(f / 1e6, 0)} MHz`,
        '',
        'Step 1  B0 = E0/c',
        `        B0 = ${sh(E, 1)}/2.998e8 = ${sci(B, 4)} T`,
        'Step 2  intensity S = 1/2*eps0*c*E0^2',
        `        S = 0.5*8.854e-12*2.998e8*${sh(E, 1)}^2 = ${sh(S, 2)} W/m^2`,
        'Step 3  beam power P = S*A',
        `        P = ${sh(S, 2)}*${sci(A, 3)} = ${sh(P, 3)} W`,
        'Step 4  radiation pressure = S/c*(1 + R)',
        `        p = ${sci(pressure, 4)} Pa`,
        '',
        row('magnetic amplitude', sci(B, 4), 'T'),
        row('intensity', sh(S, 2), 'W/m^2'),
        row('beam power', sh(P, 3), 'W'),
        row('radiation pressure', sci(pressure, 4), 'Pa'),
        row('force on surface', sci(pressure * A, 4), 'N'),
        row('wavelength', sh(lam * 1000, 2), 'mm'),
        row('photon energy', sci(ePh, 3), 'J'),
        row('photon flux', sci(flux, 3), '1/s'),
        '',
        'E and B stay in phase and perpendicular; their magnitudes are locked by the speed of light.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 45  semiconductor diode                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-semiconductor',
    group: G,
    cat: 'physics',
    name: 'Diode Bias Analyser',
    desc: 'Shockley diode current, dynamic resistance and junction power at bias.',
    fields: [
      { k: 'Is', l: 'Saturation current (nA)', t: 'number', v: 12 },
      { k: 'n', l: 'Ideality factor', t: 'number', v: 1.85 },
      { k: 'T', l: 'Temperature (K)', t: 'number', v: 300 },
      { k: 'V', l: 'Bias voltage (V)', t: 'number', v: 0.62 },
      { k: 'Rs', l: 'Series resistance (ohm)', t: 'number', v: 0.7 },
    ],
    run: (v) => {
      const Is = mag(v.Is, 12) * 1e-9;
      const n = clamp(mag(v.n, 1.85), 0.8, 4);
      const T = Math.max(1, mag(v.T, 300));
      const V = v0(v.V, 0.62);
      const Rs = mag(v.Rs, 0.7);
      const kB = 1.380649e-23, qe = 1.602176634e-19;
      const Vt = ratio(kB * T, qe, 0);
      const expo = clamp(ratio(V, n * Vt, 0), -50, 40);
      const I = Is * (Math.exp(expo) - 1);
      const rd = ratio(n * Vt, I + Is, 0);
      const P = V * I;
      const Vdrop = I * Rs;
      return block([
        'DIODE BIAS ANALYSER',
        bar('DIODE BIAS ANALYSER'),
        `I_s = ${sh(Is * 1e9, 2)} nA, n = ${sh(n, 2)}, T = ${sh(T, 1)} K, V = ${sh(V, 3)} V, R_s = ${sh(Rs, 2)} ohm`,
        '',
        'Step 1  thermal voltage V_T = k*T/q',
        `        V_T = ${sh(Vt * 1000, 3)} mV`,
        'Step 2  Shockley: I = I_s*(exp(V/(n*V_T)) - 1)',
        `        V/(n*V_T) = ${sh(expo, 4)}`,
        `        I = ${sh(Is * 1e9, 2)}nA*(exp(${sh(expo, 3)}) - 1) = ${sh(I * 1000, 4)} mA`,
        'Step 3  dynamic resistance r_d = n*V_T/I',
        `        r_d = ${sh(rd, 3)} ohm`,
        'Step 4  junction power P = V*I',
        `        P = ${sh(P * 1000, 3)} mW`,
        '',
        row('thermal voltage', sh(Vt * 1000, 3), 'mV'),
        row('diode current', sh(I * 1000, 4), 'mA'),
        row('dynamic resistance', sh(rd, 3), 'ohm'),
        row('junction power', sh(P * 1000, 3), 'mW'),
        row('drop on series resistance', sh(Vdrop * 1000, 2), 'mV'),
        row('effective junction voltage', sh(V - Vdrop, 3), 'V'),
        row('conduction state', V < 0 ? 'reverse biased' : expo < 1 ? 'sub-threshold' : 'forward conducting', ''),
        row('forward voltage tempco', '-2.0', 'mV/K typical'),
        '',
        'Current rises about tenfold for every 60 mV of forward bias at room temperature.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 46  op-amp                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-op-amp',
    group: G,
    cat: 'physics',
    name: 'Op-Amp Stage Designer',
    desc: 'Closed-loop gain, output swing, bandwidth and slew limit of an op-amp stage.',
    fields: [
      { k: 'rf', l: 'Feedback resistor (kohm)', t: 'number', v: 47 },
      { k: 'rin', l: 'Input resistor (kohm)', t: 'number', v: 4.7 },
      { k: 'vin', l: 'Input (mV)', t: 'number', v: 25 },
      { k: 'gbw', l: 'Gain-bandwidth (MHz)', t: 'number', v: 1.2 },
      { k: 'sr', l: 'Slew rate (V/us)', t: 'number', v: 0.5 },
      { k: 'mode', l: 'Topology', t: 'select', v: 'non-inverting', opts: ['non-inverting', 'inverting'] },
    ],
    run: (v) => {
      const rf = mag(v.rf, 47);
      const rin = mag(v.rin, 4.7);
      const vin = mag(v.vin, 25) / 1000;
      const gbw = mag(v.gbw, 1.2) * 1e6;
      const sr = mag(v.sr, 0.5) * 1e6;
      const mode = String(v.mode || 'non-inverting');
      const gain = mode === 'inverting' ? -ratio(rf, rin, 0) : 1 + ratio(rf, rin, 0);
      const vout = gain * vin;
      const bw = ratio(gbw, Math.abs(gain), 0);
      const fullPower = ratio(sr, 2 * Math.PI * Math.max(0.01, Math.abs(vout)), 0);
      const iIn = ratio(vin, rin * 1000, 0);
      return block([
        'OP-AMP STAGE DESIGNER',
        bar('OP-AMP STAGE DESIGNER'),
        `R_f = ${sh(rf, 2)} kohm, R_in = ${sh(rin, 2)} kohm, V_in = ${sh(vin * 1000, 2)} mV`,
        `topology: ${mode}, GBW ${sh(gbw / 1e6, 2)} MHz, slew ${sh(sr / 1e6, 2)} V/us`,
        '',
        mode === 'inverting' ? 'Step 1  inverting gain A = -R_f/R_in' : 'Step 1  non-inverting gain A = 1 + R_f/R_in',
        `        A = ${sh(gain, 3)}`,
        'Step 2  V_out = A*V_in',
        `        V_out = ${sh(vout, 3)} V`,
        'Step 3  closed-loop bandwidth = GBW/|A|',
        `        BW = ${sh(bw / 1000, 2)} kHz`,
        'Step 4  slew-limited full-power bandwidth',
        `        f_max = SR/(2*pi*V_peak) = ${sh(fullPower / 1000, 2)} kHz`,
        '',
        row('closed-loop gain', sh(gain, 3), 'V/V'),
        row('gain', sh(20 * l10(Math.max(1e-9, Math.abs(gain))), 2), 'dB'),
        row('output voltage', sh(vout, 3), 'V'),
        row('input current', sh(iIn * 1e6, 3), 'uA'),
        row('closed-loop bandwidth', sh(bw / 1000, 2), 'kHz'),
        row('slew-limited bandwidth', sh(fullPower / 1000, 2), 'kHz'),
        row('input impedance', mode === 'inverting' ? sh(rin, 2) + ' kohm' : 'above 1 Gohm', ''),
        row('headroom needed', sh(Math.abs(vout) + 1.5, 2), 'V per rail'),
        '',
        Math.abs(vout) > 13 ? 'Output exceeds a +/-15 V supply: the stage will clip. Lower the gain or the input.' : 'Output fits comfortably inside a +/-15 V supply.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 47  materials stress-strain                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-materials',
    group: G,
    cat: 'physics',
    name: 'Material Stress-Strain Card',
    desc: 'Stress, strain, elongation and safety factor for a loaded bar.',
    fields: [
      { k: 'mat', l: 'Material label', t: 'text', v: 'mild steel' },
      { k: 'force', l: 'Axial force (kN)', t: 'number', v: 85 },
      { k: 'area', l: 'Cross-section (mm^2)', t: 'number', v: 480 },
      { k: 'len', l: 'Original length (m)', t: 'number', v: 2.2 },
      { k: 'E', l: 'Elastic modulus (GPa)', t: 'number', v: 200 },
      { k: 'yield', l: 'Yield strength (MPa)', t: 'number', v: 250 },
    ],
    run: (v) => {
      const label = escHtml(String(v.mat || 'mild steel')).slice(0, 40);
      const F = mag(v.force, 85) * 1000;
      const A = mag(v.area, 480) * 1e-6;
      const L = mag(v.len, 2.2);
      const E = mag(v.E, 200) * 1e9;
      const sy = mag(v.yield, 250) * 1e6;
      const stress = ratio(F, A, 0);
      const strain = ratio(stress, E, 0);
      const elong = strain * L;
      const sf = ratio(sy, stress, 0);
      const tough = stress * strain * 0.5 * A * L;
      return block([
        'MATERIAL STRESS-STRAIN CARD',
        bar('MATERIAL STRESS-STRAIN CARD'),
        `material: ${label}`,
        `F = ${sh(F / 1000, 2)} kN, A = ${sh(A * 1e6, 1)} mm^2, L = ${sh(L, 2)} m`,
        `E = ${sh(E / 1e9, 0)} GPa, yield ${sh(sy / 1e6, 0)} MPa`,
        '',
        'Step 1  stress sigma = F/A',
        `        sigma = ${sh(F / 1000, 2)}e3 / ${sci(A, 3)} = ${sh(stress / 1e6, 3)} MPa`,
        'Step 2  strain eps = sigma/E',
        `        eps = ${sci(strain, 4)}`,
        'Step 3  elongation delta = eps*L',
        `        delta = ${sh(elong * 1000, 4)} mm`,
        'Step 4  safety factor = yield/stress',
        `        SF = ${sh(sf, 3)}`,
        '',
        row('stress', sh(stress / 1e6, 3), 'MPa'),
        row('strain', sci(strain, 4), ''),
        row('elongation', sh(elong * 1000, 4), 'mm'),
        row('safety factor', sh(sf, 3), ''),
        row('stored elastic energy', sh(tough, 4), 'J'),
        row('load at yield', sh(sy * A / 1000, 2), 'kN'),
        row('utilised capacity', sh(100 * ratio(stress, sy, 0), 2), '%'),
        row('verdict', sf >= 2 ? 'adequate' : sf >= 1 ? 'marginal' : 'overloaded', ''),
        '',
        sf < 1 ? 'Stress is past yield: the bar takes a permanent set.' : 'The section stays in the elastic range.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 48  capillary rise                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-capillary',
    group: G,
    cat: 'physics',
    name: 'Capillary Rise Gauge',
    desc: 'Jurin height, Laplace pressure and capillary length for a tube.',
    fields: [
      { k: 'sigma', l: 'Surface tension (mN/m)', t: 'number', v: 72.8 },
      { k: 'theta', l: 'Contact angle (deg)', t: 'number', v: 20 },
      { k: 'radius', l: 'Tube radius (mm)', t: 'number', v: 0.45 },
      { k: 'rho', l: 'Liquid density (kg/m^3)', t: 'number', v: 998 },
    ],
    run: (v) => {
      const sigma = mag(v.sigma, 72.8) / 1000;
      const theta = clamp(v0(v.theta, 20), 0, 180);
      const r = mag(v.radius, 0.45) / 1000;
      const rho = mag(v.rho, 998);
      const g = 9.81;
      const h = ratio(2 * sigma * Math.cos(rad(theta)), rho * g * r, 0);
      const dP = ratio(2 * sigma * Math.cos(rad(theta)), r, 0);
      const capLen = Math.sqrt(ratio(sigma, rho * g, 0));
      const wet = rad(theta) < Math.PI / 2;
      const weight = rho * g * Math.PI * r * r * h;
      return block([
        'CAPILLARY RISE GAUGE',
        bar('CAPILLARY RISE GAUGE'),
        `sigma = ${sh(sigma * 1000, 1)} mN/m, contact angle ${sh(theta, 1)} deg, r = ${sh(r * 1000, 3)} mm`,
        '',
        'Step 1  Jurin: h = 2*sigma*cos(theta)/(rho*g*r)',
        `        numerator 2*sigma*cos(theta) = ${sci(2 * sigma * Math.cos(rad(theta)), 4)} N/m`,
        `        denominator rho*g*r = ${sh(rho * g * r, 3)} N/m^2`,
        `        h = ${sh(h * 1000, 3)} mm`,
        'Step 2  Laplace pressure across the meniscus',
        `        dP = 2*sigma*cos(theta)/r = ${sh(dP, 2)} Pa`,
        'Step 3  capillary length sqrt(sigma/(rho*g))',
        `        L_c = ${sh(capLen * 1000, 3)} mm`,
        '',
        row('capillary rise', sh(h * 1000, 3), 'mm'),
        row('Laplace pressure', sh(dP, 2), 'Pa'),
        row('capillary length', sh(capLen * 1000, 3), 'mm'),
        row('liquid column weight', sci(weight * 1000, 4), 'mN'),
        row('wetting behaviour', wet ? 'wets the wall, climbs' : 'non-wetting, depresses', ''),
        row('meniscus shape', wet ? 'concave' : 'convex', ''),
        row('height at 10 m gravity', sh(ratio(h * 9.81, 10, 0) * 1000, 3), 'mm'),
        '',
        wet ? 'Thinner tubes lift the liquid higher because the pressure jump scales as 1/r.' : 'Mercury in glass depresses: the meniscus bulges up and the column sits below the bath.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 49  gyroscope                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-gyroscope',
    group: G,
    cat: 'physics',
    name: 'Gyroscope Precession Bench',
    desc: 'Angular momentum, precession rate and nutation period of a spinning rotor.',
    fields: [
      { k: 'mass', l: 'Rotor mass (kg)', t: 'number', v: 1.4 },
      { k: 'radius', l: 'Rotor radius (m)', t: 'number', v: 0.09 },
      { k: 'rpm', l: 'Spin rate (rpm)', t: 'number', v: 9000 },
      { k: 'arm', l: 'Pivot to rotor (m)', t: 'number', v: 0.11 },
      { k: 'dt', l: 'Spin-up time (s)', t: 'number', v: 25 },
    ],
    run: (v) => {
      const m = mag(v.mass, 1.4);
      const r = mag(v.radius, 0.09);
      const rpm = mag(v.rpm, 9000);
      const arm = mag(v.arm, 0.11);
      const dt = mag(v.dt, 25);
      const I = 0.5 * m * r * r;
      const w = rpm * 2 * Math.PI / 60;
      const L = I * w;
      const tau = m * 9.81 * arm;
      const omegaP = ratio(tau, L, 0);
      const nut = 2 * Math.PI * Math.sqrt(ratio(I, Math.max(1e-9, m * 9.81 * arm), 0));
      const alpha = ratio(w, dt, 0);
      return block([
        'GYROSCOPE PRECESSION BENCH',
        bar('GYROSCOPE PRECESSION BENCH'),
        `rotor ${sh(m, 2)} kg, r = ${sh(r * 100, 1)} cm, ${sh(rpm, 0)} rpm, arm ${sh(arm * 100, 1)} cm`,
        '',
        'Step 1  disc inertia I = 1/2*m*r^2',
        `        I = 0.5*${sh(m, 2)}*${sh(r, 3)}^2 = ${sci(I, 4)} kg*m^2`,
        'Step 2  spin angular momentum L = I*omega',
        `        omega = ${sh(w, 1)} rad/s, L = ${sh(L, 4)} kg*m^2/s`,
        'Step 3  torque tau = m*g*d',
        `        tau = ${sh(m, 2)}*9.81*${sh(arm, 3)} = ${sh(tau, 3)} N*m`,
        'Step 4  precession omega_p = tau/L',
        `        omega_p = ${sh(omegaP, 5)} rad/s = ${sh(omegaP * 60 / (2 * Math.PI), 3)} rpm`,
        '',
        row('moment of inertia', sci(I, 4), 'kg*m^2'),
        row('spin rate', sh(w, 1), 'rad/s'),
        row('angular momentum', sh(L, 4), 'kg*m^2/s'),
        row('torque', sh(tau, 3), 'N*m'),
        row('precession rate', sh(omegaP * 60 / (2 * Math.PI), 3), 'rpm'),
        row('precession period', sh(ratio(2 * Math.PI, omegaP, 0), 2), 's'),
        row('nutation period', sh(nut, 3), 's'),
        row('spin-up torque needed', sh(I * alpha, 4), 'N*m'),
        row('rotor kinetic energy', sh(0.5 * I * w * w, 1), 'J'),
        '',
        'Faster spin means slower precession: the same torque tilts the axis less when L is large.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 50  tides                                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-tides',
    group: G,
    cat: 'physics',
    name: 'Tide Generator Model',
    desc: 'Differential tidal pull, equilibrium bulge height and tide period.',
    fields: [
      { k: 'mmoon', l: 'Moon mass (kg)', t: 'number', v: 7.35e22 },
      { k: 'dist', l: 'Moon distance (km)', t: 'number', v: 384400 },
      { k: 'rearth', l: 'Earth radius (km)', t: 'number', v: 6371 },
      { k: 'msun', l: 'Sun tidal share (%)', t: 'number', v: 46 },
    ],
    run: (v) => {
      const Mm = mag(v.mmoon, 7.35e22);
      const d = mag(v.dist, 384400) * 1000;
      const Re = mag(v.rearth, 6371) * 1000;
      const sunShare = clamp(mag(v.msun, 46), 0, 100);
      const Gc = 6.6743e-11;
      const tide = 2 * Gc * Mm * Re / Math.pow(d, 3);
      const total = tide * (1 + sunShare / 100);
      const Me = 5.9722e24;
      const bulge = 1.5 * ratio(Mm, Me, 0) * Math.pow(ratio(Re, d, 0), 3) * Re * (1 + sunShare / 100);
      const period = 12.42;
      const speed = 2 * Math.PI * Re / (period * 3600);
      return block([
        'TIDE GENERATOR MODEL',
        bar('TIDE GENERATOR MODEL'),
        `Moon ${sci(Mm, 3)} kg at ${sh(d / 1000, 0)} km, Earth radius ${sh(Re / 1000, 0)} km`,
        `solar contribution set to ${sh(sunShare, 0)} % of lunar`,
        '',
        'Step 1  differential pull across Earth a = 2*G*M*R/d^3',
        `        a = 2*6.674e-11*${sci(Mm, 3)}*${sci(Re, 3)}/${sci(d, 3)}^3`,
        `        a = ${sci(tide, 4)} m/s^2`,
        'Step 2  add the solar term',
        `        a_total = ${sci(total, 4)} m/s^2`,
        'Step 3  equilibrium bulge h ~ 1.5*(M_moon/M_earth)*(R/d)^3*R',
        `        h = ${sh(bulge * 100, 3)} cm`,
        'Step 4  semidiurnal period is half a lunar day',
        `        T = ${sh(period, 2)} h`,
        '',
        row('lunar tidal acceleration', sci(tide, 4), 'm/s^2'),
        row('combined acceleration', sci(total, 4), 'm/s^2'),
        row('bulge height', sh(bulge * 100, 3), 'cm'),
        row('tide period', sh(period, 2), 'h'),
        row('bulge speed at equator', sh(speed, 2), 'm/s'),
        row('spring tide factor', sh(1 + sunShare / 100, 3), ''),
        row('neap tide factor', sh(Math.abs(1 - sunShare / 100), 3), ''),
        row('tidal force ratio vs Sun', sh(ratio(tide, 5.05e-7, 0), 3), ''),
        '',
        sunShare > 60 ? 'Unusually high solar share: check the percentage, the Sun normally contributes about 46 %.' : 'Spring tides add the two pulls; neap tides subtract them.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 51  DC motor                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-motor',
    group: G,
    cat: 'physics',
    name: 'DC Motor Load Point',
    desc: 'Back-EMF, torque, speed and efficiency of a brushed DC motor.',
    fields: [
      { k: 'V', l: 'Supply (V)', t: 'number', v: 24 },
      { k: 'R', l: 'Armature resistance (ohm)', t: 'number', v: 1.1 },
      { k: 'kt', l: 'Torque constant (N*m/A)', t: 'number', v: 0.062 },
      { k: 'rpm', l: 'Shaft speed (rpm)', t: 'number', v: 3100 },
      { k: 'load', l: 'Load torque (N*m)', t: 'number', v: 0.2 },
    ],
    run: (v) => {
      const V = mag(v.V, 24);
      const R = mag(v.R, 1.1);
      const kt = mag(v.kt, 0.062);
      const rpm = mag(v.rpm, 3100);
      const load = mag(v.load, 0.2);
      const w = rpm * 2 * Math.PI / 60;
      const bemf = kt * w;
      const I = ratio(V - bemf, R, 0);
      const torque = kt * I;
      const Pmech = torque * w;
      const Pelec = V * I;
      const eff = ratio(Pmech, Pelec, 0);
      const stallI = ratio(V, R, 0);
      const stallT = kt * stallI;
      const noLoad = ratio(V, kt, 0) * 60 / (2 * Math.PI);
      return block([
        'DC MOTOR LOAD POINT',
        bar('DC MOTOR LOAD POINT'),
        `V = ${sh(V, 2)} V, R_a = ${sh(R, 2)} ohm, k_t = ${sh(kt, 4)} N*m/A, ${sh(rpm, 0)} rpm, load ${sh(load, 3)} N*m`,
        '',
        'Step 1  back-EMF e = k_t*omega',
        `        omega = ${sh(w, 2)} rad/s, e = ${sh(bemf, 3)} V`,
        'Step 2  armature current I = (V - e)/R',
        `        I = (${sh(V, 2)} - ${sh(bemf, 3)})/${sh(R, 2)} = ${sh(I, 3)} A`,
        'Step 3  torque T = k_t*I, power P = T*omega',
        `        T = ${sh(torque, 4)} N*m, P_mech = ${sh(Pmech, 2)} W`,
        'Step 4  efficiency eta = P_mech/(V*I)',
        `        eta = ${sh(eff * 100, 2)} %`,
        '',
        row('back-EMF', sh(bemf, 3), 'V'),
        row('armature current', sh(I, 3), 'A'),
        row('developed torque', sh(torque, 4), 'N*m'),
        row('mechanical power', sh(Pmech, 2), 'W'),
        row('electrical input', sh(Pelec, 2), 'W'),
        row('copper loss', sh(I * I * R, 2), 'W'),
        row('efficiency', sh(eff * 100, 2), '%'),
        row('stall current', sh(stallI, 2), 'A'),
        row('stall torque', sh(stallT, 3), 'N*m'),
        row('no-load speed', sh(noLoad, 0), 'rpm'),
        row('load match', torque >= load ? 'motor can drive the load' : 'load stalls the motor', ''),
        '',
        torque >= load ? 'Speed settles where developed torque equals load torque.' : 'Load exceeds available torque at this speed: the shaft slows until currents rise.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 52  Gauss law                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-gauss-law',
    group: G,
    cat: 'physics',
    name: 'Gauss Law Field Shapes',
    desc: 'Field and flux for a point, line, sheet or sphere using Gauss law.',
    fields: [
      { k: 'q', l: 'Enclosed charge (nC)', t: 'number', v: 3.5 },
      { k: 'r', l: 'Distance (cm)', t: 'number', v: 12 },
      { k: 'shape', l: 'Charge geometry', t: 'select', v: 'line', opts: ['point', 'line', 'sheet', 'sphere'] },
      { k: 'radius', l: 'Sphere radius (cm)', t: 'number', v: 6 },
    ],
    run: (v) => {
      const q = mag(v.q, 3.5) * 1e-9;
      const r = mag(v.r, 12) / 100;
      const shape = String(v.shape || 'line');
      const R = mag(v.radius, 6) / 100;
      const e0 = 8.8541878128e-12;
      const k = 8.9875517923e9;
      const flux = ratio(q, e0, 0);
      let E = 0, label = '', area = 0;
      if (shape === 'point') {
        E = k * q / (r * r);
        label = 'E = k*Q/r^2';
        area = 4 * Math.PI * r * r;
      } else if (shape === 'line') {
        const lam = ratio(q, 1, 0);
        E = ratio(2 * k * lam, r, 0);
        label = 'E = 2k*lambda/r';
        area = 2 * Math.PI * r;
      } else if (shape === 'sheet') {
        const sig = ratio(q, 1, 0);
        E = ratio(sig, 2 * e0, 0);
        label = 'E = sigma/(2*eps0)';
        area = 1;
      } else {
        const rho = ratio(q, (4 / 3) * Math.PI * Math.pow(R, 3), 0);
        E = r > R ? k * q / (r * r) : rho * r / (3 * e0);
        label = r > R ? 'outside: E = k*Q/r^2' : 'inside: E = rho*r/(3*eps0)';
        area = 4 * Math.PI * r * r;
      }
      return block([
        'GAUSS LAW FIELD SHAPES',
        bar('GAUSS LAW FIELD SHAPES'),
        `geometry: ${shape}, Q = ${sh(q * 1e9, 3)} nC, r = ${sh(r * 100, 2)} cm`,
        '',
        'Step 1  total flux through any closed surface = Q/eps0',
        `        Phi = ${sh(q * 1e9, 2)}e-9 / 8.854e-12 = ${sh(flux, 2)} V*m`,
        'Step 2  pick a Gaussian surface with the symmetry',
        `        ${label}`,
        'Step 3  evaluate the field',
        `        E = ${sh(E, 2)} V/m`,
        '',
        row('enclosed charge', sh(q * 1e9, 3), 'nC'),
        row('total flux', sh(flux, 1), 'V*m'),
        row('field magnitude', sh(E, 3), 'V/m'),
        row('field direction', q >= 0 ? 'outward' : 'inward', ''),
        row('Gaussian area', sci(area, 4), 'm^2'),
        row('E*r potential scale', sh(E * r, 3), 'V'),
        row('regime', shape === 'sphere' ? (r > R ? 'outside the shell' : 'inside the volume') : 'symmetric exterior', ''),
        '',
        'Choose the surface that matches the symmetry: sphere for a point, cylinder for a line, pillbox for a sheet.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 53  wave pulse on a string                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-wave-pulse',
    group: G,
    cat: 'physics',
    name: 'String Pulse Junction',
    desc: 'Wave speed and reflection/transmission at a change of string impedance.',
    fields: [
      { k: 'tension', l: 'Tension (N)', t: 'number', v: 85 },
      { k: 'mu1', l: 'String 1 linear density (g/m)', t: 'number', v: 4.5 },
      { k: 'mu2', l: 'String 2 linear density (g/m)', t: 'number', v: 12 },
      { k: 'amp', l: 'Pulse amplitude (mm)', t: 'number', v: 8 },
      { k: 'f', l: 'Pulse frequency (Hz)', t: 'number', v: 120 },
    ],
    run: (v) => {
      const T = mag(v.tension, 85);
      const m1 = mag(v.mu1, 4.5) / 1000;
      const m2 = mag(v.mu2, 12) / 1000;
      const A = mag(v.amp, 8) / 1000;
      const f = mag(v.f, 120);
      const c1 = Math.sqrt(T / m1);
      const c2 = Math.sqrt(T / m2);
      const z1 = m1 * c1;
      const z2 = m2 * c2;
      const R = ratio(z1 - z2, z1 + z2, 0);
      const Tr = ratio(2 * z2, z1 + z2, 0);
      const Pr = R * R;
      const Pt = 1 - Pr;
      const lam = ratio(c1, f, 0);
      return block([
        'STRING PULSE JUNCTION',
        bar('STRING PULSE JUNCTION'),
        `tension ${sh(T, 1)} N, mu1 = ${sh(m1 * 1000, 2)} g/m, mu2 = ${sh(m2 * 1000, 2)} g/m`,
        '',
        'Step 1  speed on each side c = sqrt(T/mu)',
        `        c1 = ${sh(c1, 2)} m/s, c2 = ${sh(c2, 2)} m/s`,
        'Step 2  impedance Z = mu*c',
        `        Z1 = ${sh(z1, 4)} kg/s, Z2 = ${sh(z2, 4)} kg/s`,
        'Step 3  amplitude reflection r = (Z1 - Z2)/(Z1 + Z2)',
        `        r = ${sh(R, 4)}, transmitted = ${sh(Tr, 4)}`,
        'Step 4  power split R^2 and 1 - R^2',
        `        reflected ${sh(Pr * 100, 2)} %, transmitted ${sh(Pt * 100, 2)} %`,
        '',
        row('speed on string 1', sh(c1, 2), 'm/s'),
        row('speed on string 2', sh(c2, 2), 'm/s'),
        row('reflection amplitude', sh(R, 4), ''),
        row('reflected amplitude', sh(Math.abs(R) * A * 1000, 3), 'mm'),
        row('transmitted amplitude', sh(Math.abs(Tr) * A * 1000, 3), 'mm'),
        row('reflected power', sh(Pr * 100, 2), '%'),
        row('wavelength on string 1', sh(lam * 100, 2), 'cm'),
        row('phase flip', R < 0 ? 'yes, inverted pulse' : 'no, upright pulse', ''),
        '',
        'A heavier second string flips the reflected pulse; a lighter one returns it upright.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 54  laser cavity                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-laser',
    group: G,
    cat: 'physics',
    name: 'Laser Cavity Designer',
    desc: 'Gain, threshold, beam divergence and longitudinal mode spacing.',
    fields: [
      { k: 'len', l: 'Cavity length (cm)', t: 'number', v: 35 },
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 632.8 },
      { k: 'gain', l: 'Small-signal gain (per m)', t: 'number', v: 0.9 },
      { k: 'loss', l: 'Round-trip loss (%)', t: 'number', v: 2.5 },
      { k: 'mirror', l: 'Output coupler transmission (%)', t: 'number', v: 4 },
      { k: 'waist', l: 'Beam waist (mm)', t: 'number', v: 0.6 },
    ],
    run: (v) => {
      const L = mag(v.len, 35) / 100;
      const lam = mag(v.lam, 632.8) * 1e-9;
      const g0 = mag(v.gain, 0.9);
      const lossPct = clamp(mag(v.loss, 2.5), 0, 99) / 100;
      const ocPct = clamp(mag(v.mirror, 4), 0.01, 99) / 100;
      const w0 = mag(v.waist, 0.6) / 1000;
      const gTh = lossPct + ocPct;
      const margin = g0 * L - gTh;
      const modeSpacing = ratio(2.99792458e8, 2 * L, 0);
      const rayleigh = ratio(Math.PI * w0 * w0, lam, 0);
      const div = ratio(lam, Math.PI * w0, 0);
      const q = ratio(g0, Math.max(1e-6, gTh), 0);
      return block([
        'LASER CAVITY DESIGNER',
        bar('LASER CAVITY DESIGNER'),
        `L = ${sh(L * 100, 1)} cm, lambda = ${sh(lam * 1e9, 1)} nm, waist ${sh(w0 * 1000, 2)} mm`,
        `gain ${sh(g0, 3)} /m, loss ${sh(lossPct * 100, 2)} %, output coupling ${sh(ocPct * 100, 2)} %`,
        '',
        'Step 1  round-trip gain G = g0*2L, threshold needs G > losses',
        `        single-pass gain = ${sh(g0 * L, 4)}`,
        `        threshold loss = ${sh(gTh * 100, 3)} %`,
        'Step 2  gain-to-threshold margin',
        `        margin = ${sh(margin, 4)}`,
        'Step 3  longitudinal mode spacing = c/(2L)',
        `        df = ${sh(modeSpacing / 1e6, 3)} MHz`,
        'Step 4  Gaussian beam divergence theta = lambda/(pi*w0)',
        `        theta = ${sh(div * 1000, 4)} mrad, Rayleigh range ${sh(rayleigh, 3)} m`,
        '',
        row('cavity length', sh(L * 100, 2), 'cm'),
        row('mode spacing', sh(modeSpacing / 1e6, 3), 'MHz'),
        row('modes under 1 GHz', sh(ratio(1e9, modeSpacing, 0), 0), ''),
        row('single-pass gain', sh(g0 * L, 4), ''),
        row('threshold loss', sh(gTh * 100, 3), '%'),
        row('gain margin', sh(margin, 4), ''),
        row('divergence', sh(div * 1000, 4), 'mrad'),
        row('Rayleigh range', sh(rayleigh, 3), 'm'),
        row('photon energy', sh(1.239841984e3 / (lam * 1e9) * 1e0, 3), 'eV'),
        row('lasing status', margin > 0 ? 'above threshold' : 'below threshold', ''),
        '',
        margin > 0 ? 'Gain beats loss, so the cavity can build up coherent oscillation.' : 'Raise pump power or lower the loss until single-pass gain exceeds the threshold.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 55  particle physics                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-particle-physics',
    group: G,
    cat: 'physics',
    name: 'Collision Invariant Mass',
    desc: 'Centre-of-mass energy, invariant mass and threshold for a two-particle collision.',
    fields: [
      { k: 'e1', l: 'Beam energy E1 (GeV)', t: 'number', v: 6.5 },
      { k: 'e2', l: 'Target energy E2 (GeV)', t: 'number', v: 0.938 },
      { k: 'p1', l: 'Beam momentum p1 (GeV/c)', t: 'number', v: 6.47 },
      { k: 'p2', l: 'Target momentum p2 (GeV/c)', t: 'number', v: 0 },
      { k: 'm1', l: 'Projectile mass (GeV)', t: 'number', v: 0.938 },
      { k: 'm2', l: 'Target mass (GeV)', t: 'number', v: 0.938 },
    ],
    run: (v) => {
      const E1 = mag(v.e1, 6.5), E2 = mag(v.e2, 0.938);
      const p1 = mag(v.p1, 6.47), p2 = mag(v.p2, 0);
      const m1 = mag(v.m1, 0.938), m2 = mag(v.m2, 0.938);
      const s = m1 * m1 + m2 * m2 + 2 * (E1 * E2 - p1 * p2);
      const mInv = sq(Math.max(0, s));
      const pCM = 0.5 * sq(Math.max(0, (s - (m1 + m2) * (m1 + m2)) * (s - (m1 - m2) * (m1 - m2)))) / Math.max(1e-6, mInv);
      const gamma = ratio(E1 + E2, Math.max(1e-6, mInv), 0);
      const beta = sq(Math.max(0, 1 - ratio(1, gamma * gamma, 0)));
      const thr = ratio((m1 + m2 + 1.5) * (m1 + m2 + 1.5) - m1 * m1 - m2 * m2, 2 * m2, 0);
      return block([
        'COLLISION INVARIANT MASS',
        bar('COLLISION INVARIANT MASS'),
        `E1 = ${sh(E1, 3)} GeV, E2 = ${sh(E2, 3)} GeV, p1 = ${sh(p1, 3)} GeV/c, p2 = ${sh(p2, 3)} GeV/c`,
        '',
        'Step 1  invariant mass squared s = m1^2 + m2^2 + 2(E1E2 - p1p2)',
        `        s = ${sh(m1, 3)}^2 + ${sh(m2, 3)}^2 + 2*(${sh(E1, 3)}*${sh(E2, 3)} - ${sh(p1, 3)}*${sh(p2, 3)})`,
        `        s = ${sh(s, 4)} GeV^2`,
        'Step 2  invariant mass M = sqrt(s)',
        `        M = ${sh(mInv, 4)} GeV/c^2`,
        'Step 3  boost of the centre-of-mass frame',
        `        gamma = ${sh(gamma, 3)}, beta = ${sh(beta, 4)}`,
        'Step 4  threshold beam energy for 1.5 GeV of new mass',
        `        E_th = ${sh(thr, 3)} GeV`,
        '',
        row('invariant mass', sh(mInv, 4), 'GeV/c^2'),
        row('CM energy', sh(mInv, 4), 'GeV'),
        row('CM momentum', sh(pCM, 4), 'GeV/c'),
        row('boost gamma', sh(gamma, 3), ''),
        row('boost beta', sh(beta, 4), ''),
        row('momentum transfer scale', sh(sq(s), 3), 'GeV'),
        row('threshold energy', sh(thr, 3), 'GeV'),
        row('pair production', mInv > 2 * m1 ? 'kinematically open' : 'below threshold', ''),
        '',
        'Invariant mass is the same in every frame: it is the fingerprint used to identify short-lived particles.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 56  planetary energy balance                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-climate-energy',
    group: G,
    cat: 'physics',
    name: 'Planetary Energy Balance',
    desc: 'Absorbed solar flux, effective temperature and greenhouse offset.',
    fields: [
      { k: 'solar', l: 'Solar constant (W/m^2)', t: 'number', v: 1361 },
      { k: 'albedo', l: 'Albedo (0-1)', t: 'number', v: 0.3 },
      { k: 'emiss', l: 'Emissivity (1 = blackbody)', t: 'number', v: 1 },
      { k: 'gh', l: 'Greenhouse forcing (W/m^2)', t: 'number', v: 150 },
    ],
    run: (v) => {
      const S = mag(v.solar, 1361);
      const a = clamp(mag(v.albedo, 0.3), 0, 1);
      const e = clamp(mag(v.emiss, 1), 0.05, 1);
      const F = mag(v.gh, 150);
      const sig = 5.670374419e-8;
      const absorbed = S * (1 - a) / 4;
      const Te = Math.pow(ratio(absorbed, e * sig, 0), 1 / 4);
      const Ts = Math.pow(ratio(absorbed + F, e * sig, 0), 1 / 4);
      const peak = ratio(2.897771955e-3, Ts, 0);
      return block([
        'PLANETARY ENERGY BALANCE',
        bar('PLANETARY ENERGY BALANCE'),
        `S = ${sh(S, 1)} W/m^2, albedo ${sh(a, 3)}, emissivity ${sh(e, 2)}, forcing ${sh(F, 0)} W/m^2`,
        '',
        'Step 1  absorbed flux = S*(1-a)/4 (sphere averages over 4 pi r^2)',
        `        F_abs = ${sh(S, 1)}*${sh(1 - a, 3)}/4 = ${sh(absorbed, 2)} W/m^2`,
        'Step 2  effective temperature from sigma*T^4 = F_abs',
        `        T_eff = (${sh(absorbed, 2)}/(${sh(e, 2)}*5.670e-8))^(1/4) = ${sh(Te, 1)} K`,
        'Step 3  add greenhouse forcing',
        `        T_surface = ${sh(Ts, 1)} K = ${sh(Ts - 273.15, 1)} C`,
        '',
        row('absorbed flux', sh(absorbed, 2), 'W/m^2'),
        row('effective temperature', sh(Te, 1), 'K'),
        row('surface temperature', sh(Ts, 1), 'K'),
        row('greenhouse offset', sh(Ts - Te, 1), 'K'),
        row('peak emission wavelength', sh(peak * 1e6, 2), 'um'),
        row('outgoing flux', sh(e * sig * Math.pow(Ts, 4), 1), 'W/m^2'),
        row('net imbalance', sh(Math.abs(absorbed + F - e * sig * Math.pow(Ts, 4)) < 0.01 ? 0 : absorbed + F - e * sig * Math.pow(Ts, 4), 2), 'W/m^2'),
        row('equilibrium check', Math.abs(absorbed + F - e * sig * Math.pow(Ts, 4)) < 0.5 ? 'balanced' : 'adjusting', ''),
        row('forcing per CO2 doubling', '3.7', 'W/m^2'),
        '',
        'Doubling CO2 adds about 3.7 W/m^2 of forcing, which this model turns into roughly 1 K of warming per W/m^2 of feedback-adjusted sensitivity.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 57  appliance energy tracker                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-energy-track',
    group: G,
    cat: 'physics',
    name: 'Appliance Energy Tracker',
    desc: 'Daily and annual kWh, running cost and carbon for a powered device.',
    fields: [
      { k: 'power', l: 'Power draw (W)', t: 'number', v: 1500 },
      { k: 'hours', l: 'Hours per day', t: 'number', v: 3.5 },
      { k: 'days', l: 'Days per month', t: 'number', v: 30 },
      { k: 'tariff', l: 'Tariff (currency/kWh)', t: 'number', v: 8.5 },
      { k: 'carbon', l: 'Grid carbon (g CO2/kWh)', t: 'number', v: 710 },
    ],
    run: (v) => {
      const P = mag(v.power, 1500);
      const h = clamp(mag(v.hours, 3.5), 0, 24);
      const d = clamp(mag(v.days, 30), 1, 31);
      const tariff = mag(v.tariff, 8.5);
      const carbon = mag(v.carbon, 710);
      const daily = P * h / 1000;
      const monthly = daily * d;
      const yearly = monthly * 12;
      const cost = monthly * tariff;
      const co2 = yearly * carbon / 1000;
      const kwhPerRupee = ratio(1, tariff, 0);
      return block([
        'APPLIANCE ENERGY TRACKER',
        bar('APPLIANCE ENERGY TRACKER'),
        `${sh(P, 0)} W for ${sh(h, 2)} h/day, ${sh(d, 0)} days/month`,
        `tariff ${sh(tariff, 2)} per kWh, grid ${sh(carbon, 0)} g CO2/kWh`,
        '',
        'Step 1  daily energy = P*h/1000',
        `        E_day = ${sh(P, 0)}*${sh(h, 2)}/1000 = ${sh(daily, 3)} kWh`,
        'Step 2  monthly and annual energy',
        `        E_month = ${sh(monthly, 2)} kWh, E_year = ${sh(yearly, 1)} kWh`,
        'Step 3  cost = E*tariff',
        `        cost_month = ${sh(cost, 2)}, cost_year = ${sh(cost * 12, 2)}`,
        'Step 4  emissions = E_year*carbon',
        `        CO2 = ${sh(co2, 1)} kg per year`,
        '',
        row('daily energy', sh(daily, 3), 'kWh'),
        row('monthly energy', sh(monthly, 2), 'kWh'),
        row('annual energy', sh(yearly, 1), 'kWh'),
        row('monthly cost', sh(cost, 2), 'currency'),
        row('annual cost', sh(cost * 12, 2), 'currency'),
        row('annual emissions', sh(co2, 1), 'kg CO2'),
        row('energy per unit currency', sh(kwhPerRupee, 3), 'kWh'),
        row('solar offset needed', sh(yearly / 365 / 4.2, 2), 'kWp'),
        '',
        'Shifting one hour of heavy draw to off-peak or solar can cut both the bill and the evening peak load.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 58  relative motion                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-relative-motion',
    group: G,
    cat: 'physics',
    name: 'Relative Motion Solver',
    desc: 'Relative velocity vector, closing speed and time to intercept.',
    fields: [
      { k: 'v1', l: 'Object A speed (m/s)', t: 'number', v: 12 },
      { k: 'h1', l: 'A heading (deg from north)', t: 'number', v: 30 },
      { k: 'v2', l: 'Object B speed (m/s)', t: 'number', v: 9 },
      { k: 'h2', l: 'B heading (deg)', t: 'number', v: 210 },
      { k: 'sep', l: 'Separation (m)', t: 'number', v: 240 },
    ],
    run: (v) => {
      const v1 = mag(v.v1, 12), v2 = mag(v.v2, 9);
      const h1 = v0(v.h1, 30), h2 = v0(v.h2, 210);
      const sep = mag(v.sep, 240);
      const ax = v1 * Math.sin(rad(h1)), ay = v1 * Math.cos(rad(h1));
      const bx = v2 * Math.sin(rad(h2)), by = v2 * Math.cos(rad(h2));
      const rx = ax - bx, ry = ay - by;
      const rel = sq(rx * rx + ry * ry);
      const bearing = (deg(Math.atan2(rx, ry)) + 360) % 360;
      const headOn = Math.abs(((h1 - h2) % 360 + 540) % 360 - 180);
      const closing = Math.abs(v1 - v2 * Math.cos(rad(headOn)));
      const tti = ratio(sep, Math.max(1e-6, closing), 0);
      return block([
        'RELATIVE MOTION SOLVER',
        bar('RELATIVE MOTION SOLVER'),
        `A: ${sh(v1, 2)} m/s on ${sh(h1, 1)} deg, B: ${sh(v2, 2)} m/s on ${sh(h2, 1)} deg`,
        `initial separation ${sh(sep, 1)} m`,
        '',
        'Step 1  resolve both velocities into east and north components',
        `        A = (${sh(ax, 3)}, ${sh(ay, 3)}), B = (${sh(bx, 3)}, ${sh(by, 3)}) m/s`,
        'Step 2  relative velocity v_rel = v_A - v_B',
        `        v_rel = (${sh(rx, 3)}, ${sh(ry, 3)}) m/s`,
        'Step 3  magnitude and bearing',
        `        |v_rel| = ${sh(rel, 3)} m/s at ${sh(bearing, 1)} deg`,
        'Step 4  closing speed along the line of sight',
        `        v_close = ${sh(closing, 3)} m/s, time to meet = ${sh(tti, 2)} s`,
        '',
        row('relative speed', sh(rel, 3), 'm/s'),
        row('relative bearing', sh(bearing, 1), 'deg'),
        row('angle between tracks', sh(headOn, 1), 'deg'),
        row('closing speed', sh(closing, 3), 'm/s'),
        row('time to closest approach', sh(tti, 2), 's'),
        row('A component east', sh(ax, 3), 'm/s'),
        row('B component east', sh(bx, 3), 'm/s'),
        row('collision course', headOn > 170 ? 'yes, near head-on' : headOn < 20 ? 'overtaking' : 'crossing', ''),
        '',
        'Relative velocity is what matters for impact: two aircraft on crossing tracks can close faster than either one flies.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 59  motion graphs                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-motion-graphs',
    group: G,
    cat: 'physics',
    name: 'Motion Graph Sampler',
    desc: 'Position and velocity table for constant acceleration motion.',
    fields: [
      { k: 'u', l: 'Initial speed (m/s)', t: 'number', v: 4 },
      { k: 'a', l: 'Acceleration (m/s^2)', t: 'number', v: 2.4 },
      { k: 't', l: 'Total time (s)', t: 'number', v: 6 },
      { k: 's0', l: 'Start position (m)', t: 'number', v: 0 },
    ],
    run: (v) => {
      const u = v0(v.u, 4);
      const a = v0(v.a, 2.4);
      const t = mag(v.t, 6);
      const s0 = v0(v.s0, 0);
      const s = (tt) => s0 + u * tt + 0.5 * a * tt * tt;
      const vel = (tt) => u + a * tt;
      const rowsT = [];
      const step = t / 5;
      for (let i = 0; i <= 5; i += 1) {
        const tt = i * step;
        rowsT.push(`  t=${sh(tt, 1)} s   s=${sh(s(tt), 2)} m   v=${sh(vel(tt), 2)} m/s`);
      }
      const sTot = s(t) - s0;
      const vAvg = ratio(sTot, t, 0);
      const vFinal = vel(t);
      const tStop = a < 0 ? ratio(-u, a, 0) : 0;
      return block([
        'MOTION GRAPH SAMPLER',
        bar('MOTION GRAPH SAMPLER'),
        `u = ${sh(u, 2)} m/s, a = ${sh(a, 2)} m/s^2, t = ${sh(t, 1)} s, s0 = ${sh(s0, 2)} m`,
        '',
        'Equations used',
        '  s(t) = s0 + u*t + 1/2*a*t^2',
        '  v(t) = u + a*t',
        '',
        'Sampled table',
        ...rowsT,
        '',
        row('displacement', sh(sTot, 3), 'm'),
        row('final speed', sh(vFinal, 3), 'm/s'),
        row('average velocity', sh(vAvg, 3), 'm/s'),
        row('acceleration', sh(a, 2), 'm/s^2'),
        row('stopping time', a < 0 && tStop < 1e6 ? sh(tStop, 2) : 'not stopping', a < 0 && tStop < 1e6 ? 's' : ''),
        row('kinetic energy change per kg', sh(0.5 * (vFinal * vFinal - u * u), 2), 'J/kg'),
        row('shape of s-t graph', a === 0 ? 'straight line' : a > 0 ? 'parabola opening up' : 'parabola opening down', ''),
        row('shape of v-t graph', 'straight line with slope a', ''),
        '',
        'The area under the v-t graph equals displacement; the slope of the v-t graph is acceleration.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 60  normal modes                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-normal-modes',
    group: G,
    cat: 'physics',
    name: 'Harmonic Series Builder',
    desc: 'String and air-column harmonics, beat frequencies and timbre spacing.',
    fields: [
      { k: 'len', l: 'Length (m)', t: 'number', v: 0.65 },
      { k: 'tension', l: 'Tension (N)', t: 'number', v: 110 },
      { k: 'mu', l: 'Linear density (g/m)', t: 'number', v: 3.8 },
      { k: 'harm', l: 'Harmonics to list', t: 'number', v: 6 },
      { k: 'end', l: 'Boundary', t: 'select', v: 'both-ends', opts: ['both-ends', 'one-end', 'both-open'] },
    ],
    run: (v) => {
      const L = mag(v.len, 0.65);
      const T = mag(v.tension, 110);
      const mu = mag(v.mu, 3.8) / 1000;
      const nMax = Math.round(clamp(mag(v.harm, 6), 1, 12));
      const end = String(v.end || 'both-ends');
      const c = Math.sqrt(T / mu);
      const base = end === 'both-open' ? c / (2 * L) : end === 'one-end' ? c / (4 * L) : c / (2 * L);
      const list = [];
      let prev = 0;
      let beat = 0;
      for (let n = 1; n <= nMax; n += 1) {
        const fn = end === 'one-end' ? base * (2 * n - 1) : base * n;
        if (n === 2 && prev > 0) beat = fn - prev;
        list.push(`  n=${String(n).padStart(2, '0')}   f = ${sh(fn, 2)} Hz   lambda = ${sh(ratio(c, fn, 0) * 100, 2)} cm`);
        prev = fn;
      }
      return block([
        'HARMONIC SERIES BUILDER',
        bar('HARMONIC SERIES BUILDER'),
        `L = ${sh(L, 3)} m, T = ${sh(T, 1)} N, mu = ${sh(mu * 1000, 2)} g/m, boundary: ${end}`,
        '',
        'Step 1  wave speed c = sqrt(T/mu)',
        `        c = sqrt(${sh(T, 1)}/${sh(mu, 4)}) = ${sh(c, 2)} m/s`,
        'Step 2  fundamental',
        end === 'one-end' ? `        f1 = c/(4L) = ${sh(base, 2)} Hz` : `        f1 = c/(2L) = ${sh(base, 2)} Hz`,
        'Step 3  higher modes',
        ...list,
        '',
        row('wave speed', sh(c, 2), 'm/s'),
        row('fundamental', sh(base, 2), 'Hz'),
        row('highest listed', sh(prev, 2), 'Hz'),
        row('nearest semitone ratio', sh(Math.pow(2, 1 / 12), 4), ''),
        row('interval n=1 to n=2', sh(beat, 2), 'Hz'),
        row('overtone series', end === 'one-end' ? 'odd harmonics only' : 'all integer harmonics', ''),
        '',
        end === 'one-end' ? 'A closed pipe sounds the odd series, an octave lower than the open pipe of the same length.' : 'Fixed ends force a node at each end, giving the full integer harmonic series.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 61  telescope                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-telescope',
    group: G,
    cat: 'physics',
    name: 'Telescope Capability Card',
    desc: 'Magnification, resolution, exit pupil and limiting magnitude.',
    fields: [
      { k: 'aperture', l: 'Aperture (mm)', t: 'number', v: 200 },
      { k: 'fl', l: 'Focal length (mm)', t: 'number', v: 1200 },
      { k: 'eyepiece', l: 'Eyepiece focal (mm)', t: 'number', v: 10 },
      { k: 'afov', l: 'Eyepiece apparent FOV (deg)', t: 'number', v: 52 },
      { k: 'pupil', l: 'Observer pupil (mm)', t: 'number', v: 7 },
    ],
    run: (v) => {
      const D = mag(v.aperture, 200);
      const fl = mag(v.fl, 1200);
      const fe = mag(v.eyepiece, 10);
      const afov = mag(v.afov, 52);
      const pupil = mag(v.pupil, 7);
      const magX = ratio(fl, fe, 0);
      const fnum = ratio(fl, D, 0);
      const dawes = ratio(116, D, 0);
      const exitP = ratio(D, magX, 0);
      const tfov = ratio(afov, magX, 0);
      const limMag = 2.7 + 5 * l10(Math.max(1, D / 10));
      const maxUseful = 2 * D;
      return block([
        'TELESCOPE CAPABILITY CARD',
        bar('TELESCOPE CAPABILITY CARD'),
        `aperture ${sh(D, 0)} mm, focal length ${sh(fl, 0)} mm, eyepiece ${sh(fe, 1)} mm`,
        '',
        'Step 1  magnification M = f_objective/f_eyepiece',
        `        M = ${sh(fl, 0)}/${sh(fe, 1)} = ${sh(magX, 1)}x`,
        'Step 2  Dawes limit theta = 116/D (arcsec, D in mm)',
        `        theta = ${sh(dawes, 3)} arcsec`,
        'Step 3  exit pupil = D/M, should not exceed the eye pupil',
        `        exit pupil = ${sh(exitP, 3)} mm`,
        'Step 4  true field = apparent field / M',
        `        TFOV = ${sh(tfov, 3)} deg = ${sh(tfov * 60, 1)} arcmin`,
        '',
        row('magnification', sh(magX, 1), 'x'),
        row('focal ratio', 'f/' + sh(fnum, 1), ''),
        row('Dawes resolution', sh(dawes, 3), 'arcsec'),
        row('Rayleigh resolution', sh(ratio(138, D, 0), 3), 'arcsec'),
        row('exit pupil', sh(exitP, 3), 'mm'),
        row('true field of view', sh(tfov * 60, 1), 'arcmin'),
        row('limiting magnitude', sh(limMag, 2), 'mag'),
        row('max useful magnification', sh(maxUseful, 0), 'x'),
        row('light grasp vs 7 mm eye', sh(ratio(D * D, 49, 0), 0), 'x'),
        '',
        exitP > pupil ? 'Exit pupil is wider than the eye: light is wasted, lower the magnification.' : 'Exit pupil fits the eye, so all collected light can enter.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 62  hydrogen atom                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-hydrogen-atom',
    group: G,
    cat: 'physics',
    name: 'Hydrogen Line Finder',
    desc: 'Rydberg transition energy, wavelength and series name for hydrogen.',
    fields: [
      { k: 'n1', l: 'Lower level n1', t: 'number', v: 2 },
      { k: 'n2', l: 'Upper level n2', t: 'number', v: 4 },
      { k: 'z', l: 'Nuclear charge Z', t: 'number', v: 1 },
    ],
    run: (v) => {
      const n1 = Math.round(clamp(mag(v.n1, 2), 1, 12));
      const n2 = Math.round(clamp(mag(v.n2, 4), 2, 12));
      const lo = Math.min(n1, n2), hi = Math.max(n1, n2);
      const Z = clamp(mag(v.z, 1), 1, 10);
      const R = 1.0973731568e7;
      const inv = R * Z * Z * (ratio(1, lo * lo, 0) - ratio(1, hi * hi, 0));
      const lamM = ratio(1, inv, 0);
      const E = 13.605693 * Z * Z * (ratio(1, lo * lo, 0) - ratio(1, hi * hi, 0));
      const series = lo === 1 ? 'Lyman (UV)' : lo === 2 ? 'Balmer (visible)' : lo === 3 ? 'Paschen (IR)' : lo === 4 ? 'Brackett (IR)' : 'higher infrared';
      const r = 5.29177210903e-11;
      const vOrb = ratio(Z * 2.1876912636e6, lo, 0);
      return block([
        'HYDROGEN LINE FINDER',
        bar('HYDROGEN LINE FINDER'),
        `transition n=${sh(hi, 0)} -> n=${sh(lo, 0)}, Z = ${sh(Z, 0)}`,
        '',
        'Step 1  1/lambda = R*Z^2*(1/n1^2 - 1/n2^2)',
        `        1/lambda = 1.097e7*${sh(Z, 0)}^2*(${sh(ratio(1, lo * lo, 0), 5)} - ${sh(ratio(1, hi * hi, 0), 5)})`,
        `        1/lambda = ${sci(inv, 5)} 1/m`,
        'Step 2  lambda = 1/(1/lambda)',
        `        lambda = ${sci(lamM, 5)} m = ${sh(lamM * 1e9, 2)} nm`,
        'Step 3  energy from the Rydberg constant',
        `        dE = ${sh(E, 4)} eV`,
        '',
        row('wavelength', sh(lamM * 1e9, 2), 'nm'),
        row('photon energy', sh(E, 4), 'eV'),
        row('frequency', sci(ratio(2.99792458e8, lamM, 0), 4), 'Hz'),
        row('series', series, ''),
        row('ionisation from n1', sh(13.605693 * Z * Z / (lo * lo), 3), 'eV'),
        row('orbit radius n1', sci(r * lo * lo / Z, 4), 'm'),
        row('electron speed n1', sci(vOrb / 2.99792458e8, 4), 'c'),
        row('region', lamM * 1e9 < 380 ? 'ultraviolet' : lamM * 1e9 > 750 ? 'infrared' : 'visible', ''),
        '',
        'Larger jumps emit shorter wavelengths: the Lyman series sits entirely in the ultraviolet.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 63  x-ray tube                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-xray',
    group: G,
    cat: 'physics',
    name: 'X-ray Tube Output',
    desc: 'Cut-off wavelength, K-alpha line and Bragg angle from tube voltage.',
    fields: [
      { k: 'kV', l: 'Tube voltage (kV)', t: 'number', v: 45 },
      { k: 'Z', l: 'Target atomic number', t: 'number', v: 29 },
      { k: 'current', l: 'Tube current (mA)', t: 'number', v: 12 },
      { k: 'crystal', l: 'Crystal d-spacing (nm)', t: 'number', v: 0.2014 },
    ],
    run: (v) => {
      const kV = mag(v.kV, 45);
      const Z = clamp(mag(v.Z, 29), 1, 92);
      const mA = mag(v.current, 12);
      const d = mag(v.crystal, 0.2014);
      const lamMin = ratio(1240, kV * 1000, 0);
      const fMax = ratio(2.99792458e8, lamMin * 1e-9, 0);
      const lamKa = ratio(1, (Z - 1) * (Z - 1) * 1.097e7 * (ratio(1, 1, 0) - ratio(1, 4, 0)), 0) * 1e9;
      const sinT = ratio(clamp(lamKa, 0.01, 5), 2 * d, 0);
      const theta = asinDeg(sinT);
      const power = kV * mA / 1000;
      const eff = clamp(1.1e-6 * Z * kV, 0, 1) * 100;
      return block([
        'X-RAY TUBE OUTPUT',
        bar('X-RAY TUBE OUTPUT'),
        `${sh(kV, 1)} kV tube, Z = ${sh(Z, 0)} target, ${sh(mA, 1)} mA beam`,
        '',
        'Step 1  Duane-Hunt limit lambda_min = 1240/V (nm, V in volts)',
        `        lambda_min = 1240/${sh(kV * 1000, 0)} nm = ${sh(lamMin, 5)} nm`,
        'Step 2  K-alpha wavelength from Moseley law',
        `        lambda_Kalpha ~ ${sh(lamKa, 4)} nm`,
        'Step 3  Bragg angle for that line',
        `        sin(theta) = ${sh(lamKa, 4)}/(2*${sh(d, 4)}) = ${sh(sinT, 4)}`,
        `        theta = ${sh(theta, 3)} deg`,
        '',
        row('cut-off wavelength', sh(lamMin, 4), 'nm'),
        row('cut-off frequency', sci(fMax, 4), 'Hz'),
        row('cut-off energy', sh(kV, 2), 'keV'),
        row('K-alpha wavelength', sh(lamKa, 4), 'nm'),
        row('Bragg angle', sh(theta, 3), 'deg'),
        row('tube power', sh(power, 2), 'kW'),
        row('X-ray conversion efficiency', sh(eff, 3), '%'),
        row('heat load', sh(power * (1 - eff / 100), 2), 'kW'),
        '',
        sinT > 1 ? 'Bragg condition cannot be met: this crystal cannot diffract that line, choose a larger d.' : 'Longer tube voltage pushes the cut-off to shorter wavelengths but leaves the K lines fixed.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 64  Coriolis                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-coriolis',
    group: G,
    cat: 'physics',
    name: 'Coriolis Deflection Desk',
    desc: 'Coriolis acceleration, deflection per kilometre and Rossby radius.',
    fields: [
      { k: 'lat', l: 'Latitude (deg)', t: 'number', v: 25 },
      { k: 'speed', l: 'Speed (m/s)', t: 'number', v: 15 },
      { k: 'dist', l: 'Travel distance (km)', t: 'number', v: 100 },
      { k: 'fcor', l: 'Coriolis parameter check (1e-5/s)', t: 'number', v: 5.9 },
      { k: 'depth', l: 'Fluid depth (m)', t: 'number', v: 500 },
    ],
    run: (v) => {
      const lat = clamp(v0(v.lat, 25), -89, 89);
      const u = mag(v.speed, 15);
      const L = mag(v.dist, 100) * 1000;
      const depth = mag(v.depth, 500);
      const omega = 7.2921159e-5;
      const f = 2 * omega * Math.sin(rad(lat));
      const ac = 2 * omega * u * Math.sin(rad(lat));
      const t = ratio(L, u, 0);
      const defl = 0.5 * Math.abs(ac) * t * t;
      const rossby = ratio(Math.sqrt(9.81 * depth), Math.abs(f) || 1e-6, 0);
      return block([
        'CORIOLIS DEFLECTION DESK',
        bar('CORIOLIS DEFLECTION DESK'),
        `latitude ${sh(lat, 2)} deg, speed ${sh(u, 2)} m/s, travel ${sh(L / 1000, 1)} km, depth ${sh(depth, 0)} m`,
        '',
        'Step 1  Coriolis parameter f = 2*Omega*sin(latitude)',
        `        f = 2*7.292e-5*sin(${sh(lat, 2)}) = ${sci(f, 4)} 1/s`,
        'Step 2  acceleration a = 2*Omega*v*sin(latitude)',
        `        a = ${sci(ac, 4)} m/s^2`,
        'Step 3  deflection d = 1/2*a*t^2 with t = L/v',
        `        t = ${sh(t, 1)} s, d = ${sh(defl, 2)} m`,
        'Step 4  Rossby deformation radius sqrt(g*H)/|f|',
        `        L_R = ${sh(rossby / 1000, 1)} km`,
        '',
        row('Coriolis parameter', sci(f, 4), '1/s'),
        row('Coriolis acceleration', sci(ac, 4), 'm/s^2'),
        row('deflection', sh(defl, 2), 'm'),
        row('deflection per 100 km', sh(ratio(defl, L / 1000, 0) * 100, 2), 'm'),
        row('Rossby radius', sh(rossby / 1000, 1), 'km'),
        row('inertial period', sh(ratio(2 * Math.PI, Math.abs(f) || 1e-6, 0) / 3600, 2), 'h'),
        row('hemisphere', lat >= 0 ? 'northern (deflects right)' : 'southern (deflects left)', ''),
        row('Rossby number u/(f*L)', sh(ratio(u, Math.abs(f) * L, 0), 4), ''),
        '',
        'Coriolis force does no work: it turns the path, it never changes the speed.',
        defl > L ? 'Deflection exceeds the distance travelled, so this small-angle estimate is only indicative.' : '',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 65  vehicle dynamics                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-vehicle-dynamics',
    group: G,
    cat: 'physics',
    name: 'Vehicle Performance Run',
    desc: 'Drag, rolling resistance, tractive force and acceleration of a car.',
    fields: [
      { k: 'mass', l: 'Mass (kg)', t: 'number', v: 1450 },
      { k: 'power', l: 'Engine power (kW)', t: 'number', v: 110 },
      { k: 'cd', l: 'Drag coefficient', t: 'number', v: 0.31 },
      { k: 'area', l: 'Frontal area (m^2)', t: 'number', v: 2.2 },
      { k: 'speed', l: 'Speed (km/h)', t: 'number', v: 100 },
      { k: 'crr', l: 'Rolling resistance', t: 'number', v: 0.012 },
    ],
    run: (v) => {
      const m = mag(v.mass, 1450);
      const P = mag(v.power, 110) * 1000;
      const cd = mag(v.cd, 0.31);
      const A = mag(v.area, 2.2);
      const speed = mag(v.speed, 100) / 3.6;
      const crr = mag(v.crr, 0.012);
      const rho = 1.225;
      const drag = 0.5 * rho * cd * A * speed * speed;
      const roll = crr * m * 9.81;
      const total = drag + roll;
      const wheelP = total * speed;
      const availT = ratio(P, speed, 0);
      const accel = ratio(availT - total, m, 0);
      const vMax = Math.cbrt(ratio(P, 0.5 * rho * cd * A, 0));
      const zeroTo100 = ratio(100 / 3.6, Math.max(0.1, accel), 0);
      return block([
        'VEHICLE PERFORMANCE RUN',
        bar('VEHICLE PERFORMANCE RUN'),
        `${sh(m, 0)} kg, ${sh(P / 1000, 1)} kW, Cd ${sh(cd, 2)}, A ${sh(A, 2)} m^2, at ${sh(speed * 3.6, 0)} km/h`,
        '',
        'Step 1  aerodynamic drag F_d = 1/2*rho*Cd*A*v^2',
        `        F_d = 0.5*1.225*${sh(cd, 2)}*${sh(A, 2)}*${sh(speed, 2)}^2 = ${sh(drag, 1)} N`,
        'Step 2  rolling resistance F_r = Crr*m*g',
        `        F_r = ${sh(crr, 3)}*${sh(m, 0)}*9.81 = ${sh(roll, 1)} N`,
        'Step 3  tractive force available F = P/v',
        `        F_avail = ${sh(P / 1000, 0)} kW / ${sh(speed, 2)} m/s = ${sh(availT, 1)} N`,
        'Step 4  surplus force gives acceleration',
        `        a = (${sh(availT, 1)} - ${sh(total, 1)})/${sh(m, 0)} = ${sh(accel, 3)} m/s^2`,
        '',
        row('drag force', sh(drag, 1), 'N'),
        row('rolling resistance', sh(roll, 1), 'N'),
        row('total road load', sh(total, 1), 'N'),
        row('power at wheels', sh(wheelP / 1000, 2), 'kW'),
        row('available tractive force', sh(availT, 1), 'N'),
        row('acceleration', sh(accel, 3), 'm/s^2'),
        row('theoretical top speed', sh(vMax * 3.6, 1), 'km/h'),
        row('0-100 km/h estimate', sh(zeroTo100, 1), 's'),
        row('specific power', sh(ratio(P / 1000, m / 1000, 0), 1), 'kW/tonne'),
        '',
        accel < 0 ? 'Road load exceeds available thrust at this speed: the car cannot hold it.' : 'Surplus thrust is positive, so the car can still accelerate.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 66  Magnus effect                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-magnus',
    group: G,
    cat: 'physics',
    name: 'Magnus Curve Ball',
    desc: 'Spin-induced lift, lateral deflection and flight time of a ball.',
    fields: [
      { k: 'radius', l: 'Ball radius (mm)', t: 'number', v: 36 },
      { k: 'speed', l: 'Speed (m/s)', t: 'number', v: 28 },
      { k: 'spin', l: 'Spin rate (rpm)', t: 'number', v: 2400 },
      { k: 'mass', l: 'Mass (g)', t: 'number', v: 156 },
      { k: 'dist', l: 'Flight distance (m)', t: 'number', v: 18 },
    ],
    run: (v) => {
      const r = mag(v.radius, 36) / 1000;
      const u = mag(v.speed, 28);
      const rpm = mag(v.spin, 2400);
      const m = mag(v.mass, 156) / 1000;
      const D = mag(v.dist, 18);
      const rho = 1.225;
      const A = Math.PI * r * r;
      const w = rpm * 2 * Math.PI / 60;
      const cl = clamp(0.35 * ratio(w * r, u, 0), 0, 0.6);
      const lift = 0.5 * rho * cl * A * u * u;
      const t = ratio(D, u, 0);
      const defl = 0.5 * ratio(lift, m, 0) * t * t;
      const spinRatio = ratio(w * r, u, 0);
      const re = ratio(rho * u * 2 * r, 1.81e-5, 0);
      return block([
        'MAGNUS CURVE BALL',
        bar('MAGNUS CURVE BALL'),
        `r = ${sh(r * 1000, 1)} mm, ${sh(u, 1)} m/s, ${sh(rpm, 0)} rpm, ${sh(m * 1000, 0)} g over ${sh(D, 1)} m`,
        '',
        'Step 1  spin ratio S = omega*r/v',
        `        S = ${sh(w, 1)}*${sh(r, 3)}/${sh(u, 1)} = ${sh(spinRatio, 4)}`,
        'Step 2  lift coefficient estimate C_L ~ 0.35*S',
        `        C_L = ${sh(cl, 4)}`,
        'Step 3  lift F = 1/2*rho*C_L*A*v^2',
        `        A = ${sci(A, 4)} m^2, F = ${sh(lift, 4)} N`,
        'Step 4  lateral deflection d = 1/2*(F/m)*t^2',
        `        t = ${sh(t, 3)} s, d = ${sh(defl * 100, 3)} cm`,
        '',
        row('spin ratio', sh(spinRatio, 4), ''),
        row('lift coefficient', sh(cl, 4), ''),
        row('lift force', sh(lift, 4), 'N'),
        row('side acceleration', sh(ratio(lift, m, 0), 3), 'm/s^2'),
        row('flight time', sh(t, 3), 's'),
        row('lateral deflection', sh(defl * 100, 3), 'cm'),
        row('Reynolds number', sci(re, 3), ''),
        row('gravity drop', sh(0.5 * 9.81 * t * t * 100, 1), 'cm'),
        row('deflection vs gravity drop', sh(ratio(defl, 0.5 * 9.81 * t * t, 0), 3), ''),
        '',
        'A spinning ball drags air around it; the pressure difference pushes it toward the faster side.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 67  atmosphere                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-atmosphere',
    group: G,
    cat: 'physics',
    name: 'Atmosphere Profile Probe',
    desc: 'Pressure, density, temperature and sound speed at altitude.',
    fields: [
      { k: 'alt', l: 'Altitude (km)', t: 'number', v: 3.5 },
      { k: 'seaT', l: 'Sea-level temperature (K)', t: 'number', v: 288.15 },
      { k: 'seaP', l: 'Sea-level pressure (kPa)', t: 'number', v: 101.325 },
      { k: 'lapse', l: 'Lapse rate (K/km)', t: 'number', v: 6.5 },
    ],
    run: (v) => {
      const h = mag(v.alt, 3.5) * 1000;
      const T0 = Math.max(100, mag(v.seaT, 288.15));
      const P0 = mag(v.seaP, 101.325) * 1000;
      const lapse = mag(v.lapse, 6.5) / 1000;
      const g = 9.80665, R = 287.05;
      const T = Math.max(120, T0 - lapse * h);
      const P = lapse > 0 ? P0 * Math.pow(ratio(T, T0, 1), g / (R * lapse)) : P0 * Math.exp(-g * h / (R * T0));
      const rho = ratio(P, R * T, 0);
      const c = Math.sqrt(1.4 * R * T);
      const scaleH = ratio(R * T, g, 0);
      return block([
        'ATMOSPHERE PROFILE PROBE',
        bar('ATMOSPHERE PROFILE PROBE'),
        `altitude ${sh(h / 1000, 2)} km, sea level ${sh(T0, 2)} K and ${sh(P0 / 1000, 2)} kPa, lapse ${sh(lapse * 1000, 2)} K/km`,
        '',
        'Step 1  temperature T = T0 - L*h',
        `        T = ${sh(T0, 2)} - ${sh(lapse * 1000, 2)}*${sh(h / 1000, 2)}/1000 = ${sh(T, 2)} K`,
        'Step 2  pressure with a constant lapse rate',
        `        P = P0*(T/T0)^(g/(R*L)) = ${sh(P / 1000, 3)} kPa`,
        'Step 3  density rho = P/(R*T)',
        `        rho = ${sh(rho, 4)} kg/m^3`,
        'Step 4  speed of sound c = sqrt(1.4*R*T)',
        `        c = ${sh(c, 2)} m/s`,
        '',
        row('static temperature', sh(T, 2), 'K'),
        row('static pressure', sh(P / 1000, 3), 'kPa'),
        row('density', sh(rho, 4), 'kg/m^3'),
        row('speed of sound', sh(c, 2), 'm/s'),
        row('scale height', sh(scaleH, 1), 'm'),
        row('density ratio to sea level', sh(ratio(rho, ratio(P0, R * T0, 0), 0), 4), ''),
        row('pressure deficit', sh(ratio(P0 - P, 1000, 0), 2), 'kPa'),
        row('ISA deviation', sh(T - (T0 - 0.0065 * h), 2), 'K'),
        '',
        h > 11000 ? 'Above the troposphere the constant-lapse model breaks down; use the layered ISA.' : 'Within the troposphere the linear lapse model is a good fit.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 68  water waves                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-water-waves',
    group: G,
    cat: 'physics',
    name: 'Water Wave Dispersion',
    desc: 'Deep and shallow water wavelengths, phase and group speeds.',
    fields: [
      { k: 'period', l: 'Wave period (s)', t: 'number', v: 8 },
      { k: 'depth', l: 'Water depth (m)', t: 'number', v: 12 },
      { k: 'amp', l: 'Wave height (m)', t: 'number', v: 1.4 },
    ],
    run: (v) => {
      const T = mag(v.period, 8);
      const d = mag(v.depth, 12);
      const H = mag(v.amp, 1.4);
      const g = 9.81;
      const deepLam = ratio(g * T * T, 2 * Math.PI, 0);
      let lam = deepLam;
      for (let i = 0; i < 60; i += 1) {
        const next = deepLam * Math.tanh(ratio(2 * Math.PI * d, Math.max(1e-6, lam), 0));
        const diff = Math.abs(next - lam);
        lam = next;
        if (diff < 1e-9) break;
      }
      const kh = ratio(2 * Math.PI * d, lam, 0);
      const shallow = kh < Math.PI / 10;
      const c = ratio(lam, T, 0);
      const nFactor = 0.5 * (1 + ratio(2 * kh, Math.sinh(Math.min(20, 2 * kh)), 0));
      const cg = c * clamp(nFactor, 0.5, 1);
      const steep = ratio(H, lam, 0);
      return block([
        'WATER WAVE DISPERSION',
        bar('WATER WAVE DISPERSION'),
        `period ${sh(T, 2)} s, depth ${sh(d, 1)} m, wave height ${sh(H, 2)} m`,
        '',
        'Step 1  deep-water wavelength lambda_0 = g*T^2/(2*pi)',
        `        lambda_0 = 9.81*${sh(T, 1)}^2/6.283 = ${sh(deepLam, 2)} m`,
        'Step 2  finite-depth dispersion omega^2 = g*k*tanh(k*d)',
        `        k*d = ${sh(kh, 3)} -> ${sh(d, 1)} m is ${sh(ratio(d, lam, 0), 3)} wavelengths deep`,
        `        lambda = ${sh(lam, 2)} m`,
        'Step 3  phase speed c = lambda/T',
        `        c = ${sh(c, 2)} m/s`,
        'Step 4  group speed c_g = n*c with n = 1/2*(1 + 2kd/sinh(2kd))',
        `        n = ${sh(nFactor, 4)}, c_g = ${sh(cg, 2)} m/s`,
        '',
        row('wavelength', sh(lam, 2), 'm'),
        row('phase speed', sh(c, 2), 'm/s'),
        row('group speed', sh(cg, 2), 'm/s'),
        row('relative depth d/lambda', sh(ratio(d, lam, 0), 3), ''),
        row('regime', shallow ? 'shallow water' : kh > Math.PI ? 'deep water' : 'intermediate', ''),
        row('wave steepness H/lambda', sh(steep, 4), ''),
        row('breaking limit H/lambda 1/7', sh(1 / 7, 4), ''),
        row('energy flux proxy', sh(0.125 * 1025 * 9.81 * H * H * cg / 1000, 2), 'kW/m'),
        '',
        steep > 1 / 7 ? 'Steepness exceeds 1/7: the crest breaks and the wave loses energy as white water.' : 'Wave is stable and will not break in open water.',
        shallow ? 'In shallow water speed depends only on depth: sqrt(g*d).' : 'In deep water group speed is half the phase speed.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 69  seismology                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-seismology',
    group: G,
    cat: 'physics',
    name: 'Seismic Event Analyser',
    desc: 'Energy, amplitude ratio and distance from a magnitude and S-P lag.',
    fields: [
      { k: 'mag', l: 'Magnitude', t: 'number', v: 5.2 },
      { k: 'lag', l: 'S-P lag (s)', t: 'number', v: 14 },
      { k: 'depth', l: 'Focus depth (km)', t: 'number', v: 12 },
      { k: 'amp', l: 'P amplitude (mm)', t: 'number', v: 0.8 },
    ],
    run: (v) => {
      const M = clamp(mag(v.mag, 5.2), 0, 9.9);
      const lag = mag(v.lag, 14);
      const depth = mag(v.depth, 12);
      const amp = mag(v.amp, 0.8);
      const energy = Math.pow(10, 1.5 * M + 4.8);
      const dist = lag * 8.0;
      const hyp = Math.sqrt(dist * dist + depth * depth);
      const ratioAmp = Math.pow(10, M);
      const tS = ratio(hyp, 3.5, 0);
      const tP = ratio(hyp, 6.1, 0);
      const mmi = 3.0 + 1.5 * M - 3.0 * l10(Math.max(5, hyp));
      return block([
        'SEISMIC EVENT ANALYSER',
        bar('SEISMIC EVENT ANALYSER'),
        `magnitude ${sh(M, 2)}, S-P lag ${sh(lag, 1)} s, depth ${sh(depth, 1)} km`,
        '',
        'Step 1  energy from the Gutenberg-Richter relation',
        `        log10(E) = 1.5*M + 4.8 = ${sh(1.5 * M + 4.8, 3)}`,
        `        E = ${sci(energy, 4)} J`,
        'Step 2  epicentral distance from the S-P lag (8 km per second)',
        `        d = 8*${sh(lag, 1)} = ${sh(dist, 1)} km`,
        'Step 3  slant distance to the focus',
        `        hypocentre distance = ${sh(hyp, 1)} km`,
        'Step 4  body-wave arrival times',
        `        t_P = ${sh(tP, 2)} s, t_S = ${sh(tS, 2)} s`,
        '',
        row('energy', sci(energy, 4), 'J'),
        row('energy in tonnes TNT', sh(energy / 4.184e9, 2), 't'),
        row('epicentral distance', sh(dist, 1), 'km'),
        row('hypocentral distance', sh(hyp, 1), 'km'),
        row('P arrival', sh(tP, 2), 's'),
        row('S arrival', sh(tS, 2), 's'),
        row('amplitude ratio per magnitude', sci(ratioAmp, 4), 'x'),
        row('modified Mercalli estimate', sh(clamp(mmi, 1, 12), 1), ''),
        row('amplitude on record', sh(amp, 2), 'mm'),
        '',
        'Each whole magnitude step releases about 31.6 times more energy, not 10.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 70  rainbow optics                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-rainbow',
    group: G,
    cat: 'physics',
    name: 'Rainbow Angle Solver',
    desc: 'Descartes rainbow angle, deviation and colour spread for water drops.',
    fields: [
      { k: 'n', l: 'Refractive index', t: 'number', v: 1.333 },
      { k: 'drop', l: 'Drop radius (mm)', t: 'number', v: 0.4 },
      { k: 'order', l: 'Internal reflections', t: 'number', v: 1 },
      { k: 'sunAlt', l: 'Sun altitude (deg)', t: 'number', v: 12 },
    ],
    run: (v) => {
      const n = clamp(mag(v.n, 1.333), 1.0001, 2.5);
      const drop = mag(v.drop, 0.4);
      const k = Math.round(clamp(mag(v.order, 1), 1, 4));
      const sun = clamp(v0(v.sunAlt, 12), 0, 89);
      const cosI = Math.sqrt(Math.max(0, (n * n - 1) / (Math.pow(k + 1, 2) - 1)));
      const i = acosDeg(cosI);
      const sinR = ratio(Math.sin(rad(i)), n, 0);
      const r = asinDeg(sinR);
      const dev = 2 * i - 2 * (k + 1) * r + 180 * k;
      const devMod = ((dev % 360) + 360) % 360;
      const bow = Math.abs(180 - devMod);
      const spread = 1.9;
      const antisolar = -sun;
      const topAlt = bow + antisolar;
      return block([
        'RAINBOW ANGLE SOLVER',
        bar('RAINBOW ANGLE SOLVER'),
        `n = ${sh(n, 4)}, drop radius ${sh(drop, 2)} mm, ${sh(k, 0)} internal reflection(s), sun ${sh(sun, 0)} deg up`,
        '',
        'Step 1  stationary deviation: cos(i) = sqrt((n^2 - 1)/((k+1)^2 - 1))',
        `        cos(i) = ${sh(cosI, 4)} -> i = ${sh(i, 3)} deg`,
        'Step 2  Snell at entry: sin(r) = sin(i)/n',
        `        r = ${sh(r, 3)} deg`,
        'Step 3  total deviation D = 2i - 2(k+1)r + 180k',
        `        D = ${sh(dev, 3)} deg`,
        'Step 4  bow angle seen from the antisolar point',
        `        bow = 180 - D = ${sh(bow, 3)} deg`,
        '',
        row('incidence angle', sh(i, 3), 'deg'),
        row('refraction angle', sh(r, 3), 'deg'),
        row('deviation', sh(dev, 3), 'deg'),
        row('bow radius', sh(bow, 3), 'deg'),
        row('primary or secondary', k === 1 ? 'primary (red outside)' : k === 2 ? 'secondary (red inside, fainter)' : 'higher order, very faint', ''),
        row('colour spread', sh(spread, 2), 'deg'),
        row('antisolar altitude', sh(antisolar, 2), 'deg'),
        row('bow top above horizon', sh(topAlt, 2), 'deg'),
        '',
        sun > 42 ? 'Sun is higher than 42 degrees: the bow falls below the horizon and cannot be seen from level ground.' : 'Bow is visible if rain lies opposite the Sun.',
        'Red bends least and leaves at the top of the primary bow; violet sits on the inside.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 71  scattering                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-scattering',
    group: G,
    cat: 'physics',
    name: 'Scattering Regime Probe',
    desc: 'Rayleigh and Mie ratios, size parameter and scattered intensity.',
    fields: [
      { k: 'diam', l: 'Particle diameter (nm)', t: 'number', v: 80 },
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 532 },
      { k: 'nrel', l: 'Relative index', t: 'number', v: 1.33 },
      { k: 'conc', l: 'Number concentration (1/cm^3)', t: 'number', v: 5000 },
      { k: 'path', l: 'Path length (m)', t: 'number', v: 1.2 },
    ],
    run: (v) => {
      const d = mag(v.diam, 80) * 1e-9;
      const lam = mag(v.lam, 532) * 1e-9;
      const nr = clamp(mag(v.nrel, 1.33), 1.001, 3);
      const conc = mag(v.conc, 5000) * 1e6;
      const path = mag(v.path, 1.2);
      const x = ratio(Math.PI * d, lam, 0);
      const m2 = (nr * nr - 1) / (nr * nr + 2);
      const sigmaR = ratio(8 * Math.PI * Math.pow(Math.PI * d, 6), 3 * Math.pow(lam, 4), 0) * m2 * m2;
      const sigmaG = Math.PI * d * d / 4;
      const regime = x < 0.3 ? 'Rayleigh' : x < 10 ? 'Mie' : 'geometric optics';
      const turb = sigmaR * conc * path;
      const lamRatio = Math.pow(1.35, 4);
      return block([
        'SCATTERING REGIME PROBE',
        bar('SCATTERING REGIME PROBE'),
        `particles ${sh(d * 1e9, 1)} nm, lambda ${sh(lam * 1e9, 0)} nm, n_rel ${sh(nr, 3)}`,
        `concentration ${sh(conc / 1e6, 0)} per cm^3 over ${sh(path, 2)} m`,
        '',
        'Step 1  size parameter x = pi*d/lambda',
        `        x = ${sh(x, 4)} -> ${regime} regime`,
        'Step 2  Rayleigh cross-section sigma ~ (8*pi/3)*(pi*d/lambda)^4*d^2/4 * ((m^2-1)/(m^2+2))^2',
        `        sigma_R = ${sci(sigmaR, 4)} m^2`,
        'Step 3  geometric cross-section pi*d^2/4',
        `        sigma_G = ${sci(sigmaG, 4)} m^2`,
        'Step 4  optical depth tau = n*sigma*L',
        `        tau = ${sh(turb, 4)}`,
        '',
        row('size parameter', sh(x, 4), ''),
        row('regime', regime, ''),
        row('Rayleigh cross-section', sci(sigmaR, 4), 'm^2'),
        row('geometric cross-section', sci(sigmaG, 4), 'm^2'),
        row('scattering efficiency', sh(ratio(sigmaR, sigmaG, 0), 4), ''),
        row('optical depth', sh(turb, 4), ''),
        row('transmitted fraction', sh(Math.exp(-turb) * 100, 3), '%'),
        row('violet/red scatter ratio', sh(lamRatio, 3), ''),
        row('mean free path', sh(ratio(1, Math.max(1e-30, sigmaR * conc), 0), 3), 'm'),
        '',
        x > 10 ? 'Large particles scatter geometrically: all colours scatter alike and clouds look white.' : 'Small particles scatter shorter wavelengths far more strongly, which is why the sky is blue.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 72  solar energy                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-solar-energy',
    group: G,
    cat: 'physics',
    name: 'Solar Array Yield',
    desc: 'Array output, daily yield, payback and area for a photovoltaic system.',
    fields: [
      { k: 'kwp', l: 'Array rating (kWp)', t: 'number', v: 5.5 },
      { k: 'irr', l: 'Peak sun hours (h/day)', t: 'number', v: 5.2 },
      { k: 'perf', l: 'Performance ratio (%)', t: 'number', v: 78 },
      { k: 'tilt', l: 'Tilt factor', t: 'number', v: 0.96 },
      { k: 'area', l: 'Module area (m^2)', t: 'number', v: 28 },
      { k: 'tariff', l: 'Tariff (currency/kWh)', t: 'number', v: 8.5 },
    ],
    run: (v) => {
      const kwp = mag(v.kwp, 5.5);
      const psh = mag(v.irr, 5.2);
      const pr = clamp(mag(v.perf, 78), 5, 100) / 100;
      const tilt = clamp(mag(v.tilt, 0.96), 0.2, 1.3);
      const area = mag(v.area, 28);
      const tariff = mag(v.tariff, 8.5);
      const daily = kwp * psh * pr * tilt;
      const annual = daily * 365;
      const eff = ratio(kwp, area * 1.0, 0);
      const saving = annual * tariff;
      const co2 = annual * 0.71;
      const capacity = ratio(annual, 8760 * kwp, 0);
      return block([
        'SOLAR ARRAY YIELD',
        bar('SOLAR ARRAY YIELD'),
        `${sh(kwp, 2)} kWp, ${sh(psh, 2)} peak sun hours, performance ratio ${sh(pr * 100, 0)} %, tilt factor ${sh(tilt, 2)}`,
        '',
        'Step 1  daily yield = kWp * peak sun hours * performance ratio * tilt',
        `        E_day = ${sh(kwp, 2)}*${sh(psh, 2)}*${sh(pr, 2)}*${sh(tilt, 2)} = ${sh(daily, 2)} kWh`,
        'Step 2  annual yield',
        `        E_year = ${sh(daily, 2)}*365 = ${sh(annual, 1)} kWh`,
        'Step 3  specific yield and capacity factor',
        `        yield = ${sh(ratio(annual, kwp, 0), 0)} kWh/kWp, CF = ${sh(capacity * 100, 2)} %`,
        'Step 4  value and avoided carbon',
        `        saving = ${sh(saving, 0)} per year, CO2 avoided ${sh(co2, 0)} kg`,
        '',
        row('daily yield', sh(daily, 2), 'kWh'),
        row('annual yield', sh(annual, 1), 'kWh'),
        row('specific yield', sh(ratio(annual, kwp, 0), 0), 'kWh/kWp'),
        row('capacity factor', sh(capacity * 100, 2), '%'),
        row('module efficiency', sh(eff * 100, 2), '%'),
        row('power density', sh(ratio(kwp, area, 0), 3), 'kW/m^2'),
        row('annual savings', sh(saving, 0), 'currency'),
        row('CO2 avoided', sh(co2, 0), 'kg/year'),
        row('area per kWp', sh(ratio(area, kwp, 0), 2), 'm^2'),
        '',
        capacity > 0.25 ? 'Capacity factor is high for fixed tilt: check the peak sun hours figure.' : 'Typical fixed-tilt capacity factors sit near 15 to 22 percent.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 73  wind power                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-wind-power',
    group: G,
    cat: 'physics',
    name: 'Wind Turbine Yield',
    desc: 'Available wind power, Betz limit and annual energy from a rotor.',
    fields: [
      { k: 'diam', l: 'Rotor diameter (m)', t: 'number', v: 82 },
      { k: 'speed', l: 'Wind speed (m/s)', t: 'number', v: 9 },
      { k: 'cp', l: 'Power coefficient', t: 'number', v: 0.42 },
      { k: 'rho', l: 'Air density (kg/m^3)', t: 'number', v: 1.225 },
      { k: 'hours', l: 'Full-load hours (h/year)', t: 'number', v: 2600 },
    ],
    run: (v) => {
      const D = mag(v.diam, 82);
      const u = mag(v.speed, 9);
      const cp = clamp(mag(v.cp, 0.42), 0, 0.593);
      const rho = mag(v.rho, 1.225);
      const hours = mag(v.hours, 2600);
      const A = Math.PI * D * D / 4;
      const Pavail = 0.5 * rho * A * u * u * u;
      const Pext = Pavail * cp;
      const betz = Pavail * 0.593;
      const annual = Pext * hours / 1000;
      const pKw = Pext / 1000;
      const tsr = ratio(7.5 * u, D / 2, 0);
      void tsr;
      return block([
        'WIND TURBINE YIELD',
        bar('WIND TURBINE YIELD'),
        `rotor ${sh(D, 1)} m, wind ${sh(u, 1)} m/s, Cp ${sh(cp, 3)}, rho ${sh(rho, 3)} kg/m^3`,
        '',
        'Step 1  swept area A = pi*D^2/4',
        `        A = ${sh(A, 1)} m^2`,
        'Step 2  available power P = 1/2*rho*A*v^3',
        `        P_avail = 0.5*${sh(rho, 3)}*${sh(A, 1)}*${sh(u, 1)}^3 = ${sh(Pavail / 1000, 2)} kW`,
        'Step 3  Betz ceiling at Cp = 0.593',
        `        P_Betz = ${sh(betz / 1000, 2)} kW`,
        'Step 4  extracted power P = Cp*P_avail',
        `        P_ext = ${sh(Pext / 1000, 2)} kW`,
        '',
        row('swept area', sh(A, 1), 'm^2'),
        row('available power', sh(Pavail / 1000, 2), 'kW'),
        row('Betz limit power', sh(betz / 1000, 2), 'kW'),
        row('extracted power', sh(Pext / 1000, 2), 'kW'),
        row('Cp', sh(cp, 3), ''),
        row('share of Betz', sh(ratio(cp, 0.593, 0) * 100, 1), '%'),
        row('annual energy', sh(annual, 0), 'kWh'),
        row('capacity factor', sh(ratio(annual, 8760 * pKw, 0) * 100, 2), '%'),
        row('rotor speed at TSR 7.5', sh(ratio(7.5 * u * 60, 2 * Math.PI * D / 2, 0), 1), 'rpm'),
        '',
        'Power climbs with the cube of wind speed: a 10 percent faster wind carries about 33 percent more energy.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 74  battery pack                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-battery',
    group: G,
    cat: 'physics',
    name: 'Battery Pack Runtime',
    desc: 'Delivered voltage, sag, runtime and heat for a cell pack under load.',
    fields: [
      { k: 'cap', l: 'Capacity (Ah)', t: 'number', v: 4.8 },
      { k: 'volt', l: 'Nominal voltage (V)', t: 'number', v: 11.1 },
      { k: 'ir', l: 'Internal resistance (mohm)', t: 'number', v: 38 },
      { k: 'load', l: 'Load current (A)', t: 'number', v: 6 },
      { k: 'cut', l: 'Usable capacity (%)', t: 'number', v: 85 },
      { k: 'mass', l: 'Pack mass (kg)', t: 'number', v: 0.42 },
    ],
    run: (v) => {
      const cap = mag(v.cap, 4.8);
      const volt = mag(v.volt, 11.1);
      const ir = mag(v.ir, 38) / 1000;
      const load = mag(v.load, 6);
      const cut = clamp(mag(v.cut, 85), 10, 100) / 100;
      const mass = mag(v.mass, 0.42);
      const sag = load * ir;
      const delivered = Math.max(0, volt - sag);
      const runtime = ratio(cap * cut * 60, load, 0);
      const wh = cap * volt;
      const energy = wh * cut;
      const heat = load * load * ir;
      const cRate = ratio(load, cap, 0);
      return block([
        'BATTERY PACK RUNTIME',
        bar('BATTERY PACK RUNTIME'),
        `${sh(cap, 2)} Ah at ${sh(volt, 2)} V, R_int ${sh(ir * 1000, 1)} mohm, load ${sh(load, 2)} A`,
        '',
        'Step 1  voltage sag = I*R_int',
        `        sag = ${sh(load, 2)}*${sh(ir, 4)} = ${sh(sag, 3)} V`,
        'Step 2  delivered voltage at the terminals',
        `        V_load = ${sh(volt, 2)} - ${sh(sag, 3)} = ${sh(delivered, 3)} V`,
        'Step 3  runtime = usable Ah / current',
        `        t = ${sh(cap, 2)}*${sh(cut, 2)}*60/${sh(load, 2)} = ${sh(runtime, 1)} min`,
        'Step 4  internal heating P = I^2*R',
        `        P_heat = ${sh(load, 2)}^2*${sh(ir, 4)} = ${sh(heat, 3)} W`,
        '',
        row('voltage sag', sh(sag, 3), 'V'),
        row('delivered voltage', sh(delivered, 3), 'V'),
        row('runtime', sh(runtime, 1), 'min'),
        row('usable energy', sh(energy, 2), 'Wh'),
        row('specific energy', sh(ratio(energy, mass, 0), 1), 'Wh/kg'),
        row('C-rate', sh(cRate, 3), 'C'),
        row('internal heating', sh(heat, 3), 'W'),
        row('load power', sh(delivered * load, 2), 'W'),
        row('efficiency to load', sh(ratio(delivered * load, volt * load, 0) * 100, 2), '%'),
        '',
        cRate > 2 ? 'Above 2C the cell heats quickly and cycle life drops; add parallel cells.' : 'Discharge rate is gentle enough for full rated capacity.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 75  magnetic materials                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-magnetic-materials',
    group: G,
    cat: 'physics',
    name: 'Magnetic Material Card',
    desc: 'Flux density, permeability, hysteresis loss and saturation margin.',
    fields: [
      { k: 'H', l: 'Applied field H (A/m)', t: 'number', v: 800 },
      { k: 'mur', l: 'Relative permeability', t: 'number', v: 2500 },
      { k: 'msat', l: 'Saturation (T)', t: 'number', v: 1.8 },
      { k: 'freq', l: 'Frequency (kHz)', t: 'number', v: 50 },
      { k: 'vol', l: 'Core volume (cm^3)', t: 'number', v: 12 },
      { k: 'area', l: 'Core area (cm^2)', t: 'number', v: 2.4 },
    ],
    run: (v) => {
      const H = mag(v.H, 800);
      const mur = mag(v.mur, 2500);
      const msat = mag(v.msat, 1.8);
      const f = mag(v.freq, 50) * 1000;
      const vol = mag(v.vol, 12) * 1e-6;
      const area = mag(v.area, 2.4) * 1e-4;
      const mu0 = 4 * Math.PI * 1e-7;
      const mu = mu0 * mur;
      const B = Math.min(msat, mu * H);
      const flux = B * area;
      const energyDensity = 0.5 * ratio(B * B, mu, 0);
      const coreLoss = 0.00012 * Math.pow(f / 1000, 1.6) * Math.pow(B, 2.4) * vol * 1e6;
      const mmf = H * 0.12;
      return block([
        'MAGNETIC MATERIAL CARD',
        bar('MAGNETIC MATERIAL CARD'),
        `H = ${sh(H, 0)} A/m, mu_r = ${sh(mur, 0)}, B_sat = ${sh(msat, 2)} T, ${sh(f / 1000, 0)} kHz`,
        '',
        'Step 1  permeability mu = mu0*mu_r',
        `        mu = ${sci(mu, 4)} H/m`,
        'Step 2  B = mu*H, capped by saturation',
        `        mu*H = ${sh(mu * H, 4)} T -> B = ${sh(B, 4)} T`,
        'Step 3  flux in the core Phi = B*A',
        `        Phi = ${sh(flux * 1000, 4)} mWb`,
        'Step 4  energy density u = B^2/(2*mu)',
        `        u = ${sh(energyDensity, 2)} J/m^3`,
        '',
        row('permeability', sci(mu, 4), 'H/m'),
        row('flux density', sh(B, 4), 'T'),
        row('saturation margin', sh(100 * (1 - ratio(B, msat, 0)), 1), '%'),
        row('core flux', sh(flux * 1000, 4), 'mWb'),
        row('energy density', sh(energyDensity, 2), 'J/m^3'),
        row('stored energy', sh(energyDensity * vol * 1000, 4), 'mJ'),
        row('core loss estimate', sh(coreLoss, 3), 'W'),
        row('loss per cm^3', sh(ratio(coreLoss, vol * 1e6, 0), 3), 'W/cm^3'),
        row('magnetising force', sh(mmf, 1), 'A*turns'),
        '',
        B >= msat * 0.999 ? 'Core is saturated: extra current buys almost no additional flux.' : 'Core is below saturation and behaves linearly.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 76  guitar strings                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-guitar-strings',
    group: G,
    cat: 'physics',
    name: 'String Tuning Bench',
    desc: 'Fundamental pitch, tension and fret positions for a plucked string.',
    fields: [
      { k: 'scale', l: 'Scale length (mm)', t: 'number', v: 648 },
      { k: 'mu', l: 'Linear density (g/m)', t: 'number', v: 1.6 },
      { k: 'tension', l: 'Tension (N)', t: 'number', v: 73 },
      { k: 'fret', l: 'Fret number', t: 'number', v: 5 },
      { k: 'target', l: 'Target pitch (Hz)', t: 'number', v: 164.81 },
    ],
    run: (v) => {
      const L = mag(v.scale, 648) / 1000;
      const mu = mag(v.mu, 1.6) / 1000;
      const T = mag(v.tension, 73);
      const fret = Math.round(clamp(mag(v.fret, 5), 0, 24));
      const target = mag(v.target, 164.81);
      const c = Math.sqrt(T / mu);
      const f1 = ratio(c, 2 * L, 0);
      const fretPos = L * (1 - Math.pow(2, -fret / 12));
      const fretFreq = f1 * Math.pow(2, fret / 12);
      const needT = mu * Math.pow(2 * L * target, 2);
      const cents = 1200 * l10(ratio(f1, target, 1));
      return block([
        'STRING TUNING BENCH',
        bar('STRING TUNING BENCH'),
        `scale ${sh(L * 1000, 1)} mm, mu = ${sh(mu * 1000, 2)} g/m, tension ${sh(T, 1)} N`,
        '',
        'Step 1  wave speed c = sqrt(T/mu)',
        `        c = ${sh(c, 2)} m/s`,
        'Step 2  fundamental f1 = c/(2L)',
        `        f1 = ${sh(f1, 2)} Hz`,
        'Step 3  fret n shortens the string by L*(1 - 2^(-n/12))',
        `        fret ${sh(fret, 0)} sits ${sh(fretPos * 1000, 1)} mm from the nut`,
        'Step 4  fretted pitch f = f1*2^(n/12)',
        `        f = ${sh(fretFreq, 2)} Hz`,
        '',
        row('fundamental', sh(f1, 2), 'Hz'),
        row('fret position', sh(fretPos * 1000, 1), 'mm from nut'),
        row('fretted frequency', sh(fretFreq, 2), 'Hz'),
        row('tuning error from target', sh(cents, 1), 'cents'),
        row('tension for target', sh(needT, 1), 'N'),
        row('tension change needed', sh(needT - T, 1), 'N'),
        row('string impedance', sh(Math.sqrt(T * mu), 3), 'kg/s'),
        row('nearest note ratio', sh(Math.pow(2, Math.round(12 * l10(ratio(f1, 440, 1))) / 12), 4), ''),
        '',
        Math.abs(cents) < 5 ? 'Within 5 cents of the target: sounds in tune to most ears.' : 'More than 5 cents off: adjust tension or check the fretting point.',
        'Each fret multiplies frequency by the twelfth root of two, about 1.0595.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 77  phase diagram                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-phase-diagram',
    group: G,
    cat: 'physics',
    name: 'Phase Boundary Calculator',
    desc: 'Clausius-Clapeyron vapour pressure and boiling point shift.',
    fields: [
      { k: 'hvap', l: 'Latent heat (kJ/mol)', t: 'number', v: 40.7 },
      { k: 'tb', l: 'Boiling point at 1 atm (C)', t: 'number', v: 100 },
      { k: 'pressure', l: 'Ambient pressure (kPa)', t: 'number', v: 89 },
      { k: 'temp', l: 'Working temperature (C)', t: 'number', v: 96.5 },
    ],
    run: (v) => {
      const hv = mag(v.hvap, 40.7) * 1000;
      const tb = mag(v.tb, 100) + 273.15;
      const P = mag(v.pressure, 89);
      const T = mag(v.temp, 96.5) + 273.15;
      const R = 8.314462618;
      const P0 = 101.325;
      const tbNew = ratio(1, ratio(1, tb, 0) - ratio(R * lg(P / P0), hv, 0), 0);
      const pAtT = P0 * Math.exp(-hv / R * (ratio(1, T, 0) - ratio(1, tb, 0)));
      const dpdt = ratio(hv * P0, R * tb * tb, 0) * Math.exp(-hv / R * (ratio(1, T, 0) - ratio(1, tb, 0)));
      const entropy = ratio(hv, tb, 0);
      return block([
        'PHASE BOUNDARY CALCULATOR',
        bar('PHASE BOUNDARY CALCULATOR'),
        `latent heat ${sh(hv / 1000, 1)} kJ/mol, normal boiling point ${sh(tb - 273.15, 1)} C`,
        `ambient ${sh(P, 1)} kPa, working temperature ${sh(T - 273.15, 1)} C`,
        '',
        'Step 1  Clausius-Clapeyron: ln(P/P0) = -L/R*(1/T - 1/Tb)',
        `        ln(P/P0) = ${sh(lg(P / P0), 4)}`,
        'Step 2  boiling point at the ambient pressure',
        `        Tb = ${sh(tbNew - 273.15, 2)} C`,
        'Step 3  vapour pressure at the working temperature',
        `        P_vap = ${sh(pAtT, 3)} kPa`,
        'Step 4  slope of the boundary dP/dT',
        `        dP/dT = ${sh(dpdt, 3)} kPa/K`,
        '',
        row('boiling point at ambient', sh(tbNew - 273.15, 2), 'C'),
        row('shift from 1 atm', sh(tbNew - tb, 2), 'K'),
        row('vapour pressure at T', sh(pAtT, 3), 'kPa'),
        row('saturation ratio', sh(ratio(pAtT, P, 0), 3), ''),
        row('phase at working T', pAtT > P ? 'boiling (vapour)' : 'liquid', ''),
        row('entropy of vaporisation', sh(entropy, 2), 'J/(mol*K)'),
        row('Trouton check', entropy > 100 ? 'hydrogen-bonded, above the usual 88' : Math.abs(entropy - 88) < 12 ? 'near the usual 88 J/(mol*K)' : 'below the usual 88, check the latent heat', ''),
        row('pressure slope', sh(dpdt, 3), 'kPa/K'),
        '',
        'Lower ambient pressure lowers the boiling point, which is why water boils cooler at altitude.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 78  electrostatics                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-electrostatics',
    group: G,
    cat: 'physics',
    name: 'Electrostatic Pair Workbench',
    desc: 'Coulomb force, field balance point and stored energy for two charges.',
    fields: [
      { k: 'q1', l: 'Charge 1 (uC)', t: 'number', v: 4 },
      { k: 'q2', l: 'Charge 2 (uC)', t: 'number', v: -1.5 },
      { k: 'sep', l: 'Separation (cm)', t: 'number', v: 18 },
      { k: 'er', l: 'Medium permittivity', t: 'number', v: 1 },
    ],
    run: (v) => {
      const q1 = v0(v.q1, 4) * 1e-6;
      const q2 = v0(v.q2, -1.5) * 1e-6;
      const d = mag(v.sep, 18) / 100;
      const er = mag(v.er, 1);
      const k = 8.9875517923e9;
      const F = ratio(k * Math.abs(q1 * q2), er * d * d, 0);
      const U = ratio(k * q1 * q2, er * d, 0);
      const same = q1 * q2 > 0;
      const total = q1 + q2;
      const nullDist = Math.abs(total) > 1e-15 ? ratio(d, 1 + Math.sqrt(Math.abs(ratio(q2, q1, 1))), 0) : 0;
      const E1 = ratio(k * Math.abs(q1), er * d * d, 0);
      return block([
        'ELECTROSTATIC PAIR WORKBENCH',
        bar('ELECTROSTATIC PAIR WORKBENCH'),
        `q1 = ${sh(q1 * 1e6, 3)} uC, q2 = ${sh(q2 * 1e6, 3)} uC, separation ${sh(d * 100, 1)} cm, eps_r = ${sh(er, 2)}`,
        '',
        'Step 1  Coulomb force F = k*|q1*q2|/(eps_r*d^2)',
        `        F = 8.988e9*${sci(Math.abs(q1 * q2), 4)}/(${sh(er, 2)}*${sh(d, 3)}^2)`,
        `        F = ${sh(F, 4)} N`,
        'Step 2  direction follows the signs',
        `        ${same ? 'like charges repel' : 'opposite charges attract'}`,
        'Step 3  potential energy U = k*q1*q2/(eps_r*d)',
        `        U = ${sh(U, 4)} J`,
        'Step 4  a zero-field point exists only between like charges',
        same ? `        distance from q1 = ${sh(nullDist * 100, 2)} cm` : '        unlike charges: the fields never cancel on the axis',
        '',
        row('force magnitude', sh(F, 4), 'N'),
        row('interaction', same ? 'repulsive' : 'attractive', ''),
        row('potential energy', sh(U, 4), 'J'),
        row('field from q1 at q2', sh(E1, 2), 'V/m'),
        row('potential at q2', sh(ratio(k * q1, er * d, 0), 2), 'V'),
        row('zero-field point from q1', Math.abs(total) > 1e-15 && same ? sh(nullDist * 100, 2) : 'no zero point', Math.abs(total) > 1e-15 && same ? 'cm' : ''),
        row('energy to separate fully', sh(-U, 4), 'J'),
        row('force at 2x distance', sh(F / 4, 4), 'N'),
        '',
        'Doubling the separation cuts the force to one quarter but only halves the stored energy.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 79  smith chart                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-smith-chart',
    group: G,
    cat: 'physics',
    name: 'Impedance Matching Map',
    desc: 'Reflection coefficient, VSWR, return loss and matching stub length.',
    fields: [
      { k: 'R', l: 'Load resistance (ohm)', t: 'number', v: 75 },
      { k: 'X', l: 'Load reactance (ohm)', t: 'number', v: -25 },
      { k: 'Z0', l: 'Line impedance (ohm)', t: 'number', v: 50 },
      { k: 'len', l: 'Line length (deg)', t: 'number', v: 45 },
      { k: 'f', l: 'Frequency (MHz)', t: 'number', v: 145 },
    ],
    run: (v) => {
      const R = mag(v.R, 75);
      const X = v0(v.X, -25);
      const Z0 = mag(v.Z0, 50);
      const lenDeg = v0(v.len, 45);
      const f = mag(v.f, 145) * 1e6;
      const zr = R / Z0, zi = X / Z0;
      const den = (zr + 1) * (zr + 1) + zi * zi;
      const gr = ratio((zr * zr - 1 + zi * zi), den, 0);
      const gi = ratio(2 * zi, den, 0);
      const gMag = Math.min(1, Math.sqrt(gr * gr + gi * gi));
      const gAng = atanDeg(ratio(gi, gr, 0));
      const vswr = ratio(1 + gMag, 1 - gMag, 99);
      const rl = -20 * l10(Math.max(1e-6, gMag));
      const mismatch = 1 - gMag * gMag;
      const lambda = ratio(2.99792458e8, f, 0);
      const stub = ratio((180 + gAng) * lambda, 720, 0);
      const zq = Math.sqrt(Z0 * R);
      return block([
        'IMPEDANCE MATCHING MAP',
        bar('IMPEDANCE MATCHING MAP'),
        `load ${sh(R, 1)} ${X >= 0 ? '+' : '-'} j${sh(Math.abs(X), 1)} ohm, line ${sh(Z0, 1)} ohm, ${sh(f / 1e6, 1)} MHz`,
        '',
        'Step 1  normalise z = (R + jX)/Z0',
        `        z = ${sh(zr, 4)} ${zi >= 0 ? '+' : '-'} j${sh(Math.abs(zi), 4)}`,
        'Step 2  reflection coefficient Gamma = (z - 1)/(z + 1)',
        `        Gamma = ${sh(gr, 4)} ${gi >= 0 ? '+' : '-'} j${sh(Math.abs(gi), 4)}`,
        `        |Gamma| = ${sh(gMag, 4)} at ${sh(gAng, 2)} deg`,
        'Step 3  VSWR = (1 + |Gamma|)/(1 - |Gamma|)',
        `        VSWR = ${sh(vswr, 3)}`,
        'Step 4  return loss and distance to the first voltage minimum',
        `        RL = ${sh(rl, 2)} dB, delivered ${sh(mismatch * 100, 2)} %`,
        '',
        row('reflection magnitude', sh(gMag, 4), ''),
        row('reflection phase', sh(gAng, 2), 'deg'),
        row('VSWR', sh(vswr, 3), ':1'),
        row('return loss', sh(rl, 2), 'dB'),
        row('mismatch loss', sh(-10 * l10(Math.max(1e-6, mismatch)), 3), 'dB'),
        row('power delivered', sh(mismatch * 100, 2), '%'),
        row('line wavelength', sh(lambda * 100, 2), 'cm'),
        row('quarter-wave section', sh(lambda / 4 * 100, 2), 'cm'),
        row('distance to VSWR minimum', sh(stub * 100, 2), 'cm'),
        row('quarter-wave transformer Z', sh(zq, 2), 'ohm'),
        '',
        vswr < 1.5 ? 'Match is good: VSWR below 1.5 reflects under 4 percent of the power.' : 'Match is poor: add a stub or transformer to bring VSWR under 1.5.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 80  antenna link budget                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-antenna',
    group: G,
    cat: 'physics',
    name: 'Antenna Link Budget',
    desc: 'Element length, beamwidth, path loss and received power for a link.',
    fields: [
      { k: 'f', l: 'Frequency (MHz)', t: 'number', v: 433 },
      { k: 'tx', l: 'Transmit power (dBm)', t: 'number', v: 30 },
      { k: 'gtx', l: 'TX gain (dBi)', t: 'number', v: 2.15 },
      { k: 'grx', l: 'RX gain (dBi)', t: 'number', v: 2.15 },
      { k: 'dist', l: 'Distance (km)', t: 'number', v: 2.5 },
      { k: 'sens', l: 'Receiver sensitivity (dBm)', t: 'number', v: -110 },
    ],
    run: (v) => {
      const f = mag(v.f, 433) * 1e6;
      const tx = v0(v.tx, 30);
      const gtx = v0(v.gtx, 2.15);
      const grx = v0(v.grx, 2.15);
      const d = mag(v.dist, 2.5) * 1000;
      const sens = v0(v.sens, -110);
      const c = 2.99792458e8;
      const lam = ratio(c, f, 0);
      const halfDipole = lam / 2;
      const fspl = 20 * l10(Math.max(1, d)) + 20 * l10(Math.max(1, f)) - 147.55;
      const prx = tx + gtx + grx - fspl;
      const margin = prx - sens;
      const beam = ratio(70 * lam, 1, 0);
      return block([
        'ANTENNA LINK BUDGET',
        bar('ANTENNA LINK BUDGET'),
        `${sh(f / 1e6, 1)} MHz, ${sh(tx, 1)} dBm TX, gains ${sh(gtx, 2)}/${sh(grx, 2)} dBi, ${sh(d / 1000, 2)} km`,
        '',
        'Step 1  wavelength lambda = c/f',
        `        lambda = ${sh(lam * 100, 2)} cm, half-wave element ${sh(halfDipole * 100, 2)} cm`,
        'Step 2  free-space path loss FSPL = 20log10(d) + 20log10(f) - 147.55',
        `        FSPL = ${sh(fspl, 2)} dB`,
        'Step 3  received power P_rx = P_tx + G_tx + G_rx - FSPL',
        `        P_rx = ${sh(tx, 1)} + ${sh(gtx, 2)} + ${sh(grx, 2)} - ${sh(fspl, 1)} = ${sh(prx, 2)} dBm`,
        'Step 4  link margin over sensitivity',
        `        margin = ${sh(margin, 2)} dB`,
        '',
        row('wavelength', sh(lam * 100, 2), 'cm'),
        row('half-wave element', sh(halfDipole * 100, 2), 'cm'),
        row('path loss', sh(fspl, 2), 'dB'),
        row('received power', sh(prx, 2), 'dBm'),
        row('received power', sh(Math.pow(10, prx / 10), 4), 'mW'),
        row('link margin', sh(margin, 2), 'dB'),
        row('estimated range x2', sh(ratio(d * 2, 1000, 0), 2), 'km needs +6 dB'),
        row('Fresnel radius at midpoint', sh(Math.sqrt(ratio(lam * d, 4, 0)) * 100, 2), 'cm'),
        row('verdict', margin > 10 ? 'solid link' : margin > 0 ? 'marginal link' : 'link fails', ''),
        '',
        margin > 0 ? 'Margin above sensitivity means the link closes with room for rain and cable loss.' : 'Raise gain, shorten the path or lower the data rate to close this link.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 81  skydiving                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-skydiving',
    group: G,
    cat: 'physics',
    name: 'Skydive Fall Profile',
    desc: 'Terminal velocity, fall time and opening shock for a jumper.',
    fields: [
      { k: 'mass', l: 'Jumper mass (kg)', t: 'number', v: 82 },
      { k: 'area', l: 'Cross-section (m^2)', t: 'number', v: 0.7 },
      { k: 'cd', l: 'Drag coefficient', t: 'number', v: 1.05 },
      { k: 'alt', l: 'Deploy altitude (m)', t: 'number', v: 1200 },
      { k: 'canopy', l: 'Canopy area (m^2)', t: 'number', v: 21 },
    ],
    run: (v) => {
      const m = mag(v.mass, 82);
      const A = mag(v.area, 0.7);
      const cd = mag(v.cd, 1.05);
      const alt = mag(v.alt, 1200);
      const Ac = mag(v.canopy, 21);
      const rho = 1.225;
      const g = 9.81;
      const vt = Math.sqrt(2 * m * g / (rho * cd * A));
      const vCanopy = Math.sqrt(2 * m * g / (rho * 1.3 * Ac));
      const tau = vt / g;
      const tFall = ratio(alt, vt, 0);
      const tExact = tau * Math.acosh(Math.exp(alt * g / (vt * vt)));
      const shock = 0.5 * rho * 1.3 * Ac * vt * vt;
      return block([
        'SKYDIVE FALL PROFILE',
        bar('SKYDIVE FALL PROFILE'),
        `${sh(m, 1)} kg, cross-section ${sh(A, 2)} m^2, Cd ${sh(cd, 2)}, deploy at ${sh(alt, 0)} m`,
        '',
        'Step 1  terminal velocity v_t = sqrt(2mg/(rho*Cd*A))',
        `        v_t = sqrt(2*${sh(m, 1)}*9.81/(1.225*${sh(cd, 2)}*${sh(A, 2)})) = ${sh(vt, 2)} m/s`,
        'Step 2  time constant tau = v_t/g',
        `        tau = ${sh(tau, 2)} s`,
        'Step 3  fall time, exact solution t = tau*acosh(exp(h*g/v_t^2))',
        `        t = ${sh(tExact, 2)} s (simple estimate ${sh(tFall, 2)} s)`,
        'Step 4  canopy terminal speed and opening load',
        `        under canopy ${sh(vCanopy, 2)} m/s, shock ${sh(shock, 0)} N`,
        '',
        row('terminal velocity', sh(vt, 2), 'm/s'),
        row('terminal velocity', sh(vt * 3.6, 1), 'km/h'),
        row('time constant', sh(tau, 2), 's'),
        row('fall time', sh(tExact, 1), 's'),
        row('distance in first 3 s', sh(0.5 * g * 9, 1), 'm'),
        row('canopy descent speed', sh(vCanopy, 2), 'm/s'),
        row('opening shock load', sh(shock, 0), 'N'),
        row('shock in g', sh(ratio(shock, m * g, 0), 2), 'g'),
        row('landing energy', sh(0.5 * m * vCanopy * vCanopy, 0), 'J'),
        '',
        'Air resistance grows with speed squared, so the fall approaches terminal velocity within a few time constants.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* 82  biomechanics                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-physics-biomechanics',
    group: G,
    cat: 'physics',
    name: 'Joint Torque Analyser',
    desc: 'Muscle force, joint torque, power and leverage for a limb segment.',
    fields: [
      { k: 'load', l: 'Held load (kg)', t: 'number', v: 12 },
      { k: 'seg', l: 'Segment mass (kg)', t: 'number', v: 3.4 },
      { k: 'loadArm', l: 'Load moment arm (cm)', t: 'number', v: 32 },
      { k: 'muscleArm', l: 'Muscle moment arm (cm)', t: 'number', v: 4.2 },
      { k: 'angle', l: 'Joint angle (deg)', t: 'number', v: 60 },
      { k: 'reps', l: 'Repetitions per minute', t: 'number', v: 18 },
    ],
    run: (v) => {
      const load = mag(v.load, 12);
      const seg = mag(v.seg, 3.4);
      const la = mag(v.loadArm, 32) / 100;
      const ma = mag(v.muscleArm, 4.2) / 100;
      const ang = clamp(v0(v.angle, 60), 1, 179);
      const reps = mag(v.reps, 18);
      const g = 9.81;
      const W = load * g;
      const Wseg = seg * g;
      const torque = W * la * Math.sin(rad(ang)) + Wseg * la * 0.5 * Math.sin(rad(ang));
      const muscleF = ratio(torque, ma, 0);
      const mechAdv = ratio(ma, la, 0);
      const work = torque * rad(ang) * 2;
      const power = work * ratio(reps, 60, 0);
      const comp = muscleF * Math.cos(rad(ang));
      return block([
        'JOINT TORQUE ANALYSER',
        bar('JOINT TORQUE ANALYSER'),
        `load ${sh(load, 1)} kg, segment ${sh(seg, 1)} kg, load arm ${sh(la * 100, 1)} cm, muscle arm ${sh(ma * 100, 1)} cm`,
        `joint angle ${sh(ang, 0)} deg, ${sh(reps, 0)} reps/min`,
        '',
        'Step 1  load torque tau = W*L*sin(theta)',
        `        tau_load = ${sh(W, 1)}*${sh(la, 3)}*sin(${sh(ang, 0)}) = ${sh(torque, 2)} N*m`,
        'Step 2  muscle force F = tau/d_muscle',
        `        F = ${sh(torque, 2)}/${sh(ma, 3)} = ${sh(muscleF, 0)} N`,
        'Step 3  mechanical advantage d_muscle/d_load',
        `        MA = ${sh(mechAdv, 4)}`,
        'Step 4  work and power over the range',
        `        W = ${sh(work, 1)} J per rep, P = ${sh(power, 1)} W`,
        '',
        row('load weight', sh(W, 1), 'N'),
        row('joint torque', sh(torque, 2), 'N*m'),
        row('muscle force', sh(muscleF, 0), 'N'),
        row('mechanical advantage', sh(mechAdv, 4), ''),
        row('joint compression', sh(comp, 0), 'N'),
        row('work per rep', sh(work, 1), 'J'),
        row('average power', sh(power, 1), 'W'),
        row('torque at 90 deg', sh(W * la + Wseg * la * 0.5, 2), 'N*m'),
        row('force at 90 deg', sh(ratio(W * la + Wseg * la * 0.5, ma, 0), 0), 'N'),
        '',
        'A short muscle arm means large forces: joints trade force for speed and range of motion.',
      ]);
    },
  });

  /* ------------------------------------------------------------------ */
  /* register guard                                                      */
  /* ------------------------------------------------------------------ */
  if (typeof window !== 'undefined' && window.B18_TOOLS && !window.B18_PHYSICS_A_LOADED) {
    window.B18_PHYSICS_A_LOADED = true;
  }
})();
