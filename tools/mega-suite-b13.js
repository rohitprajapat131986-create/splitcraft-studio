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
  const randInt = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;

  window.B13_HELPERS = { fmt, num, safeDiv, clamp, escHtml, itemsList, randInt };
  window.B13_TOOLS = [];

  let activeId = null;
  let activeGroup = 'all';
  let query = '';
  let lastOutput = '';

  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 1800);
  };

  const filteredTools = () => {
    const q = query.trim().toLowerCase();
    return window.B13_TOOLS.filter((t) => {
      if (activeGroup !== 'all' && t.group !== activeGroup) return false;
      if (!q) return true;
      return (t.name + ' ' + t.desc + ' ' + t.id + ' ' + t.group).toLowerCase().includes(q);
    });
  };

  const renderChips = () => {
    const box = document.getElementById('groupChips');
    if (!box) return;
    const groups = ['all'];
    window.B13_TOOLS.forEach((t) => { if (!groups.includes(t.group)) groups.push(t.group); });
    box.innerHTML = groups.map((g) => `<button class="chip ${g === activeGroup ? 'active' : ''}" data-g="${escHtml(g)}">${escHtml(g === 'all' ? 'All' : g)}</button>`).join('');
    box.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeGroup = btn.getAttribute('data-g');
        renderChips();
        renderNav();
      });
    });
  };

  const renderNav = () => {
    const nav = document.getElementById('toolNav');
    const pill = document.getElementById('countPill');
    const list = filteredTools();
    if (pill) pill.textContent = `${list.length} / ${window.B13_TOOLS.length} tools`;
    if (!nav) return;
    nav.innerHTML = '';
    list.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = 'nav-btn' + (t.id === activeId ? ' active' : '');
      btn.innerHTML = `<span>${escHtml(t.name)}</span><span class="nav-sub">${escHtml(t.group)}</span>`;
      btn.addEventListener('click', () => selectTool(t.id, true));
      nav.appendChild(btn);
    });
  };

  const selectTool = (id, pushHash) => {
    const tool = window.B13_TOOLS.find((t) => t.id === id) || window.B13_TOOLS[0];
    if (!tool) return;
    activeId = tool.id;
    if (pushHash) history.replaceState(null, '', '#' + tool.id);
    renderNav();
    const root = document.getElementById('toolRoot');
    if (!root) return;

    const fieldsHtml = (tool.fields || []).map((f) => {
      const idAttr = `f_${f.k}`;
      const def = f.def == null ? '' : String(f.def);
      if (f.type === 'select') {
        const opts = (f.opts || []).map((o) => {
          const val = typeof o === 'object' ? o.v : o;
          const lbl = typeof o === 'object' ? o.l : o;
          return `<option value="${escHtml(val)}" ${String(val) === def ? 'selected' : ''}>${escHtml(lbl)}</option>`;
        }).join('');
        return `<div class="field"><label for="${idAttr}">${escHtml(f.l)}</label><select id="${idAttr}">${opts}</select></div>`;
      }
      if (f.type === 'textarea') {
        return `<div class="field" style="grid-column: 1 / -1;"><label for="${idAttr}">${escHtml(f.l)}</label><textarea id="${idAttr}" rows="4">${escHtml(def)}</textarea></div>`;
      }
      const typ = f.type || 'number';
      return `<div class="field"><label for="${idAttr}">${escHtml(f.l)}</label><input id="${idAttr}" type="${escHtml(typ)}" step="any" value="${escHtml(def)}" /></div>`;
    }).join('');

    root.innerHTML = `
      <div>
        <span class="pill">${escHtml(tool.group)}</span>
        <h2 class="tool-title" style="margin-top:8px;">${escHtml(tool.name)}</h2>
        <p class="tool-desc" style="margin-top:4px;">${escHtml(tool.desc)}</p>
      </div>
      <div class="form-grid">${fieldsHtml}</div>
      <div class="actions">
        <button class="btn btn-primary" id="runBtn">Calculate / Run</button>
        <button class="btn" id="copyBtn">Copy Result</button>
      </div>
      <div class="out-box" id="outBox">Ready.</div>
    `;

    const run = () => {
      const vals = {};
      (tool.fields || []).forEach((f) => {
        const el = document.getElementById(`f_${f.k}`);
        vals[f.k] = el ? el.value : f.def;
      });
      try {
        const res = tool.run(vals, window.B13_HELPERS);
        lastOutput = String(res == null ? '' : res);
        const out = document.getElementById('outBox');
        if (out) out.textContent = lastOutput;
      } catch (err) {
        lastOutput = 'Error: ' + (err && err.message ? err.message : String(err));
        const out = document.getElementById('outBox');
        if (out) out.textContent = lastOutput;
      }
    };

    document.getElementById('runBtn').addEventListener('click', run);
    document.getElementById('copyBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(lastOutput);
        showToast('Result copied');
      } catch (_) {
        showToast('Copy not available');
      }
    });
    root.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', run));
    run();
  };

  window.addEventListener('DOMContentLoaded', () => {
    const s = document.getElementById('toolSearch');
    if (s) s.addEventListener('input', (e) => { query = e.target.value; renderNav(); });
    renderChips();
    const initial = location.hash ? location.hash.slice(1) : '';
    selectTool(initial || (window.B13_TOOLS[0] && window.B13_TOOLS[0].id), false);
  });
})();
