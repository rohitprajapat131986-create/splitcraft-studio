/* home page */
window.SC = window.SC || {};
(function () {
  'use strict';
  function render(root) {
    var tools = window.SC.TOOLS || [];
    var cats = window.SC.CATEGORIES || [];
    var live = tools.filter(function (t) { return !t.premium; });
    var html = '<div class="wrap">';
    html += '<section class="hero">' +
      '<div class="badge-row"><span class="badge">' + live.length + ' tools live</span><span class="badge">100% browser-side</span><span class="badge">zero uploads</span></div>' +
      '<h1>Every tool you need.<br>Nothing leaves your browser.</h1>' +
      '<p class="lead">A studio of ' + live.length + ' fast, private tools — split images, merge PDFs, format JSON, calculate EMI, check BMI and more. No sign-up, no server, no waiting.</p>' +
      '<div class="hero-search"><input id="heroSearch" type="search" placeholder="Search ' + live.length + ' tools… try “pdf”, “image”, “emi”" aria-label="Search tools" /></div>' +
      '<div class="hero-cta"><a class="btn btn-primary" href="#/category/image">🖼️ Image tools</a><a class="btn" href="#/category/developer">💻 Developer</a><a class="btn" href="#/category/finance">💰 Finance</a></div>' +
      '</section>';

    html += '<section class="section"><div class="section-head"><h2>Categories</h2><span class="count">' + cats.length + ' groups</span></div><div class="cat-grid">';
    cats.forEach(function (c) {
      var n = tools.filter(function (t) { return t.category === c.id; }).length;
      html += '<a class="cat-tile" href="#/category/' + c.id + '"><span class="ico">' + c.icon + '</span><span><div>' + c.name + '</div><div class="meta">' + n + ' tools</div></span></a>';
    });
    html += '</div></section>';

    html += '<section class="section"><div class="section-head"><h2>Popular tools</h2><a href="#/search?q=">Browse all</a></div>' +
      window.SC.toolcard.grid(live.slice(0, 12)) + '</section>';

    html += '<section class="section"><div class="section-head"><h2>Recently added</h2></div>' +
      window.SC.toolcard.grid(live.slice(-6)) + '</section>';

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
    }
  }
  window.SC.pages = window.SC.pages || {};
  window.SC.pages.home = render;
})();
