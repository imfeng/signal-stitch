const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const core = require("../public/handoff.js");
const codec = require("../public/codec.js");
const one = [1, "燈 03", "Night crew", 1, 123, "Charged"];
test("sample waveform carries the posted equipment and source", async () => {
  const { text } = await codec.decode(readFileSync("public/samples/gate.wav"));
  assert.deepEqual(core.validate(JSON.parse(text)).slice(1, 4), [
    "Radio 04",
    "Gate B crew",
    2,
  ]);
});
test("a flipped sample tone fails CRC validation", async () => {
  await assert.rejects(
    codec.decode(readFileSync("public/samples/damaged.wav")),
    { code: "crc" },
  );
});
test("invalid types, timestamps and Unicode byte limits", () => {
  for (const [field, bad] of [
    [0, 2],
    [1, ""],
    [2, {}],
    [3, 1.1],
    [3, 0],
    [4, Infinity],
    [4, -1],
    [5, "🤿".repeat(50)],
    [5, "\u0000"],
  ]) {
    const copy = one.slice();
    copy[field] = bad;
    assert.throws(() => core.validate(copy));
  }
});
test("atomic backup validation preserves original input", () => {
  assert.deepEqual(core.unpack(core.pack([one])), [one]);
  for (const text of ["{", "[]", core.pack([one, [2]])])
    assert.throws(() => core.unpack(text));
  const old = [one];
  assert.throws(() => core.merge(old, [one, [2]]));
  assert.deepEqual(old, [one]);
});
test("out-of-order arrival is stable even with tied timestamps", () => {
  const old = one.slice(),
    next = one.slice();
  next[3] = 2;
  assert.deepEqual(core.merge([old], [next]), core.merge([next], [old]));
});
