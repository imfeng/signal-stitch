/* One portable record has the same representation in WAV, backup and storage. */
(function () {
  "use strict";
  const backupFormat = "signal-stitch/1";
  const encoder = new TextEncoder();

  function validate(record) {
    if (!Array.isArray(record) || record.length !== 6 || record[0] !== 1)
      throw new Error("Unrecognized handoff format.");
    const [, asset, source, revision, time, note] = record;
    for (const value of [asset, source, note]) {
      if (
        typeof value !== "string" ||
        !value.trim() ||
        /[\u0000-\u001f\u007f\uD800-\uDFFF]/u.test(value)
      )
        throw new Error(
          "Equipment, source and status each need readable text.",
        );
    }
    if (!Number.isSafeInteger(revision) || revision < 1 || revision > 999999)
      throw new Error("Revision must be a whole number from 1 to 999999.");
    if (!Number.isSafeInteger(time) || time < 0 || time > 8640000000000000)
      throw new Error("Invalid handoff time.");
    if (encoder.encode(JSON.stringify(record)).length > 200)
      throw new Error(
        "The handoff exceeds the 200-byte frame. Shorten the text.",
      );
    return record;
  }

  function order(a, b) {
    const keyA = JSON.stringify(a),
      keyB = JSON.stringify(b);
    return b[4] - a[4] || (keyA < keyB ? -1 : keyA > keyB ? 1 : 0);
  }

  function merge(existing, incoming) {
    // Validate incoming first
    const validated = incoming.map(validate);
    // Create a canonical key map to deduplicate
    const seen = new Map();
    for (const record of existing) {
      const key = JSON.stringify(record);
      seen.set(key, record);
    }
    // Merge validated incoming, retaining all same-revision conflicts
    for (const record of validated) {
      const key = JSON.stringify(record);
      seen.set(key, record);
    }
    // Convert back to array and sort
    const records = Array.from(seen.values());
    return records.sort(order);
  }

  function unpack(text) {
    const data = JSON.parse(text);
    if (data?.format !== backupFormat || !Array.isArray(data.records))
      throw new Error("Choose a Signal Stitch timeline backup.");
    return data.records.map(validate);
  }

  function pack(records) {
    return JSON.stringify({ format: backupFormat, records });
  }

  const api = { validate, merge, pack, unpack };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.Handoff = api;
})();
