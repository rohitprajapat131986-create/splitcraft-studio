/* lets the remaining field tools work from the text area: comma separated values */
window.SC = window.SC || {};
(function () {
  'use strict';
  var E = window.SC.ENGINES;
  function nums(text) { return String(text || '').split(/[,\s]+/).map(Number).filter(function (n) { return Number.isFinite(n); }); }
  if (E.tipCalc) E.tipCalc = async function (text) { var a = nums(text); return E._tip({ bill: a[0] || 0, tip: a[1] == null ? 10 : a[1], people: a[2] || 1 }); };
  if (E.breakEven) E.breakEven = async function (text) { var a = nums(text); return E._be({ fixed: a[0] || 0, price: a[1] || 0, cost: a[2] || 0 }); };
  if (E.retirement) E.retirement = async function (text) { var a = nums(text); return E._ret({ monthly: a[0] || 0, rate: a[1] || 0, years: a[2] || 0 }); };
  if (E.calorieGoal) E.calorieGoal = async function (text) { var a = nums(text); return E._cal({ weight: a[0] || 0, height: a[1] || 0, age: a[2] || 0, sex: 'm' }); };
  if (E.idealWeight) E.idealWeight = async function (text) { var a = nums(text); return E._ideal({ height: a[0] || 0 }); };
  if (E.percentOff) E.percentOff = async function (text) { var a = nums(text); return E._poff({ original: a[0] || 0, sale: a[1] || 0 }); };
})();
