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

  window.B14_TOOLS = [];
  window.B14_HELPERS = { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, randInt };

  const add = (tool) => {
    window.B14_TOOLS.push(tool);
  };

  // Helper for linear unit converter tools: value * factor
  const addUnit = (id, name, group, cat, fromUnit, toUnit, factor, defVal = 1) => {
    const f = Number(factor);
    const inv = f !== 0 ? 1 / f : 0;
    add({
      id,
      name,
      group,
      cat,
      desc: `Convert ${fromUnit} to ${toUnit} instantly in your browser (with reverse preview).`,
      fields: [{ k: 'val', l: `Value (${fromUnit})`, t: 'number', v: String(defVal) }],
      run: (v) => {
        const x = num(v.val, defVal);
        const out = x * f;
        const rev = x * inv;
        return `${fmt(x, 6)} ${fromUnit} = ${fmt(out, 6)} ${toUnit}\n\nReverse: ${fmt(x, 6)} ${toUnit} = ${fmt(rev, 6)} ${fromUnit}\nFactor: 1 ${fromUnit} = ${fmt(f, 8)} ${toUnit}`;
      }
    });
  };

  window.B14_ADD = add;
  window.B14_ADD_UNIT = addUnit;

  let activeId = null;
  let activeGroup = 'all';
  let query = '';
  let lastOutput = '';
  let renderLimit = 120;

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
    return window.B14_TOOLS.filter((t) => {
      if (activeGroup !== 'all' && t.group !== activeGroup) return false;
      if (!q) return true;
      return (t.name + ' ' + t.desc + ' ' + t.id + ' ' + t.group + ' ' + t.cat).toLowerCase().includes(q);
    });
  };

  const renderChips = () => {
    const box = document.getElementById('groupChips');
    if (!box) return;
    const groups = ['all'];
    window.B14_TOOLS.forEach((t) => { if (!groups.includes(t.group)) groups.push(t.group); });
    box.innerHTML = groups.map((g) => `<button class="chip ${g === activeGroup ? 'active' : ''}" data-g="${escHtml(g)}">${escHtml(g === 'all' ? 'All' : g)}</button>`).join('');
    box.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeGroup = btn.getAttribute('data-g');
        renderLimit = 120;
        renderChips();
        renderNav();
      });
    });
  };

  const renderNav = () => {
    const nav = document.getElementById('toolNav');
    const pill = document.getElementById('countPill');
    const list = filteredTools();
    if (pill) pill.textContent = `${list.length} / ${window.B14_TOOLS.length} tools`;
    if (!nav) return;
    nav.innerHTML = '';
    const slice = list.slice(0, renderLimit);
    slice.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = 'nav-btn' + (t.id === activeId ? ' active' : '');
      btn.innerHTML = `<span>${escHtml(t.name)}</span><span class="nav-sub">${escHtml(t.group)}</span>`;
      btn.addEventListener('click', () => selectTool(t.id, true));
      nav.appendChild(btn);
    });
    if (list.length > renderLimit) {
      const more = document.createElement('button');
      more.className = 'btn';
      more.textContent = `Show ${Math.min(120, list.length - renderLimit)} more (${list.length - renderLimit} left)`;
      more.addEventListener('click', () => { renderLimit += 120; renderNav(); });
      nav.appendChild(more);
    }
  };

  const selectTool = (id, pushHash) => {
    const tool = window.B14_TOOLS.find((t) => t.id === id) || window.B14_TOOLS[0];
    if (!tool) return;
    activeId = tool.id;
    if (pushHash) history.replaceState(null, '', '#' + tool.id);
    const root = document.getElementById('toolRoot');
    if (!root) return;

    const fieldsHtml = (tool.fields || []).map((f) => {
      const fid = 'f_' + f.k;
      if (f.t === 'textarea') {
        return `<div class="field" style="grid-column:1/-1"><label for="${fid}">${escHtml(f.l)}</label><textarea id="${fid}" rows="4">${escHtml(f.v ?? '')}</textarea></div>`;
      }
      if (f.t === 'select') {
        const opts = (f.opts || []).map((o) => {
          const val = typeof o === 'object' ? o.v : o;
          const lbl = typeof o === 'object' ? o.l : o;
          return `<option value="${escHtml(val)}" ${String(val) === String(f.v) ? 'selected' : ''}>${escHtml(lbl)}</option>`;
        }).join('');
        return `<div class="field"><label for="${fid}">${escHtml(f.l)}</label><select id="${fid}">${opts}</select></div>`;
      }
      return `<div class="field"><label for="${fid}">${escHtml(f.l)}</label><input id="${fid}" type="${escHtml(f.t || 'text')}" value="${escHtml(f.v ?? '')}" step="any" /></div>`;
    }).join('');

    root.innerHTML = `
      <div>
        <span class="pill">${escHtml(tool.group)}</span>
        <h2 class="tool-title" style="margin-top:8px">${escHtml(tool.name)}</h2>
        <p class="tool-desc">${escHtml(tool.desc)}</p>
      </div>
      <div class="form-grid">${fieldsHtml}</div>
      <div class="actions">
        <button class="btn btn-primary" id="runBtn">Calculate</button>
        <button class="btn" id="copyBtn">Copy Result</button>
        <button class="btn" id="resetBtn">Reset</button>
      </div>
      <div class="out-box" id="outBox"></div>
    `;

    const readVals = () => {
      const v = {};
      (tool.fields || []).forEach((f) => {
        const el = document.getElementById('f_' + f.k);
        v[f.k] = el ? el.value : f.v;
      });
      return v;
    };

    const run = () => {
      const out = document.getElementById('outBox');
      try {
        const res = String(tool.run(readVals()));
        lastOutput = res;
        if (out) out.textContent = res;
      } catch (err) {
        if (out) out.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
      }
    };

    document.getElementById('runBtn').addEventListener('click', run);
    document.getElementById('copyBtn').addEventListener('click', () => {
      if (navigator.clipboard && lastOutput) {
        navigator.clipboard.writeText(lastOutput).then(() => showToast('Copied!')).catch(() => showToast('Copy failed'));
      }
    });
    document.getElementById('resetBtn').addEventListener('click', () => selectTool(tool.id, false));
    (tool.fields || []).forEach((f) => {
      const el = document.getElementById('f_' + f.k);
      if (el) el.addEventListener('input', run);
    });
    run();
    renderNav();
  };

  window.addEventListener('DOMContentLoaded', () => {
    const search = document.getElementById('toolSearch');
    if (search) {
      search.addEventListener('input', (e) => {
        query = e.target.value;
        renderLimit = 120;
        renderNav();
      });
    }
    renderChips();
    const initial = location.hash ? location.hash.slice(1) : '';
    selectTool(initial, false);
  });

  window.addEventListener('hashchange', () => {
    if (location.hash) selectTool(location.hash.slice(1), false);
  });
})();
