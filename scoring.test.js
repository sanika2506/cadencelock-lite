const test = require("node:test");
const assert = require("node:assert/strict");
const { similarity } = require("./dist/scoring.js");

test("identical timing scores 100", () => {
  assert.equal(similarity([100, 200, 150], [100, 200, 150], false), 100);
});

test("normalized timing preserves pattern at a different speed", () => {
  assert.equal(similarity([100, 200], [150, 300], true), 100);
  assert.equal(similarity([100, 200], [150, 300], false), 50);
});

test("mismatched interval counts score zero", () => {
  assert.equal(similarity([100, 200], [100], false), 0);
});
