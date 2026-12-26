B = 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/'
PDFS = {
    'bio_model1_2026': B + 'Biology_AR_3_Secondary_1.pdf',
    'bio_model2_2026': B + 'Biology_AR_3_Secondary_2.pdf',
    'chem_model1_2026': B + 'Chemistry_AR_3_Secondary_1.pdf',
    'chem_model2_2026': B + 'Chemistry_AR_3_Secondary_2.pdf',
    'physics-batch1': B + 'Physics_AR_3_Secondary_1.pdf',
    'physics-batch2': B + 'Physics_AR_3_Secondary_1.pdf',
    'physics-batch3': B + 'Physics_AR_3_Secondary_1.pdf',
    'physics-batch4': B + 'Physics_AR_3_Secondary_2.pdf',
    'physics-batch5': B + 'Physics_AR_3_Secondary_2.pdf',
    'physics-batch6': B + 'Physics_AR_3_Secondary_2.pdf',
}

# 1) loader: write the ministry PDF onto the paper row
p = 'tools/load-supabase.py'
s = open(p, encoding='utf-8').read()
if 'PAPER_PDF' not in s:
    block = "PAPER_PDF = " + repr(PDFS) + "\n\n"
    s = s.replace("AR_LETTER = ", block + "AR_LETTER = ", 1)
    # every paper gets its url, matched by slug
    s = s.replace("'name_ar': clean_name(l, y), 'year': y or '', 'kind': 'model', 'url': ''}",
                  "'name_ar': clean_name(l, y), 'year': y or '', 'kind': 'model', 'url': PAPER_PDF.get(paper_of_row[l], '')}")
    s = s.replace("""'name_ar': clean_name(label, y), 'year': y or '',
                                             'kind': 'bank' if messy else 'model', 'url': ''}""",
                  """'name_ar': clean_name(label, y), 'year': y or '',
                                             'kind': 'bank' if messy else 'model',
                                             'url': PAPER_PDF.get(slug(base), '')}""")
    open(p, 'w', encoding='utf-8').write(s)
    print('loader: papers.url populated')

# 2) baked builder: physics 1 and 2 as well
p = 'src/data/content.auto.js'
s = open(p, encoding='utf-8').read()
if 'Physics_AR_3_Secondary_1' not in s:
    add = ("  physics-batch1: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf',\n"
           "  physics-batch2: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf',\n"
           "  physics-batch3: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf',\n"
           "  physics-batch4: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf',\n"
           "  physics-batch5: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf',\n"
           "  physics-batch6: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf',\n")
    s = s.replace("const PAPER_PDF = {\n", "const PAPER_PDF = {\n" + add, 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('content.auto.js: physics PDFs added')
