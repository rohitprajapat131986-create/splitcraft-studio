/* app bootstrap: routes + CDN libs */
window.SC = window.SC || {};
(function () {
  'use strict';
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  var lazy = {
    JSZip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
    PDFLib: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'
  };
  window.SC.need = function (name) {
    if (window[name]) return Promise.resolve(window[name]);
    return loadScript(lazy[name]).then(function () { return window[name]; });
  };

  function start() {
    var r = window.SC.router, p = window.SC.pages;
    r.add('/', p.home, function () { return 'Free Browser Tools'; });
    r.add('/category/:slug', p.category, function (a) { return a[0] + ' tools'; });
    r.add('/tools/:slug', p.tool, function (a) { var t = window.SC.findTool(a[0]); return t ? t.name : 'Tool'; });
    r.add('/search', p.search, function () { return 'Search'; });
    r.add('/about', p.about, function () { return 'About'; });
    r.add('/privacy', p.privacy, function () { return 'Privacy'; });
    r.add('/terms', p.terms, function () { return 'Terms'; });

    if (window.SC.nav) window.SC.nav.init();
    r.start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
