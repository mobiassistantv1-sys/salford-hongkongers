import assert from "node:assert";
import w from "./worker.js";
const seen = [];
globalThis.fetch = async (url, init) => {
  seen.push({ url: String(url), method: init.method, host: init.headers.get("host"), ua: init.headers.get("user-agent"),
    body: init.body ? new TextDecoder().decode(init.body) : null });
  if (init.method === "GET") return new Response(new Uint8Array([0x1b, 0x40, 0xff]), { status: 200, headers: { "content-type": "application/vnd.star.starprnt" } });
  return new Response('{"jobReady":true}', { status: 200, headers: { "content-type": "application/json" } });
};
const base = "https://yauoi-print.example.workers.dev/";
let r = await w.fetch(new Request(base + "?k=abc", { method: "POST", body: '{"printerMAC":"00:11:62:37:10:dd"}', headers: { "user-agent": "CloudPRNT/5.0", host: "x" } }));
assert.equal(await r.text(), '{"jobReady":true}');
assert.equal(seen[0].url, "https://europe-west1-yauoicafequeue.cloudfunctions.net/cloudprnt?k=abc");
assert.equal(seen[0].body, '{"printerMAC":"00:11:62:37:10:dd"}');
assert.equal(seen[0].ua, "CloudPRNT/5.0");
r = await w.fetch(new Request(base + "?mac=00%3A11&type=application%2Fvnd.star.starprnt&token=t1"));
assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [0x1b, 0x40, 0xff]);
assert.equal(r.headers.get("content-type"), "application/vnd.star.starprnt");
assert.ok(seen[1].url.endsWith("?mac=00%3A11&type=application%2Fvnd.star.starprnt&token=t1"));
r = await w.fetch(new Request(base + "?mac=x&token=t1&code=200%20OK", { method: "DELETE" }));
assert.equal(seen[2].method, "DELETE");
r = await w.fetch(new Request(base, { method: "PUT", body: "x" }));
assert.equal(r.status, 405);
globalThis.fetch = async () => { throw new Error("down"); };
r = await w.fetch(new Request(base, { method: "POST", body: "{}" }));
assert.equal(r.status, 502);
console.log("relay tests passed");
