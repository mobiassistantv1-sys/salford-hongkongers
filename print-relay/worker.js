// Yau Oi Cafe print relay (Cloudflare Worker).
// The printer cannot open a TLS connection to Google's endpoint since 6 Dec 2026,
// but it can reach other hosts. This Worker sits in between: the printer polls the
// Worker, the Worker forwards the request unchanged to our Cloud Function.
const TARGET = "https://europe-west1-yauoicafequeue.cloudfunctions.net/cloudprnt";
const METHODS = ["GET", "POST", "DELETE"];
const DROP = ["host", "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor", "x-forwarded-proto", "x-real-ip"];

export default {
  async fetch(req) {
    if (!METHODS.includes(req.method)) return new Response("method not allowed", { status: 405 });
    const target = new URL(TARGET);
    target.search = new URL(req.url).search;          // keeps ?mac=…&token=…&k=…
    const headers = new Headers(req.headers);
    for (const h of DROP) headers.delete(h);
    const init = { method: req.method, headers, redirect: "manual" };
    if (req.method === "POST") init.body = await req.arrayBuffer();
    try {
      const r = await fetch(target, init);
      return new Response(r.body, { status: r.status, headers: r.headers });
    } catch (e) {
      return new Response("relay error", { status: 502 });
    }
  },
};
