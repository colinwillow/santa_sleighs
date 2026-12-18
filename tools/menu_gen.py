#!/usr/bin/env python3
"""MENU ART GEN (lane C): calls the OpenAI image API (images/edits with reference images, or images/generations) for one job in
tools/menu_prompts.json and saves the raw result.   python3 tools/menu_gen.py <job> <out.png> [ref.png ...]
Refs: the job's own "refs" (repo paths) + any extra paths given (e.g. a fresh model render). The key is injected by the session proxy;
elsewhere set OPENAI_API_KEY. Raw results are not committed: tools/menu_art.py fits them to the game's sizes."""
import json, os, subprocess, sys, base64
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
jobs = json.load(open(os.path.join(here, 'menu_prompts.json')))
name, out, extra = sys.argv[1], sys.argv[2], sys.argv[3:]
J = jobs[name]; refs = [os.path.join(root, r) for r in J.get('refs', [])] + extra
key = os.environ.get('OPENAI_API_KEY', 'sk-proxy-injected')
if refs:
    cmd = ['curl', '-sS', '--max-time', '600', 'https://api.openai.com/v1/images/edits', '-H', 'Authorization: Bearer ' + key,
           '-F', 'model=' + J.get('model', 'gpt-image-2'), '--form-string', 'prompt=' + J['prompt'], '-F', 'size=' + J.get('size', '1536x1024'),
           '-F', 'quality=' + J.get('quality', 'high'), '-F', 'n=1']
    for r in refs: cmd += ['-F', 'image[]=@' + r]
else:
    body = {k: J[k] for k in ('prompt',)}; body.update(model=J.get('model', 'gpt-image-2'), size=J.get('size', '1536x1024'), quality=J.get('quality', 'high'), n=1)
    if J.get('background'): body.update(background=J['background'], output_format='png')   # transparent art (plates, banners)
    cmd = ['curl', '-sS', '--max-time', '600', 'https://api.openai.com/v1/images/generations', '-H', 'Authorization: Bearer ' + key, '-H', 'Content-Type: application/json', '-d', json.dumps(body)]
res = subprocess.run(cmd, capture_output=True, text=True)
try: d = json.loads(res.stdout)
except Exception: print('bad response:', res.stdout[:500], res.stderr[:500]); sys.exit(1)
if 'data' not in d: print('error:', json.dumps(d)[:800]); sys.exit(1)
open(out, 'wb').write(base64.b64decode(d['data'][0]['b64_json'])); print(out)
