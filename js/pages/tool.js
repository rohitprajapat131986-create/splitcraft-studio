/* tool page */
window.SC = window.SC || {};
(function () {
  'use strict';
  function esc(s) { return window.SC.toolcard.esc(s); }
  function fld(label, id, type, val, extra) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '" ' + (extra || '') + ' /></div>';
  }
  function sel(label, id, opts, val) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '">' + opts.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></div>';
  }
  function fileBox(id, label, multiple) {
    return '<div class="field field-full"><label>' + esc(label) + '</label><label class="file-drop" for="' + id + '"><strong>Drop or choose file</strong><span>Nothing is uploaded — processed in your browser</span><input id="' + id + '" type="file" ' + (multiple ? 'multiple' : '') + ' /></label></div>';
  }
  function area(id, label, ph) {
    return '<div class="field field-full"><label for="' + id + '">' + esc(label) + '</label><textarea id="' + id + '" rows="6" placeholder="' + esc(ph || '') + '"></textarea></div>';
  }

  function buildUI(t) {
    var u = t.ui;
    if (u === 'split') return fileBox('f', 'Image') + '<div class="form-grid">' + fld('Columns', 'cols', 'number', 3, 'min="1"') + fld('Rows', 'rows', 'number', 3, 'min="1"') + '</div>';
    if (u === 'compress') return fileBox('f', 'Image') + fld('Quality (1-100)', 'quality', 'number', 70, 'min="1" max="100"');
    if (u === 'resize') return fileBox('f', 'Image') + '<div class="form-grid">' + fld('Width (px)', 'width', 'number', 800) + fld('Height (px, blank = auto)', 'height', 'number', '') + '</div>';
    if (u === 'rotate') return fileBox('f', 'Image') + sel('Rotate', 'deg', [['90', '90°'], ['180', '180°'], ['270', '270°']], '90');
    if (u === 'filter') return fileBox('f', 'Image') + sel('Filter', 'mode', [['gray', 'Grayscale'], ['sepia', 'Sepia'], ['invert', 'Invert'], ['threshold', 'Threshold'], ['posterize', 'Posterize']], 'gray');
    if (u === 'blur') return fileBox('f', 'Image') + fld('Radius (px)', 'r', 'number', 4, 'min="1"');
    if (u === 'watermark') return fileBox('f', 'Image') + '<div class="form-grid">' + fld('Text', 'text', 'text', '© SplitCraft') + fld('Size (px)', 'size', 'number', 28) + '</div>';
    if (u === 'border') return fileBox('f', 'Image') + '<div class="form-grid">' + fld('Border (px)', 'border', 'number', 20) + fld('Colour', 'color', 'text', '#ffffff') + '</div>';
    if (u === 'rounded') return fileBox('f', 'Image') + fld('Radius (px)', 'radius', 'number', 40);
    if (u === 'brightness') return fileBox('f', 'Image') + '<div class="form-grid">' + fld('Brightness (-100..100)', 'brightness', 'number', 0) + fld('Contrast (-100..100)', 'contrast', 'number', 0) + '</div>';
    if (u === 'simple') return fileBox('f', 'Image');
    if (u === 'pdf-merge') return fileBox('f', 'PDF files (choose 2 or more)', true);
    if (u === 'pdf-split') return fileBox('f', 'PDF file') + '<div class="form-grid">' + fld('From page', 'from', 'number', 1) + fld('To page', 'to', 'number', 1) + '</div>';
    if (u === 'audio-trim') return fileBox('f', 'Audio file') + '<div class="form-grid">' + fld('Start (seconds)', 'start', 'number', 0) + fld('End (seconds)', 'end', 'number', 10) + '</div>';
    if (u === 'textarea') return area('text', 'Input', 'Type or paste here…');
    if (u === 'case') return area('text', 'Text', 'Type or paste text…') + sel('Convert to', 'mode', [['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case'], ['camel', 'camelCase']], 'upper');
    if (u === 'codec') return area('text', 'Input', 'Text to encode / decode…') + sel('Mode', 'mode', [['encode', 'Encode'], ['decode', 'Decode']], 'encode');
    if (u === 'lorem') return fld('Words', 'n', 'number', 50);
    if (u === 'count') return fld('How many', 'n', 'number', 5);
    if (u === 'hash') return area('text', 'Text', 'Text to hash…') + sel('Algorithm', 'algo', [['SHA-256', 'SHA-256'], ['SHA-1', 'SHA-1'], ['SHA-512', 'SHA-512']], 'SHA-256');
    if (u === 'password') return '<div class="form-grid">' + fld('Length', 'length', 'number', 16) + sel('Include symbols', 'symbols', [['', 'No'], ['1', 'Yes']], '') + '</div>';
    if (u === 'regex') return area('text', 'Test text', 'Text to test…') + '<div class="form-grid">' + fld('Pattern', 'pattern', 'text', '\\w+') + fld('Flags', 'flags', 'text', 'g') + '</div>';
    if (u === 'percent') return '<div class="form-grid">' + fld('A', 'a', 'number', 20) + fld('B', 'b', 'number', 150) + sel('Mode', 'mode', [['of', 'A% of B'], ['change', '% change A→B'], ['ratio', 'A is what % of B']], 'of') + '</div>';
    if (u === 'unit') return '<div class="form-grid">' + fld('Value', 'value', 'number', 1) + sel('From', 'from', [['km', 'km'], ['m', 'm'], ['cm', 'cm'], ['mi', 'miles'], ['ft', 'feet'], ['in', 'inches'], ['kg', 'kg'], ['g', 'g'], ['lb', 'lb'], ['oz', 'oz'], ['KB', 'KB'], ['MB', 'MB'], ['GB', 'GB'], ['C', '°C'], ['F', '°F']], 'km') + sel('To', 'to', [['km', 'km'], ['m', 'm'], ['cm', 'cm'], ['mi', 'miles'], ['ft', 'feet'], ['in', 'inches'], ['kg', 'kg'], ['g', 'g'], ['lb', 'lb'], ['oz', 'oz'], ['KB', 'KB'], ['MB', 'MB'], ['GB', 'GB'], ['C', '°C'], ['F', '°F']], 'mi') + '</div>';
    if (u === 'base') return '<div class="form-grid">' + fld('Value', 'value', 'text', '255') + sel('From base', 'from', [['10', 'Decimal'], ['2', 'Binary'], ['8', 'Octal'], ['16', 'Hex']], '10') + '</div>';
    if (u === 'gst') return '<div class="form-grid">' + fld('Amount', 'amount', 'number', 1000) + fld('GST %', 'rate', 'number', 18) + sel('Mode', 'mode', [['add', 'Add GST'], ['remove', 'Remove GST']], 'add') + '</div>';
    if (u === 'emi') return '<div class="form-grid">' + fld('Loan amount', 'principal', 'number', 500000) + fld('Rate % per year', 'rate', 'number', 9) + fld('Years', 'years', 'number', 5) + '</div>';
    if (u === 'sip') return '<div class="form-grid">' + fld('Monthly SIP', 'monthly', 'number', 5000) + fld('Expected return %', 'rate', 'number', 12) + fld('Years', 'years', 'number', 10) + '</div>';
    if (u === 'discount') return '<div class="form-grid">' + fld('Price', 'price', 'number', 1200) + fld('Discount %', 'discount', 'number', 25) + '</div>';
    if (u === 'bmi') return '<div class="form-grid">' + fld('Weight (kg)', 'weight', 'number', 70) + fld('Height (cm)', 'height', 'number', 170) + '</div>';
    if (u === 'bmr') return '<div class="form-grid">' + fld('Age', 'age', 'number', 25) + fld('Weight (kg)', 'weight', 'number', 70) + fld('Height (cm)', 'height', 'number', 170) + sel('Sex', 'sex', [['m', 'Male'], ['f', 'Female']], 'm') + '</div>';
    if (u === 'water') return '<div class="form-grid">' + fld('Weight (kg)', 'weight', 'number', 65) + fld('Activity (min/day)', 'activity', 'number', 30) + '</div>';
    if (u === 'dates') return '<div class="form-grid">' + fld('From', 'from', 'text', '2027-01-01') + fld('To', 'to', 'text', '2027-12-31') + '</div>';
    if (u === 'age') return '<div class="form-grid">' + fld('Date of birth', 'dob', 'text', '1998-05-15') + fld('On date', 'on', 'text', '2027-01-01') + '</div>';
    return area('text', 'Input', 'Type here…');
  }

  function gather(root) {
    var o = {}, els = root.querySelectorAll('input,select,textarea');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (!e.id || e.type === 'file') continue;
      o[e.id] = e.type === 'number' ? (e.value === '' ? undefined : Number(e.value)) : e.value;
    }
    return o;
  }

  function render(root, ctx) {
    var tool = window.SC.findTool(ctx.args && ctx.args[0]);
    if (!tool) { root.innerHTML = '<div class="wrap"><h1>Tool not found</h1><p class="lead"><a href="#/">Back to home</a></p></div>'; return; }
    var cats = window.SC.CATEGORIES || [], cat = cats.filter(function (c) { return c.id === tool.category; })[0];
    var related = (window.SC.TOOLS || []).filter(function (t) { return t.category === tool.category && t.slug !== tool.slug; }).slice(0, 6);
    var html = '<div class="wrap tool-page">';
    html += '<nav class="crumbs"><a href="#/">Home</a><span class="sep">/</span><a href="#/category/' + esc(tool.category) + '">' + esc(cat ? cat.name : tool.category) + '</a><span class="sep">/</span><span>' + esc(tool.name) + '</span></nav>';
    html += '<h1>' + esc(tool.name) + '</h1><p class="desc">' + esc(tool.desc) + '</p>';
    html += '<div class="tool-wrap"><div class="panel">';
    html += '<form id="toolForm" class="form-grid">' + buildUI(tool) + '</form>';
    html += '<div class="actions"><button id="runBtn" class="btn btn-primary" type="button">Run</button><button id="clearBtn" class="btn btn-ghost" type="button">Reset</button></div>';
    html += '<div id="outBox" hidden><div class="panel-title" style="margin-bottom:6px">Result</div><div id="out"></div></div>';
    html += '</div><aside><div class="side-card"><h3>Related tools</h3><ul>' + related.map(function (t) { return '<li><a href="#/tools/' + esc(t.slug) + '">' + esc(t.name) + '</a></li>'; }).join('') + '</ul></div></aside></div>';
    html += '<div class="prose"><h2>How to use</h2><ol><li>Fill in the fields or choose your file (it never leaves your browser).</li><li>Press <strong>Run</strong>.</li><li>Download the result, or copy it.</li></ol></div>';
    html += '<div class="prose faq"><h2>FAQ</h2><details><summary>Is my file uploaded anywhere?</summary><p>No. Everything runs inside your browser using JavaScript and the Canvas API.</p></details><details><summary>Is it free?</summary><p>Yes — free and MIT licensed, with no sign-up.</p></details></div>';
    html += '</div>';
    root.innerHTML = html;

    var btn = document.getElementById('runBtn'), outBox = document.getElementById('outBox'), out = document.getElementById('out');
    btn.addEventListener('click', async function () {
      var engine = window.SC.ENGINES[tool.engine];
      if (!engine) { outBox.hidden = false; out.innerHTML = '<div class="err">Engine not available for this tool.</div>'; return; }
      btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Running…';
      outBox.hidden = false; out.innerHTML = '<span class="spinner"></span>';
      try {
        var p = gather(root), res;
        var hasFile = p.f !== undefined || document.getElementById('f');
        if (hasFile && tool.ui !== 'textarea' && tool.ui !== 'case' && tool.ui !== 'codec' && tool.ui !== 'hash' && tool.ui !== 'regex' && tool.ui !== 'password') {
          var inp = document.getElementById('f');
          if (!inp || !inp.files.length) throw new Error('Choose a file first');
          res = tool.ui === 'pdf-merge' ? await engine(inp.files, p) : await engine(inp.files[0], p);
        } else if (tool.ui === 'textarea' || tool.ui === 'case' || tool.ui === 'codec' || tool.ui === 'hash' || tool.ui === 'regex') {
          res = await engine(p.text, p);
        } else if (tool.ui === 'count') {
          res = await engine(p.n);
        } else if (tool.ui === 'lorem') {
          res = await engine(p.n);
        } else if (tool.ui === 'password') {
          res = await engine({ length: p.length, symbols: !!p.symbols });
        } else {
          res = await engine(p);
        }
        if (res && res.blob) {
          var url = URL.createObjectURL(res.blob);
          var isImg = res.blob.type.indexOf('image') === 0;
          out.innerHTML = '<div class="out-head"><span>' + esc(res.name || 'output') + '</span><div class="out-actions"><a class="btn btn-primary" download="' + esc(res.name || 'output') + '" href="' + url + '">Download</a></div></div>' + (isImg ? '<img class="result-img" alt="Result preview" src="' + url + '" />' : '');
        } else {
          out.innerHTML = '<div class="out">' + esc(typeof res === 'string' ? res : JSON.stringify(res, null, 2)) + '</div>';
        }
      } catch (e) {
        out.innerHTML = '<div class="err">' + esc(e && e.message ? e.message : String(e)) + '</div>';
      }
      btn.disabled = false; btn.textContent = 'Run';
    });
    document.getElementById('clearBtn').addEventListener('click', function () { render(root, ctx); });
  }
  window.SC.pages = window.SC.pages || {};
  window.SC.pages.tool = render;
})();
