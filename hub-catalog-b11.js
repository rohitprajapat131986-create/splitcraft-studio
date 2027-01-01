// SplitCraft Studio — Batch 11 catalog extension
(function () {
  'use strict';
  if (!Array.isArray(window.STUDIO_TOOLS)) return;
  var L = [
    ['b11-due-date', 'Pregnancy Due Date (LMP)'], ['b11-ovulation', 'Ovulation & Fertile Window'],
    ['b11-preg-week', 'Pregnancy Week Today'], ['b11-gest-age', 'Gestational Age'],
    ['b11-preg-weight', 'Pregnancy Weight Gain Range'], ['b11-ivf-due', 'IVF Due Date'],
    ['b11-child-bmi', 'Child & Teen BMI'], ['b11-baby-sleep', 'Baby Sleep Hours by Age'],
    ['b11-bsa', 'Body Surface Area'], ['b11-creat-clear', 'Creatinine Clearance (Cockcroft-Gault)'],
    ['b11-bun-creat', 'BUN : Creatinine Ratio'], ['b11-corr-sodium', 'Corrected Sodium'],
    ['b11-a1c-glucose', 'HbA1c ↔ Average Glucose'], ['b11-glucose-conv', 'Blood Sugar mg/dL ↔ mmol/L'],
    ['b11-bp-cat', 'Blood Pressure Category'], ['b11-blood-compat', 'Blood Type Compatibility'],
    ['b11-dose', 'Weight-Based Dose'], ['b11-alcohol-cal', 'Alcohol Calorie Estimate'],
    ['b11-caffeine-half', 'Caffeine Half-Life'], ['b11-hrr', 'Heart Rate Recovery'],
    ['b11-steps-dist', 'Steps to Distance'], ['b11-bf-calories', 'Breastfeeding Calorie Needs'],
    ['b11-cricket-rr', 'Cricket Run Rate'], ['b11-cricket-sr', 'Batting Strike Rate'],
    ['b11-bowl-econ', 'Bowling Economy'], ['b11-era', 'Baseball ERA'],
    ['b11-golf-hcp', 'Golf Handicap Estimate'], ['b11-rugby-points', 'Rugby Score Builder'],
    ['b11-tennis-grip', 'Tennis Grip Size'], ['b11-swim-pace', 'Swimming Pace & SWOLF'],
    ['b11-tri-pace', 'Triathlon Pace Planner'], ['b11-climb-grade', 'Climbing Grade Converter'],
    ['b11-dog-age', 'Dog Age in Human Years'], ['b11-cat-age', 'Cat Age in Human Years'],
    ['b11-dog-food', 'Dog Food Portion per Day'], ['b11-cat-calories', 'Cat Daily Calories'],
    ['b11-puppy-weight', 'Puppy Adult Weight Predictor'], ['b11-dog-pregnancy', 'Dog Pregnancy Calendar'],
    ['b11-aquarium', 'Aquarium Volume & Stocking'], ['b11-aq-heater', 'Aquarium Heater Wattage'],
    ['b11-horse-hay', 'Horse Hay per Day'], ['b11-crate-size', 'Pet Crate Size Finder'],
    ['b11-gpa', 'GPA Calculator'], ['b11-cgpa-pct', 'CGPA ↔ Percentage'],
    ['b11-weighted-grade', 'Weighted Grade Calculator'], ['b11-final-needed', 'Final Exam Grade Needed'],
    ['b11-score-grade', 'Test Score to Grade'], ['b11-sat-act', 'SAT ↔ ACT Concordance'],
    ['b11-sigfigs', 'Significant Figures Rounder']
  ];
  window.STUDIO_TOOLS.push.apply(window.STUDIO_TOOLS, L.map(function (r) {
    return { id: r[0], cat: 'math', name: r[1], desc: r[1] + ' — free browser-side tool, no upload, no sign-up.', url: 'tools/mega-suite-b11.html#' + r[0], status: 'live', tag: 'v3.0' };
  }));
})();
