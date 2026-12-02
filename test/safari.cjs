// Real Safari without enabling WebDriver. Uses an isolated localhost origin.
const http = require("node:http");
const { spawn } = require("node:child_process");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");
const harness = `<!doctype html><title>Signal Stitch Safari test</title><body><p id="result">Testing the local handoff station…</p><iframe src="/" style="width:375px;height:600px"></iframe><script>
async function test(){
  const w=document.querySelector("iframe").contentWindow,d=w.document,get=id=>d.getElementById(id);
  async function until(fn){for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,30));}throw Error("Timed out: "+fn);}
  await until(()=>get("offline")?.textContent.includes("ready"));
  if(d.documentElement.scrollWidth>w.innerWidth)throw Error("Mobile overflow");
  let output;
  const create=w.URL.createObjectURL.bind(w.URL);
  w.URL.createObjectURL=blob=>{output=blob;return create(blob);};
  d.addEventListener("click",e=>{if(e.target.closest("a[download]"))e.preventDefault();});
  get("asset").value="Lift 02";get("source").value="Freight";get("note").value="Ready";
  get("compose").requestSubmit();await until(()=>output?.type==="audio/wav");
  const audio=output;
  function choose(id,blob,name){const dt=new w.DataTransfer();dt.items.add(new w.File([blob],name));get(id).files=dt.files;get(id).dispatchEvent(new w.Event("change"));}
  choose("wav",audio,"lift.wav");await until(()=>get("receiveStatus").textContent.includes("Duplicate"));
  get("sample").click();await until(()=>get("receiveStatus").textContent.includes("Accepted"));
  get("damaged").click();await until(()=>get("receiveStatus").textContent.includes("CRC-16"));
  get("export").click();await until(()=>output?.type==="application/json");
  if(JSON.parse(await output.text()).records.length!==2)throw Error("Unexpected export count");
  choose("backup",output,"timeline.json");await until(()=>get("backupStatus").textContent.includes("2 duplicates"));
  return navigator.userAgent;
}
document.querySelector("iframe").onload=async()=>{
  let message;try{message="PASS "+await test();}catch(e){message="FAIL "+e.message;}
  document.querySelector("#result").textContent=message;await fetch("/result",{method:"POST",body:message});
};</script>`;
const server = http.createServer(async (req, res) => {
  if (req.url === "/runner") {
    res.writeHead(200, { "Content-Type": "text/html" }).end(harness);
    return;
  }
  if (req.url === "/result" && req.method === "POST") {
    let message = "";
    for await (const chunk of req) message += chunk;
    console.log(message);
    res.end();
    finish(message.startsWith("PASS ") ? 0 : 1);
    return;
  }
  try {
    const file = req.url === "/" ? "/index.html" : req.url;
    if (!/^\/[a-zA-Z0-9./_-]+$/.test(file) || file.includes(".."))
      throw Error();
    const data = await readFile(join(__dirname, "../public", file));
    const type = {
      html: "text/html",
      js: "application/javascript",
      css: "text/css",
      wav: "audio/wav",
    }[file.split(".").pop()];
    res
      .writeHead(200, { "Content-Type": type || "application/octet-stream" })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
const timeout = setTimeout(() => {
  console.error("Safari runner timed out.");
  finish(1);
}, 40000);
function finish(code) {
  clearTimeout(timeout);
  process.exitCode = code;
  server.close();
  server.closeIdleConnections();
}
server.listen(0, "127.0.0.1", () => {
  spawn("open", [
    "-g",
    "-a",
    "Safari",
    "http://127.0.0.1:" + server.address().port + "/runner",
  ]);
});
