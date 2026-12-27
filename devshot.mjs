import puppeteer from 'puppeteer-core';
const base = process.argv[2] || 'http://localhost:4321';
const shots = JSON.parse(process.argv[3] || '[]');
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p = await b.newPage(); await p.setViewport({width:390,height:900});
for (const [path, out, prefs] of shots) {
  await p.goto(base + encodeURI(path), {waitUntil:'networkidle0', timeout:60000});
  if (prefs) { await p.evaluate((pr)=>{ for (const k in pr) localStorage.setItem(k, pr[k]); }, prefs); await p.reload({waitUntil:'networkidle0'}); }
  await new Promise(r=>setTimeout(r,900));
  const info = await p.evaluate(()=>({h1:(document.querySelector('h1')||{}).innerText?.slice(0,50), sw:document.documentElement.scrollWidth, iw:innerWidth}));
  console.log(path, JSON.stringify(info));
  await p.screenshot({path: out});
}
await b.close();
