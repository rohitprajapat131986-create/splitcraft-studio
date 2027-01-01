/* text-input versions of the field tools: comma separated numbers */
window.SC = window.SC || {};
(function () {
  'use strict';
  var E = window.SC.ENGINES || (window.SC.ENGINES = {});
  function nums(text) { return String(text || '').split(/[,\s]+/).map(Number).filter(function (n) { return Number.isFinite(n); }); }

  E.tipCalc = async function (text) {
    var a = nums(text), bill = a[0] || 0, pct = a[1] == null ? 10 : a[1], people = Math.max(1, Math.round(a[2] || 1));
    var tip = bill * pct / 100, total = bill + tip;
    return 'Tip: ' + tip.toFixed(2) + '\nTotal: ' + total.toFixed(2) + '\nPer person: ' + (total / people).toFixed(2);
  };
  E.breakEven = async function (text) {
    var a = nums(text), fixed = a[0] || 0, price = a[1] || 0, cost = a[2] || 0, m = price - cost;
    if (m <= 0) return 'Price must be greater than variable cost';
    return 'Break-even units: ' + Math.ceil(fixed / m) + '\nContribution per unit: ' + m.toFixed(2);
  };
  E.retirement = async function (text) {
    var a = nums(text), monthly = a[0] || 0, r = (a[1] || 0) / 12 / 100, years = a[2] || 0, n = years * 12;
    var fv = r > 0 ? monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : monthly * n;
    return 'Corpus: ' + fv.toFixed(0) + '\nInvested: ' + (monthly * n).toFixed(0) + '\nGain: ' + (fv - monthly * n).toFixed(0);
  };
  E.calorieGoal = async function (text) {
    var a = nums(text), w = a[0] || 0, h = a[1] || 0, age = a[2] || 0;
    var bmr = 10 * w + 6.25 * h - 5 * age + 5;
    return 'BMR: ' + bmr.toFixed(0) + '\nMaintain: ' + (bmr * 1.4).toFixed(0) + '\nLose: ' + (bmr * 1.4 - 500).toFixed(0) + '\nGain: ' + (bmr * 1.4 + 300).toFixed(0);
  };
  E.idealWeight = async function (text) {
    var a = nums(text), h = a[0] || 0;
    return 'Ideal weight (approx):\nMale: ' + (50 + 0.9 * (h - 152)).toFixed(1) + ' kg\nFemale: ' + (45.5 + 0.9 * (h - 152)).toFixed(1) + ' kg';
  };
  E.percentOff = async function (text) {
    var a = nums(text), orig = a[0] || 0, sale = a[1] || 0;
    if (!orig) return 'Enter original price first, then sale price (e.g. 1200, 900)';
    return 'You save: ' + (orig - sale).toFixed(2) + '\nDiscount: ' + ((orig - sale) / orig * 100).toFixed(1) + '%';
  };
})();
