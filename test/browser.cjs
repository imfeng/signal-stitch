const { chromium, firefox } = require("playwright");
const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");

const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const name = path === "/" ? "/index.html" : path;
  try {
    const bytes = await readFile(join(__dirname, "../public", name));
    const type = {
      js: "application/javascript",
      css: "text/css",
      html: "text/html",
      wav: "audio/wav",
    }[name.split(".").pop()];
    res
      .writeHead(200, { "Content-Type": type || "application/octet-stream" })
      .end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
async function check(browser, url) {
  const sender = await browser.newContext(),
    receiver = await browser.newContext({
      viewport: { width: 375, height: 812 },
    });
  const a = await sender.newPage(),
    b = await receiver.newPage();
  const errors = [];
  for (const page of [a, b])
    page.on("pageerror", (e) => errors.push(String(e)));
  await Promise.all([a.goto(url), b.goto(url)]);
  for (const page of [a, b]) {
    await page.waitForFunction(
      () =>
        navigator.serviceWorker.controller &&
        document.querySelector("#offline").textContent.includes("ready"),
    );
  }
  await sender.setOffline(true);
  await receiver.setOffline(true);
  await a.reload();
  await b.reload();
  assert.equal(
    await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  await a.locator("#asset").fill("Radio 09");
  await a.locator("#source").fill("Dock");
  await a.locator("#note").fill("維修 🧵 <gate>");
  const [wav] = await Promise.all([
    a.waitForEvent("download"),
    a.locator(".primary").click(),
  ]);
  const path = await wav.path();
  await b.locator("#wav").setInputFiles(path);
  await b.getByText("Accepted · Radio 09 / revision 1").waitFor();
  await b.locator("#wav").setInputFiles(path);
  await b.getByText("Duplicate · already in your timeline.").waitFor();
  await b.locator("#drop").evaluate(async drop => {
    const blob = await (await fetch("samples/damaged.wav")).blob();
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob],"damaged.wav",{type:"audio/wav"}));
    drop.dispatchEvent(new DragEvent("drop",{dataTransfer:transfer,bubbles:true,cancelable:true}));
  });
  await b.getByText(/Rejected · CRC-16/).waitFor();
  assert.equal(await b.locator(".entry").count(), 1);
  await b.locator("#sample").click();
  await b.getByText("Accepted · Radio 04 / revision 2").waitFor();
  const [backup] = await Promise.all([
    b.waitForEvent("download"),
    b.locator("#export").click(),
  ]);
  const saved = JSON.parse(await readFile(await backup.path(), "utf8"));
  assert.equal(saved.records.length, 2);
  const sendJson = (data) =>
    b
      .locator("#backup")
      .setInputFiles({
        name: "timeline.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
  const different = saved.records.find((r) => r[1] === "Radio 09").slice();
  different[2] = "East gate";
  different[5] = "In use";
  await sendJson({ ...saved, records: [different, [2]] });
  await b.getByText(/Import rejected/).waitFor();
  assert.equal(await b.locator(".entry").count(), 2);
  await sendJson({ ...saved, records: [different, ...saved.records] });
  await b.getByText("Imported 1 new · 2 duplicates.").waitFor();
  assert.equal(await b.locator(".conflict").count(), 2);
  await a.locator("#note").fill("Ready again");
  const [v2] = await Promise.all([
    a.waitForEvent("download"),
    a.locator(".primary").click(),
  ]);
  await b.locator("#wav").setInputFiles(await v2.path());
  await b.getByText("Accepted · Radio 09 / revision 2").waitFor();
  await b.reload();
  await b.locator(".entry").first().waitFor();
  assert.equal(await b.locator(".entry").count(), 4);
  assert.equal(
    await b
      .locator(".entry")
      .filter({ hasText: "Ready again" })
      .getByText("Revision 2 · Latest")
      .count(),
    1,
  );
  assert.deepEqual(errors, []);
  await Promise.all([sender.close(), receiver.close()]);
}
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    for (const [name, engine, opts] of [
      ["Google Chrome", chromium, { channel: "chrome" }],
      ["Firefox", firefox, {}],
    ]) {
      const browser = await engine.launch(opts);
      try {
        await check(browser, "http://127.0.0.1:" + server.address().port);
        console.log(name, browser.version(), "PASS");
      } finally {
        await browser.close();
      }
    }
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
