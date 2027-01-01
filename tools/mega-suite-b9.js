(() => {
  'use strict';

  const fmt = (n, d = 4) => {
    if (!Number.isFinite(n)) return 'N/A';
    const fixed = Number(n.toFixed(d));
    if (Math.abs(fixed) >= 1e9 || (fixed !== 0 && Math.abs(fixed) < 1e-6)) {
      return fixed.toExponential(4);
    }
    return fixed.toLocaleString('en-IN', { maximumFractionDigits: d });
  };
  const num = (v, fb = 0) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : fb;
  };
  const numsList = (s) => String(s || '').split(/[\s,;]+/).map(parseFloat).filter(Number.isFinite);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const safeDiv = (a, b, fb = null) => (b !== 0 && Number.isFinite(a) && Number.isFinite(b) ? a / b : fb);
  const gcd = (a, b) => {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { [a, b] = [b, a % b]; }
    return a || 1;
  };
  const fact = (n) => {
    n = Math.floor(n);
    if (n < 0 || n > 170) return NaN;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const isPrime = (n) => {
    n = Math.floor(n);
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i * i <= n; i += 6) {
      if (n % i === 0 || n % (i + 2) === 0) return false;
    }
    return true;
  };
  const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const pairTool = (id, name, desc, fromUnit, toUnit, toFn, invFn, formula, defVal = 1) => ({
    id, group: 'conv', cat: 'math', name, desc,
    fields: [{ k: 'val', label: fromUnit, type: 'number', val: defVal }],
    run: (v) => {
      const x = num(v.val, 0);
      const y = toFn(x);
      const samples = [1, 5, 10, 25, 50, 100];
      const table = samples.map((s) => `  ${fmt(s, 2)} ${fromUnit} = ${fmt(toFn(s), 4)} ${toUnit}`).join('\n');
      return `${fmt(x, 4)} ${fromUnit} = ${fmt(y, 6)} ${toUnit}\nInverse: 1 ${toUnit} = ${fmt(invFn(1), 6)} ${fromUnit}\nFormula: ${formula}\n\nQuick table:\n${table}`;
    }
  });

  window.B9_HELPERS = { fmt, num, numsList, clamp, safeDiv, gcd, fact, isPrime, escHtml, pairTool };
  window.B9_TOOLS = [];

  const nav = () => document.getElementById('toolNav');
  const root = () => document.getElementById('toolRoot');
  const toastEl = () => document.getElementById('toast');
  let activeId = null;
  let activeGroup = 'all';
  let query = '';

  const showToast = (msg) => {
    const el = toastEl();
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 1800);
  };

  const filteredTools = () => {
    const q = query.trim().toLowerCase();
    return window.B9_TOOLS.filter((t) => {
      if (activeGroup !== 'all' && t.group !== activeGroup) return false;
      if (!q) return true;
      return (t.name + ' ' + t.desc + ' ' + t.id + ' ' + t.group).toLowerCase().includes(q);
    });
  };

  const renderNav = () => {
    const el = nav();
    if (!el) return;
    const list = filteredTools();
    const pill = document.getElementById('countPill');
    if (pill) pill.textContent = `${list.length} / ${window.B9_TOOLS.length} tools`;
    el.innerHTML = '';
    list.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = 'nav-btn' + (t.id === activeId ? ' active' : '');
      const title = document.createElement('span');
      title.textContent = t.name;
      const sub = document.createElement('span');
      sub.className = 'nav-sub';
      sub.textContent = `${t.group.toUpperCase()} · ${t.id}`;
      btn.appendChild(title);
      btn.appendChild(sub);
      btn.addEventListener('click', () => selectTool(t.id, true));
      el.appendChild(btn);
    });
    if (!list.length) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:#989ab3;font-size:12px;padding:8px;';
      empty.textContent = 'No matching tools.';
      el.appendChild(empty);
    }
  };

  const renderTool = (tool) => {
    const r = root();
    if (!r || !tool) return;
    r.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'tool-head';
    const h2 = document.createElement('h2');
    h2.textContent = tool.name;
    const p = document.createElement('p');
    p.textContent = tool.desc;
    head.appendChild(h2);
    head.appendChild(p);
    r.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'form-grid';
    const inputs = {};
    (tool.fields || []).forEach((f) => {
      const wrap = document.createElement('div');
      wrap.className = 'field' + (f.type === 'textarea' || f.full ? ' field-full' : '');
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      wrap.appendChild(lbl);
      let el;
      if (f.type === 'select') {
        el = document.createElement('select');
        (f.opts || []).forEach((o) => {
          const opt = document.createElement('option');
          opt.value = o;
          opt.textContent = o;
          if (String(o) === String(f.val)) opt.selected = true;
          el.appendChild(opt);
        });
      } else if (f.type === 'textarea') {
        el = document.createElement('textarea');
        el.value = f.val == null ? '' : String(f.val);
      } else {
        el = document.createElement('input');
        el.type = f.type || 'text';
        el.value = f.val == null ? '' : String(f.val);
        if (f.type === 'number') el.step = 'any';
      }
      if (f.placeholder) el.placeholder = f.placeholder;
      wrap.appendChild(el);
      grid.appendChild(wrap);
      inputs[f.k] = el;
    });
    r.appendChild(grid);

    const actions = document.createElement('div');
    const runBtn = document.createElement('button');
    runBtn.className = 'btn btn-primary';
    runBtn.textContent = 'Calculate / Run';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn btn-ghost';
    copyBtn.textContent = 'Copy Output';
    actions.appendChild(runBtn);
    actions.appendChild(copyBtn);
    r.appendChild(actions);

    const outBox = document.createElement('div');
    outBox.className = 'result-box';
    r.appendChild(outBox);

    const execute = () => {
      const vals = {};
      Object.keys(inputs).forEach((k) => { vals[k] = inputs[k].value; });
      try {
        outBox.textContent = String(tool.run(vals));
      } catch (err) {
        outBox.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
      }
    };

    runBtn.addEventListener('click', execute);
    Object.values(inputs).forEach((el) => {
      el.addEventListener('input', execute);
      el.addEventListener('change', execute);
    });
    copyBtn.addEventListener('click', () => {
      const txt = outBox.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast('Copied output'));
      } else {
        showToast('Select & copy output');
      }
    });
    execute();
  };

  const selectTool = (id, updateHash) => {
    const tool = window.B9_TOOLS.find((t) => t.id === id) || window.B9_TOOLS[0];
    if (!tool) return;
    activeId = tool.id;
    if (updateHash) history.replaceState(null, '', '#' + tool.id);
    renderNav();
    renderTool(tool);
  };

  document.addEventListener('DOMContentLoaded', () => {
    const search = document.getElementById('searchInput');
    if (search) {
      search.addEventListener('input', () => {
        query = search.value;
        renderNav();
      });
    }
    document.querySelectorAll('.ms-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.ms-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        activeGroup = chip.getAttribute('data-group') || 'all';
        renderNav();
      });
    });
    const hashId = (location.hash || '').replace(/^#/, '');
    selectTool(hashId || (window.B9_TOOLS[0] && window.B9_TOOLS[0].id), false);
    window.addEventListener('hashchange', () => {
      const h = (location.hash || '').replace(/^#/, '');
      if (h) selectTool(h, false);
    });
  });
})();
