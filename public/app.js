"use strict";
const el = (id) => document.getElementById(id);
const inputRecord = () => [
  1,
  el("asset").value.trim(),
  el("source").value.trim(),
  Number(el("revision").value),
  Date.now(),
  el("note").value.trim(),
];
const textBytes = (text) => new TextEncoder().encode(text).length;
const channel =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel("stitch-update")
    : null;

function status(id, message, bad = false) {
  el(id).textContent = message;
  el(id).classList.toggle("bad", bad);
}
function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function element(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
let previewUrl;
const player = new Audio();
player.volume = 0.3;
el("listen").onclick = async () => {
  try {
    player.currentTime = 0;
    await player.play();
  } catch (error) {
    status(
      "receiveStatus",
      "Audio preview unavailable · " + error.message,
      true,
    );
  }
};
function draw(samples, label, wav) {
  player.pause();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = wav
    ? URL.createObjectURL(new Blob([wav], { type: "audio/wav" }))
    : null;
  if (previewUrl) player.src = previewUrl;
  el("listen").disabled = !previewUrl;
  const c = el("scope"),
    ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#405849";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < c.width; x += 24) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
  }
  for (let y = 10; y < c.height; y += 24) {
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "#cfff9d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < c.width; x++) {
    const y =
      c.height / 2 - (samples ? (samples[x % samples.length] / 6000) * 40 : 0);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  el("scopeLabel").textContent = label;
}
function render(records) {
  const stats = new Map(),
    versions = new Map();
  for (const [, asset, , revision] of records) {
    stats.set(asset, Math.max(stats.get(asset) || 0, revision));
    const key = JSON.stringify([asset, revision]);
    versions.set(key, (versions.get(key) || 0) + 1);
  }
  const items = document.createDocumentFragment();
  for (const [, asset, source, revision, time, note] of records) {
    const item = element("article", "", "entry"),
      title = element("div", ""),
      detail = element("div", "");
    title.append(element("h3", asset));
    const conflict = versions.get(JSON.stringify([asset, revision])) > 1;
    title.append(
      element(
        "small",
        "Revision " +
          revision +
          " · " +
          (conflict
            ? "Conflicting reports"
            : stats.get(asset) === revision
              ? "Latest"
              : "History"),
        conflict ? "conflict" : "meta",
      ),
    );
    detail.append(
      element("p", note),
      element(
        "small",
        source + " · " + new Date(time).toLocaleString(),
        "meta",
      ),
    );
    item.append(title, detail);
    items.append(item);
  }
  if (!records.length)
    items.append(
      element(
        "div",
        "Your shift log is empty. Receive a WAV or try the Gate radio sample.",
        "empty",
      ),
    );
  el("entries").replaceChildren(items);
  el("summary").textContent =
    records.length +
    " handoff" +
    (records.length === 1 ? "" : "s") +
    " · " +
    stats.size +
    " equipment ID" +
    (stats.size === 1 ? "" : "s");
}
async function refresh() {
  try {
    render((await updateTimeline()).records);
  } catch (e) {
    status("backupStatus", e.message, true);
  }
}
if (channel) channel.onmessage = refresh;
window.addEventListener("focus", refresh);
async function apply(incoming) {
  const result = await updateTimeline(incoming);
  render(result.records);
  if (result.added) channel?.postMessage("updated");
  return result;
}
function budget() {
  el("budget").textContent =
    textBytes(JSON.stringify(inputRecord())) + " / 200 bytes";
}
el("compose").oninput = budget;
el("asset").onchange = async () => {
  try {
    const { records } = await updateTimeline(),
      asset = el("asset").value.trim();
    el("revision").value = records.reduce(
      (v, r) => (r[1] === asset ? Math.max(v, r[3] + 1) : v),
      1,
    );
    budget();
  } catch (e) {
    status("sendStatus", e.message, true);
  }
};
let sendBusy = false;
el("compose").onsubmit = async (event) => {
  event.preventDefault();
  if (sendBusy) return;
  sendBusy = true;
  try {
    const record = Handoff.validate(inputRecord()),
      wav = await SignalStitch.encode(JSON.stringify(record));
    const slug =
      record[1].replace(/[^\p{L}\p{N}-]+/gu, "-").slice(0, 50) || "equipment";
    await apply([record]);
    download(wav, slug + "-r" + record[3] + ".wav", "audio/wav");
    el("revision").value = Math.min(record[3] + 1, 999999);
    budget();
    draw(SignalStitch.readWav(wav).samples, "ENCODED", wav);
    status(
      "sendStatus",
      "Saved locally. Transfer the downloaded WAV to the next crew.",
    );
  } catch (e) {
    status("sendStatus", e.message, true);
  } finally {
    sendBusy = false;
  }
};
async function receive(file) {
  try {
    if (!file || file.size > 512000)
      throw new Error("Choose a handoff WAV under 512 KB.");
    const bytes = await file.arrayBuffer();
    const { text } = await SignalStitch.decode(bytes);
    const record = Handoff.validate(JSON.parse(text));
    const { added } = await apply([record]);
    draw(
      SignalStitch.readWav(bytes).samples,
      added ? "VERIFIED" : "REPLAY",
      bytes,
    );
    status(
      "receiveStatus",
      added
        ? "Accepted · " + record[1] + " / revision " + record[3]
        : "Duplicate · already in your timeline.",
    );
  } catch (e) {
    draw(null, "REJECTED");
    status("receiveStatus", "Rejected · " + e.message, true);
  }
}
function filePicker(button, input, handler) {
  el(button).onclick = () => el(input).click();
  el(input).onchange = () => {
    const file = el(input).files[0];
    el(input).value = "";
    if (file) handler(file);
  };
}
filePicker("pick", "wav", receive);
for (const name of ["dragover", "dragleave", "drop"])
  el("drop").addEventListener(name, (event) => {
    event.preventDefault();
    el("drop").classList.toggle("over", name === "dragover");
    if (name === "drop") receive(event.dataTransfer.files[0]);
  });
for (const [id, path] of [
  ["sample", "gate"],
  ["damaged", "damaged"],
])
  el(id).onclick = async () => {
    try {
      const r = await fetch("samples/" + path + ".wav");
      if (!r.ok) throw new Error("Sample unavailable.");
      await receive(await r.blob());
    } catch (e) {
      status("receiveStatus", e.message, true);
    }
  };
filePicker("import", "backup", async (file) => {
  try {
    const incoming = Handoff.unpack(await file.text()),
      { added } = await apply(incoming);
    status(
      "backupStatus",
      "Imported " +
        added +
        " new · " +
        (incoming.length - added) +
        " duplicates.",
    );
  } catch (e) {
    status("backupStatus", "Import rejected · " + e.message, true);
  }
});
el("export").onclick = async () => {
  try {
    const { records } = await updateTimeline();
    download(
      Handoff.pack(records),
      "signal-stitch-timeline.json",
      "application/json",
    );
    status("backupStatus", "Timeline exported.");
  } catch (e) {
    status("backupStatus", e.message, true);
  }
};
async function prepareOffline() {
  try {
    await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
    el("offline").textContent = "● Offline ready";
  } catch {
    el("offline").textContent = "Offline reload unavailable";
  }
}
draw(null, "IDLE");
budget();
refresh();
prepareOffline();
