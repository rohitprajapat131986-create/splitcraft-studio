// SplitCraft Studio — Batch 11 media catalog (image tools)
(function () {
  'use strict';
  if (!Array.isArray(window.STUDIO_TOOLS)) return;
  var RAW = [
    'b11m-duotone|Duotone Image','b11m-mirror|Mirror Image','b11m-sharpen|Sharpen & Denoise','b11m-cb|Colour-Blind Simulator','b11m-mosaic|Pixelate / Mosaic',
    'b11m-meme|Meme Text Maker','b11m-feed|Feed Grid Planner','b11m-seamless|Seamless Tile Maker','b11m-bead|Bead / Cross-Stitch Grid','b11m-frame|Screenshot Beautifier'
  ];
  var seen = {};
  window.STUDIO_TOOLS.forEach(function (t) { seen[t.id] = 1; });
  var add = [];
  RAW.forEach(function (line) {
    var p = line.split('|');
    if (seen[p[0]]) return;
    seen[p[0]] = 1;
    add.push({ id: p[0], cat: 'image', name: p[1], desc: p[1] + ' — free browser-side image tool, nothing uploaded.', url: 'tools/media-suite-b11.html#' + p[0], status: 'live', tag: 'v3.1' });
  });
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, add);
})();
