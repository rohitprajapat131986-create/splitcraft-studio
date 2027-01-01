(() => {
  'use strict';
  const fmt = (n, d = 4) => {
    if (!Number.isFinite(n)) return 'N/A';
    const f = Number(n.toFixed(d));
    if (Math.abs(f) >= 1e9 || (f !== 0 && Math.abs(f) < 1e-6)) return f.toExponential(4);
    return f.toLocaleString('en-IN', { maximumFractionDigits: d });
  };
  const num = (v, fb = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : fb; };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  window.B10 = { fmt, num, esc };
  window.B10_TOOLS = window.B10_TOOLS || [];
  window.B10.pair = (id, cat, g, name, desc, from, to, f, inv, formula, dv = 1) => {
    const tool = {
      id, cat, g, name, desc,
      fields: [['val', from, dv]],
      run: (v) => {
        const x = num(v.val, 0);
        const y = f(x);
        if (!Number.isFinite(y)) return 'Enter a valid number';
        const rows = [1, 5, 10, 25, 50, 100].map((s) => `  ${fmt(s, 2)} ${from} = ${fmt(f(s), 4)} ${to}`).join('\n');
        return `${fmt(x, 4)} ${from} = ${fmt(y, 6)} ${to}\nInverse: 1 ${to} = ${fmt(inv(1), 6)} ${from}\nFormula: ${formula}\n\nQuick table:\n${rows}`;
      }
    };
    window.B10_TOOLS.push(tool);
    return tool;
  };
  window.B10.t = (id, cat, g, name, desc, fields, run) => window.B10_TOOLS.push({ id, cat, g, name, desc, fields, run });

  const el = (id) => document.getElementById(id);
  let activeId = null, qt = '';
  const toast = (m) => { const t = el('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); };
  const list = () => { const q = qt.trim().toLowerCase(); return window.B10_TOOLS.filter((t) => !q || (t.name + ' ' + t.desc + ' ' + t.id).toLowerCase().includes(q)); };

  function renderNav() {
    const nav = el('toolNav'); if (!nav) return;
    const l = list();
    const pill = el('countPill'); if (pill) pill.textContent = `${l.length} / ${window.B10_TOOLS.length} tools`;
    nav.innerHTML = '';
    l.forEach((t) => {
      const b = document.createElement('button');
      b.className = 'nav-btn' + (t.id === activeId ? ' active' : '');
      const s1 = document.createElement('span'); s1.textContent = t.name;
      const s2 = document.createElement('span'); s2.className = 'nav-sub'; s2.textContent = `${t.g.toUpperCase()} · ${t.id}`;
      b.appendChild(s1); b.appendChild(s2);
      b.onclick = () => select(t.id, true);
      nav.appendChild(b);
    });
    if (!l.length) { const e = document.createElement('div'); e.className = 'empty-note'; e.textContent = 'No matching tools.'; nav.appendChild(e); }
  }

  function renderTool(t) {
    const r = el('toolRoot'); if (!r || !t) return;
    r.innerHTML = '';
    const head = document.createElement('div'); head.className = 'tool-head';
    const h2 = document.createElement('h2'); h2.textContent = t.name;
    const p = document.createElement('p'); p.textContent = t.desc;
    head.appendChild(h2); head.appendChild(p); r.appendChild(head);

    const grid = document.createElement('div'); grid.className = 'form-grid';
    const inputs = {};
    (t.fields || []).forEach((f) => {
      const key = f[0], label = f[1], def = f[2], type = f[3] || 'number';
      const wrap = document.createElement('div'); wrap.className = 'field';
      const lb = document.createElement('label'); lb.textContent = label; wrap.appendChild(lb);
      let inp;
      if (type === 'select') {
        inp = document.createElement('select');
        (f[4] || []).forEach((o) => { const op = document.createElement('option'); op.value = String(o[0]); op.textContent = o[1]; inp.appendChild(op); });
        inp.value = String(def);
      } else {
        inp = document.createElement('input'); inp.type = type === 'text' ? 'text' : 'number'; inp.step = 'any'; inp.value = def == null ? '' : String(def);
      }
      wrap.appendChild(inp); grid.appendChild(wrap); inputs[key] = inp;
    });
    r.appendChild(grid);

    const actions = document.createElement('div'); actions.className = 'actions';
    const runBtn = document.createElement('button'); runBtn.className = 'btn btn-primary'; runBtn.textContent = 'Calculate';
    const copyBtn = document.createElement('button'); copyBtn.className = 'btn btn-ghost'; copyBtn.textContent = 'Copy Output';
    actions.appendChild(runBtn); actions.appendChild(copyBtn); r.appendChild(actions);

    const out = document.createElement('div'); out.className = 'result-box'; r.appendChild(out);

    const exec = () => {
      const vals = {}; Object.keys(inputs).forEach((k) => { vals[k] = inputs[k].value; });
      try { out.textContent = String(t.run(vals)); } catch (e) { out.textContent = 'Error: ' + (e && e.message ? e.message : String(e)); }
    };
    runBtn.onclick = exec;
    Object.values(inputs).forEach((i) => { i.oninput = exec; i.onchange = exec; });
    copyBtn.onclick = () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent || '').then(() => toast('Copied')); else toast('Select & copy'); };
    exec();
  }

  function select(id, hash) {
    const t = window.B10_TOOLS.find((x) => x.id === id) || window.B10_TOOLS[0];
    if (!t) return;
    activeId = t.id;
    if (hash) history.replaceState(null, '', '#' + t.id);
    renderNav(); renderTool(t);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const s = el('searchInput');
    if (s) s.addEventListener('input', () => { qt = s.value; renderNav(); });
    window.addEventListener('hashchange', () => { const h = (location.hash || '').replace(/^#/, ''); if (h) select(h, false); });
    const hid = (location.hash || '').replace(/^#/, '');
    select(hid || (window.B10_TOOLS[0] && window.B10_TOOLS[0].id), false);
  });
})();
