// Fails if any inline <script> in the café pages, or any shared JS, has a syntax error.
// Run: node scripts/check-pages.mjs   (also runs on every PR via .github/workflows/check-pages.yml)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const roots = ["yauoicafe", "order", "staff", "queue", "qr"];
const files = [];
const walk = d => { try { for (const n of readdirSync(d)) { const p = join(d, n); const s = statSync(p);
  if (s.isDirectory()) { if (n !== "node_modules") walk(p); } else if (/\.(html|js)$/.test(n)) files.push(p); } } catch {} };
roots.forEach(walk);
files.push(...["functions/index.js", "functions/slips.js"]);

let bad = 0;
const check = (code, where) => {
  try { new vm.Script(code, { filename: where }); }
  catch (e) { bad++; console.error(`✗ ${where}: ${e.message}`); }
};
for (const f of files) {
  const src = readFileSync(f, "utf8");
  if (f.endsWith(".js")) { check(f.startsWith("functions/") ? `(function(require,module,exports){${src}\n})` : src, f); continue; }
  const re = /<script(?![^>]*\bsrc=)(?![^>]*type="(?:application\/(?:ld\+)?json|importmap|module)")[^>]*>([\s\S]*?)<\/script>/gi;
  let m, i = 0;
  while ((m = re.exec(src))) check(m[1], `${f} <script #${++i}>`);
}
console.log(bad ? `${bad} syntax error(s)` : `ok: ${files.length} files checked`);
process.exit(bad ? 1 : 0);
