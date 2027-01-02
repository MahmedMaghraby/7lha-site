import puppeteer from 'puppeteer-core';
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage();
const paper=(s,id)=>`${L}/${encodeURI(s)}/${encodeURI('الورقة')}/${id}/`;
const train=`${L}/${encodeURI('الكيمياء')}/${encodeURI('تدريب')}/${encodeURI('العناصر-الانتقالية')}/`;

await p.setViewport({width:390,height:1100,deviceScaleFactor:2});
await p.goto(paper('الكيمياء','chem_2021_first_session'),{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,600));
console.log('empty paper:', await p.evaluate(()=>({h1:document.querySelector('.q-h1')?.textContent.trim(), label:/إعدادنا/.test(document.querySelector('.q-h1')?.textContent||'')})));
await p.screenshot({path:'/downloads/label-empty-390.png'});

await p.goto(paper('الكيمياء','chem_model1_2026'),{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,600));
console.log('full paper:', await p.evaluate(()=>({h1:document.querySelector('.q-h1')?.textContent.trim()})));
await p.screenshot({path:'/downloads/label-full-390.png'});

await p.goto(train,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,1000));
console.log('train:', await p.evaluate(()=>({h1:document.querySelector('.prac h1')?.textContent.trim(), cardBg:getComputedStyle(document.querySelector('.pq')).backgroundColor, radius:getComputedStyle(document.querySelector('.pq')).borderRadius, border:getComputedStyle(document.querySelector('.pq')).borderColor, optRadius:getComputedStyle(document.querySelector('.opt')).borderRadius})));
await p.screenshot({path:'/downloads/train-56-390.png'});
await p.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await p.goto(train,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,800));
await p.screenshot({path:'/downloads/train-56-1440.png'});
// night mode check
await p.setViewport({width:390,height:1100,deviceScaleFactor:2});
await p.goto(train,{waitUntil:'networkidle0'});
await p.evaluate(()=>{document.documentElement.setAttribute('data-theme','night');localStorage.setItem('halha:theme','night');});
await new Promise(r=>setTimeout(r,500));
console.log('night:', await p.evaluate(()=>({bg:getComputedStyle(document.querySelector('.pq')).backgroundColor, border:getComputedStyle(document.querySelector('.pq')).borderColor, ink:getComputedStyle(document.querySelector('.qtext')).color})));
await p.screenshot({path:'/downloads/train-56-night-390.png'});
await b.close();
