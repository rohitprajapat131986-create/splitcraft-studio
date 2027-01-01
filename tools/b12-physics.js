(() => {
  'use strict';
  const { fmt, num } = window.B10;
  const t = window.B10.t;
  const P = (id, name, desc, fields, fn) => t(id, 'physics', 'phys', name, desc, fields, (v) => fn(v));

  P('b12p-velocity', 'Velocity (d/t)', 'Uniform velocity from distance and time.', [['d', 'Distance (m)', 100], ['t', 'Time (s)', 10]], (v) => `v = ${fmt(num(v.d, 0) / (num(v.t, 1) || 1), 4)} m/s`);
  P('b12p-accel', 'Acceleration (v = u + at)', 'Acceleration from initial, final velocity and time.', [['u', 'Initial velocity (m/s)', 0], ['v', 'Final velocity (m/s)', 20], ['t', 'Time (s)', 5]], (v) => `a = ${fmt((num(v.v, 0) - num(v.u, 0)) / (num(v.t, 1) || 1), 4)} m/s²`);
  P('b12p-force', 'Force (F = ma)', 'Newton\'s second law.', [['m', 'Mass (kg)', 5], ['a', 'Acceleration (m/s²)', 9.8]], (v) => `F = ${fmt(num(v.m, 0) * num(v.a, 0), 4)} N`);
  P('b12p-weight', 'Weight (W = mg)', 'Weight from mass and gravity.', [['m', 'Mass (kg)', 60], ['g', 'g (m/s²)', 9.81]], (v) => `W = ${fmt(num(v.m, 0) * num(v.g, 9.81), 3)} N`);
  P('b12p-ke', 'Kinetic Energy', 'KE = ½mv².', [['m', 'Mass (kg)', 2], ['v', 'Velocity (m/s)', 10]], (v) => `KE = ${fmt(0.5 * num(v.m, 0) * Math.pow(num(v.v, 0), 2), 3)} J`);
  P('b12p-pe', 'Potential Energy', 'PE = mgh.', [['m', 'Mass (kg)', 2], ['h', 'Height (m)', 5], ['g', 'g (m/s²)', 9.81]], (v) => `PE = ${fmt(num(v.m, 0) * num(v.g, 9.81) * num(v.h, 0), 3)} J`);
  P('b12p-work', 'Work (W = Fd)', 'Work done by a force over a distance.', [['f', 'Force (N)', 50], ['d', 'Distance (m)', 10]], (v) => `W = ${fmt(num(v.f, 0) * num(v.d, 0), 3)} J`);
  P('b12p-power', 'Power (P = W/t)', 'Power from work and time.', [['w', 'Work (J)', 500], ['t', 'Time (s)', 10]], (v) => `P = ${fmt(num(v.w, 0) / (num(v.t, 1) || 1), 3)} W`);
  P('b12p-momentum', 'Momentum (p = mv)', 'Linear momentum.', [['m', 'Mass (kg)', 2], ['v', 'Velocity (m/s)', 5]], (v) => `p = ${fmt(num(v.m, 0) * num(v.v, 0), 3)} kg·m/s`);
  P('b12p-impulse', 'Impulse (F·Δt)', 'Impulse and change in momentum.', [['f', 'Force (N)', 100], ['t', 'Time (s)', 0.2]], (v) => `J = ${fmt(num(v.f, 0) * num(v.t, 0), 3)} N·s`);
  P('b12p-density', 'Density (ρ = m/V)', 'Mass per unit volume.', [['m', 'Mass (kg)', 10], ['v', 'Volume (m³)', 0.5]], (v) => `ρ = ${fmt(num(v.m, 0) / (num(v.v, 1) || 1), 3)} kg/m³`);
  P('b12p-pressure', 'Pressure (P = F/A)', 'Force per unit area.', [['f', 'Force (N)', 100], ['a', 'Area (m²)', 0.5]], (v) => `P = ${fmt(num(v.f, 0) / (num(v.a, 1) || 1), 3)} Pa`);
  P('b12p-shc', 'Heat Energy (Q = mcΔT)', 'Heat needed to change temperature.', [['m', 'Mass (kg)', 1], ['c', 'Specific heat (J/kg·K)', 4186], ['dt', 'ΔT (K)', 20]], (v) => `Q = ${fmt(num(v.m, 0) * num(v.c, 4186) * num(v.dt, 0), 0)} J`);
  P('b12p-ohm', 'Ohm\'s Law (V = IR)', 'Voltage from current and resistance.', [['i', 'Current (A)', 2], ['r', 'Resistance (Ω)', 10]], (v) => `V = ${fmt(num(v.i, 0) * num(v.r, 0), 3)} V`);
  P('b12p-ohm-i', 'Current (I = V/R)', 'Current from voltage and resistance.', [['v', 'Voltage (V)', 12], ['r', 'Resistance (Ω)', 6]], (v) => `I = ${fmt(num(v.v, 0) / (num(v.r, 1) || 1), 3)} A`);
  P('b12p-epower', 'Electric Power (P = VI)', 'Power from voltage and current.', [['v', 'Voltage (V)', 230], ['i', 'Current (A)', 5]], (v) => `P = ${fmt(num(v.v, 0) * num(v.i, 0), 3)} W`);
  P('b12p-rseries', 'Resistors in Series', 'Total series resistance from a list.', [['list', 'Resistances (Ω, comma sep)', '10, 20, 30', 'text']], (v) => {
    const a = String(v.list || '').split(/[,\s]+/).map(parseFloat).filter(Number.isFinite);
    return a.length ? `R_total = ${fmt(a.reduce((x, y) => x + y, 0), 3)} Ω` : 'Enter resistances';
  });
  P('b12p-rparallel', 'Resistors in Parallel', 'Total parallel resistance from a list.', [['list', 'Resistances (Ω, comma sep)', '10, 20', 'text']], (v) => {
    const a = String(v.list || '').split(/[,\s]+/).map(parseFloat).filter((x) => Number.isFinite(x) && x !== 0);
    if (!a.length) return 'Enter resistances';
    return `R_total = ${fmt(1 / a.reduce((s, r) => s + 1 / r, 0), 3)} Ω`;
  });
  P('b12p-capenergy', 'Capacitor Energy', 'Energy stored in a capacitor.', [['c', 'Capacitance (F)', 0.001], ['v', 'Voltage (V)', 100]], (v) => `E = ${fmt(0.5 * num(v.c, 0) * Math.pow(num(v.v, 0), 2), 3)} J`);
  P('b12p-period', 'Frequency & Period', 'Convert between frequency and period.', [['f', 'Frequency (Hz)', 50]], (v) => `T = ${fmt(1 / (num(v.f, 1) || 1), 5)} s`);
  P('b12p-wavelength', 'Wave Speed (v = fλ)', 'Wave speed from frequency and wavelength.', [['f', 'Frequency (Hz)', 440], ['l', 'Wavelength (m)', 0.78]], (v) => `v = ${fmt(num(v.f, 0) * num(v.l, 0), 3)} m/s`);
  P('b12p-lens', 'Lens Formula (1/f = 1/v + 1/u)', 'Image distance from focal length and object distance.', [['f', 'Focal length (cm)', 10], ['u', 'Object distance (cm)', 30]], (v) => {
    const f = num(v.f, 1), u = num(v.u, 1);
    if (!f || !u) return 'Enter non-zero distances';
    const iv = 1 / f - 1 / u;
    return `Image distance v = ${fmt(iv === 0 ? Infinity : 1 / iv, 2)} cm\nMagnification m = ${fmt((1 / iv) / u, 2)}`;
  });
  P('b12p-snell', 'Snell\'s Law Refraction', 'Refraction angle between two media.', [['n1', 'n₁', 1], ['n2', 'n₂', 1.33], ['a', 'Angle of incidence (°)', 30]], (v) => {
    const s = num(v.n1, 1) / (num(v.n2, 1) || 1) * Math.sin(num(v.a, 0) * Math.PI / 180);
    if (Math.abs(s) > 1) return 'Total internal reflection (no refracted ray)';
    return `Refracted angle: ${fmt(Math.asin(s) * 180 / Math.PI, 2)}°`;
  });
  P('b12p-pendulum', 'Pendulum Period', 'Period of a simple pendulum.', [['l', 'Length (m)', 1], ['g', 'g (m/s²)', 9.81]], (v) => `T = ${fmt(2 * Math.PI * Math.sqrt(num(v.l, 1) / (num(v.g, 9.81) || 9.81)), 3)} s`);
  P('b12p-escape', 'Escape Velocity', 'Escape velocity for a body mass and radius.', [['m', 'Mass (kg)', 5.97e24], ['r', 'Radius (m)', 6.37e6]], (v) => `v = ${fmt(Math.sqrt(2 * 6.674e-11 * num(v.m, 0) / (num(v.r, 1) || 1)), 1)} m/s`);
  P('b12p-centripetal', 'Centripetal Acceleration', 'a = v²/r.', [['v', 'Speed (m/s)', 10], ['r', 'Radius (m)', 5]], (v) => `a = ${fmt(Math.pow(num(v.v, 0), 2) / (num(v.r, 1) || 1), 3)} m/s²`);
  P('b12p-torque', 'Torque (τ = F·r)', 'Torque from force and lever arm.', [['f', 'Force (N)', 20], ['r', 'Lever arm (m)', 0.5]], (v) => `τ = ${fmt(num(v.f, 0) * num(v.r, 0), 3)} N·m`);
  P('b12p-spring', 'Spring Potential Energy', '½kx² for a stretched spring.', [['k', 'Spring constant (N/m)', 100], ['x', 'Extension (m)', 0.2]], (v) => `E = ${fmt(0.5 * num(v.k, 0) * Math.pow(num(v.x, 0), 2), 3)} J`);
  P('b12p-spring-period', 'Spring-Mass Period', 'Period of a mass on a spring.', [['m', 'Mass (kg)', 1], ['k', 'Spring constant (N/m)', 100]], (v) => `T = ${fmt(2 * Math.PI * Math.sqrt(num(v.m, 1) / (num(v.k, 1) || 1)), 3)} s`);
  P('b12p-buoyancy', 'Buoyant Force', 'F = ρVg.', [['rho', 'Fluid density (kg/m³)', 1000], ['v', 'Displaced volume (m³)', 0.01], ['g', 'g', 9.81]], (v) => `F = ${fmt(num(v.rho, 1000) * num(v.v, 0) * num(v.g, 9.81), 3)} N`);
})();
