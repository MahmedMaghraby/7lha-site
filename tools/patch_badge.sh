#!/bin/bash
cd /workspace/app || exit 1
ps -ef | grep "[a]stro" | awk '{print $2}' | xargs -r kill
sleep 1
python3 - <<'PY'
a='src/pages/[subject]/الورقة/[paper].astro'
s=open(a,encoding='utf-8').read()
old='<h1>{p.label} — {info.name}</h1>'
new='<h1>{p.label} — {info.name}</h1>{p.badge && <span class="prov">{p.badge}</span>}'
if 'class="prov"' not in s:
    assert old in s
    open(a,'w',encoding='utf-8').write(s.replace(old,new,1))
b='src/pages/[subject]/امتحان/[paper].astro'
s=open(b,encoding='utf-8').read()
if 'class="prov"' not in s:
    assert old in s
    open(b,'w',encoding='utf-8').write(s.replace(old,new,1))
c='src/styles/global.css'
s=open(c,encoding='utf-8').read()
if '.prov{' not in s:
    s=s.replace('.hd{padding:24px 0 0}','.hd{padding:24px 0 0}\n.prov{display:inline-block;margin:6px 0 0;padding:2px 8px;border:1px solid var(--line,#d8d8d8);border-radius:999px;font-size:12px;color:var(--ink2)}',1)
    open(c,'w',encoding='utf-8').write(s)
print('badge patched')
PY
setsid nohup npm run build > /tmp/build.log 2>&1 < /dev/null &
sleep 2
echo relaunched
