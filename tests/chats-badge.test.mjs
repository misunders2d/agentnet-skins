import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
import {browserEnvironment} from '../scripts/browser.mjs';
const env=browserEnvironment(),require=createRequire(import.meta.url),{chromium}=require(env.AGENTNET_PLAYWRIGHT);
const collection=path.resolve(import.meta.dirname,'../dist'),shots=process.env.AGENTNET_SCREENSHOTS;
/* MEL-889 in the standalone skins: the Chats rail item carries the overview's alert_total as a count, a dot when only
   muted chats are unread (unread_total > 0, alert_total 0), and nothing when both are 0 or unknown. Its name stays
   "Chats"; the count is its aria-description. A change the host announces (a read here or on another device) moves it. */
const boot=`
const params=new URL(location).searchParams,skin=params.get('skin');
const me={person:'a'.repeat(32),label:'Atlas',address:'atlas/laptop',fingerprint:'11111111-11111111-11111111-11111111',state:'self',devices:[]};
const peer={person:'b'.repeat(32),label:'Briar',address:'briar/desk',fingerprint:'22222222-22222222-22222222-22222222',state:'pinned',devices:[]};
const dm={id:'c'.repeat(64),kind:'dm',title:'Briar',peer,role:'member',members:[me,peer],agents:[],guests:[],topics:[],last:'Kiln at noon',last_at:new Date().toISOString(),count:3,unread:3,mine:true,created:new Date().toISOString()};
const overview={version:'fixture',seq:1,topic_list:true,me,person:me,persons:true,groups:true,files:{max_file:1024,max_count:10},people:[peer],threads:[],topics:[],dms:[dm],review:[],needs_you:[],held:[],quarantine:[],reminders:[],remind:true,unread_total:3,alert_total:3};
const listeners=new Set();
window.fixture={set(all,alert){overview.unread_total=all;overview.alert_total=alert;dm.unread=all;overview.seq++;for(const fn of listeners)fn({type:'change',seq:overview.seq});}};
const host={version:1,platform:'daemon',workspace:{id:'badge-fixture',name:'Badge fixture',state:'enrolled',address:me.address},skins:[],onSkinsChange(){return()=>{}},onOpen(){},listen(fn){listeners.add(fn);return()=>listeners.delete(fn);},
 api:async(p)=>{if(p.startsWith('/api/overview'))return structuredClone(overview);if(p.startsWith('/api/dm?'))return structuredClone({...dm,messages:[]});return {};}};
const base='/skin/'+skin+'/',manifest=await(await fetch(base+'skin.json')).json();
const shadow=document.querySelector('#skin').attachShadow({mode:'open'}),style=new CSSStyleSheet();style.replaceSync(await(await fetch(base+manifest.style)).text());shadow.adoptedStyleSheets=[style];const root=document.createElement('div');root.style.height='100%';shadow.append(root);
await(await import(base+manifest.entry)).mount(root,host);window.ready=true;
`;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#skin{height:100dvh}</style><div id="skin"></div><script type="module" src="/boot.mjs"></script>');}
 if(url.pathname==='/boot.mjs'){res.setHeader('Content-Type','text/javascript');return res.end(boot);}
 const match=url.pathname.match(/^\/skin\/(classic|holonet|zoom)\/(.+)$/);if(!match){res.writeHead(404);return res.end();}
 const dir=path.join(collection,match[1]),file=path.resolve(dir,match[2]);if(!file.startsWith(dir+path.sep)){res.writeHead(403);return res.end();}
 try{res.setHeader('Content-Type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.css')?'text/css':'application/json');res.end(fs.readFileSync(file));}
 catch{res.writeHead(404);res.end();}
});

test('Classic, Holonet and Zoom show unread on the Chats rail item at 1280 and 390: count, 99+ inside the item and clear of the icon, muted-only dot, cleared',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic','holonet','zoom'])for(const [vw,vh] of [[1280,720],[390,844]]){
   const tag=skin+' '+vw,context=await browser.newContext({viewport:{width:vw,height:vh}}),page=await context.newPage(),errors=[];
   page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(String(e.stack)));
   await page.goto(origin+'/?skin='+skin);await page.waitForFunction(()=>window.ready);
   const chats=page.locator('#skin').getByRole('button',{name:'Chats',exact:true}),badge=page.locator('#skin #chats-unread');
   await badge.waitFor({state:'visible'});
   assert.equal((await badge.innerText()).trim(),'3',tag+': count');
   assert.equal(await chats.getAttribute('aria-description'),'3 unread',tag+': spoken count, name stays Chats');
   // The widest badge stays inside the Chats item (so the rail) and the viewport, clear of the icon.
   await page.evaluate(()=>fixture.set(120,120));
   await page.waitForFunction(()=>document.querySelector('#skin').shadowRoot.querySelector('#chats-unread')?.textContent==='99+');
   const box=await page.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return{l:b.left,t:b.top,r:b.right,b:b.bottom};},c=document.querySelector('#skin').shadowRoot.querySelector('#nav-chats');return{item:r(c),badge:r(c.querySelector('#chats-unread')),icon:r(c.querySelector('svg')),rail:r(c.closest('nav')),vw:innerWidth,vh:innerHeight};});
   const inside=(a,o)=>a.l>=o.l-1&&a.t>=o.t-1&&a.r<=o.r+1&&a.b<=o.b+1,apart=(a,o)=>a.r<=o.l+1||a.l>=o.r-1||a.b<=o.t+1||a.t>=o.b-1;
   assert.ok(inside(box.badge,box.item),tag+': 99+ inside the Chats item '+JSON.stringify(box));
   assert.ok(inside(box.item,box.rail),tag+': the Chats item inside the rail '+JSON.stringify(box));
   // A 45px badge (99+ in a wide font) still keeps the Chats item inside the rail.
   const wide=await page.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return{l:b.left,t:b.top,r:b.right,b:b.bottom};},c=document.querySelector('#skin').shadowRoot.querySelector('#nav-chats'),b=c.querySelector('#chats-unread');b.style.minWidth='45px';b.style.boxSizing='border-box';const out={item:r(c),badge:r(b),rail:r(c.closest('nav'))};b.style.minWidth='';b.style.boxSizing='';return out;});
   assert.ok(inside(wide.item,wide.rail),tag+': with a 45px badge the Chats item inside the rail '+JSON.stringify(wide));
   assert.ok(inside(box.badge,{l:0,t:0,r:box.vw,b:box.vh}),tag+': 99+ inside the viewport '+JSON.stringify(box));
   assert.ok(apart(box.badge,box.icon),tag+': 99+ clear of the icon '+JSON.stringify(box));
   if(shots)await page.screenshot({path:path.join(shots,'chats-badge-'+skin+'-'+vw+'-99.png')});
   await page.evaluate(()=>fixture.set(2,0));
   await page.waitForFunction(()=>document.querySelector('#skin').shadowRoot.querySelector('#chats-unread.an-chats-dot:not([hidden])'));
   assert.equal((await badge.innerText()).trim(),'',tag+': muted-only unread is a dot');
   assert.ok((await badge.boundingBox())?.width>0,tag+': dot visible');
   assert.equal(await chats.getAttribute('aria-description'),'Unread in muted chats',tag+': spoken dot');
   if(shots)await page.screenshot({path:path.join(shots,'chats-badge-'+skin+'-'+vw+'-dot.png')});
   await page.evaluate(()=>fixture.set(0,0));
   await badge.waitFor({state:'hidden'});
   assert.equal(await chats.getAttribute('aria-description'),null,tag+': no description when nothing is unread');
   assert.deepEqual(errors,[],tag+': page errors');
   await context.close();
  }
 }finally{await browser.close();server.close();}
});
