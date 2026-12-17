#!/bin/bash
# Raise the build number everywhere it lives: src/00_core.js BUILD (the badge + model URLs) and index.html's loader V (?v= on every part),
# so a phone that cached the last build fetches the new one instead of running stale code. Then the syntax gate.
set -e; cd "$(dirname "$0")/.."
# (1470) TEXFIT: new / changed uploads (GLBs, FX sheets) are sized to tools/texfit.json before the build -- only where its tools are installed (cd tools && npm i)
if [ -d tools/node_modules/@gltf-transform ]; then node tools/texfit.mjs || echo "texfit: skipped (error above)"; fi
n=$(( $(grep -o 'const BUILD = [0-9]*' src/00_core.js | grep -o '[0-9]*$') + 1 ))
sed -i "s/const BUILD = [0-9]*;/const BUILD = $n;/" src/00_core.js
sed -i "s#const V = 'v=[0-9]*'#const V = 'v=$n'#; s#>BUILD [0-9]*<#>BUILD $n<#; s#var LV = '?v=[0-9]*'#var LV = '?v=$n'#; s#loading_pink_palm_wide.webp?v=[0-9]*)#loading_pink_palm_wide.webp?v=$n)#; s#splash.js?v=[0-9]*#splash.js?v=$n#" index.html
bash tools/check.sh
echo "build $n"
