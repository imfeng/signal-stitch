"use strict";
// Independent PCM channel operations used by the test harness, never by the receiver.
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
const integer = (rng, n) => Math.floor(rng() * n);
function randomText(rng, length) {
  const chars = [];
  for (let left = length; left > 0;) {
    const width = 1 + integer(rng, Math.min(4, left));
    let cp;
    if (width === 1) cp = integer(rng, 128);
    if (width === 2) cp = 0x80 + integer(rng, 0x780);
    if (width === 3) {
      cp = 0x800 + integer(rng, 0xf000);
      if (cp >= 0xd800) cp += 0x800; // Omit surrogate code points.
    }
    if (width === 4) cp = 0x10000 + integer(rng, 0x100000);
    chars.push(String.fromCodePoint(cp));
    left -= width;
  }
  return chars.join("");
}

// Replace selected complete 48 kHz symbols with their opposite tone, leaving
// original neighboring PCM and all checksums intact. Phase starts independently.
function flipSymbols(samples, indices, originalBits) {
  const result = samples.slice();
  for (let n = 0; n < indices.length; n++) {
    const start = indices[n] * 40;
    const hz = originalBits[n] ? 2200 : 1200;
    for (let i = 0; i < 40; i++) result[start + i] = Math.round(5200 * Math.sin(0.31 + 2 * Math.PI * hz * i / 48000));
  }
  return result;
}

function addNoise(samples, targetDb, rng) {
  const noise = new Float64Array(samples.length);
  let signalPower = 0, noisePower = 0;
  // Box-Muller pairs of independent, zero-mean Gaussian draws.
  for (let i = 0; i < samples.length; i += 2) {
    const mag = Math.sqrt(-2 * Math.log(1 - rng()));
    const theta = 2 * Math.PI * rng();
    noise[i] = mag * Math.cos(theta);
    if (i + 1 < samples.length) noise[i + 1] = mag * Math.sin(theta);
  }
  for (let i = 0; i < samples.length; i++) {
    signalPower += samples[i] ** 2;
    noisePower += noise[i] ** 2;
  }
  const scale = Math.sqrt(signalPower / (noisePower * 10 ** (targetDb / 10)));
  const changed = new Int16Array(samples.length);
  let actualPower = 0;
  for (let i = 0; i < samples.length; i++) {
    changed[i] = Math.min(32767, Math.max(-32768, Math.round(samples[i] + scale * noise[i])));
    actualPower += (changed[i] - samples[i]) ** 2;
  }
  return { samples: changed, snr: 10 * Math.log10(signalPower / actualPower) };
}

module.exports = { random, integer, randomText, flipSymbols, addNoise };
