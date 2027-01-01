/* static pages: about, privacy, terms */
window.SC = window.SC || {};
(function () {
  'use strict';
  function page(title, body) {
    return '<div class="wrap"><nav class="crumbs"><a href="#/">Home</a><span class="sep">/</span><span>' + title + '</span></nav><h1>' + title + '</h1><div class="prose">' + body + '</div></div>';
  }
  window.SC.pages = window.SC.pages || {};
  window.SC.pages.about = function (root) {
    root.innerHTML = page('About', '<p>SplitCraft Studio is a collection of free browser tools. Every tool runs entirely on your device — nothing is uploaded to a server, there is no account and no tracking.</p><h2>Built with</h2><p>Plain HTML, CSS and JavaScript, plus open-source libraries loaded from CDN (JSZip, pdf-lib) under permissive licences.</p><h2>Licence</h2><p>MIT.</p>');
  };
  window.SC.pages.privacy = function (root) {
    root.innerHTML = page('Privacy', '<p>We do not collect your files, your text or your usage data. Processing happens in your browser, so nothing is sent anywhere.</p><p>The only data stored is what your own browser keeps locally (for example, images you choose to keep open).</p>');
  };
  window.SC.pages.terms = function (root) {
    root.innerHTML = page('Terms', '<p>Tools are provided as-is, without warranty. Use them at your own discretion and keep backups of important files.</p>');
  };
})();
