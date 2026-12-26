#!/bin/bash
# read the page, mint fresh refs, fill email+password, click sign in - all in one go
L=${1:-L-5smja4y5fofob2o5ilyftw3xfupwnox4}
python3 - "$L" <<'PY'
import json, re, subprocess, sys
L = sys.argv[1]
out = subprocess.run(['tools', 'cloud_browser', 'read-page', '--lease-id', L, '--tab-id', '1'],
                     capture_output=True, text=True).stdout
try:
    page = json.loads(out).get('page') or json.loads(out).get('content') or out
except Exception:
    page = out
if 'unchanged' in out[:200]:
    page = out
def ref_for(label):
    m = re.search(r'textbox "%s" \[ref=(n\d+)\]' % re.escape(label), page)
    return m.group(1) if m else ''
er, pr = ref_for('Email'), ref_for('Password')
print('refs', er, pr)
for key, ref in (('username', er), ('password', pr)):
    if not ref:
        print('no ref for', key); continue
    r = subprocess.run(['tools', 'vault', 'fill', '--kind', 'login', '--name', 'Supabase login',
                        '--key', key, '--field-ref', ref, '--lease-id', L,
                        '--return-channel', 'telegram'], capture_output=True, text=True)
    print(key, '->', (r.stdout or r.stderr).strip()[:160])
PY
