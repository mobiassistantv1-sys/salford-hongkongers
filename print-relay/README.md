# Print relay (Cloudflare Worker)

Since 6 Dec 2026 the mC-Print3 stopped opening TLS connections to the Google
endpoint, while it still polls other hosts (proved with webhook.site on 12 Dec).
This Worker forwards CloudPRNT requests unchanged to the Cloud Function.

Deploy (dashboard, no CLI):
1. dash.cloudflare.com → Workers & Pages → Create → Create Worker → name `yauoi-print` → Deploy.
2. Edit code → replace everything with `worker.js` → Deploy.
3. Printer CloudPRNT URL: `https://yauoi-print.<your-subdomain>.workers.dev/` (keep any `?k=…`).

Test: `node print-relay/test.mjs`
