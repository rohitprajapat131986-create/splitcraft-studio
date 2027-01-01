/* search: simple fuzzy scoring + highlight */
window.SC = window.SC || {};
(function () {
  'use strict';
  function norm(s) { return String(s || '').toLowerCase(); }
  function score(t, q) {
    var n = norm(t.name), d = norm(t.desc), k = norm((t.keywords || []).join(' ')), c = norm(t.category);
    var s = 0;
    if (n === q) s += 100;
    if (n.indexOf(q) === 0) s += 60;
    else if (n.indexOf(q) > -1) s += 40;
    if (k.indexOf(q) > -1) s += 25;
    if (d.indexOf(q) > -1) s += 15;
    if (c.indexOf(q) > -1) s += 10;
    if (!s) {
      // subsequence match for typos / partial words
      var i = 0;
      for (var j = 0; j < n.length && i < q.length; j++) if (n[j] === q[i]) i++;
      if (i === q.length) s += 5;
    }
    return s;
  }
  function search(q) {
    var tools = window.SC.TOOLS || [];
    q = norm(q).trim();
    if (!q) return [];
    return tools.map(function (t) { return { t: t, s: score(t, q) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .map(function (x) { return x.t; });
  }
  function highlight(text, q) {
    var t = String(text || ''), nq = norm(q).trim();
    if (!nq) return window.SC.toolcard.esc(t);
    var i = t.toLowerCase().indexOf(nq);
    if (i < 0) return window.SC.toolcard.esc(t);
    return window.SC.toolcard.esc(t.slice(0, i)) + '<mark>' + window.SC.toolcard.esc(t.slice(i, i + nq.length)) + '</mark>' + window.SC.toolcard.esc(t.slice(i + nq.length));
  }
  window.SC.search = { search: search, highlight: highlight };
})();
