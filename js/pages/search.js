/* search results page */
window.SC = window.SC || {};
(function () {
  'use strict';
  function render(root, ctx) {
    var q = (ctx.query && ctx.query.q) || '';
    var esc = window.SC.toolcard.esc;
    var res = q ? window.SC.search.search(q) : [];
    var html = '<div class="wrap"><nav class="crumbs"><a href="#/">Home</a><span class="sep">/</span><span>Search</span></nav>';
    html += '<div class="page-head"><h1>Search</h1><div class="count">' + (q ? res.length + ' results for “' + esc(q) + '”' : (window.SC.TOOLS || []).length + ' tools available') + '</div></div>';
    html += '<input id="searchPageInput" type="search" value="' + esc(q) + '" placeholder="Search tools…" aria-label="Search tools" style="max-width:420px;margin-bottom:16px" />';
    if (!q) {
      html += window.SC.toolcard.grid(window.SC.TOOLS || []);
    } else if (!res.length) {
      html += '<div class="empty">Nothing matched “' + esc(q) + '”. Try a shorter word like “pdf” or “image”.</div>';
    } else {
      var byCat = {};
      res.forEach(function (t) { (byCat[t.category] = byCat[t.category] || []).push(t); });
      Object.keys(byCat).forEach(function (c) {
        html += '<section class="search-group"><h3>' + esc(c) + ' · ' + byCat[c].length + '</h3>' + window.SC.toolcard.grid(byCat[c]) + '</section>';
      });
    }
    html += '</div>';
    root.innerHTML = html;
    var inp = document.getElementById('searchPageInput');
    if (inp) {
      var tmr = null;
      inp.addEventListener('input', function () {
        clearTimeout(tmr);
        tmr = setTimeout(function () { window.SC.router.go('/search?q=' + encodeURIComponent(inp.value.trim())); }, 180);
      });
    }
  }
  window.SC.pages = window.SC.pages || {};
  window.SC.pages.search = render;
})();
