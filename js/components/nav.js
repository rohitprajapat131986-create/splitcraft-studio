/* nav component: category chips, search box, Ctrl+K */
window.SC = window.SC || {};
(function () {
  'use strict';
  function buildCats() {
    var el = document.getElementById('catNav');
    if (!el) return;
    var cats = window.SC.CATEGORIES || [];
    el.innerHTML = cats.map(function (c) {
      return '<a href="#/category/' + c.id + '" data-cat="' + c.id + '">' + c.icon + ' ' + c.name + '</a>';
    }).join('');
  }
  function markActive() {
    var h = location.hash || '#/';
    var m = h.match(/^#\/category\/([^/?]+)/);
    document.querySelectorAll('#catNav a').forEach(function (a) {
      a.classList.toggle('active', !!m && a.getAttribute('data-cat') === m[1]);
    });
  }
  function wireSearch() {
    var inp = document.getElementById('navSearch');
    if (!inp) return;
    var timer = null;
    inp.addEventListener('input', function () {
      clearTimeout(timer);
      var q = inp.value.trim();
      timer = setTimeout(function () {
        if (!q) { if ((location.hash || '').indexOf('#/search') === 0) location.hash = '#/'; return; }
        window.SC.router.go('/search?q=' + encodeURIComponent(q));
      }, 180);
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        inp.focus();
        inp.select();
      }
      if (e.key === 'Escape' && document.activeElement === inp) inp.blur();
    });
  }
  window.SC.nav = {
    init: function () { buildCats(); wireSearch(); markActive(); window.addEventListener('hashchange', markActive); }
  };
})();
