/* home page — Daylight Industrial Hardware v5: compact OLED strip, pinned tools & Ctrl+K jump */
window.SC = window.SC || {};
(function () {
  'use strict';

  var globalBound = false;
  var oledRaf = null;
  var oledCleanup = null;

  function stopOled() {
    if (oledRaf) {
      cancelAnimationFrame(oledRaf);
      oledRaf = null;
    }
    if (oledCleanup) {
      oledCleanup();
      oledCleanup = null;
    }
  }

  function bindGlobal() {
    if (globalBound) return;
    globalBound = true;

    document.addEventListener('pointermove', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (!el) return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        var hs = document.getElementById('heroSearch');
        var ns = document.getElementById('navSearch');
        var target = (hs && hs.offsetParent !== null) ? hs : ns;
        if (target) {
          target.focus();
          if (typeof target.select === 'function') target.select();
        }
      }
    });

    window.addEventListener('hashchange', function () {
      var h = location.hash || '#/';
      var isHome = (h === '#' || h === '#/' || h === '');
      document.body.classList.toggle('is-home', isHome);
      if (!isHome) stopOled();
    });

    window.addEventListener('sc:pins-changed', function () {
      renderPinnedShelf();
    });
  }

  function initOledStrip() {
    stopOled();
    var canvas = document.getElementById('scOledCanvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0;
    var particles = [];
    var pointer = { x: -999, y: -999, active: false };
    var count = 36;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      w = Math.max(200, Math.floor(rect.width));
      h = Math.max(56, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!particles.length) {
        for (var i = 0; i < count; i++) {
          var bx = ((i + 0.5) / count) * w;
          var by = h * (0.28 + 0.44 * ((i * 37) % 100) / 100);
          particles.push({ x: bx, y: by, bx: bx, by: by, vx: 0, vy: 0, phase: i * 0.45 });
        }
      } else {
        for (var j = 0; j < particles.length; j++) {
          particles[j].bx = ((j + 0.5) / count) * w;
        }
      }
    }

    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
    }
    function onLeave() {
      pointer.active = false;
    }

    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);

    oledCleanup = function () {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };

    var t0 = 0;
    function frame(ts) {
      t0 = ts * 0.0014;
      ctx.clearRect(0, 0, w, h);

      // Faint recessed grid hairline
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var targetY = p.by + Math.sin(t0 + p.phase) * 7;
        var dx = p.bx - p.x;
        var dy = targetY - p.y;
        p.vx += dx * 0.06;
        p.vy += dy * 0.06;

        if (pointer.active) {
          var mx = pointer.x - p.x;
          var my = pointer.y - p.y;
          var dist = Math.sqrt(mx * mx + my * my);
          if (dist < 85 && dist > 1) {
            var pull = (1 - dist / 85) * 1.15;
            p.vx += (mx / dist) * pull;
            p.vy += (my / dist) * pull;
          }
        }

        p.vx *= 0.84;
        p.vy *= 0.84;
        p.x += p.vx;
        p.y += p.vy;

        // Subtle connecting line to next particle
        if (i < particles.length - 1) {
          var n = particles[i + 1];
          ctx.strokeStyle = pointer.active ? 'rgba(255,77,0,0.28)' : 'rgba(0,200,83,0.18)';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
        }

        ctx.fillStyle = (i % 5 === 0) ? '#FF4D00' : '#00C853';
        ctx.beginPath();
        ctx.arc(p.x, p.y, (i % 5 === 0) ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduce) {
        oledRaf = requestAnimationFrame(frame);
      }
    }

    frame(0);
  }

  function renderPinnedShelf() {
    var slot = document.getElementById('pinnedShelf');
    if (!slot || !window.SC.toolcard) return;
    var pins = window.SC.toolcard.getPins();
    if (!pins.length) {
      slot.innerHTML = '';
      slot.style.display = 'none';
      return;
    }
    var tools = window.SC.TOOLS || [];
    var bySlug = {};
    for (var i = 0; i < tools.length; i++) bySlug[tools[i].slug] = tools[i];
    var pinnedTools = pins.map(function (s) { return bySlug[s]; }).filter(Boolean);
    if (!pinnedTools.length) {
      slot.innerHTML = '';
      slot.style.display = 'none';
      return;
    }
    slot.style.display = '';
    slot.innerHTML = '<section class="pinned-section">' +
      '<div class="pinned-head">' +
        '<h2 class="pinned-title">Pinned Tools <span class="pinned-count">' + pinnedTools.length + '</span></h2>' +
        '<button type="button" class="chip" id="clearPinsBtn">Clear pins</button>' +
      '</div>' +
      window.SC.toolcard.grid(pinnedTools) +
    '</section>';
    var clearBtn = document.getElementById('clearPinsBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        try { localStorage.removeItem('sc_v5_pins'); } catch (e) {}
        try { window.dispatchEvent(new CustomEvent('sc:pins-changed', { detail: { pins: [] } })); } catch (e) {}
      });
    }
  }

  function render(root) {
    bindGlobal();
    document.body.classList.add('is-home');

    var tools = window.SC.TOOLS || [];
    var cats = window.SC.CATEGORIES || [];
    var live = tools.filter(function (t) { return !t.premium; });
    var esc = window.SC.toolcard.esc;

    var quickTerms = ['pdf', 'image', 'emi', 'json', 'bmi', 'hash'];
    var html = '<div class="wrap">';

    /* Asymmetric Daylight Hardware Bento Hero */
    html += '<section class="hero-bento">' +
      '<div class="hero-copy">' +
        '<div class="hero-eyebrow">' +
          '<span class="badge"><span class="pulse-dot"></span>' + live.length + ' Studio tools · 4,881 in full hub</span>' +
          '<span class="badge">Zero uploads</span>' +
        '</div>' +
        '<h1>Every tool you need.<br><span class="hero-title-grad">Built like hardware.</span></h1>' +
        '<p class="lead">Split images, merge PDFs, format JSON, calculate EMI and run live utilities directly in browser memory. Zero servers, zero waiting.</p>' +
        '<div class="oled-strip" aria-hidden="true">' +
          '<canvas id="scOledCanvas"></canvas>' +
          '<div class="oled-hud">' +
            '<span class="oled-left"><span class="oled-led"></span>LOCAL ENGINE · READY</span>' +
            '<span class="oled-right">0 KB UPLOAD</span>' +
          '</div>' +
        '</div>' +
        '<div class="cmd-bar">' +
          '<svg class="cmd-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
          '<input id="heroSearch" type="search" placeholder="Jump to any tool… try image, pdf, emi" aria-label="Search tools" autocomplete="off" />' +
          '<span class="cmd-shortcut">Ctrl+K</span>' +
        '</div>' +
        '<div class="quick-chips">' +
          '<span class="quick-label">Try:</span>' +
          quickTerms.map(function (q) {
            return '<a class="chip" href="#/search?q=' + encodeURIComponent(q) + '">' + esc(q) + '</a>';
          }).join('') +
        '</div>' +
        '<div class="hero-cta">' +
          '<a class="btn btn-primary" href="#/category/image">Explore Image Suite ↗</a>' +
          '<a class="btn btn-ghost" href="hub.html">Open 4,881 Full Hub</a>' +
        '</div>' +
      '</div>' +

      '<div class="hero-stage">' +
        '<a class="bento-tile bento-main" href="#/category/image">' +
          '<div>' +
            '<span class="bento-kicker"><span class="pulse-dot"></span>Client-side engine</span>' +
            '<h3>Instant local speed, even on low-end laptops.</h3>' +
            '<p>Files never leave your device. Heavy processing runs straight on Canvas &amp; Web APIs with zero cloud queue.</p>' +
          '</div>' +
          '<div class="bento-stats">' +
            '<div class="bento-stat"><strong>0 KB</strong><span>UPLOADED</span></div>' +
            '<div class="bento-stat"><strong>4,881</strong><span>LIVE TOOLS</span></div>' +
            '<div class="bento-stat"><strong>₹0</strong><span>FOREVER FREE</span></div>' +
          '</div>' +
        '</a>' +
        '<a class="bento-tile bento-mini" data-cat="developer" href="#/category/developer">' +
          '<div class="mini-ico">🧰</div>' +
          '<div><strong>Dev Workbench</strong><span>JSON, regex, hash &amp; encoders</span></div>' +
        '</a>' +
        '<a class="bento-tile bento-mini" data-cat="finance" href="#/category/finance">' +
          '<div class="mini-ico">💰</div>' +
          '<div><strong>Finance &amp; Math</strong><span>EMI, SIP, BMI &amp; instant calcs</span></div>' +
        '</a>' +
      '</div>' +
    '</section>';

    /* Dynamic Pinned Tools Shelf */
    html += '<div id="pinnedShelf" style="display:none"></div>';

    /* Category Grid with per-category colors */
    html += '<section class="section">' +
      '<div class="section-head">' +
        '<div><h2>Categories</h2><div class="sub">Color-coded modules built for quick scanning</div></div>' +
        '<span class="section-link">' + cats.length + ' groups</span>' +
      '</div>' +
      '<div class="cat-grid">';
    cats.forEach(function (c) {
      var n = tools.filter(function (t) { return t.category === c.id; }).length;
      html += '<a class="cat-tile" data-cat="' + esc(c.id) + '" href="#/category/' + esc(c.id) + '">' +
        '<span class="ico">' + c.icon + '</span>' +
        '<span><div class="cname">' + esc(c.name) + '</div><div class="meta">' + n + ' tools</div></span>' +
      '</a>';
    });
    html += '</div></section>';

    /* Bento Popular Tools (first 2 featured wide, rest Swiss grid) */
    html += '<section class="section">' +
      '<div class="section-head">' +
        '<div><h2>Popular in Studio</h2><div class="sub">Tap PIN on any module to lock it to the top</div></div>' +
        '<a class="section-link" href="#/search?q=">Browse all ↗</a>' +
      '</div>' +
      window.SC.toolcard.grid(live.slice(0, 10), { bento: true }) +
    '</section>';

    /* Recently Added */
    html += '<section class="section">' +
      '<div class="section-head">' +
        '<div><h2>Recently added</h2><div class="sub">Freshly shipped utilities</div></div>' +
      '</div>' +
      window.SC.toolcard.grid(live.slice(-6)) +
    '</section>';

    /* Full 4,881 Hub Bridge Banner */
    html += '<section class="section">' +
      '<div class="hub-banner">' +
        '<div>' +
          '<h3>Need the complete 4,881 tool library?</h3>' +
          '<p>Physics labs, Chemistry tools, 100+ unit converters, batch SEO utilities and more live inside the classic Hub.</p>' +
        '</div>' +
        '<a class="btn btn-primary" href="hub.html">Launch Classic Hub ↗</a>' +
      '</div>' +
    '</section>';

    html += '</div>';
    root.innerHTML = html;

    renderPinnedShelf();
    initOledStrip();

    var hs = document.getElementById('heroSearch');
    if (hs) {
      var tmr = null;
      hs.addEventListener('input', function () {
        clearTimeout(tmr);
        var q = hs.value.trim();
        tmr = setTimeout(function () {
          if (q) window.SC.router.go('/search?q=' + encodeURIComponent(q));
        }, 160);
      });
      hs.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var q = hs.value.trim();
          window.SC.router.go('/search?q=' + encodeURIComponent(q));
        }
      });
    }
  }

  window.SC.pages = window.SC.pages || {};
  window.SC.pages.home = render;
})();
