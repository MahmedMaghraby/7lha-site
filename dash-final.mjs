import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const {email,password}=JSON.parse(fs.readFileSync('/tmp/testcreds.json','utf8'));
const L='https://7lha-site.mahmedmostafa970-9ab.workers.dev';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage(); await p.setViewport({width:390,height:1500,deviceScaleFactor:2});
await p.goto(`${L}/${encodeURI('دخول')}/`,{waitUntil:'networkidle0'});
await p.type('input[name=email]',email); await p.type('input[name=password]',password);
await p.keyboard.press('Enter'); await new Promise(r=>setTimeout(r,3500));
await p.evaluate(()=>localStorage.setItem('halha:track2', JSON.stringify({id:'sci-bio', system:'thanaweya'})));
await p.goto(`${L}/${encodeURI('لوحتي')}/`,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,2500));
console.log(JSON.stringify(await p.evaluate(()=>{
  const bento=document.getElementById('bento'), start=document.getElementById('start');
  const chev=document.querySelector('#subs .q-chev');
  const last=[...document.querySelectorAll('#chs .q-row, #subs .q-row')].pop();
  const tab=document.querySelector('.tabbar');
  return {
    url:location.pathname,
    bentoHidden:bento?bento.hidden:null,
    startShown:start? !start.hidden : null,
    startText:start? start.innerText.replace(/\n/g,' | ') : null,
    chevStroke: chev? getComputedStyle(chev).stroke : null,
    rowRadius: (()=>{const r=document.querySelector('#subs .q-row');return r?getComputedStyle(r).borderRadius:null})(),
    cardRadius: (()=>{const c=document.querySelector('.bcard');return c?getComputedStyle(c).borderRadius:null})(),
    lastRowBottom: last? Math.round(last.getBoundingClientRect().bottom + window.scrollY) : null,
    docH: Math.round(document.documentElement.scrollHeight),
    tabbarTop: tab? Math.round(tab.getBoundingClientRect().top + window.scrollY) : null,
  };
}),null,1));
await p.screenshot({path:'/downloads/dash-56-390.png',fullPage:true});
await p.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await p.goto(`${L}/${encodeURI('لوحتي')}/`,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,1800));
await p.screenshot({path:'/downloads/dash-56-1440.png'});
await b.close();
