#!/bin/bash
# THE ONLY WAY TO PUSH:  git add <your own files>;  bash tools/ship.sh "area: what changed"
# Commits, merges origin/main, looks for merge markers, checks the pieces, bumps + checks the game only if the game changed, pushes to main. Stops at the first thing wrong.
set -euo pipefail; cd "$(dirname "$0")/.."
[ -n "${1:-}" ] || { echo "a message, please"; exit 1; }
[ -z "$(git diff --name-only)" ] || { echo "CHANGED BUT NOT ADDED:"; git diff --name-only; exit 1; }
commit() { if [ -n "${TRAILER:-}" ]; then git commit -qm "$1" -m "$TRAILER"; else git commit -qm "$1"; fi; }
# the showroom's list pictures of the pieces in this push (a few seconds; a picture that fails never stops a push). NOPICS=1 skips it
pics() { local base ids; base=$(git merge-base origin/main HEAD); ids=$(git diff --cached --name-only --diff-filter=d "$base" -- pieces | cut -d/ -f1-3 | sort -u | while read -r d; do if [ -f "$d/piece.json" ]; then node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).id' "$d/piece.json" 2>/dev/null; fi; done)
  [ -n "$ids" ] || return 0; timeout 75 node tools/piece_thumbs.mjs $ids || echo "no picture this time, pushing anyway"
  for i in $ids; do git add -A -- "pieces/_kit/thumbs/$i@*" 2>/dev/null || true; done; }
# the placing tool's shelf: pictures of every set of assets/ and every layout this push touches (about 10 s per set). Runs with NOPICS too; never stops a push
shelf() { local base w f; base=$(git merge-base origin/main HEAD); w=$(git diff --cached --name-only "$base" -- assets layouts | awk -F/ '$1=="layouts"{print "layouts"} $1=="assets"&&NF>2{print $2}' | sort -u | while read -r f; do if [ "$f" = layouts ] || [ -f "assets/$f/index.js" ]; then echo "$f"; fi; done)
  [ -n "$w" ] || return 0; timeout 160 node pieces/corner/place/thumbs.mjs $w || echo "no shelf pictures this time, pushing anyway"; git add -A -- pieces/corner/place/thumbs pieces/corner/place/light; }
# two pushes drew the same shelf pictures: only those clash, so take theirs and draw them again from the merged files
redraw() { local u f w T=pieces/corner/place/thumbs/; u=$(git diff --name-only --diff-filter=U); [ -n "$u" ] || return 1; if grep -qvE "^pieces/corner/place/(thumbs|light)/" <<< "$u"; then return 1; fi
  w=$(for f in $u; do git checkout -q --theirs -- "$f" 2>/dev/null || true; f=${f#"$T"}; case $f in layouts*|*/light/*) echo layouts;; *) f=${f%%.*}; if [ -f "assets/$f/index.js" ]; then echo "$f"; fi;; esac; done | sort -u)
  [ -z "$w" ] || timeout 200 node pieces/corner/place/thumbs.mjs $w || echo "shelf pictures not redrawn, theirs stay"; git add -A -- "$T" pieces/corner/place/light; git commit -qm "Merge origin/main (shelf pictures redrawn)"; }
[ -n "${NOPICS:-}" ] || pics || true
shelf || true
# the people of the corner: their clips as small as they can be (nothing to see of it; a file done once is left alone)
for f in $(git diff --cached --name-only --diff-filter=AM -- 'pieces/corner/*.glb'); do python3 tools/rig/slimglb.py "$f" && git add -- "$f" || echo "not made smaller: $f"; done
# the light copies of painted sheets and people that a start loads first
for f in $(git diff --cached --name-only --diff-filter=AM "$(git merge-base origin/main HEAD)" -- 'assets/*/plates.webp' pieces/corner/art/plates.webp 'pieces/corner/santa/santa*.glb' 'pieces/corner/people/*.glb' 'pieces/corner/mailman/*.glb'); do python3 tools/small.py "$f" || echo "no light copy: $f"; case $f in *.webp) o=${f%.webp}_s.webp;; *) o=${f%.glb}.glz;; esac; [ ! -f "$o" ] || git add -- "$o"; done
git diff --cached --quiet || commit "$1"
for try in 1 2 3 4 5; do
  git fetch -q origin main
  git merge -q origin/main -m "Merge origin/main" || redraw || { echo "MERGE CONFLICT: fix each file by hand, git add it, git commit, then run this again"; exit 1; }
  if git grep -nE '^(<<<<<<< |>>>>>>> )' -- src index.html pieces docs tools '*.md'; then echo "MERGE MARKERS: stop"; exit 1; fi
  node tools/pieces_index.mjs
  node tools/facelists.mjs || exit 1
  for f in $(git diff --name-only --diff-filter=AM origin/main HEAD -- 'pieces/*.js'); do node --input-type=module --check < "$f" || { echo "SYNTAX: $f"; exit 1; }; done
  if ! git diff --quiet origin/main HEAD -- src index.html; then
    bash tools/bump.sh; n=$(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$')
    git add index.html src/00_core.js; git diff --cached --quiet || commit "build $n: $1"; fi
  if git push -q origin HEAD:main; then echo "pushed $(git rev-parse --short HEAD), build $(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$')"; exit 0; fi
  echo "somebody pushed first, again ($try)"; sleep $((RANDOM % 5 + 1))
done
echo "NOT PUSHED after 5 tries"; exit 1
