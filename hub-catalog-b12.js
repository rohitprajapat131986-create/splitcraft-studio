// SplitCraft Studio — Batch 12 catalog (15 image + 30 physics + 5 interactive sims = 50 tools)
(function () {
  'use strict';
  if (!Array.isArray(window.STUDIO_TOOLS)) return;
  var RAW_IMG = [
    'b12i-gray|Grayscale','b12i-sepia|Sepia Tone','b12i-invert|Invert Colours','b12i-bright|Brightness & Contrast','b12i-saturate|Saturation Boost',
    'b12i-threshold|Black & White Threshold','b12i-posterize|Posterize','b12i-blur|Box Blur','b12i-vignette|Vignette','b12i-edge|Edge Detect (Sobel)',
    'b12i-rotate|Rotate 90°','b12i-watermark|Text Watermark','b12i-border|Add Border','b12i-rounded|Rounded Corners','b12i-tint|Colour Tint'
  ];
  var EXTRA_PHYS = [
    { id: 'b12p-velocity', cat: 'physics', name: 'Velocity (d/t)', desc: 'Uniform velocity from distance and time.', url: 'tools/mega-suite-b10.html#b12p-velocity', status: 'live', tag: 'v3.2' },
    { id: 'b12p-accel', cat: 'physics', name: 'Acceleration (v = u + at)', desc: 'Acceleration from initial, final velocity and time.', url: 'tools/mega-suite-b10.html#b12p-accel', status: 'live', tag: 'v3.2' },
    { id: 'b12p-force', cat: 'physics', name: 'Force (F = ma)', desc: 'Newton\'s second law.', url: 'tools/mega-suite-b10.html#b12p-force', status: 'live', tag: 'v3.2' },
    { id: 'b12p-weight', cat: 'physics', name: 'Weight (W = mg)', desc: 'Weight from mass and gravity.', url: 'tools/mega-suite-b10.html#b12p-weight', status: 'live', tag: 'v3.2' },
    { id: 'b12p-ke', cat: 'physics', name: 'Kinetic Energy', desc: 'KE = ½mv².', url: 'tools/mega-suite-b10.html#b12p-ke', status: 'live', tag: 'v3.2' },
    { id: 'b12p-pe', cat: 'physics', name: 'Potential Energy', desc: 'PE = mgh.', url: 'tools/mega-suite-b10.html#b12p-pe', status: 'live', tag: 'v3.2' },
    { id: 'b12p-work', cat: 'physics', name: 'Work (W = Fd)', desc: 'Work done by a force over a distance.', url: 'tools/mega-suite-b10.html#b12p-work', status: 'live', tag: 'v3.2' },
    { id: 'b12p-power', cat: 'physics', name: 'Power (P = W/t)', desc: 'Power from work and time.', url: 'tools/mega-suite-b10.html#b12p-power', status: 'live', tag: 'v3.2' },
    { id: 'b12p-momentum', cat: 'physics', name: 'Momentum (p = mv)', desc: 'Linear momentum.', url: 'tools/mega-suite-b10.html#b12p-momentum', status: 'live', tag: 'v3.2' },
    { id: 'b12p-impulse', cat: 'physics', name: 'Impulse (F·Δt)', desc: 'Impulse and change in momentum.', url: 'tools/mega-suite-b10.html#b12p-impulse', status: 'live', tag: 'v3.2' },
    { id: 'b12p-density', cat: 'physics', name: 'Density (ρ = m/V)', desc: 'Mass per unit volume.', url: 'tools/mega-suite-b10.html#b12p-density', status: 'live', tag: 'v3.2' },
    { id: 'b12p-pressure', cat: 'physics', name: 'Pressure (P = F/A)', desc: 'Force per unit area.', url: 'tools/mega-suite-b10.html#b12p-pressure', status: 'live', tag: 'v3.2' },
    { id: 'b12p-shc', cat: 'physics', name: 'Heat Energy (Q = mcΔT)', desc: 'Heat needed to change temperature.', url: 'tools/mega-suite-b10.html#b12p-shc', status: 'live', tag: 'v3.2' },
    { id: 'b12p-ohm', cat: 'physics', name: 'Ohm\'s Law (V = IR)', desc: 'Voltage from current and resistance.', url: 'tools/mega-suite-b10.html#b12p-ohm', status: 'live', tag: 'v3.2' },
    { id: 'b12p-ohm-i', cat: 'physics', name: 'Current (I = V/R)', desc: 'Current from voltage and resistance.', url: 'tools/mega-suite-b10.html#b12p-ohm-i', status: 'live', tag: 'v3.2' },
    { id: 'b12p-epower', cat: 'physics', name: 'Electric Power (P = VI)', desc: 'Power from voltage and current.', url: 'tools/mega-suite-b10.html#b12p-epower', status: 'live', tag: 'v3.2' },
    { id: 'b12p-rseries', cat: 'physics', name: 'Resistors in Series', desc: 'Total series resistance from a list.', url: 'tools/mega-suite-b10.html#b12p-rseries', status: 'live', tag: 'v3.2' },
    { id: 'b12p-rparallel', cat: 'physics', name: 'Resistors in Parallel', desc: 'Total parallel resistance from a list.', url: 'tools/mega-suite-b10.html#b12p-rparallel', status: 'live', tag: 'v3.2' },
    { id: 'b12p-capenergy', cat: 'physics', name: 'Capacitor Energy', desc: 'Energy stored in a capacitor.', url: 'tools/mega-suite-b10.html#b12p-capenergy', status: 'live', tag: 'v3.2' },
    { id: 'b12p-period', cat: 'physics', name: 'Frequency & Period', desc: 'Convert between frequency and period.', url: 'tools/mega-suite-b10.html#b12p-period', status: 'live', tag: 'v3.2' },
    { id: 'b12p-wavelength', cat: 'physics', name: 'Wave Speed (v = fλ)', desc: 'Wave speed from frequency and wavelength.', url: 'tools/mega-suite-b10.html#b12p-wavelength', status: 'live', tag: 'v3.2' },
    { id: 'b12p-lens', cat: 'physics', name: 'Lens Formula (1/f = 1/v + 1/u)', desc: 'Image distance from focal length and object distance.', url: 'tools/mega-suite-b10.html#b12p-lens', status: 'live', tag: 'v3.2' },
    { id: 'b12p-snell', cat: 'physics', name: 'Snell\'s Law Refraction', desc: 'Refraction angle between two media.', url: 'tools/mega-suite-b10.html#b12p-snell', status: 'live', tag: 'v3.2' },
    { id: 'b12p-pendulum', cat: 'physics', name: 'Pendulum Period', desc: 'Period of a simple pendulum.', url: 'tools/mega-suite-b10.html#b12p-pendulum', status: 'live', tag: 'v3.2' },
    { id: 'b12p-escape', cat: 'physics', name: 'Escape Velocity', desc: 'Escape velocity for a body mass and radius.', url: 'tools/mega-suite-b10.html#b12p-escape', status: 'live', tag: 'v3.2' },
    { id: 'b12p-centripetal', cat: 'physics', name: 'Centripetal Acceleration', desc: 'a = v²/r.', url: 'tools/mega-suite-b10.html#b12p-centripetal', status: 'live', tag: 'v3.2' },
    { id: 'b12p-torque', cat: 'physics', name: 'Torque (τ = F·r)', desc: 'Torque from force and lever arm.', url: 'tools/mega-suite-b10.html#b12p-torque', status: 'live', tag: 'v3.2' },
    { id: 'b12p-spring', cat: 'physics', name: 'Spring Potential Energy', desc: '½kx² for a stretched spring.', url: 'tools/mega-suite-b10.html#b12p-spring', status: 'live', tag: 'v3.2' },
    { id: 'b12p-spring-period', cat: 'physics', name: 'Spring-Mass Period', desc: 'Period of a mass on a spring.', url: 'tools/mega-suite-b10.html#b12p-spring-period', status: 'live', tag: 'v3.2' },
    { id: 'b12p-buoyancy', cat: 'physics', name: 'Buoyant Force', desc: 'F = ρVg.', url: 'tools/mega-suite-b10.html#b12p-buoyancy', status: 'live', tag: 'v3.2' },
    { id: 'sim-projectile', cat: 'physics', name: 'Projectile Motion', desc: 'Launch a ball and watch the trajectory, with optional air drag.', url: 'tools/physics-sims.html#sim-projectile', status: 'live', tag: 'v3.2' },
    { id: 'sim-pendulum', cat: 'physics', name: 'Pendulum', desc: 'Simple pendulum swinging with adjustable length and gravity.', url: 'tools/physics-sims.html#sim-pendulum', status: 'live', tag: 'v3.2' },
    { id: 'sim-orbit', cat: 'physics', name: 'Orbit & Gravity', desc: 'A satellite orbiting a planet under gravity.', url: 'tools/physics-sims.html#sim-orbit', status: 'live', tag: 'v3.2' },
    { id: 'sim-collision', cat: 'physics', name: '1D Collision', desc: 'Two carts colliding with adjustable restitution (elastic to inelastic).', url: 'tools/physics-sims.html#sim-collision', status: 'live', tag: 'v3.2' },
    { id: 'sim-wave', cat: 'physics', name: 'Wave Superposition', desc: 'Two travelling waves and their sum on a string.', url: 'tools/physics-sims.html#sim-wave', status: 'live', tag: 'v3.2' }
  ];
  var seen = {};
  window.STUDIO_TOOLS.forEach(function (t) { seen[t.id] = 1; });
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, RAW_IMG.map(function (line) {
    var p = line.split('|'); if (seen[p[0]]) return null; seen[p[0]] = 1;
    return { id: p[0], cat: 'image', name: p[1], desc: p[1] + ' — free browser-side image tool, nothing uploaded.', url: 'tools/media-suite-b11.html#' + p[0], status: 'live', tag: 'v3.2' };
  }).filter(Boolean));
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, EXTRA_PHYS.filter(function (t) {
    if (seen[t.id]) return false;
    seen[t.id] = 1;
    return true;
  }));
})();
