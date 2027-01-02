import puppeteer from 'puppeteer-core';
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage(); await p.setViewport({width:390,height:900,deviceScaleFactor:1});
const pages={ 'الرئيسية':'/', 'المادة':'/الكيمياء/', 'السؤال':'/الكيمياء/الورقة/chem_model1_2026/1/', 'المواد':'/المواد/' };
for (const [name,path] of Object.entries(pages)) {
  await p.goto(L+encodeURI(path),{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,700));
  const info=await p.evaluate(()=>{
    const pick=(sel)=>{const e=document.querySelector(sel); if(!e) return null; const s=getComputedStyle(e); return {r:s.borderRadius,b:s.borderColor,sh:(s.boxShadow||'none').slice(0,40),pad:s.padding,bg:s.backgroundColor,fs:s.fontSize,ff:s.fontFamily.split(',')[0]};};
    return { row:pick('.q-row'), btn:pick('a.q-btn,button.btn,.btn'), card:pick('.bcard,.q-card,.card'), body:pick('body'), h1:pick('h1') };
  });
  console.log(name, JSON.stringify(info));
}
await b.close();
