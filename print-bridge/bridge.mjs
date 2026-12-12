/* 友愛冰室 print bridge — for when the printer cannot reach the internet by itself.
   A computer in the café (same network as the printer) asks our CloudPRNT server for slips,
   exactly as the printer would, and sends each slip to the printer over the local network (port 9100).
   No change to the server, the order page or the staff page.

   Run:  node bridge.mjs 192.168.178.50            (printer IP from its self-test slip)
   Optional env: PRINTER_KEY=...  (only if the server was deployed with a printer key)
                 SERVER=https://...  MAC=00:11:62:37:10:DD  POLL_MS=2000 */
import net from "node:net";

const PRINTER_IP = process.argv[2] || process.env.PRINTER_IP;
const SERVER = process.env.SERVER || "https://europe-west1-yauoicafequeue.cloudfunctions.net/cloudprnt";
const MAC = process.env.MAC || "00:11:62:37:10:DD";
const KEY = process.env.PRINTER_KEY || "";
const POLL_MS = +process.env.POLL_MS || 2000;
const PORT = +process.env.PRINTER_PORT || 9100;
const TYPE = "application/vnd.star.starprnt";
if (!PRINTER_IP) { console.error("Usage: node bridge.mjs <printer IP>"); process.exit(1); }

const t = () => new Date().toLocaleTimeString("en-GB");
const url = q => { const u = new URL(SERVER); Object.entries({ ...q, ...(KEY ? { k: KEY } : {}) }).forEach(([k, v]) => u.searchParams.set(k, v)); return u; };

/* send raw bytes to the printer; resolves once the printer has taken them */
function toPrinter(buf) {
  return new Promise((ok, bad) => {
    const s = net.connect({ host: PRINTER_IP, port: PORT });
    const fail = e => { s.destroy(); bad(e); };
    s.setTimeout(20000, () => fail(new Error("printer timeout")));
    s.on("error", fail);
    s.on("connect", () => s.end(buf));
    s.on("close", hadErr => { if (!hadErr) ok(); });
  });
}

let busy = false, lastErr = "";
async function tick() {
  if (busy) return; busy = true;
  try {
    const r = await fetch(url({}), { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ printerMAC: MAC, statusCode: "200 OK (bridge)", printingInProgress: false }) });
    const j = await r.json();
    if (lastErr) { console.log(t(), "server reachable again"); lastErr = ""; }
    if (!j.jobReady) return;
    const token = j.jobToken;
    const g = await fetch(url({ mac: MAC, type: TYPE, token }));
    if (!g.ok) { console.log(t(), "job", token, "gone (", g.status, ")"); return; }
    const buf = Buffer.from(await g.arrayBuffer());
    let code = "200 OK";
    try { await toPrinter(buf); console.log(t(), "printed", token, buf.length + " bytes"); }
    catch (e) { code = "520 Printer unreachable"; console.log(t(), "PRINT FAILED", token, e.message); }
    await fetch(url({ mac: MAC, token, code }), { method: "DELETE" });
  } catch (e) {
    const m = String(e.message || e); if (m !== lastErr) { console.log(t(), "server error:", m); lastErr = m; }
  } finally { busy = false; }
}
console.log(t(), `bridge running: ${SERVER} -> ${PRINTER_IP}:${PORT} (Ctrl+C to stop)`);
setInterval(tick, POLL_MS); tick();
