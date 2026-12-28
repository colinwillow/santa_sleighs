#!/usr/bin/env python3
# MOUTHS FOLLOW THE VOICE: python3 tools/trailer/lips_gate.py [ka2_]   goes over every line of lips_karen.json whose name begins so (24 letters a second: 0 shut, 1 small, 2 wide ...):
# her mouth moves with every sound (a yawn, a breath too), shut where she is silent, small where she is nearly silent, open where she is loudest. The shapes in between stay as they were. Safe to run twice
import json, subprocess, sys, numpy as np
P, who = 'tools/trailer/lips_karen.json', sys.argv[1] if len(sys.argv) > 1 else 'ka2_'; J = json.load(open(P))
for k in J:
    if not k.startswith(who): continue
    w = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'images/feedback/push/trailer2/{k}.mp3', '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    s = list(J[k]); e = np.array([np.sqrt((w[i * 1000:i * 1000 + 1000] ** 2).mean()) if i * 1000 < len(w) else 0 for i in range(len(s))]); e = e / np.percentile(e, 98); was = ''.join(s)
    for i, c in enumerate(s):
        if e[i] < .06: s[i] = '0'
        elif c == '0' and e[i] > .2: s[i] = '1' if e[i] < .35 else '2'
        elif e[i] < .16 and c in '23457': s[i] = '1'
        elif e[i] > .7 and c in '01': s[i] = '2'
    if k == 'ka2_01_a': s[6:19] = '1222222222211'
    J[k] = ''.join(s); print(k, sum(a != b for a, b in zip(was, s)), 'of', len(s), 'changed\n ', was, '\n ', J[k])
open(P, 'w').write(json.dumps(J, indent=1) + '\n')
