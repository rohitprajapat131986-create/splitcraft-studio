/* tool card component with category accent + bento support */
window.SC = window.SC || {};
(function () {
  'use strict';
  var ICONS = {
    image: '🖼️', pdf: '📄', audio: '🎵', video: '🎬', text: '✍️',
    developer: '💻', math: '📐', finance: '💰', health: '❤️', date: '📅',
    convert: '🔄', webmaster: '🌐', hash: '🔐', random: '🎲'
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function card(t, opts) {
    opts = opts || {};
    var cat = t.category || 'other';
    var cls = 'card' + (opts.featured ? ' card-featured' : '');
    return '<a class="' + cls + '" data-cat="' + esc(cat) + '" href="#/tools/' + esc(t.slug) + '">' +
      '<div class="card-top">' +
        '<span class="ico">' + (ICONS[cat] || '🧰') + '</span>' +
        '<span class="card-tag">' + esc(cat) + '</span>' +
      '</div>' +
      '<h3>' + esc(t.name) + '</h3>' +
      '<p>' + esc(t.desc) + '</p>' +
      '<span class="go">Launch <span class="arr" aria-hidden="true">↗</span></span>' +
    '</a>';
  }
  function grid(list, opts) {
    opts = opts || {};
    if (!list || !list.length) return '<div class="empty">No tools found.</div>';
    if (opts.bento) {
      return '<div class="cards-bento">' + list.map(function (t, i) {
        return card(t, { featured: i < 2 });
      }).join('') + '</div>';
    }
    return '<div class="cards">' + list.map(function (t) { return card(t); }).join('') + '</div>';
  }
  window.SC.toolcard = { ICONS: ICONS, esc: esc, card: card, grid: grid };
})();
