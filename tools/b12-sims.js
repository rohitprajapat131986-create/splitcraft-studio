(() => {
  'use strict';
  const SIMS = [];
  const num = (v, f = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : f; };
  const add = (s) => SIMS.push(s);

  add({ id: 'sim-projectile', name: 'Projectile Motion', desc: 'Launch a ball and watch the trajectory, with optional air drag.',
    params: [['v', 'Speed (m/s)', 25], ['a', 'Angle (°)', 45], ['drag', 'Air drag (0-0.05)', 0]],
    setup: (p) => ({ x: 0, y: 0, vx: p.v * Math.cos(p.a * Math.PI / 180), vy: p.v * Math.sin(p.a * Math.PI / 180), trail: [], t: 0 }),
    step: (s, p, dt) => {
      s.vx -= p.drag * s.vx * Math.abs(s.vx) * dt * 9.81 / Math.max(1, p.v);
      s.vy -= (9.81 + p.drag * s.vy * 3) * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt;
      if (s.trail.length < 400) s.trail.push([s.x, s.y]);
      if (s.y < 0) { s.done = true; s.y = 0; }
    },
    draw: (c, s) => {
      const W = c.width, H = c.height, k = 5;
      c.fillStyle = '#22d3ee';
      s.trail.forEach((q) => c.fillRect(q[0] * k, H - 20 - q[1] * k, 2, 2));
      c.fillStyle = '#f472b6'; c.beginPath(); c.arc(s.x * k, H - 20 - s.y * k, 5, 0, 7); c.fill();
      c.strokeStyle = '#262638'; c.beginPath(); c.moveTo(0, H - 20); c.lineTo(W, H - 20); c.stroke();
    },
    readout: (s) => `t = ${s.t.toFixed(2)} s   x = ${s.x.toFixed(1)} m   y = ${s.y.toFixed(1)} m` });

  add({ id: 'sim-pendulum', name: 'Pendulum', desc: 'Simple pendulum swinging with adjustable length and gravity.',
    params: [['len', 'Length (m)', 1], ['g', 'Gravity (m/s²)', 9.81], ['a0', 'Start angle (°)', 40]],
    setup: (p) => ({ th: p.a0 * Math.PI / 180, w: 0, trail: [] }),
    step: (s, p, dt) => { s.w += -(p.g / Math.max(0.05, p.len)) * Math.sin(s.th) * dt; s.th += s.w * dt; },
    draw: (c, s, p) => {
      const W = c.width, H = c.height, L = Math.min(H * 0.7, p.len * 120), ox = W / 2, oy = 30;
      const x = ox + L * Math.sin(s.th), y = oy + L * Math.cos(s.th);
      c.strokeStyle = '#6366f1'; c.lineWidth = 2; c.beginPath(); c.moveTo(ox, oy); c.lineTo(x, y); c.stroke();
      c.fillStyle = '#f472b6'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
    },
    readout: (s) => `angle = ${(s.th * 180 / Math.PI).toFixed(1)}°   ω = ${s.w.toFixed(2)} rad/s` });

  add({ id: 'sim-orbit', name: 'Orbit & Gravity', desc: 'A satellite orbiting a planet under gravity.',
    params: [['vy', 'Launch speed (km/s)', 7.5], ['cx', 'Start distance (km)', 7000]],
    setup: (p) => ({ x: p.cx * 1000, y: 0, vx: 0, vy: p.vy * 1000, trail: [] }),
    step: (s, p, dt) => {
      const GM = 3.986e14, r = Math.hypot(s.x, s.y), a = -GM / (r * r * r);
      s.vx += a * s.x * dt * 60; s.vy += a * s.y * dt * 60;
      s.x += s.vx * dt * 60; s.y += s.vy * dt * 60;
      if (s.trail.length < 600) s.trail.push([s.x, s.y]);
    },
    draw: (c, s) => {
      const W = c.width, H = c.height, k = W / 3.0e7;
      c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(W / 2, H / 2, Math.max(6, 6.37e6 * k), 0, 7); c.fill();
      c.fillStyle = '#22d3ee'; s.trail.forEach((q) => c.fillRect(W / 2 + q[0] * k, H / 2 - q[1] * k, 2, 2));
      c.fillStyle = '#f472b6'; c.beginPath(); c.arc(W / 2 + s.x * k, H / 2 - s.y * k, 4, 0, 7); c.fill();
    },
    readout: (s) => `r = ${(Math.hypot(s.x, s.y) / 1000).toFixed(0)} km   v = ${(Math.hypot(s.vx, s.vy) / 1000).toFixed(2)} km/s` });

  add({ id: 'sim-collision', name: '1D Collision', desc: 'Two carts colliding with adjustable restitution (elastic to inelastic).',
    params: [['m1', 'Mass 1 (kg)', 2], ['u1', 'Speed 1 (m/s)', 4], ['m2', 'Mass 2 (kg)', 3], ['u2', 'Speed 2 (m/s)', -2], ['e', 'Restitution (0-1)', 1]],
    setup: (p) => ({ x1: 0.15, x2: 0.85, v1: p.u1 / 10, v2: p.u2 / 10, hit: false }),
    step: (s, p, dt) => {
      s.x1 += s.v1 * dt; s.x2 += s.v2 * dt;
      if (!s.hit && s.x1 >= s.x2) {
        s.hit = true;
        const v1 = ((p.m1 - p.e * p.m2) * s.v1 + (1 + p.e) * p.m2 * s.v2) / (p.m1 + p.m2);
        const v2 = ((p.m2 - p.e * p.m1) * s.v2 + (1 + p.e) * p.m1 * s.v1) / (p.m1 + p.m2);
        s.v1 = v1; s.v2 = v2;
      }
      if (s.x1 < 0 || s.x1 > 1) s.v1 *= -1;
      if (s.x2 < 0 || s.x2 > 1) s.v2 *= -1;
    },
    draw: (c, s, p) => {
      const W = c.width, H = c.height;
      c.fillStyle = '#6366f1'; c.fillRect(s.x1 * W - p.m1 * 10, H / 2 - 20, p.m1 * 20, 40);
      c.fillStyle = '#f472b6'; c.fillRect(s.x2 * W - p.m2 * 10, H / 2 - 20, p.m2 * 20, 40);
    },
    readout: (s) => `v1 = ${(s.v1 * 10).toFixed(2)} m/s   v2 = ${(s.v2 * 10).toFixed(2)} m/s${s.hit ? '   (collided)' : ''}` });

  add({ id: 'sim-wave', name: 'Wave Superposition', desc: 'Two travelling waves and their sum on a string.',
    params: [['a1', 'Amplitude 1', 1], ['k1', 'Wavelength 1 (px)', 60], ['a2', 'Amplitude 2', 0.6], ['k2', 'Wavelength 2 (px)', 40]],
    setup: () => ({ t: 0 }),
    step: (s, p, dt) => { s.t += dt; },
    draw: (c, s, p) => {
      const W = c.width, H = c.height, mid = H / 2;
      const line = (fn, col) => { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let x = 0; x < W; x++) { const y = mid + fn(x); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
      line((x) => 30 * p.a1 * Math.sin(x / p.k1 * 6.283 + s.t * 3), 'rgba(99,102,241,0.6)');
      line((x) => 30 * p.a2 * Math.sin(x / p.k2 * 6.283 + s.t * 4), 'rgba(244,114,182,0.6)');
      line((x) => 30 * (p.a1 * Math.sin(x / p.k1 * 6.283 + s.t * 3) + p.a2 * Math.sin(x / p.k2 * 6.283 + s.t * 4)), '#22d3ee');
    },
    readout: () => 'purple = wave 1, pink = wave 2, cyan = sum' });

  window.PHYS_SIMS = SIMS;
  const el = (id) => document.getElementById(id);
  let cur = null, raf = null, state = null, params = {};

  function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }

  function startSim(sim) {
    cur = sim;
    const p = el('panel');
    p.innerHTML = '';
    const h = document.createElement('h2'); h.textContent = sim.name; h.style.fontSize = '16px'; h.style.margin = '0 0 4px';
    const d = document.createElement('p'); d.textContent = sim.desc; d.style.cssText = 'font-size:12px;color:#989ab3;margin:0 0 12px';
    const grid = document.createElement('div'); grid.className = 'grid';
    const inputs = {};
    sim.params.forEach((pr) => {
      const w = document.createElement('div');
      const l = document.createElement('label'); l.textContent = pr[1];
      const i = document.createElement('input'); i.type = 'number'; i.step = 'any'; i.value = pr[2];
      w.appendChild(l); w.appendChild(i); grid.appendChild(w); inputs[pr[0]] = i;
    });
    const btns = document.createElement('div');
    const reset = document.createElement('button'); reset.className = 'btn btn-primary'; reset.textContent = 'Reset';
    const pause = document.createElement('button'); pause.className = 'btn btn-ghost'; pause.textContent = 'Pause';
    btns.appendChild(reset); btns.appendChild(pause);
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 420;
    const ro = document.createElement('div'); ro.id = 'readout';
    p.appendChild(h); p.appendChild(d); p.appendChild(grid); p.appendChild(btns); p.appendChild(cv); p.appendChild(ro);

    const ctx = cv.getContext('2d');
    let last = performance.now(), paused = false, acc = 0;
    const readP = () => { params = {}; Object.keys(inputs).forEach((k) => { params[k] = num(inputs[k].value, 0); }); };

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!paused) {
        acc += dt;
        while (acc > 1 / 120) { cur.step(state, params, 1 / 120); acc -= 1 / 120; }
      }
      ctx.fillStyle = '#0b0b12'; ctx.fillRect(0, 0, cv.width, cv.height);
      cur.draw(ctx, state, params);
      ro.textContent = cur.readout(state, params);
      raf = requestAnimationFrame(frame);
    }
    function resetSim() { readP(); state = cur.setup(params); last = performance.now(); }
    reset.onclick = resetSim;
    pause.onclick = () => { paused = !paused; pause.textContent = paused ? 'Resume' : 'Pause'; };
    Object.keys(inputs).forEach((k) => { inputs[k].oninput = resetSim; });
    resetSim();
    stop();
    raf = requestAnimationFrame(frame);
  }

  function buildNav() {
    const n = el('nav'); n.innerHTML = '';
    SIMS.forEach((s) => {
      const b = document.createElement('button');
      b.className = 'nav-btn' + (cur && cur.id === s.id ? ' active' : ''); b.textContent = s.name;
      b.onclick = () => { history.replaceState(null, '', '#' + s.id); buildNav(); startSim(s); };
      n.appendChild(b);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const id = (location.hash || '').replace(/^#/, '');
    cur = SIMS.find((s) => s.id === id) || SIMS[0];
    buildNav(); startSim(cur);
  });
})();
