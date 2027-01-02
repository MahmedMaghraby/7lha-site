import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const pages={
 'الرئيسية':'/','المواد':'/المواد/','المادة':'/الكيمياء/','الباب':'/الكيمياء/الباب/العناصر-الانتقالية/',
 'السؤال':'/الكيمياء/الورقة/chem_model1_2026/1/','الامتحان':'/الكيمياء/الورقة/chem_model1_2026/امتحان/',
 'التدريب':'/الكيمياء/تدريب/العناصر-الانتقالية/','الدخول':'/دخول/','التسجيل':'/تسجيل/','البحث':'/بحث/',
 'المحفوظات':'/المحفوظات/','أخطائي':'/أخطائي/','التجربة':'/تجربة/','الخصوصية':'/الخصوصية/'
};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage(); await p.setViewport({width:390,height:900,deviceScaleFactor:1});
const data={};
for (const [name,path] of Object.entries(pages)) {
  await p.goto(L+encodeURI(path),{waitUntil:'networkidle0'}).catch(()=>{});
  await new Promise(r=>setTimeout(r,500));
  data[name]=await p.evaluate(()=>{
    const acc={font:{},radius:{},shadow:{},bg:{},color:{},h1:{},fs:{},dur:{}};
    const bump=(o,k)=>{ if(!k) return; o[k]=(o[k]||0)+1; };
    document.querySelectorAll('*').forEach(el=>{
      const s=getComputedStyle(el); const r=el.getBoundingClientRect();
      if (r.width<1||r.height<1) return;
      const own=[...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim().length>1);
      if (own) { bump(acc.font, s.fontFamily.split(',')[0].replace(/["']/g,''));
                 bump(acc.color, s.color); bump(acc.fs, s.fontSize); }
      if (el.tagName==='H1') bump(acc.h1, s.fontSize);
      if (s.borderRadius && s.borderRadius!=='0px') bump(acc.radius, s.borderRadius);
      if (s.boxShadow && s.boxShadow!=='none') bump(acc.shadow, s.boxShadow.slice(0,60));
      if (s.backgroundColor && s.backgroundColor!=='rgba(0, 0, 0, 0)') bump(acc.bg, s.backgroundColor);
      if (s.transitionDuration && s.transitionDuration!=='0s') bump(acc.dur, s.transitionDuration);
    });
    return acc;
  });
}
await b.close();
fs.writeFileSync('/tmp/audit.json', JSON.stringify(data,null,1));
const agg=(key)=>{ const m={}; for (const [pg,d] of Object.entries(data)) for (const [v,c] of Object.entries(d[key]||{})) { m[v]=m[v]||{pages:new Set(),n:0}; m[v].pages.add(pg); m[v].n+=c; } return Object.entries(m).sort((a,b)=>b[1].pages.size-a[1].pages.size); };
for (const key of ['font','h1','radius','shadow','dur']) {
  console.log('=== '+key+' ===');
  for (const [v,o] of agg(key).slice(0,14)) console.log('  '+v+'  → '+o.pages.size+' صفحة · '+o.n+' عنصر');
}
console.log('=== bg top10 ===');
for (const [v,o] of agg('bg').slice(0,10)) console.log('  '+v+'  → '+o.pages.size+' صفحة · '+o.n);
console.log('=== color top10 ===');
for (const [v,o] of agg('color').slice(0,10)) console.log('  '+v+'  → '+o.pages.size+' صفحة · '+o.n);
console.log('=== fontsize top10 ===');
for (const [v,o] of agg('fs').slice(0,10)) console.log('  '+v+'  → '+o.pages.size+' صفحة · '+o.n);
