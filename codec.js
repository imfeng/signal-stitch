/* Shared by the browser page and the Node measurement harness. */
(() => {
  "use strict";

  const RATE = 48000;
  const BAUD = 1200;
  const LIMIT = 200;
  const SYNC = Uint8Array.of(0x55, 0x55, 0xd3, 0x91);
  const VERSION = 1;
  const DIGEST_BYTES = 32;
  const OVERHEAD = SYNC.length + 2 + DIGEST_BYTES + 2;
  const ENCODER = new TextEncoder();
  const DECODER = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

  function fail(code, message) {
    const error = new Error(message);
    error.code = code;
    throw error;
  }

  function messageBytes(text) {
    if (typeof text !== "string" || /[\uD800-\uDFFF]/u.test(text)) {
      fail("text", "Enter well-formed Unicode text.");
    }
    const bytes = ENCODER.encode(text);
    if (bytes.length > LIMIT) fail("length", "Messages can contain up to 200 UTF-8 bytes.");
    return bytes;
  }

  function crc16(bytes) {
    let crc = 0xffff;
    for (const byte of bytes) {
      crc ^= byte << 8;
      for (let bit = 0; bit < 8; bit++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc;
  }

  async function digest(bytes) {
    if (!globalThis.crypto?.subtle) fail("crypto", "Open this file locally or serve it over localhost or HTTPS.");
    return new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
  }

  async function makeFrame(payload) {
    const frame = new Uint8Array(OVERHEAD + payload.length);
    frame.set(SYNC);
    const body = frame.subarray(SYNC.length, SYNC.length + 2 + payload.length);
    body[0] = VERSION;
    body[1] = payload.length;
    body.set(payload, 2);
    frame.set(await digest(body), SYNC.length + body.length);
    const crc = crc16(frame.subarray(SYNC.length, -2));
    frame[frame.length - 2] = crc >> 8;
    frame[frame.length - 1] = crc & 0xff;
    return frame;
  }

  function modulate(frame) {
    const samplesPerBit = RATE / BAUD;
    const samples = new Int16Array(frame.length * 8 * samplesPerBit);
    // The two tones are exact integer steps on a 240-sample phase circle.
    const wave = Int16Array.from({ length: 240 }, (_, i) =>
      Math.round(5200 * Math.sin(2 * Math.PI * i / 240)));
    let phase = 0;
    let at = 0;
    for (const byte of frame) {
      for (let mask = 0x80; mask; mask >>= 1) {
        const step = byte & mask ? 6 : 11; // 1200 Hz mark, 2200 Hz space.
        for (let n = 0; n < samplesPerBit; n++) {
          samples[at++] = wave[phase];
          phase = (phase + step) % wave.length;
        }
      }
    }
    return samples;
  }

  function writeWav(samples, rate = RATE) {
    const wav = new Uint8Array(44 + samples.length * 2);
    const view = new DataView(wav.buffer);
    function tag(at, value) { wav.set(ENCODER.encode(value), at); }
    tag(0, "RIFF"); view.setUint32(4, wav.length - 8, true); tag(8, "WAVE");
    tag(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true);
    view.setUint16(34, 16, true); tag(36, "data"); view.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, samples[i], true);
    return wav;
  }

  function readWav(input) {
    const wav = input instanceof Uint8Array ? input : new Uint8Array(input);
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    const u16 = at => view.getUint16(at, true);
    const u32 = at => view.getUint32(at, true);
    const tag = at => String.fromCharCode(...wav.subarray(at, at + 4));
    if (wav.length < 44 || wav.length > 1048576 || tag(0) !== "RIFF" ||
        tag(8) !== "WAVE" || u32(4) !== wav.length - 8) {
      fail("wav", "Incomplete or unsupported RIFF/WAVE file.");
    }
    let rate, data;
    let at = 12;
    while (at < wav.length) {
      if (at + 8 > wav.length) fail("wav", "Truncated WAV chunk header.");
      const name = tag(at);
      const size = u32(at + 4);
      const start = at + 8;
      at = start + size + size % 2;
      if (at > wav.length) fail("wav", "Truncated WAV chunk.");
      if (name === "fmt ") {
        if (rate !== undefined || size < 16 || u16(start) !== 1 ||
            u16(start + 2) !== 1 || u16(start + 14) !== 16 || u16(start + 12) !== 2) {
          fail("format", "Expected mono 16-bit PCM.");
        }
        rate = u32(start + 4);
        if (![48000, 44100].includes(rate) || u32(start + 8) !== rate * 2) {
          fail("format", "Expected a 48 kHz or 44.1 kHz WAV.");
        }
      } else if (name === "data") {
        if (data || size % 2) fail("wav", "Invalid PCM data chunk.");
        data = { start, count: size / 2 };
      }
    }
    if (!rate || !data) fail("wav", "Missing WAV format or samples.");
    const byteSamples = rate * 8 / BAUD;
    if (data.count % byteSamples !== 0 || data.count < OVERHEAD * byteSamples ||
        data.count > (OVERHEAD + LIMIT) * byteSamples) {
      fail("duration", "Audio does not contain a complete, aligned Signal Stitch frame.");
    }
    const samples = new Int16Array(data.count);
    for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(data.start + i * 2, true);
    return { samples, rate };
  }

  function demodulate(samples, rate) {
    const frame = new Uint8Array(samples.length / (rate * 8 / BAUD));
    const mark = 2 * Math.cos(2 * Math.PI * 1200 / rate);
    const space = 2 * Math.cos(2 * Math.PI * 2200 / rate);
    let start = 0;
    for (let bit = 0; bit < frame.length * 8; bit++) {
      const end = Math.round((bit + 1) * rate / BAUD);
      let m1 = 0, m2 = 0, s1 = 0, s2 = 0, energy = 0;
      for (let i = start; i < end; i++) {
        const x = samples[i];
        const m = x + mark * m1 - m2;
        const s = x + space * s1 - s2;
        m2 = m1; m1 = m; s2 = s1; s1 = s;
        energy += x * x;
      }
      const m = m1 * m1 + m2 * m2 - mark * m1 * m2;
      const s = s1 * s1 + s2 * s2 - space * s1 * s2;
      const best = Math.max(m, s);
      if (!energy || 2 * best < 0.38 * energy * (end - start) ||
          Math.abs(m - s) < 0.24 * best) {
        fail("signal", "Signal quality is too low to read a bit reliably.");
      }
      frame[bit >> 3] = (frame[bit >> 3] << 1) | Number(m > s);
      start = end;
    }
    return frame;
  }

  async function encode(text) {
    const frame = await makeFrame(messageBytes(text));
    return writeWav(modulate(frame));
  }

  async function decode(wav) {
    const { samples, rate } = readWav(wav);
    const frame = demodulate(samples, rate);
    if (!SYNC.every((b, i) => frame[i] === b)) fail("sync", "Unrecognized frame sync.");
    const bodyStart = SYNC.length;
    const length = frame[bodyStart + 1];
    if (frame.length !== OVERHEAD + length) fail("length", "Declared length does not match the audio.");
    const crc = crc16(frame.subarray(bodyStart, -2));
    if (crc !== frame[frame.length - 2] * 256 + frame[frame.length - 1]) {
      fail("crc", "CRC-16 mismatch. The frame is damaged.");
    }
    if (frame[bodyStart] !== VERSION) fail("version", "Unknown frame version.");
    const digestStart = bodyStart + 2 + length;
    const expected = await digest(frame.subarray(bodyStart, digestStart));
    if (!expected.every((b, i) => b === frame[digestStart + i])) {
      fail("digest", "Content digest mismatch. The frame is damaged.");
    }
    const bytes = frame.slice(bodyStart + 2, digestStart);
    let text;
    try { text = DECODER.decode(bytes); }
    catch { fail("utf8", "Invalid UTF-8 payload."); }
    return { text, bytes, rate, crc };
  }

  const api = { encode, decode, messageBytes, crc16, writeWav, readWav };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.SignalStitch = api;
})();
