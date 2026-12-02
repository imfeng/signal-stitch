"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const {merge} = require("../public/handoff.js");

test("150 deterministic merge variations", () => {
  for (let i = 1; i <= 150; i++) {
    const a = [1, "Radio " + i, "Dock", i, 1000, "ready"];
    const b = [1, "Radio " + i, "Gate", i, 2000, "missing"];

    // Critical assertion 1: merge([a], [a, b]) === [b, a]
    assert.deepEqual(merge([a], [a, b]), [b, a]);

    // Critical assertion 2: merge([b, a], [b, a]) === [b, a]
    assert.deepEqual(merge([b, a], [b, a]), [b, a]);

    // Critical assertion 3: merge([a], [b]) === merge([b], [a])
    assert.deepEqual(merge([a], [b]), merge([b], [a]));
  }
});
