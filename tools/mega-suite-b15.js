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
  const safeDiv = (a, b, fb = 0) => (b !== 0 && Number.isFinite(a) && Number.isFinite(b) ? a / b : fb);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const itemsList = (s) => String(s || '').split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
  const numList = (s) => itemsList(s).map((x) => parseFloat(x)).filter((n) => Number.isFinite(n));
  const randInt = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  window.B15_TOOLS = [];
  window.B15_HELPERS = { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, randInt, pick, shuffle };
  window.B15_ADD = (tool) => { window.B15_TOOLS.push(tool); };

  let activeId = null;
  let activeGroup = 'all';
  let query = '';
  let lastOutput = '';

  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1800);
  };

  const getValues = (tool) => {
    const vals = {};
    (tool.fields || []).forEach((f) => {
      const el = document.getElementById('f_' + f.k);
      vals[f.k] = el ? el.value : (f.v ?? '');
    });
    return vals;
  };

  const runTool = (tool) => {
    if (!tool) return;
    const outBox = document.getElementById('outBox');
    try {
      const res = tool.run(getValues(tool));
      if (res && typeof res.then === 'function') {
        if (outBox) outBox.textContent = 'Computing...';
        res.then((txt) => {
          lastOutput = String(txt ?? '');
          if (outBox) outBox.textContent = lastOutput;
        }).catch((err) => {
          lastOutput = 'Error: ' + err.message;
          if (outBox) outBox.textContent = lastOutput;
        });
      } else {
        lastOutput = String(res ?? '');
        if (outBox) outBox.textContent = lastOutput;
      }
    } catch (err) {
      lastOutput = 'Error: ' + err.message;
      if (outBox) outBox.textContent = lastOutput;
    }
  };

  const selectTool = (id) => {
    const tool = window.B15_TOOLS.find((t) => t.id === id) || window.B15_TOOLS[0];
    if (!tool) return;
    activeId = tool.id;
    history.replaceState(null, '', '#' + tool.id);
    const titleEl = document.getElementById('toolTitle');
    const descEl = document.getElementById('toolDesc');
    const form = document.getElementById('toolForm');
    if (titleEl) titleEl.textContent = tool.name;
    if (descEl) descEl.textContent = tool.desc || '';
    if (form) {
      form.innerHTML = '';
      (tool.fields || []).forEach((f) => {
        const wrap = document.createElement('div');
        wrap.className = 'field';
        const lbl = document.createElement('label');
        lbl.setAttribute('for', 'f_' + f.k);
        lbl.textContent = f.l;
        let inp;
        if (f.t === 'textarea') {
          inp = document.createElement('textarea');
          inp.rows = f.rows || 4;
          inp.value = f.v ?? '';
        } else if (f.t === 'select') {
          inp = document.createElement('select');
          (f.opts || []).forEach((o) => {
            const opt = document.createElement('option');
            if (typeof o === 'object') { opt.value = o.v; opt.textContent = o.l; }
            else { opt.value = o; opt.textContent = o; }
            if (String(opt.value) === String(f.v ?? '')) opt.selected = true;
            inp.appendChild(opt);
          });
        } else {
          inp = document.createElement('input');
          inp.type = f.t || 'text';
          inp.step = f.step || 'any';
          inp.value = f.v ?? '';
        }
        inp.id = 'f_' + f.k;
        inp.addEventListener('input', () => runTool(tool));
        inp.addEventListener('change', () => runTool(tool));
        wrap.appendChild(lbl);
        wrap.appendChild(inp);
        form.appendChild(wrap);
      });
    }
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.id === tool.id);
    });
    runTool(tool);
  };

  const renderList = () => {
    const list = document.getElementById('toolList');
    if (!list) return;
    const q = query.trim().toLowerCase();
    const filtered = window.B15_TOOLS.filter((t) => {
      if (activeGroup !== 'all' && t.group !== activeGroup) return false;
      if (!q) return true;
      return (t.name + ' ' + (t.desc || '') + ' ' + t.group + ' ' + t.id).toLowerCase().includes(q);
    });
    list.innerHTML = '';
    filtered.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-btn' + (t.id === activeId ? ' active' : '');
      btn.dataset.id = t.id;
      btn.innerHTML = `<span>${escHtml(t.name)}</span><span class="nav-sub">${escHtml(t.group)}</span>`;
      btn.addEventListener('click', () => selectTool(t.id));
      list.appendChild(btn);
    });
  };

  const init = () => {
    const pill = document.getElementById('countPill');
    if (pill) pill.textContent = `${window.B15_TOOLS.length} tools`;
    const chips = document.getElementById('groupChips');
    if (chips) {
      const groups = ['all', ...Array.from(new Set(window.B15_TOOLS.map((t) => t.group)))];
      chips.innerHTML = '';
      groups.forEach((g) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip' + (g === activeGroup ? ' active' : '');
        b.textContent = g === 'all' ? 'All' : g;
        b.addEventListener('click', () => {
          activeGroup = g;
          chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === b));
          renderList();
        });
        chips.appendChild(b);
      });
    }
    const s = document.getElementById('searchInput');
    if (s) s.addEventListener('input', (e) => { query = e.target.value; renderList(); });
    const runBtn = document.getElementById('runBtn');
    if (runBtn) runBtn.addEventListener('click', () => selectTool(activeId));
    const copyBtn = document.getElementById('copyBtn');
    if (copyBtn) copyBtn.addEventListener('click', () => {
      if (navigator.clipboard && lastOutput) {
        navigator.clipboard.writeText(lastOutput).then(() => showToast('Copied!')).catch(() => showToast('Copy failed'));
      }
    });
    renderList();
    const hash = location.hash.replace(/^#/, '');
    const initial = window.B15_TOOLS.find((t) => t.id === hash) || window.B15_TOOLS[0];
    if (initial) selectTool(initial.id);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
