#!/bin/bash
# The syntax gate for the split game (build 177): join src/ parts in PARTS.txt order and parse them as ONE module -- a duplicate declaration
# across two parts, or a part cut mid-statement, fails here instead of blanking the page.
set -e; cd "$(dirname "$0")/.."
# (a syntax error used to print and still exit 0: `set -e` skips a failing command in an && list. It fails the gate now.)
for p in $(cat src/PARTS.txt); do cat "src/$p.js"; done | node --input-type=module --check || { echo "check FAIL: syntax (above)"; exit 1; }
echo "check ok ($(cat src/PARTS.txt | wc -l) parts)"
# (build 893) index.html's PARTS array must be src/PARTS.txt exactly (same parts, same order): on 891 a part was in PARTS.txt but not in index.html,
# so the phone never loaded it ("Can't find variable: SCOPE") while the join above still parsed.
node -e '
const fs = require("fs"), html = fs.readFileSync("index.html", "utf8"), m = html.match(/PARTS\s*=\s*\[([^\]]*)\]/);
if (!m) { console.error("check FAIL: no PARTS = [...] in index.html"); process.exit(1); }
const a = [...m[1].matchAll(/["\x27]([^"\x27]+)["\x27]/g)].map(x => x[1]), b = fs.readFileSync("src/PARTS.txt", "utf8").split(/\s+/).filter(Boolean);
if (a.join() !== b.join()) { const miss = b.filter(x => !a.includes(x)), extra = a.filter(x => !b.includes(x)), i = a.findIndex((x, k) => x !== b[k]);
  console.error("check FAIL: index.html PARTS != src/PARTS.txt" + (miss.length ? " | missing in index.html: " + miss : "") + (extra.length ? " | extra in index.html: " + extra : "") + (!miss.length && !extra.length ? " | order differs at #" + i + ": index.html " + a[i] + " vs PARTS.txt " + b[i] : "")); process.exit(1); }
console.log("parts match (" + a.length + ")");'
node tools/facelists.mjs
# (1577) `bash tools/check.sh --full`: + every sandbox booted headless to play, no page errors (tools/sbcheck.mjs, ~10 min) -- his BUILD 1417 manholes TDZ flood
# (1964) `bash tools/check.sh --boot`: the MAIN GAME booted headless to play, failing at the first page error (a top-level throw: 1960's TDZ typeof killed his boot
# while the syntax gate passed). ~1-3 min. Run it before pushing anything that runs code at module scope.
# ... then what a frame costs, with a limit taken from build 228 (tools/perf.mjs, ~2 min more). NOPERF=1 leaves it out
if [ "$1" = "--boot" ]; then node tools/sbcheck.mjs city; [ -n "${NOPERF:-}" ] || node tools/perf.mjs . "" --limit; fi
if [ "$1" = "--full" ]; then node tools/sbcheck.mjs city,sewer,tunnel,arena; fi
