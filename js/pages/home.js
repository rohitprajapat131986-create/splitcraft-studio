/* home page — Bento Hero, Swiss Grid & Cursor Spotlight */
window.SC = window.SC || {};
(function () {
  'use strict';

  var spotlightBound = false;
  function bindSpotlight() {
    if (spotlightBound) return;
    spotlightBound = true;
    document.addEventListener('pointermove', function (e) {
      var el = e.target.closest ? e.target.closest('.card') : null;
      if (!el) return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    window.addEventListener('hashchange', function () {
      var h = location.hash || '#/';
      document.body.classList.toggle('is-home', h === '#' || h === '#/' || h === '');
    });
  }

  function render(root) {
    bindSpotlight();
    document.body.classList.add('is-home');

    var tools = window.SC.TOOLS || [];
    var cats = window.SC.CATEGORIES || [];
    var live = tools.filter(function (t) { return !t.premium; });
    var esc = window.SC.toolcard.esc;

    var quickTerms = ['pdf', 'image', 'emi', 'json', 'bmi', 'hash'];
    var html = '<div class="wrap">';

    /* Asymmetric Bento Hero */
    html += '<section class="hero-bento">' +
      '<div class="hero-copy">' +
        '<div class="hero-eyebrow">' +
          '<span class="badge"><span class="pulse-dot"></span>' + live.length + ' Studio tools · 2,011+ in full hub</span>' +
          '<span class="badge">Zero uploads</span>' +
        '</div>' +
        '<h1>Every tool you need.<br><span class="hero-title-grad">Private by design.</span></h1>' +
        '<p class="lead">Split images, merge PDFs, format JSON, calculate EMI and run live utilities directly in browser memory. No sign-ups, no servers, no waiting.</p>' +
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
          '<a class="btn btn-ghost" href="hub.html">Open 2,011+ Full Hub</a>' +
        '</div>' +
      '</div>' +

      '<div class="hero-stage">' +
        '<a class="bento-tile bento-main" href="#/category/image">' +
          '<div>' +
            '<span class="bento-kicker"><span class="pulse-dot"></span>Client-side engine</span>' +
            '<h3>Instant local speed, even on low-end laptops.</h3>' +
            '<p>Files never leave your device. Heavy processing runs straight on Canvas & Web APIs with zero cloud queue.</p>' +
          '</div>' +
          '<div class="bento-stats">' +
            '<div class="bento-stat"><strong>0 KB</strong><span>UPLOADED</span></div>' +
            '<div class="bento-stat"><strong>2,011+</strong><span>TOTAL TOOLS</span></div>' +
            '<div class="bento-stat"><strong>₹0</strong><span>FOREVER FREE</span></div>' +
          '</div>' +
        '</a>' +
        '<a class="bento-tile bento-mini" data-cat="developer" href="#/category/developer">' +
          '<div class="mini-ico">💻</div>' +
          '<div><strong>Dev Workbench</strong><span>JSON, regex, hash & encoders</span></div>' +
        '</a>' +
        '<a class="bento-tile bento-mini" data-cat="finance" href="#/category/finance">' +
          '<div class="mini-ico">💰</div>' +
          '<div><strong>Finance & Math</strong><span>EMI, SIP, BMI & instant calcs</span></div>' +
        '</a>' +
      '</div>' +
    '</section>';

    /* Category Grid with per-category colors */
    html += '<section class="section">' +
      '<div class="section-head">' +
        '<div><h2>Categories</h2><div class="sub">Color-coded groups built for quick scanning</div></div>' +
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
        '<div><h2>Popular in Studio</h2><div class="sub">Featured tools ready in one click</div></div>' +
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

    /* Full 2,011+ Hub Bridge Banner */
    html += '<section class="section">' +
      '<div class="hub-banner">' +
        '<div>' +
          '<h3>Need the complete 2,011+ tool library?</h3>' +
          '<p>Physics labs, Chemistry tools, 100+ unit converters, batch SEO utilities and more live inside the classic Hub.</p>' +
        '</div>' +
        '<a class="btn btn-primary" href="hub.html">Launch Classic Hub ↗</a>' +
      '</div>' +
    '</section>';

    html += '</div>';
    root.innerHTML = html;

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
