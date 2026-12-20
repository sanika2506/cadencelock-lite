"use strict";
function mean(values) {
  return values.reduce((sum, n) => sum + n, 0) / values.length;
}
function similarity(expected, actual, relative) {
  if (!expected.length || expected.length !== actual.length) return 0;
  const scale = relative && mean(actual) > 0 ? mean(expected) / mean(actual) : 1;
  return 100 * mean(expected.map((gap, i) =>
    Math.max(0, 1 - Math.abs(actual[i] * scale - gap) / Math.max(1, gap))));
}
if (typeof module !== "undefined") module.exports = { similarity };
