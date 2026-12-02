"use strict";
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const os = require("node:os");
const { join } = require("node:path");
const codec = require("../public/codec.js");
const ref = require("./reference.cjs");
const { random, integer, randomText, flipSymbols, addNoise } = require("./channel.cjs");

const SEED = Number(process.env.SPIKE_SEED || 0x51a71c26) >>> 0;
const ROUNDS = 6; // Each round visits all 201 allowed byte lengths exactly once.
const rng = random(SEED);
const started = performance.now();
const counts = {};
const snrs = {};
const decodeMs = [];
const encodeMs = [];
let caseLabel = "controls";

function count(group, outcome) {
  const row = counts[group] ??= { exact: 0, rejected: 0, wrong: 0, reasons: {} };
  if (["exact", "wrong"].includes(outcome)) row[outcome]++;
  else {
    row.rejected++;
    row.reasons[outcome] = (row.reasons[outcome] || 0) + 1;
  }
}

async function deliver(group, file, original, expected = "exact", validErrors = []) {
  let decoded;
  try { decoded = await codec.decode(file); }
  catch (e) {
    assert.ok(e.code, group + ": unexpected exception " + e);
    count(group, e.code);
    assert.equal(expected, "reject", group + " unexpectedly rejected: " + e.code);
    if (validErrors.length) assert.ok(validErrors.includes(e.code), group + " rejected at " + e.code);
    return;
  }
  const equal = decoded.text === original && Buffer.from(decoded.bytes).equals(Buffer.from(original));
  count(group, equal ? "exact" : "wrong");
  assert.ok(equal, group + ": incorrect payload accepted");
  assert.equal(expected, "exact", group + ": damaged frame accepted");
}

function noisy(group, samples, target) {
  const value = addNoise(samples, target, rng);
  const range = snrs[group] ??= { targetDb: target, minDb: Infinity, maxDb: -Infinity };
  range.minDb = Math.min(range.minDb, value.snr);
  range.maxDb = Math.max(range.maxDb, value.snr);
  return value.samples;
}
const wav = codec.writeWav;

function resample(file) {
  const result = spawnSync("ffmpeg", ["-v", "error", "-f", "wav", "-i", "pipe:0",
    "-map", "0:a:0", "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1"],
    { input: file, maxBuffer: 1048576 });
  assert.equal(result.status, 0, result.error?.message || result.stderr?.toString());
  return Int16Array.from({ length: result.stdout.length / 2 }, (_, i) => result.stdout.readInt16LE(i * 2));
}

function corrupted(samples, frame, indices) {
  return wav(flipSymbols(samples, indices, indices.map(i => ref.bit(frame, i))));
}

async function controls() {
  assert.equal(codec.crc16(Buffer.from("123456789")), 0x29b1);
  assert.equal(ref.crc(Buffer.from("123456789")), 0x29b1);
  for (const text of ["", "\uFEFF", "\uFEFF\uFEFFA\u0000", "é", "e\u0301", "維修🪡",
    "line 1\r\nline 2", "\u{10FFFF}", "\u0000".repeat(200), "🧵".repeat(50),
    "a".repeat(199), "b".repeat(200), "<script>untrusted text</script>"]) {
    const encoded = await codec.encode(text);
    await deliver("edge_clean", encoded, text);
    const frame = ref.makeFrame(Buffer.from(text));
    await deliver("independent_sender", wav(ref.synthesize(frame)), text);
  }
  for (const invalid of ["a".repeat(201), "🧵".repeat(51), "\udc01", "\ud800"]) {
    await assert.rejects(codec.encode(invalid), e => e.code === "text" || e.code === "length");
  }
  // This legal UTF-8 input changes to another legal UTF-8 payload and retains
  // exactly the same CRC. Only the stored digest distinguishes the two.
  const original = "AAA";
  const f = ref.makeFrame(Buffer.from(original));
  const changed = Buffer.from(f);
  changed[6] ^= 1; changed[7] ^= 0x10; changed[8] ^= 0x21;
  assert.equal(changed.subarray(6, 9).toString(), "@Q`");
  assert.equal(ref.crc(changed.subarray(4, -2)), f.readUInt16BE(f.length - 2));
  await deliver("crc_collision_control", wav(ref.synthesize(changed)), original, "reject", ["digest"]);
  const sampleText = "Loading dock · Radio 4 is charged.";
  const fixture = readFileSync(join(__dirname, "..", "fixtures", "damaged-radio-4.wav"));
  const cleanSample = codec.readWav(await codec.encode(sampleText)).samples;
  const sampleFrame = ref.makeFrame(Buffer.from(sampleText));
  assert.deepEqual(fixture, Buffer.from(corrupted(cleanSample, sampleFrame, [48])));
  await deliver("downloadable_damaged_fixture", fixture, sampleText, "reject", ["crc"]);
  await deliver("invalid_utf8_valid_integrity", wav(ref.synthesize(ref.makeFrame(Buffer.from([0xc0, 0xaf])))), "", "reject", ["utf8"]);
  const valid = await codec.encode("test");
  const { samples } = codec.readWav(valid);
  await deliver("silence", wav(new Int16Array(samples.length)), "", "reject", ["signal"]);
  await deliver("pure_noise", wav(Int16Array.from(samples, () => integer(rng, 30001) - 15000)), "", "reject", ["signal"]);
  const wrongFormat = valid.slice();
  wrongFormat[22] = 2;
  await deliver("stereo", wrongFormat, "", "reject", ["format"]);
  const wrongRate = valid.slice();
  new DataView(wrongRate.buffer).setUint32(24, 24000, true);
  await deliver("unsupported_rate", wrongRate, "", "reject", ["format"]);
  // Accept a well-formed unknown RIFF chunk including odd-length padding.
  const tagged = new Uint8Array(valid.length + 12);
  tagged.set(valid.subarray(0, 36));
  tagged.set([74, 85, 78, 75, 3, 0, 0, 0, 7, 8, 9, 0], 36);
  tagged.set(valid.subarray(36), 48);
  new DataView(tagged.buffer).setUint32(4, tagged.length - 8, true);
  await deliver("riff_metadata", tagged, "test");
}

async function run() {
  const version = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
  assert.equal(version.status, 0, "The measurement suite requires ffmpeg on PATH.");
  await controls();
  const unique = new Set();
  for (let round = 0; round < ROUNDS; round++) {
    const lengths = Array.from({ length: 201 }, (_, i) => i);
    for (let j = lengths.length - 1; j > 0; j--) {
      const k = integer(rng, j + 1);
      [lengths[j], lengths[k]] = [lengths[k], lengths[j]];
    }
    for (const size of lengths) {
      caseLabel = `round=${round} bytes=${size} seed=${SEED}`;
      const text = randomText(rng, size);
      unique.add(text);
      const payload = Buffer.from(text, "utf8");
      assert.equal(payload.length, size);
      let t = performance.now();
      const file = await codec.encode(text);
      encodeMs.push(performance.now() - t);
      t = performance.now();
      await deliver("clean_48k", file, text);
      decodeMs.push(performance.now() - t);
      assert.equal(file.length, 44 + (40 + size) * 640);
      const { samples, rate } = codec.readWav(file);
      assert.equal(rate, 48000);
      const frame = ref.makeFrame(payload);
      const bits = frame.length * 8;
      const one = integer(rng, bits);
      await deliver("one_symbol_flip", corrupted(samples, frame, [one]), text, "reject", ["sync", "length", "crc"]);
      const numFlips = 2 + integer(rng, 15);
      const flips = new Set();
      while (flips.size < numFlips) flips.add(integer(rng, bits));
      await deliver("multiple_symbol_flips", corrupted(samples, frame, [...flips]), text, "reject", ["sync", "length", "crc", "digest"]);
      // Always exercise payload (or check bits for empty messages) under mild noise.
      const contentBit = size ? 48 + integer(rng, size * 8) : bits - 1;
      const badTone = flipSymbols(samples, [contentBit], [ref.bit(frame, contentBit)]);
      await deliver("flip_plus_mild_noise", wav(noisy("flip_plus_mild", badTone, 12)), text, "reject", ["crc"]);
      await deliver("cut_raw_file", file.subarray(0, file.length - 1 - integer(rng, file.length - 1)), text, "reject", ["wav"]);
      await deliver("cut_pcm_one_sample", wav(samples.subarray(0, -1)), text, "reject", ["duration"]);
      const cutBytes = 1 + integer(rng, frame.length - 1);
      await deliver("cut_pcm_whole_bytes", wav(samples.subarray(0, -cutBytes * 320)), text, "reject", ["duration", "length"]);
      await deliver("heavy_noise_48k", wav(noisy("heavy_48k", samples, -8)), text, "reject", ["signal", "sync", "crc", "length", "digest"]);
      await deliver("mild_noise_48k", wav(noisy("mild_48k", samples, 12)), text);
      const resampled = resample(file);
      await deliver("ffmpeg_44k1", wav(resampled, 44100), text);
      await deliver("ffmpeg_44k1_plus_noise", wav(noisy("mild_44k1", resampled, 12), 44100), text);
    }
    console.log(`Completed round ${round + 1}/${ROUNDS}`);
  }
  assert.ok(unique.size >= 1000);
  const timing = values => {
    values.sort((a, b) => a - b);
    const percentile = p => Number(values[Math.ceil(values.length * p) - 1].toFixed(3));
    return { p50: percentile(.5), p95: percentile(.95), max: percentile(1) };
  };
  const report = { timestamp: new Date().toISOString(), seed: SEED, rounds: ROUNDS,
    randomCases: 201 * ROUNDS, distinctTexts: unique.size, repsPerByteLength: ROUNDS,
    node: process.version, host: os.platform() + "/" + os.arch(), cpu: os.cpus()[0].model,
    ffmpeg: version.stdout.split("\n")[0], counts, effectiveSnrDb: snrs,
    cleanMs: { encode: timing(encodeMs), decodeAndCompare: timing(decodeMs) },
    elapsedSeconds: Number(((performance.now() - started) / 1000).toFixed(3)) };
  writeFileSync(join(__dirname, "..", "measurements.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ cases: report.randomCases, distinct: unique.size, seconds: report.elapsedSeconds }));
}

run().catch(e => { console.error(caseLabel, e); process.exitCode = 1; });
