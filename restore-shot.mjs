import puppeteer from 'puppeteer-core';
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage(); await p.setViewport({width:390,height:1200,deviceScaleFactor:2});
const url=`${L}/${encodeURI('الكيمياء')}/${encodeURI('الورقة')}/chem_2021_first_session/`;
await p.goto(url,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,600));
const info=await p.evaluate(()=>({
  h1:document.querySelector('.q-h1')?.textContent?.trim(),
  sub:document.querySelector('.q-sub')?.textContent?.trim(),
  pdfText:[...document.querySelectorAll('a')].map(a=>a.textContent.trim()).filter(t=>/الورقة|PDF|افتح/.test(t)),
  href:[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).filter(h=>h&&h.includes('thanawiya')),
  hasOriginalWord:/الأصلية|وزارية/.test(document.body.innerText),
}));
console.log(JSON.stringify(info,null,1));
await p.screenshot({path:'/downloads/restored-chem-2021-390.png'});
await p.setViewport({width:1440,height:900,deviceScaleFactor:1});
await p.goto(url,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,400));
await p.screenshot({path:'/downloads/restored-chem-2021-1440.png'});
await b.close();
