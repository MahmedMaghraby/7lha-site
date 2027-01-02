import re

B = 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/'
ADD = {
    'history_all-1': B + 'History_3_Secondary_1.pdf',
    'history_all-4': B + 'History_3_Secondary_2.pdf',
}

p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
if 'History_3_Secondary_1' not in s:
    s = s.replace("PAPER_PDF = {", "PAPER_PDF = {\n" + "".join(
        f"    {k!r}: {v!r},\n" for k, v in ADD.items()), 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('loader: two history PDFs added')

p = 'src/data/content.auto.js'
s = open(p, encoding='utf-8').read()
if 'History_3_Secondary_1' not in s:
    s = s.replace("const PAPER_PDF = {\n", "const PAPER_PDF = {\n" + "".join(
        f"  {k}: '{v}',\n" for k, v in ADD.items()), 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('content.auto.js: two history PDFs added')
