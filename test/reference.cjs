"use strict";
const { createHash } = require("node:crypto");

// Oracle uses Node's hash, a byte-wise algebraic CRC update, and direct phase
// integration. It shares no framer, tone generator, or detector with the app.
function crc(bytes) {
  let accumulator = 0xffff;
  for (const byte of bytes) {
    let x = ((accumulator >> 8) ^ byte) & 255;
    x ^= x >> 4;
    accumulator = ((accumulator << 8) ^ (x << 12) ^ (x << 5) ^ x) & 65535;
  }
  return accumulator;
}

function makeFrame(bytes) {
  const body = Buffer.concat([Buffer.from([1, bytes.length]), bytes]);
  const content = Buffer.concat([body, createHash("sha256").update(body).digest()]);
  const checksum = Buffer.alloc(2);
  checksum.writeUInt16BE(crc(content));
  return Buffer.concat([Buffer.from([0x55, 0x55, 0xd3, 0x91]), content, checksum]);
}

function bit(frame, index) {
  return (frame[index >> 3] >> (7 - index % 8)) & 1;
}

function synthesize(frame) {
  const samples = new Int16Array(frame.length * 320);
  let phase = 0.6;
  for (let i = 0; i < samples.length; i++) {
    const frequency = bit(frame, Math.floor(i / 40)) ? 1200 : 2200;
    samples[i] = Math.round(7900 * Math.sin(phase));
    phase += 2 * Math.PI * frequency / 48000;
  }
  return samples;
}
module.exports = { makeFrame, crc, bit, synthesize };
