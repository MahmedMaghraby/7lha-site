import json,urllib.request,urllib.error
key=open('/home/sandbox/.vault/supabase-service-role-250ba7/password').read().strip()
BASE="https://ylsxufyurxyfojgwywbg.supabase.co/rest/v1/"
H={'apikey':key,'Authorization':'Bearer '+key,'Content-Type':'application/json','Prefer':'return=representation'}
GEO='6a468483-0e4b-470e-950f-740f0838e75f'

def subj_of(pid):
    r=json.load(urllib.request.urlopen(urllib.request.Request(BASE+f"papers?select=id,slug,name_ar,subject_id&id=eq.{pid}",headers=H)))
    return r[0] if r else None

def post(rows):
    body=json.dumps(rows,ensure_ascii=False).encode()
    req=urllib.request.Request(BASE+"questions",data=body,headers=H,method='POST')
    try:
        return json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        print('POST ERROR',e.read().decode()[:400]); return []

for path,paper_id,slug in [('/downloads/questions-5b143bec.json','a3b46a35-bbff-4c81-b0f4-de1743ec9696','geo_2021_may_trial'),
                           ('/downloads/questions-01295654.json','e7bda7f7-9b51-4ee3-8f33-640424bcb634','geo_2023_trial')]:
    d=json.load(open(path))
    p=subj_of(paper_id)
    print('paper',p)
    rows=[]
    for q in d['questions']:
        sol=q.get('solution_ar') or ''
        subs=q.get('sub_questions') or []
        if subs:
            sol = sol + "\n" + "\n".join(f"{s['part']} {s['answer']}" for s in subs)
        img=q.get('image') or ''
        if img: img='/figures/'+img.replace('.png','.webp')
        rows.append({
            'paper_id':paper_id,'subject_id':p['subject_id'],
            'external_id':f"{slug}-{q['question_no']}",
            'question_no':q['question_no'],
            'printed_number':str(q.get('printed_number') or q['question_no']),
            'type':q.get('type') or 'mcq',
            'question_text':q.get('question_text') or '',
            'choice_a':q.get('choice_a') or None,'choice_b':q.get('choice_b') or None,
            'choice_c':q.get('choice_c') or None,'choice_d':q.get('choice_d') or None,
            'correct_choice':q.get('correct_choice'),
            'solution_ar':sol.strip(),
            'answer_provenance':q.get('answer_provenance'),
            'image':img or None,'needs_figure':bool(img),
            'flagged': bool(slug=='geo_2021_may_trial' and q['question_no']==2),
        })
    out=post(rows)
    print(slug,'inserted',len(out))
    for o in out[:3]: print('   ',o['external_id'],o['type'],'img',o['image'],'flag',o['flagged'])
