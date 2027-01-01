/* SplitCraft Studio — minimal hash router (GitHub Pages friendly) */
window.SC = window.SC || {};
(function () {
  'use strict';
  var routes = [];
  var current = null;

  function parse(hash) {
    var h = String(hash || '').replace(/^#/, '') || '/';
    var q = '';
    var qi = h.indexOf('?');
    if (qi > -1) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var params = {};
    q.split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('=');
      params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    return { path: h.replace(/\/+$/, '') || '/', params: params };
  }

  function match(path) {
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      if (r.re) {
        var m = path.match(r.re);
        if (m) return { route: r, args: m.slice(1) };
      } else if (r.path === path) return { route: r, args: [] };
    }
    return null;
  }

  function render() {
    var loc = parse(location.hash);
    var hit = match(loc.path);
    var root = document.getElementById('app');
    if (!hit) {
      if (root) root.innerHTML = '<div class="wrap"><h1>Page not found</h1><p class="lead">Try the <a href="#/">home page</a>.</p></div>';
      document.title = 'Not found · SplitCraft Studio';
      return;
    }
    current = hit;
    document.title = (hit.route.title ? hit.route.title(hit.args, loc.params) + ' · ' : '') + 'SplitCraft Studio';
    hit.route.render(root, { args: hit.args, query: loc.params });
    window.scrollTo(0, 0);
  }

  function add(path, render, title) {
    var re = null;
    if (path.indexOf(':') > -1) {
      re = new RegExp('^' + path.replace(/:[a-zA-Z]+/g, '([^/]+)') + '$');
    }
    routes.push({ path: path, re: re, render: render, title: title });
  }

  function go(to) {
    if (('#' + to) === location.hash) render();
    else location.hash = to;
  }

  window.SC.router = {
    add: add,
    go: go,
    render: render,
    start: function () {
      window.addEventListener('hashchange', render);
      render();
    },
    current: function () { return current; }
  };
})();
