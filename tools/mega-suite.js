(() => {
  'use strict';


  const fmt = (n, d = 2) => {
    if (!Number.isFinite(n)) return 'Invalid input';
    return Number(n.toFixed(d)).toLocaleString('en-IN', { maximumFractionDigits: d });
  };
  const num = (v, fb = 0) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : fb;
  };
  const numsList = (s) => (s || '').split(/[\s,;]+/).map(parseFloat).filter(Number.isFinite);
  const gcd = (a, b) => {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { [a, b] = [b, a % b]; }
    return a || 1;
  };
  const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const unescHtml = (s) => {
    const el = document.createElement('textarea');
    el.innerHTML = s;
    return el.value;
  };

  const MORSE = {
    A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',
    M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',
    Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....',
    '6':'-....','7':'--...','8':'---..','9':'----.',' ':'/'
  };
  const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
  const NATO = {
    A:'Alpha',B:'Bravo',C:'Charlie',D:'Delta',E:'Echo',F:'Foxtrot',G:'Golf',H:'Hotel',I:'India',J:'Juliett',
    K:'Kilo',L:'Lima',M:'Mike',N:'November',O:'Oscar',P:'Papa',Q:'Quebec',R:'Romeo',S:'Sierra',T:'Tango',
    U:'Uniform',V:'Victor',W:'Whiskey',X:'X-ray',Y:'Yankee',Z:'Zulu','0':'Zero','1':'One','2':'Two',
    '3':'Three','4':'Four','5':'Five','6':'Six','7':'Seven','8':'Eight','9':'Niner'
  };

  const unitTool = (id, name, desc, units, defFrom, defTo, defVal = 1) => ({
    id, group: 'geo', cat: 'math', name, desc,
    fields: [
      { k: 'val', label: 'Value', type: 'number', val: defVal },
      { k: 'from', label: 'From', type: 'select', opts: Object.keys(units), val: defFrom },
      { k: 'to', label: 'To', type: 'select', opts: Object.keys(units), val: defTo }
    ],
    run: (v) => {
      const x = num(v.val);
      const base = x * units[v.from];
      const out = base / units[v.to];
      return `${fmt(x, 4)} ${v.from} = ${fmt(out, 6)} ${v.to}\n\nAll conversions:\n` +
        Object.keys(units).map(u => `  ${fmt(base / units[u], 6)} ${u}`).join('\n');
    }
  });


  window.MEGA_HELPERS = { fmt, num, numsList, gcd, escHtml, unescHtml, MORSE, MORSE_REV, NATO, unitTool };
  window.MEGA_SUITE_TOOLS = [];


  // Expose metadata for optional inspection
  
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
    return window.MEGA_SUITE_TOOLS.filter(t => {
      if (activeGroup !== 'all' && t.group !== activeGroup) return false;
      if (!q) return true;
      return (t.name + ' ' + t.desc + ' ' + t.id).toLowerCase().includes(q);
    });
  };

  const renderNav = () => {
    const list = filteredTools();
    const pill = document.getElementById('countPill');
    if (pill) pill.textContent = `${list.length} / ${window.MEGA_SUITE_TOOLS.length} tools`;
    nav().innerHTML = list.map(t =>
      `<button class="nav-btn${t.id === activeId ? ' active' : ''}" data-id="${t.id}">${t.name}<span class="nav-sub">${t.desc}</span></button>`
    ).join('') || '<div style="font-size:12px;color:#989ab3;padding:8px;">No matching tools</div>';
    nav().querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => selectTool(btn.dataset.id));
    });
  };

  const renderTool = () => {
    const t = window.MEGA_SUITE_TOOLS.find(x => x.id === activeId) || window.MEGA_SUITE_TOOLS[0];
    activeId = t.id;
    const fieldsHtml = t.fields.map(f => {
      const cls = f.type === 'textarea' ? 'field field-full' : 'field';
      let ctrl = '';
      if (f.type === 'select') {
        ctrl = `<select id="f_${f.k}">${f.opts.map(o => `<option${String(o) === String(f.val) ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
      } else if (f.type === 'textarea') {
        ctrl = `<textarea id="f_${f.k}">${escHtml(String(f.val ?? ''))}</textarea>`;
      } else {
        ctrl = `<input id="f_${f.k}" type="${f.type}" step="any" value="${escHtml(String(f.val ?? ''))}" />`;
      }
      return `<div class="${cls}"><label for="f_${f.k}">${f.label}</label>${ctrl}</div>`;
    }).join('');

    root().innerHTML = `
      <div class="tool-head">
        <h2>${t.name}</h2>
        <p>${t.desc}</p>
      </div>
      <div class="form-grid">${fieldsHtml}</div>
      <div>
        <button class="btn btn-primary" id="runBtn">Calculate / Run</button>
        <button class="btn btn-ghost" id="copyBtn">Copy Result</button>
      </div>
      <div class="result-box" id="resBox"></div>
    `;

    const execRun = () => {
      const vals = {};
      t.fields.forEach(f => { const el = document.getElementById('f_' + f.k); vals[f.k] = el ? el.value : ''; });
      document.getElementById('resBox').textContent = String(t.run(vals));
    };
    document.getElementById('runBtn').addEventListener('click', execRun);
    document.getElementById('copyBtn').addEventListener('click', () => {
      const txt = document.getElementById('resBox').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => showToast('Copied result'));
      else showToast('Result ready');
    });
    execRun();
  };

  const selectTool = (id) => {
    activeId = id;
    history.replaceState(null, '', '#' + id);
    if (!activeId && window.MEGA_SUITE_TOOLS.length) activeId = window.MEGA_SUITE_TOOLS[0].id;
    renderNav();
    renderTool();
  };

  const init = () => {
    const hash = (location.hash || '').replace(/^#/, '');
    if (hash && window.MEGA_SUITE_TOOLS.some(t => t.id === hash)) activeId = hash;

    const searchEl = document.getElementById('searchInput');
    if (searchEl) searchEl.addEventListener('input', (e) => { query = e.target.value; renderNav(); });
    document.querySelectorAll('.ms-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        activeGroup = chip.dataset.group;
        document.querySelectorAll('.ms-chip').forEach(c => c.classList.toggle('active', c === chip));
        renderNav();
      });
    });
    if (!activeId && window.MEGA_SUITE_TOOLS.length) activeId = window.MEGA_SUITE_TOOLS[0].id;
    renderNav();
    renderTool();
  };

  document.addEventListener('DOMContentLoaded', init);
})();
