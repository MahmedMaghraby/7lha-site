import puppeteer from 'puppeteer-core';
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage(); await p.setViewport({width:390,height:900,deviceScaleFactor:2});
const url=`${L}/${encodeURI('الكيمياء')}/${encodeURI('تدريب')}/${encodeURI('العناصر-الانتقالية')}/`;
const state=async()=>p.evaluate(()=>{
  const btns=[...document.querySelectorAll('.pbar .layouttoggle button')];
  return btns.map(x=>({t:x.textContent.trim(), on:x.classList.contains('on'), bg:getComputedStyle(x).backgroundColor}));
});
await p.goto(url,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,900));
console.log('initial', JSON.stringify(await state()));
for (const name of ['امتحان','تدريب','تحت بعض','سؤال واحد']) {
  await p.evaluate((n)=>{ const b=[...document.querySelectorAll('.pbar .layouttoggle button')].find(x=>x.textContent.trim()===n); if(b) b.click(); }, name);
  await new Promise(r=>setTimeout(r,700));
  const s=await state();
  const on=s.filter(x=>x.on).map(x=>x.t);
  const mode=await p.evaluate(()=>{const el=document.querySelector('.exambar');return {examBar:!!el, counter:(document.querySelector('#pcount')||{}).textContent};});
  console.log('clicked', name, '-> on:', JSON.stringify(on), 'examBar:', mode.examBar, 'counter:', mode.counter);
}
await b.close();
