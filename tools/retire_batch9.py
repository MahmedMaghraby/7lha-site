import re

# physics-batch9 is the same printed model 3 as physics-model3, from a second
# Arabic mirror: rows 2-10 appear under both papers. model3 carries the fuller
# copy, so batch9 is retired rather than published twice.
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
if 'RETIRED_BANKS' not in s:
    s = s.replace("UNSOURCED_PAPERS = {'نموذج تدريبي (2)'}",
                  "UNSOURCED_PAPERS = {'نموذج تدريبي (2)'}\n\n"
                  "# A second copy of a paper we already publish in full: same printed\n"
                  "# model, different mirror. Retired so its questions are not served twice.\n"
                  "RETIRED_BANKS = {'physics-batch9'}", 1)
    s = s.replace("    skip = lambda p: bool(re.search(r'history_batch\\d+\\.json$', p)) or p.endswith('history_papers.json')",
                  "    skip = lambda p: (bool(re.search(r'history_batch\\d+\\.json$', p))\n"
                  "                       or p.endswith('history_papers.json')\n"
                  "                       or os.path.basename(p)[:-5] in RETIRED_BANKS)", 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('loader: physics-batch9 retired')
