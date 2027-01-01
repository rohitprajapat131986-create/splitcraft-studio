// SplitCraft Studio — Batch 12 image catalog (15 tools)
(function () {
  'use strict';
  if (!Array.isArray(window.STUDIO_TOOLS)) return;
  var RAW = [
    'b12i-gray|Grayscale','b12i-sepia|Sepia Tone','b12i-invert|Invert Colours','b12i-bright|Brightness & Contrast','b12i-saturate|Saturation Boost',
    'b12i-threshold|Black & White Threshold','b12i-posterize|Posterize','b12i-blur|Box Blur','b12i-vignette|Vignette','b12i-edge|Edge Detect (Sobel)',
    'b12i-rotate|Rotate 90°','b12i-watermark|Text Watermark','b12i-border|Add Border','b12i-rounded|Rounded Corners','b12i-tint|Colour Tint'
  ];
  var seen = {};
  window.STUDIO_TOOLS.forEach(function (t) { seen[t.id] = 1; });
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, RAW.map(function (line) {
    var p = line.split('|'); if (seen[p[0]]) return null; seen[p[0]] = 1;
    return { id: p[0], cat: 'image', name: p[1], desc: p[1] + ' — free browser-side image tool, nothing uploaded.', url: 'tools/media-suite-b11.html#' + p[0], status: 'live', tag: 'v3.2' };
  }).filter(Boolean));
})();
