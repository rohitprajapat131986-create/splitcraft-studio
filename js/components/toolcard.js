/* tool card component with category accent, bento support & localStorage pinning */
window.SC = window.SC || {};
(function () {
  'use strict';
  var PIN_KEY = 'sc_v5_pins';
  var ICONS = {
    image: '🖼️', pdf: '📄', audio: '🎵', video: '🎬', text: '✍️',
    developer: '🧰', math: '📐', finance: '💰', health: '❤️', date: '📅',
    convert: '🔄', webmaster: '🌐', hash: '🔐', random: '🎲'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function getPins() {
    try {
      var raw = localStorage.getItem(PIN_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function savePins(list) {
    try {
      localStorage.setItem(PIN_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function isPinned(slug) {
    return getPins().indexOf(slug) !== -1;
  }

  function togglePin(slug) {
    if (!slug) return false;
    var pins = getPins();
    var idx = pins.indexOf(slug);
    var pinned;
    if (idx === -1) {
      pins.unshift(slug);
      pinned = true;
    } else {
      pins.splice(idx, 1);
      pinned = false;
    }
    savePins(pins);
    try {
      window.dispatchEvent(new CustomEvent('sc:pins-changed', { detail: { slug: slug, pinned: pinned, pins: pins } }));
    } catch (e) {}
    return pinned;
  }

  function syncPinButtons() {
    var pins = getPins();
    var btns = document.querySelectorAll('.card-pin[data-pin-slug]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var s = b.getAttribute('data-pin-slug');
      var active = pins.indexOf(s) !== -1;
      b.classList.toggle('is-pinned', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.setAttribute('title', active ? 'Unpin tool' : 'Pin tool to top');
      b.textContent = active ? 'PINNED' : 'PIN';
    }
  }

  var pinBound = false;
  function bindPinClicks() {
    if (pinBound) return;
    pinBound = true;
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.card-pin[data-pin-slug]') : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      togglePin(btn.getAttribute('data-pin-slug'));
      syncPinButtons();
    });
    window.addEventListener('sc:pins-changed', syncPinButtons);
  }
  bindPinClicks();

  function card(t, opts) {
    opts = opts || {};
    var cat = t.category || 'other';
    var cls = 'card' + (opts.featured ? ' card-featured' : '');
    var pinned = isPinned(t.slug);
    return '<a class="' + cls + '" data-cat="' + esc(cat) + '" href="#/tools/' + esc(t.slug) + '">' +
      '<div class="card-top">' +
        '<span class="ico">' + (ICONS[cat] || '🧩') + '</span>' +
        '<div class="card-top-right">' +
          '<button type="button" class="card-pin' + (pinned ? ' is-pinned' : '') + '" data-pin-slug="' + esc(t.slug) + '" aria-pressed="' + (pinned ? 'true' : 'false') + '" title="' + (pinned ? 'Unpin tool' : 'Pin tool to top') + '">' + (pinned ? 'PINNED' : 'PIN') + '</button>' +
          '<span class="card-tag">' + esc(cat) + '</span>' +
        '</div>' +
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

  window.SC.toolcard = {
    ICONS: ICONS,
    esc: esc,
    card: card,
    grid: grid,
    getPins: getPins,
    isPinned: isPinned,
    togglePin: togglePin
  };
})();
