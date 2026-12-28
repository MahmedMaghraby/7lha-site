import puppeteer from 'puppeteer-core';
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage();
const url=`${L}/${encodeURI('الكيمياء')}/${encodeURI('تدريب')}/${encodeURI('العناصر-الانتقالية')}/`;
await p.setViewport({width:390,height:1400,deviceScaleFactor:2});
await p.goto(url,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,900));
console.log('status', await p.evaluate(()=>document.title));
await p.screenshot({path:'/downloads/train-before-390.png'});
const info=await p.evaluate(()=>({
  hd: document.querySelector('.hd')?.innerText,
  card: !!document.querySelector('.qc, .q-card, .quizcard, [class*=card]'),
  classes: [...new Set([...document.querySelectorAll('main *, .prac *')].map(e=>e.className).filter(x=>typeof x==='string'&&x).slice(0,40))],
}));
console.log(JSON.stringify(info,null,1).slice(0,1500));
await p.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await p.goto(url,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,600));
await p.screenshot({path:'/downloads/train-before-1440.png'});
await b.close();
