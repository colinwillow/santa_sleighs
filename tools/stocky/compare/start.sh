# start.sh <now|old|jax> [ls json]
cd /tmp/claude-0/s/919562660653/scratchpad/cmp; [ -f pid ] && kill $(cat pid) 2>/dev/null; sleep 1; rm -f drv.log
case $1 in now) R=/home/user/santa_sleighs; H=santa; P=santa;; old) R=/tmp/claude-0/s/919562660653/scratchpad/b228; H=santa; P=santa;; jax) R=/home/user/jax; H=${HERO:-cyanb}; P=jax;; esac
nohup node drv.mjs $R $H 7911 "" $P "${2:-{\}}" > drv.log 2>&1 & echo $! > pid
for i in $(seq 1 100); do grep -q READY drv.log 2>/dev/null && break; kill -0 $(cat pid) 2>/dev/null || break; sleep 4; done; tail -c 600 drv.log
sleep 3; curl -s --data-binary @init.js localhost:7911/eval | head -c 400
