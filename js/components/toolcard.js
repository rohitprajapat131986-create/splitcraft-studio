/* tool card component */
window.SC = window.SC || {};
(function () {
  'use strict';
  var ICONS = { image: '🖼️', pdf: '📄', audio: '🎵', video: '🎬', text: '✍️', developer: '💻', math: '📐', finance: '💰', health: '❤️', date: '📅', convert: '🔄', webmaster: '🌐', hash: '🔐', random: '🎲' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function card(t) {
    return '<a class="card" href="#/tools/' + esc(t.slug) + '">' +
      '<span class="ico">' + (ICONS[t.category] || '🧰') + '</span>' +
      '<h3>' + esc(t.name) + '</h3>' +
      '<p>' + esc(t.desc) + '</p>' +
      '<span class="go">Open tool →</span></a>';
  }
  function grid(list) {
    if (!list || !list.length) return '<div class="empty">No tools found.</div>';
    return '<div class="cards">' + list.map(card).join('') + '</div>';
  }
  window.SC.toolcard = { ICONS: ICONS, esc: esc, card: card, grid: grid };
})();
