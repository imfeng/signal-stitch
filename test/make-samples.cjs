const { writeFileSync } = require("node:fs");
const codec = require("../public/codec.js");
const { bit, makeFrame } = require("./reference.cjs");
const { flipSymbols } = require("./channel.cjs");
(async () => {
  const text = JSON.stringify([
    1,
    "Radio 04",
    "Gate B crew",
    2,
    1796166000000,
    "Charged. Spare battery in case.",
  ]);
  const wav = await codec.encode(text);
  const samples = codec.readWav(wav).samples;
  const damaged = flipSymbols(
    samples,
    [48],
    [bit(makeFrame(Buffer.from(text)), 48)],
  );
  writeFileSync("public/samples/gate.wav", wav);
  writeFileSync("public/samples/damaged.wav", codec.writeWav(damaged));
})();
