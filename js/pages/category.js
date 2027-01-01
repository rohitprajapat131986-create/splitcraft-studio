/* category page */
window.SC = window.SC || {};
(function () {
  'use strict';
  function render(root, ctx) {
    var slug = (ctx.args && ctx.args[0]) || '';
    var cats = window.SC.CATEGORIES || [];
    var cat = cats.filter(function (c) { return c.id === slug; })[0];
    var esc = window.SC.toolcard.esc;
    if (!cat) {
      root.innerHTML = '<div class="wrap"><h1>Category not found</h1><p class="lead">Pick a category from the <a href="#/">home page</a>.</p></div>';
      return;
    }
    var list = (window.SC.TOOLS || []).filter(function (t) { return t.category === slug; });
    var others = cats.filter(function (c) { return c.id !== slug; });
    var html = '<div class="wrap">';
    html += '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span class="sep">/</span><span>' + esc(cat.name) + '</span></nav>';
    html += '<div class="page-head"><h1>' + cat.icon + ' ' + esc(cat.name) + ' tools</h1><div class="count">' + list.length + ' tools in this category</div></div>';
    html += '<input id="catFilter" type="search" placeholder="Filter ' + esc(cat.name) + ' tools…" aria-label="Filter tools" style="margin-bottom:14px;max-width:420px" />';
    html += '<div id="catList">' + window.SC.toolcard.grid(list) + '</div>';
    html += '<section class="section related"><div class="section-head"><h2>Other categories</h2></div><div class="cat-grid">';
    others.forEach(function (c) { html += '<a class="cat-tile" href="#/category/' + c.id + '"><span class="ico">' + c.icon + '</span><span><div>' + esc(c.name) + '</div></span></a>'; });
    html += '</div></section></div>';
    root.innerHTML = html;

    var f = document.getElementById('catFilter');
    if (f) f.addEventListener('input', function () {
      var q = f.value.trim().toLowerCase();
      var shown = list.filter(function (t) { return !q || (t.name + ' ' + t.desc).toLowerCase().indexOf(q) > -1; });
      document.getElementById('catList').innerHTML = window.SC.toolcard.grid(shown);
    });
  }
  window.SC.pages = window.SC.pages || {};
  window.SC.pages.category = render;
})();
