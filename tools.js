/* SplitCraft Studio — tool registry (single source of truth)
   Only tools with a real working engine live here. */
window.SC = window.SC || {};
(function () {
  'use strict';
  var T = [];
  function add(slug, category, name, desc, keywords, engine, opts) {
    var o = opts || {};
    T.push({ slug: slug, category: category, name: name, desc: desc, keywords: keywords, engine: engine, wasm: !!o.wasm, premium: !!o.premium, ui: o.ui || 'auto' });
  }

  // ---------- image ----------
  add('image-splitter', 'image', 'Image Splitter Pro', 'Split a photo into a grid and download as ZIP', ['split', 'grid', 'instagram', 'zip'], 'imageSplitter', { ui: 'split' });
  add('compress-image', 'image', 'Image Compressor', 'Shrink JPG/PNG/WebP size with a quality slider', ['compress', 'optimize', 'size'], 'compressImage', { ui: 'compress' });
  add('resize-image', 'image', 'Image Resizer', 'Resize by width and height', ['resize', 'scale', 'dimensions'], 'resizeImage', { ui: 'resize' });
  add('rotate-image', 'image', 'Image Rotator', 'Rotate an image 90, 180 or 270 degrees', ['rotate', 'turn', 'orientation'], 'rotateImage', { ui: 'rotate' });
  add('image-filters', 'image', 'Image Filters', 'Grayscale, sepia, invert, threshold and posterize', ['filter', 'grayscale', 'sepia', 'invert'], 'imageFilter', { ui: 'filter' });
  add('image-blur', 'image', 'Image Blur', 'Box blur with adjustable radius', ['blur', 'soften', 'privacy'], 'blurImage', { ui: 'blur' });
  add('image-edge', 'image', 'Edge Detector', 'Sobel edge detection', ['edge', 'sobel', 'outline'], 'edgeDetect', { ui: 'simple' });
  add('image-watermark', 'image', 'Image Watermark', 'Stamp text across an image', ['watermark', 'text', 'copyright'], 'watermarkImage', { ui: 'watermark' });
  add('image-border', 'image', 'Image Border', 'Add a solid frame around an image', ['border', 'frame'], 'addBorder', { ui: 'border' });
  add('image-rounded', 'image', 'Rounded Corners', 'Round the corners of an image', ['rounded', 'corners', 'radius'], 'roundCorners', { ui: 'rounded' });
  add('image-brightness', 'image', 'Brightness & Contrast', 'Adjust brightness and contrast', ['brightness', 'contrast', 'exposure'], 'brightnessContrast', { ui: 'brightness' });

  // ---------- pdf ----------
  add('merge-pdf', 'pdf', 'Merge PDF', 'Combine several PDFs into one file', ['merge', 'combine', 'join'], 'pdfMerge', { ui: 'pdf-merge' });
  add('split-pdf', 'pdf', 'Split PDF', 'Extract a page range into a new PDF', ['split', 'extract', 'pages'], 'pdfSplit', { ui: 'pdf-split' });

  // ---------- audio ----------
  add('trim-audio', 'audio', 'Audio Trimmer', 'Trim an audio clip to a time range and export WAV', ['trim', 'cut', 'audio'], 'audioTrim', { ui: 'audio-trim' });

  // ---------- text ----------
  add('word-count', 'text', 'Word Counter', 'Count words, characters, sentences and reading time', ['count', 'words', 'characters'], 'wordCount', { ui: 'textarea' });
  add('case-converter', 'text', 'Case Converter', 'UPPER, lower, Title, Sentence and camelCase', ['case', 'upper', 'lower', 'title'], 'caseConvert', { ui: 'case' });
  add('base64', 'text', 'Base64 Encode / Decode', 'Encode text to Base64 or decode it back', ['base64', 'encode', 'decode'], 'base64Codec', { ui: 'codec' });
  add('url-encode', 'text', 'URL Encode / Decode', 'Percent-encode or decode a URL or query', ['url', 'encode', 'decode'], 'urlCodec', { ui: 'codec' });
  add('slugify', 'text', 'Slug Generator', 'Turn a title into a URL-friendly slug', ['slug', 'url', 'seo'], 'slugify', { ui: 'textarea' });
  add('lorem', 'text', 'Lorem Ipsum Generator', 'Placeholder paragraphs for mockups', ['lorem', 'ipsum', 'placeholder'], 'loremIpsum', { ui: 'lorem' });

  // ---------- developer ----------
  add('json-format', 'developer', 'JSON Formatter', 'Beautify or minify JSON, with error position', ['json', 'format', 'minify', 'beautify'], 'jsonFormat', { ui: 'textarea' });
  add('uuid-generator', 'developer', 'UUID Generator', 'Generate random v4 UUIDs', ['uuid', 'guid', 'random'], 'uuidGen', { ui: 'count' });
  add('hash-text', 'developer', 'Hash Generator', 'SHA-1, SHA-256 and SHA-512 hashes of text', ['hash', 'sha256', 'crypto'], 'hashText', { ui: 'hash' });
  add('password-generator', 'developer', 'Password Generator', 'Strong random passwords with options', ['password', 'random', 'secure'], 'passwordGen', { ui: 'password' });
  add('regex-test', 'developer', 'Regex Tester', 'Test a regular expression against text', ['regex', 'pattern', 'match'], 'regexTest', { ui: 'regex' });
  add('jwt-decode', 'developer', 'JWT Decoder', 'Read the header and payload of a JSON Web Token', ['jwt', 'token', 'decode'], 'jwtDecode', { ui: 'textarea' });

  // ---------- math ----------
  add('percentage-calculator', 'math', 'Percentage Calculator', 'Percent of a number, increase and decrease', ['percent', 'percentage', 'math'], 'percentCalc', { ui: 'percent' });
  add('unit-converter', 'math', 'Unit Converter', 'Length, weight, temperature and data size', ['convert', 'units', 'length', 'weight'], 'convertUnit', { ui: 'unit' });
  add('number-base', 'math', 'Number Base Converter', 'Binary, octal, decimal and hex', ['binary', 'hex', 'octal', 'base'], 'baseConvert', { ui: 'base' });
  add('average-median', 'math', 'Average, Median, Mode', 'Summary stats from a list of numbers', ['mean', 'median', 'mode', 'stats'], 'statsCalc', { ui: 'textarea' });

  // ---------- finance ----------
  add('gst-calculator', 'finance', 'GST Calculator', 'Add or remove GST and split CGST/SGST', ['gst', 'tax', 'india'], 'gstCalc', { ui: 'gst' });
  add('emi-calculator', 'finance', 'EMI Calculator', 'Monthly EMI, total interest and total payment', ['emi', 'loan', 'interest'], 'emiCalc', { ui: 'emi' });
  add('sip-calculator', 'finance', 'SIP Calculator', 'Monthly SIP growth with compounded returns', ['sip', 'investment', 'mutual fund'], 'sipCalc', { ui: 'sip' });
  add('discount-calculator', 'finance', 'Discount Calculator', 'Final price after a discount', ['discount', 'sale', 'price'], 'discountCalc', { ui: 'discount' });

  // ---------- health ----------
  add('bmi-calculator', 'health', 'BMI Calculator', 'Body mass index with category', ['bmi', 'weight', 'health'], 'bmiCalc', { ui: 'bmi' });
  add('bmr-calculator', 'health', 'BMR & Calories', 'Daily calorie needs from age, weight and height', ['bmr', 'calories', 'tdee'], 'bmrCalc', { ui: 'bmr' });
  add('water-intake', 'health', 'Water Intake', 'Daily water target from weight and activity', ['water', 'hydration', 'health'], 'waterIntake', { ui: 'water' });

  // ---------- date ----------
  add('days-between', 'date', 'Days Between Dates', 'Exact days, weeks and months between two dates', ['date', 'days', 'difference'], 'daysBetween', { ui: 'dates' });
  add('age-calculator', 'date', 'Age Calculator', 'Exact age in years, months and days', ['age', 'birthday', 'date'], 'ageCalc', { ui: 'age' });

  window.SC.TOOLS = T;
  window.SC.CATEGORIES = [
    { id: 'image', name: 'Image', icon: '🖼️' },
    { id: 'pdf', name: 'PDF', icon: '📄' },
    { id: 'audio', name: 'Audio', icon: '🎵' },
    { id: 'video', name: 'Video', icon: '🎬' },
    { id: 'text', name: 'Text', icon: '✍️' },
    { id: 'developer', name: 'Developer', icon: '💻' },
    { id: 'math', name: 'Math', icon: '📐' },
    { id: 'finance', name: 'Finance', icon: '💰' },
    { id: 'health', name: 'Health', icon: '❤️' },
    { id: 'date', name: 'Date & Time', icon: '📅' }
  ];
  window.SC.findTool = function (slug) {
    for (var i = 0; i < T.length; i++) if (T[i].slug === slug) return T[i];
    return null;
  };
  window.SC.toolsIn = function (cat) {
    return T.filter(function (t) { return t.category === cat; });
  };
})();
