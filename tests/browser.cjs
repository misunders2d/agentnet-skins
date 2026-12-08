// Production AgentNet loader + native provider. Disposable seeded company only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.AGENTNET_PLAYWRIGHT||'playwright');
const pkg=process.env.AGENTNET_SKIN_PACKAGE,m=JSON.parse(fs.readFileSync(path.join(pkg,'skin.json'))),world=process.env.AGENTNET_SKIN_WORLD,evidence=process.env.AGENTNET_SKINS_EVIDENCE;
// The skin's interaction family: its root class and controls (a renamed test copy keeps its family's).
const family=process.env.AGENTNET_SKIN_FAMILY||m.id,rootClass='.'+family+'-root';
const urls=JSON.parse(fs.readFileSync(path.join(world,'urls.json'))),seed=JSON.parse(fs.readFileSync(path.join(world,'seed.json'))),origin=new URL(urls.sergey.page).origin;
const runID=Date.now().toString(36);
const result={skin:m.id,family,pass:false,checks:[],failures:[],screenshots:[],pushedGetMs:[],limitations:['Viewport emulation, not physical phones or OS keyboard','No live Google account, real model or remote deployment','Classic-family and Zoom interaction adapters, not arbitrary skin certification']};
let browser,page,ownAgent;const errors=[],fixtureAgentNames=new Map();
// The verified catalog names the concrete program; the invitation PID is the
// exact route. Never select an assistant by its generic owner subtitle/order.
async function mentionAgent(box,agent){
 const title=agent.agent_id+' · '+agent.host.address+' · participation '+agent.pid;
 const exact=page.locator(box).locator('button.mention-row').and(page.getByTitle(title,{exact:true}));
 await exact.filter({hasText:'@'+fixtureAgentNames.get(agent.pid)}).waitFor();
 assert.equal(await exact.evaluate(n=>n.firstChild.textContent),'@'+fixtureAgentNames.get(agent.pid));
 await exact.click();
}
// Measurements that leave the journey usable are collected, so one run names
// every failing check; any collected failure still fails the run.
const check=(ok,message)=>{if(!ok)result.failures.push(message);};
const delayedFileGate=()=>{let release,started;const gate=new Promise(r=>release=r),start=new Promise(r=>started=r);return {release,start,route:async route=>{started();await gate;await route.continue();}};};
const settledFileCopies=message=>message
 .filter({has:page.locator('.copy-list').getByText('your phone: delivered',{exact:true})})
 .filter({has:page.locator('.copy-list').getByText('Vitalii’s desk: delivered',{exact:true})})
 .filter({hasNotText:'Sending…'});
const pushFileView=async tag=>{
 const body='Arrived while a file opened '+tag+' '+runID;
 await page.evaluate(([conv,body])=>window.agentnet.api('/api/dm/send',{conv,body}),[seed.dm_vitalii,body]);
 return body;
};
// Classic family (Holonet, Classic and their scaffolds): conversation list, timeline and composer.
const classic={
 async list(){if(await page.locator('#back').isVisible())await page.locator('#back').click();await page.locator('#nav-chats').click();if(await page.locator('.side[data-hidden]').count())await page.locator('#nav-chats').click();await page.locator('#conv-list').getByText('Vitalii',{exact:true}).first().waitFor();},
 async thread(){await this.list();await page.locator('#conv-list').getByText('Vitalii',{exact:true}).first().click();await page.locator('#conv-name').filter({hasText:'Vitalii'}).waitFor();await page.locator('#composer').waitFor();},
 name:n=>page.locator('#conv-list').getByText(n,{exact:true}).first(),
 search:()=>page.locator('#search'),
 searchHit:()=>page.locator('#conv-list').getByText(/Vitalii/).first(),
 async send(text,file){if(file)await page.locator('#file-input').setInputFiles(file);await page.locator('#body').fill(text);await page.locator('#composer').evaluate(f=>f.requestSubmit());},
 sent:text=>page.locator('#timeline').getByText(text,{exact:true}),
 // Wait for the fixture's two online devices to acknowledge before testing
 // a push that should leave the file row unchanged. Earlier test browsers are
 // offline and can settle at relay custody.
 async fileView(filename){const row=page.locator('#timeline .msg').filter({hasText:filename});await settledFileCopies(row).waitFor().catch(async e=>{throw new Error(e.message.split('\n')[0]+' row text: '+await row.first().textContent({timeout:2000}).catch(()=>'(none)'));});return row;},
 // Each round sends in the main flow; reselecting the pressed Main rerenders that same view.
 main:async()=>{const main=page.locator('.topics-bar').getByRole('button',{name:/^Main(?: flow)?$/});await main.click();await page.locator('.topics-bar').getByRole('button',{name:/^Main(?: flow)?$/,pressed:true}).waitFor();},
 rerender:async tag=>classic.sent(await pushFileView(tag)).waitFor({state:'attached'}),
 async keyboard(shot){await page.locator('#body').fill('Keyboard draft');await page.locator('#body').focus();await page.setViewportSize({width:390,height:480});const send=await page.locator('#send').evaluate(n=>{const b=n.getBoundingClientRect();return {height:b.height,bottom:b.bottom,viewport:innerHeight};});check(send.height>=44&&send.bottom<=send.viewport+1,'390 keyboard: composer/tap target below keyboard viewport or under 44px '+JSON.stringify(send));check(await page.locator('#timeline').evaluate(n=>n.clientHeight>=50),'390 keyboard: decorative frame must leave visible messages at keyboard height');check(await page.locator('#body').evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=14),'390 keyboard: composer remains readable');await shot();await page.setViewportSize({width:390,height:844});await page.locator('#body').fill('');},
 async topic(text){await page.getByRole('button',{name:'New topic',exact:true}).click();await this.send(text);await this.sent(text).waitFor();},
 notified:target=>page.locator('#m-'+target.id),
 async askOwn(text){const b=page.locator('#body');await b.fill('');await b.pressSequentially('@');await mentionAgent('#mentions',ownAgent);await b.pressSequentially(' '+text);await page.locator('#send').click();},
 asking:async()=>(await page.locator('#send').textContent()).trim()==='Ask '+fixtureAgentNames.get(ownAgent.pid).replace(/^Your/,'your'),
 async clear(){await page.locator('#body').fill('');if(await page.locator('#replying-cancel').isVisible())await page.locator('#replying-cancel').click();},
 async reopen(){await this.list();await page.locator('#conv-list button').filter({hasText:'Bohdan'}).first().click();await page.locator('#conv-name').filter({hasText:'Bohdan'}).waitFor();await page.locator('#composer').waitFor();await this.list();await this.thread();},
 draft:()=>page.locator('#body').inputValue(),
};
// Zoom: Everyone → person → conversation → message, with a write dialog.
const z=()=>page.locator('#zoom'),writeButton=()=>z().getByRole('button',{name:'Write in this DM…',exact:true});
// A zoom step animates between two layers; act once one layer remains.
const settled=()=>page.waitForFunction(()=>document.querySelector('#skin')?.shadowRoot?.querySelectorAll('#zoom .zoom-layer').length===1);
const zoom={
 async list(){await page.locator('#nav-chats').click();await settled();await z().locator('.ladder .rung').nth(0).click();await z().locator('.person-card').filter({hasText:'Vitalii'}).waitFor();await settled();},
 // A person card opens their latest DM message; one step out is that DM.
 async thread(){await this.list();await z().locator('.person-card').filter({hasText:'Vitalii'}).click();await z().locator('.mini-chat').waitFor();await settled();assert.equal(await z().locator('.zoom-message').count(),0,'A person card opens their DM as a chat, not its latest message');},
 name:n=>z().locator('.person-card .node-name').getByText(n,{exact:true}).first(),
 search:()=>z().locator('.zoom-search'),
 searchHit:()=>z().getByText(/Vitalii/).first(),
 async send(text,file){await writeButton().click();await page.locator('#write-body').fill(text);if(file)await page.locator('#write-files').setInputFiles(file);await page.locator('#dialog-ok').click();await page.locator('#dialog').waitFor({state:'hidden'});},
 sent:text=>z().locator('.mini-chat').getByText(text,{exact:true}),
 async fileView(filename){await settled();await z().locator('button.mc-bubble').filter({hasText:filename}).click(); // the stored message, not its pending preview
 const message=z().locator('.zoom-message');await settledFileCopies(message).waitFor();await settled();return message;},
 // A pushed change (a message arriving in this DM) redraws the open message.
 async rerender(tag){
  const navigation=await z().locator('.zoom-content').evaluateHandle(node=>node.previousElementSibling);
  try{await pushFileView(tag);await page.waitForFunction(node=>!node.isConnected,navigation);}
  finally{await navigation.dispose();}
 },
 async keyboard(shot){await this.thread();await writeButton().click();await page.locator('#write-body').fill('Keyboard draft');await page.locator('#write-body').focus();await page.setViewportSize({width:390,height:480});const send=await page.locator('#dialog-ok').evaluate(n=>{const b=n.getBoundingClientRect();return {height:b.height,bottom:b.bottom,viewport:innerHeight};});check(send.height>=44&&send.bottom<=send.viewport+1,'390 keyboard: write dialog Send below keyboard viewport or under 44px '+JSON.stringify(send));check(await page.locator('#write-body').evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=14),'390 keyboard: composer remains readable');await shot();await page.locator('#write-body').fill('');await page.locator('#dialog-cancel').click();/* the closing dialog settles the layout first */let layer=0;for(let i=0;i<20&&(layer=await z().locator('.zoom-layer').evaluate(n=>n.clientHeight))<50;i++)await page.waitForTimeout(50);check(layer>=50,'390 keyboard: frame must leave visible messages at keyboard height ('+layer+'px)');await page.setViewportSize({width:390,height:844});},
 // Zoom's New topic opens the write dialog for the new flow.
 async topic(text){await this.thread();await page.getByRole('button',{name:'New topic',exact:true}).click();await page.locator('#write-body').fill(text);await page.locator('#dialog-ok').click();await page.locator('#dialog').waitFor({state:'hidden'});await this.sent(text).waitFor();},
 notified:target=>z().locator('.zoom-message').filter({hasText:target.body.split('\n')[0]}),
 async askOwn(text){await writeButton().click();const b=page.locator('#write-body');await b.fill('');await b.pressSequentially('@');await mentionAgent('#write-mentions',ownAgent);await b.pressSequentially(' '+text);await page.locator('#dialog-ok').click();await page.locator('#dialog').waitFor({state:'hidden'});},
 asking:async()=>{await writeButton().click();const on=await page.locator('#write-agent-target .addressed-assistant').and(page.getByTitle('@'+fixtureAgentNames.get(ownAgent.pid),{exact:true})).count()===1;await page.locator('#dialog-cancel').click();return on;},
 async clear(){await writeButton().click();await page.locator('#write-body').fill('');const x=page.locator('#write-agent-target').getByRole('button',{name:'×',exact:true});if(await x.count())await x.first().click();await page.locator('#dialog-cancel').click();},
 async reopen(){await this.list();await z().locator('.person-card').filter({hasText:'Bohdan'}).click();await z().locator('.mini-chat').waitFor();await settled();await this.thread();},
 async draft(){await writeButton().click();const v=await page.locator('#write-body').inputValue();await page.locator('#dialog-cancel').click();return v;},
};
const ui=family==='zoom'?zoom:classic;
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:process.env.AGENTNET_CHROMIUM||undefined});
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.stack||e.message));
 await page.addInitScript(()=>{
  const NativeEventSource = window.EventSource;
  let changeStream;
  window.fixtureChangeStreamOpen = () => changeStream?.readyState===NativeEventSource.OPEN;
  window.EventSource = class extends NativeEventSource {
   constructor(url,options){
    super(url,options);
    if(new URL(url,location.href).pathname.endsWith('/events'))changeStream=this;
   }
  };
  // The explicit opening is the /api/dm GET a click starts. Tag it, so a
  // background read of the same DM (the reload restores the last open DM, and
  // every change, typing or presence event re-reads it) is never taken for it.
  let clicked = false;
  addEventListener('click', () => { clicked = true; setTimeout(() => { clicked = false; }, 0); }, true);
  const nativeFetch = window.fetch;
  window.fetch = function(input, init) {
   if (clicked && new URL(input instanceof Request ? input.url : String(input), location.href).pathname.endsWith('/api/dm')) {
    clicked = false;
    const headers = new Headers(init?.headers);
    headers.set('x-fixture-opening', '1');
    init = {...init, headers};
   }
   return nativeFetch.call(this, input, init);
  };
 });
 const shot=async(name)=>{const f=path.join(evidence,'screenshots',m.id+'-'+name+'.png');await page.screenshot({path:f});result.screenshots.push(f);};
 const mounted=()=>page.locator(rootClass).waitFor();
 // The ordinary-opening control has no push; later cases restore the real stream.
 let releaseEntryEvents;const entryEvents=new Promise(r=>releaseEntryEvents=r);
 const holdEntryEvents=async route=>{await entryEvents;await route.continue().catch(()=>{});};
 if(family!=='zoom')await page.route('**/events',holdEntryEvents);
 await page.goto(urls.sergey.page);await page.goto(origin+'/?skin='+m.id);
 await page.getByRole('button',{name:'Use this skin',exact:true}).waitFor();assert.equal(await page.locator(rootClass).count(),0,'Untrusted code must not mount');await shot('trust');await page.getByRole('button',{name:'Use this skin',exact:true}).click();await mounted();
 result.checks.push('Installed package is listed by production catalog; exact-digest trust required before mount');
 // A real push may return a newer DM view before the row-opening GET.
 // Its winning view must finish only the current visit's explicit opening.
 if(family!=='zoom'){
  const bounded=(promise,label)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(label+' exceeded the existing 15s bound')),15000);promise.then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});});
  await page.setViewportSize({width:390,height:844});
  // Activity must also cancel the opening GET when that GET itself wins.
  await ui.list();let entryStart,entryDone,releaseEntry,entryLoads=0;
  const entry=new Promise(r=>entryStart=r),entryFinished=new Promise(r=>entryDone=r),entryHold=new Promise(r=>releaseEntry=r);
  const holdEntry=async route=>{if(new URL(route.request().url()).searchParams.get('id')!==seed.dm_bohdan)return route.continue();const n=++entryLoads,response=await route.fetch();if(n===1){entryStart();await entryHold;}await route.fulfill({response});if(n===1)entryDone();};
  await page.route('**/api/dm?*',holdEntry);
  try{
   await page.locator('#conv-list').getByText('Bohdan',{exact:true}).first().click();await bounded(entry,'ordinary opening GET');assert.equal(await page.locator('#composer').isVisible(),false,'Uncached ordinary opening has not committed a conversation');assert.equal(await page.locator('#review-btn').isVisible(),true,'Activity is visibly available while the uncached opening waits');
   await page.locator('#review-btn').click();assert.equal(entryLoads,1,'No newer pushed load supersedes the held ordinary opening');
   releaseEntry();await bounded(entryFinished,'ordinary opening response');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await page.locator(rootClass).evaluate(root=>root.classList.contains('show-conv')),false,'Winning ordinary opening cannot replace chosen Activity');assert.equal(await page.locator('#review').isVisible(),true,'Activity survives the ordinary opening response');
  }finally{releaseEntry();releaseEntryEvents();await page.unrouteAll({behavior:'wait'});}
  for(const destination of ['conversation','chats','activity']){
   // Each case starts a cold visit with a connected push stream.
   await page.reload();await mounted();await ui.list();
   await page.waitForFunction(()=>window.fixtureChangeStreamOpen());
   const sentBody = 'Current visit push '+destination+' '+runID;
   let firstStart,secondStart,firstDone,secondDone,releaseFirst,releaseSecond,opening=false,winning=false;
   const first=new Promise(r=>firstStart=r),second=new Promise(r=>secondStart=r),done1=new Promise(r=>firstDone=r),done2=new Promise(r=>secondDone=r),hold1=new Promise(r=>releaseFirst=r),hold2=new Promise(r=>releaseSecond=r);
   const hold=async route=>{
    if(new URL(route.request().url()).searchParams.get('id')!==seed.dm_vitalii)return route.continue();
    // Only the click's own GET is the opening; earlier background reads pass.
    const opens = !opening && route.request().headers()['x-fixture-opening']==='1';
    if (opens) opening = true;
    const response = await route.fetch();
    // Once opening starts, incidental refreshes must not commit the same
    // chat before the navigation action. Identify the response with the push.
    const hasPush = !opens && !winning && response.ok() && (await response.json()).messages?.some(message=>message.body===sentBody);
    const wins = hasPush && !winning;
    if(opens){firstStart();await hold1;}
    else if(opening){if(wins){winning=true;secondStart();}await hold2;}
    await route.fulfill({response});
    if(opens)firstDone();
    if(wins)secondDone();
   };
   await page.route('**/api/dm?*',hold);
   try{
    await page.locator('#conv-list').getByText('Vitalii',{exact:true}).first().click();await bounded(first,'opening GET ('+destination+')');
    const pushAt = performance.now();
    await page.evaluate(([conv,body])=>window.agentnet.api('/api/dm/send',{conv,body}),[seed.dm_vitalii,sentBody]);
    await bounded(second,'pushed winning GET ('+destination+')');
    result.pushedGetMs.push(Math.round(performance.now() - pushAt));
    if(destination==='chats')await ui.list();
    else if(destination==='activity')await page.locator('#review-btn').click();
    releaseSecond();await bounded(done2,'winning response');releaseFirst();await bounded(done1,'older response');
    if(destination==='conversation'){
     await page.locator('#conv-name').filter({hasText:'Vitalii'}).waitFor();await page.locator('#composer').waitFor();
     await page.locator('#timeline').getByText(sentBody,{exact:true}).waitFor();
    }else{
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     assert.equal(await page.locator(rootClass).evaluate(root=>root.classList.contains('show-conv')),false,'late DM response cannot replace chosen '+destination);
     assert.equal(await page.locator('#review').isVisible(),destination==='activity','Activity choice is preserved');
    }
   }finally{releaseFirst();releaseSecond();await page.unrouteAll({behavior:'wait'});}
  }
  result.checks.push('Native push before opening response commits the current visit; Chats/Activity invalidate entry intent even when the opening GET wins');
  await page.setViewportSize({width:1440,height:1000});
  // A winning DM load can paint after beforeunload; its follow-up overview
  // request is then refused by the host while it waits to see whether we leave.
  await ui.list();
  let openStarted, releaseOpen;
  const opening = new Promise(resolve => { openStarted = resolve; });
  const held = new Promise(resolve => { releaseOpen = resolve; });
  const holdOpening = async route => {
   if (new URL(route.request().url()).searchParams.get('id') !== seed.dm_bohdan) return route.continue();
   const response = await route.fetch();
   openStarted();
   await held;
   await route.fulfill({response});
  };
  await page.route('**/api/dm?*', holdOpening);
  try {
   await page.locator('#conv-list').getByText('Bohdan',{exact:true}).first().click();
   await bounded(opening, 'DM opening before navigation');
   await page.evaluate(() => window.dispatchEvent(new Event('beforeunload')));
   releaseOpen();
   await page.locator('#composer').waitFor();
   await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
   assert.deepEqual(errors, [], 'Opening a DM during pending navigation leaves no rejected promise');
  } finally {
   releaseOpen();
   await page.unrouteAll({behavior:'wait'});
   await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  }
  result.checks.push('A DM opening survives a navigation that never commits without an unhandled request');
 }
 if(family==='zoom'){
  const bounded=(promise,label)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(label+' exceeded the existing 15s bound')),15000);promise.then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});});
  await page.setViewportSize({width:390,height:844});
  for(const newer of [false,true]){
   const body='Current Zoom visit push '+newer+' '+runID;
   let firstStart,secondStart,firstDone,secondDone,releaseFirst,releaseSecond,opening=false,winning=false;
   const first=new Promise(r=>firstStart=r),second=new Promise(r=>secondStart=r),done1=new Promise(r=>firstDone=r),done2=new Promise(r=>secondDone=r),hold1=new Promise(r=>releaseFirst=r),hold2=new Promise(r=>releaseSecond=r);
   const hold=async route=>{
    if(new URL(route.request().url()).searchParams.get('id')!==seed.dm_vitalii)return route.continue();
    const opens=!opening;
    opening=true;
    const response=await route.fetch();
    // A startup refresh can run before the push. Only hold a DTO with the new message.
    const hasPush=!opens&&!winning&&response.ok()&&(await response.json()).messages?.some(message=>message.body===body);
    const wins=hasPush&&!winning;
    if(opens){firstStart();await hold1;}
    else if(wins){winning=true;secondStart();await hold2;}
    await route.fulfill({response});
    if(opens)firstDone();
    if(wins)secondDone();
   };
   await page.route('**/api/dm?*',hold);
   try{
    // This probes startup at an exact destination, including its cold DTO load.
    await page.goto('about:blank');const documentReady=page.waitForEvent('domcontentloaded');
    await page.goto(origin+'/?skin='+m.id+'#conv='+seed.dm_vitalii);await documentReady;await bounded(first,'exact destination opening');
    await page.waitForFunction(()=>window.fixtureChangeStreamOpen());
    const pushAt=performance.now();
    await page.evaluate(([conv,body])=>window.agentnet.api('/api/dm/send',{conv,body}),[seed.dm_vitalii,body]);
    await bounded(second,'pushed winning DTO');
    result.pushedGetMs.push(Math.round(performance.now() - pushAt));
    if(newer)await page.evaluate(conv=>{location.hash='conv='+conv;},seed.dm_bohdan);
    releaseFirst();await bounded(done1,'discarded older response');
    if(newer){await z().locator('.zoom-chat-head').filter({hasText:'Bohdan'}).waitFor();await settled();assert.match(await z().locator('.zoom-chat-head').textContent(),/Bohdan/);}
    releaseSecond();await bounded(done2,'winning response');await z().locator('.mini-chat').waitFor();await settled();
    if(newer){await z().locator('.zoom-chat-head').filter({hasText:'Bohdan'}).waitFor();await settled();assert.match(await z().locator('.zoom-chat-head').textContent(),/Bohdan/,'older pending DTO cannot replace the newer destination');}
    else await z().locator('.mini-chat').getByText(body,{exact:true}).waitFor();
   }finally{releaseFirst();releaseSecond();await page.unrouteAll({behavior:'wait'});}
  }
  result.checks.push('Zoom exact destination waits for winning DTO; newer destination survives older late response');
  await page.setViewportSize({width:1440,height:1000});
 }
 for(const width of [1440,390])for(const theme of ['dark','light']){
  const tag=width+'-'+theme;await page.setViewportSize({width,height:width===390?844:1000});await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
  await ui.list();const gear=page.getByRole('button',{name:'Settings',exact:true});check(await gear.isVisible(),tag+' a visible Settings item');await gear.click();await page.locator('#settings-appearance').waitFor();check(await page.locator('#settings-tab-appearance').getAttribute('aria-selected')==='true',tag+' Settings opens Appearance');
  check(await page.locator('#settings-appearance [data-skin]').count()>=2,tag+' Appearance lists the skins to switch to');await page.locator('#theme-choice [data-theme="'+theme+'"]').click();await shot(tag+'-appearance');
  const contrast=await page.locator(rootClass).evaluate(root=>{
   const c=getComputedStyle(root),rgb=v=>{const x=document.createElement('span');x.style.color=v;root.append(x);const s=getComputedStyle(x).color;x.remove();return s.match(/[\d.]+/g).slice(0,3).map(Number);};
   const lum=a=>a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
   const ratio=(a,b)=>{const x=lum(rgb(c.getPropertyValue(a))),y=lum(rgb(c.getPropertyValue(b)));return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
   return {text:ratio('--text','--surface'),muted:ratio('--muted','--surface'),signal:ratio('--signal','--surface'),action:ratio('--accent-ink','--accent'),focus:ratio('--focus','--surface')};
  });for(const[k,v]of Object.entries(contrast))check(v>=(k==='focus'?3:4.5),tag+' '+k+' contrast '+v.toFixed(2));
  for(const section of ['profile','notifications','device','storage']){await page.locator('#settings-tab-'+section).click();await page.locator('#settings-'+section).waitFor();await shot(tag+'-settings-'+section);}
  // Browser-native dialog stays within the owned shadow root and keeps focus.
  /* Storage fills in after it opens: Tab before that runs past the dialog's end.
     Both boxes first show a "Reading…" placeholder, so wait for their loaded
     content: Read again (read or failed) and the file storage status. */
  if(await page.locator('#settings-storage #storage').count()){const fileStorage=page.locator('#settings-storage #file-storage');await page.locator('#settings-storage #storage').getByRole('button',{name:'Read again',exact:true}).waitFor();await fileStorage.getByText(/^Google Drive (?:enabled|off) for workspace$|^File storage options are not available/).or(fileStorage.getByRole('alert')).first().waitFor();}
  for(const key of ['Tab','Tab','Shift+Tab','Shift+Tab']){await page.keyboard.press(key);assert(await page.locator('#settings').evaluate(d=>d.contains(d.getRootNode().activeElement)),'Settings focus escaped');}
  await page.locator('#settings-close').click();await ui.list();await shot(tag+'-chats');
  for(const name of ['Vitalii','Anna','Bohdan'])assert(await ui.name(name).evaluate(n=>n.scrollWidth<=n.clientWidth+1),name+' truncated');
  await ui.search().fill('Vitalii');await ui.searchHit().waitFor();await ui.search().fill('');
  await page.locator('#nav-people').click();await page.getByText('Reading teams…',{exact:true}).waitFor({state:'hidden'});await shot(tag+'-people');await page.locator('#review-btn').click();await shot(tag+'-activity');await ui.thread();await ui.main?.();await shot(tag+'-thread');
  check(await gear.isVisible()||await page.locator('#back').isVisible(),tag+' Settings or Back stays visible in a conversation');
  const text=m.name+' synthetic '+tag+' '+runID;await ui.send(text);await ui.sent(text).waitFor();
  const filename=m.id+'-'+tag+'-'+runID+'.txt',bytes='Synthetic attachment '+tag;await ui.send('File '+tag+' '+runID,{name:filename,mimeType:'text/plain',buffer:Buffer.from(bytes)});
  // Open's result must survive a view rerender while host.file is still delayed.
  const message=await ui.fileView(filename),delay=delayedFileGate();await page.route('**/api/files/**',delay.route);await message.getByRole('button',{name:'Open',exact:true}).click();await delay.start;
  const fileView=await message.elementHandle();
  try{await ui.rerender(tag);check(await fileView.evaluate(node=>node.isConnected),tag+' the pushed refresh replaced the file view');}
  finally{await fileView.dispose();delay.release();}
  const link=message.getByRole('link',{name:'Download '+filename,exact:true});
  try{await link.waitFor();const [file]=await Promise.all([page.waitForEvent('download'),link.click()]),save=path.join(evidence,filename);await file.saveAs(save);assert.equal(fs.readFileSync(save,'utf8'),bytes);fs.unlinkSync(save);}
  catch(e){check(false,tag+' Open result did not survive a view rerender during a delayed file: '+e.message.split('\n')[0]);}
  finally{await page.unroute('**/api/files/**',delay.route);}
  await shot(tag+'-files');
  const sizes=await page.locator(rootClass).evaluate(root=>({width:root.clientWidth,scroll:root.scrollWidth,height:root.clientHeight,overflow:document.documentElement.scrollWidth>innerWidth}));assert(!sizes.overflow&&sizes.scroll<=sizes.width+1,tag+' horizontal overflow');assert(sizes.height>300,'Root collapsed');
  if(width===390)await ui.keyboard(()=>shot(tag+'-keyboard'));
  const topic='Operations topic '+tag+' '+runID;await ui.topic(topic);await page.getByRole('button',{name:/^(Mark done|Done)$/,exact:true}).click();await page.getByRole('button',{name:'Reopen',exact:true}).waitFor();await page.getByRole('button',{name:'Reopen',exact:true}).click();await shot(tag+'-topic');
  result.checks.push(tag+': all major navigation/settings, measured contrast, modal keyboard focus, search, send, exact downloaded bytes despite delayed-file/view rerender, topic Done/Reopen, root fit and reduced motion');
 }
 // v0.8.26: an agent this device runs is asked without a default reply
 // receiver (the program refuses one for a local job); choosing it from the
 // @ list keeps the typed text bound to it, so one Send reaches the host; a
 // failed ask keeps its assistant with the restored text. The request is
 // stopped at the network, so no job runs in the shared fixture.
 {await page.setViewportSize({width:1440,height:1000});await ui.thread();
  const me=await page.evaluate(()=>window.agentnet.api('/api/overview').then(o=>o.me));
  const catalog=await page.evaluate(()=>window.agentnet.api('/api/agents'));
  const defaults=catalog.agents.filter(a=>a.enabled&&a.default);assert.equal(defaults.length,1,'The disposable responder has one concrete configured default');
  const record=defaults[0].record;assert.match(record.id,/^[0-9a-f]{32}$/);assert.equal(record.host,me.address);assert.equal(record.host_key,me.fingerprint);
  const {concreteAgentLabel}=await import(path.join(pkg,'composer-followup.mjs'));
  const records=catalog.agents.filter(a=>a.enabled).map(a=>a.record);
  const actives=async()=>(await page.evaluate(conv=>window.agentnet.api('/api/dm?id='+conv),seed.dm_vitalii)).agents.filter(a=>a.host_here&&a.state==='active');
  const dismiss=pid=>page.evaluate(pid=>window.agentnet.api('/api/dm/agent/dismiss',{pid}),pid);
  for(const a of await actives())await dismiss(a.pid); /* a clean fixture: an aborted earlier run may have left one */
  await page.evaluate(([conv,host,agent])=>window.agentnet.api('/api/dm/agent/invite',{conv,host,agent_id:agent,share:[],tasks_from:[],note:''}),[seed.dm_vitalii,record.host,record.id]);
  const own=async()=>(await actives())[0];
  for(let i=0;i<60&&!await own();i++)await page.waitForTimeout(250);const agent=await own();assert(agent,'Own agent did not join the DM');assert.equal(agent.agent_id,record.id);assert.equal(agent.host.address,record.host);assert.equal(agent.host.fingerprint,record.host_key);ownAgent=agent;fixtureAgentNames.set(agent.pid,(family==='holonet'?'':'Your ')+concreteAgentLabel(record,records));
  try{
  // An active assistant is an ordinary state: at keyboard height (390x480) Send stays in view and messages stay visible.
  await page.setViewportSize({width:390,height:844});await ui.list();await ui.thread();await ui.keyboard(()=>shot('keyboard-active-agent'));await page.setViewportSize({width:1440,height:1000});
  await ui.list();await ui.thread();let asked=null;const stop=r=>{asked=r.request().postDataJSON();return r.abort().catch(()=>{}); /* a cancelled request is already handled */};await page.route('**/api/dm/agent/ask',stop);
  try{await ui.askOwn('Own agent '+runID);await page.waitForFunction(()=>/^Not sent/.test(document.querySelector('#skin').shadowRoot.querySelector('#compose-error')?.textContent||''));}
  finally{await page.unroute('**/api/dm/agent/ask',stop);}
  check(asked?.pid===agent.pid&&asked?.kind==='question','One Send from the exact concrete own-agent @ entry reaches that participation');check(asked&&!('reply_receiver' in asked),'An own-device agent is asked without a default reply receiver');
  check(await ui.asking(),'A failed ask keeps its assistant with the restored text');await shot('own-agent-ask');
  await ui.reopen();
  const restoredText=(await ui.draft()).includes('Own agent '+runID);
  // Reopening restores the target ID with the draft. Its verified display
  // name can arrive separately, after the composer is already visible.
  const restoredAssistant=family==='zoom'?await ui.asking():await page.locator('#send').and(page.getByRole('button',{
   name:'Ask '+fixtureAgentNames.get(agent.pid).replace(/^Your/,'your'),exact:true,
  })).waitFor().then(()=>true,()=>false);
  check(restoredText&&restoredAssistant,'The restored ask (text and assistant) is kept as the draft across leaving and reopening the chat');
  await ui.clear();
  // Retrying a failed ask to A while drafting for B: the retry goes to A and
  // shows A, and B's draft and target stay. B is a synthetic second assistant
  // added to this DM's view; every ask is stopped at the network.
  if(family!=='zoom'){
   const B={...agent,pid:'b'.repeat(32),agent_id:'c'.repeat(32),pids:[]},recordB={...record,id:B.agent_id,label:'Fixture B'};assert.notEqual(B.agent_id,agent.agent_id);fixtureAgentNames.set(B.pid,(family==='holonet'?'':'Your ')+concreteAgentLabel(recordB,[...records,recordB]));const addB=async r=>{const res=await r.fetch(),j=await res.json();if(j.id===seed.dm_vitalii&&!j.agents.some(a=>a.pid===B.pid))j.agents.push(B);return r.fulfill({response:res,json:j}).catch(e=>{if(!/(^|: )Route is already handled!$/.test(e.message))throw e;});};
   const addCatalogB=async r=>{const res=await r.fetch(),j=await res.json();if(j.host===record.host&&!j.agents.some(a=>a.record.id===recordB.id))j.agents.push({record:recordB,enabled:true});return r.fulfill({response:res,json:j});};
   await page.route(/\/api\/agents(?:\?|$)/,addCatalogB);await page.route(/\/api\/dm\?id=/,addB);let release,held=new Promise(r=>release=r),posted=[];
   const hold=async r=>{posted.push(r.request().postDataJSON());if(posted.length===1)await held;return r.abort().catch(()=>{}); /* a cancelled request is already handled */};await page.route('**/api/dm/agent/ask',hold);
   try{await page.reload();await page.locator(rootClass).waitFor();await ui.list();await ui.thread();const b=page.locator('#body'); /* reloaded: the DM view now includes B */
    await b.pressSequentially('@');await mentionAgent('#mentions',ownAgent);await b.pressSequentially(' Ask A '+runID);await page.locator('#send').click();
    await page.waitForFunction(()=>!document.querySelector('#skin').shadowRoot.querySelector('#body').value);
    await b.pressSequentially('@');await mentionAgent('#mentions',B);await b.pressSequentially(' Draft B '+runID);
    release();const failed=page.locator('#timeline li.msg.out').filter({hasText:'Ask A '+runID});await failed.getByRole('button',{name:'Retry',exact:true}).waitFor();
    check((await b.inputValue()).includes('Draft B '+runID),'A failed ask leaves the newer B draft');
    await failed.getByRole('button',{name:'Retry',exact:true}).click();for(let i=0;i<40&&posted.length<2;i++)await page.waitForTimeout(100);
    check(posted[0]?.pid===agent.pid&&posted[1]?.pid===agent.pid,'The retry asks A, the assistant it was written for');
    check(await page.locator('#timeline li.msg.out').filter({hasText:'Ask A '+runID}).locator('[data-agent-recipient]').first().getAttribute('title')===agent.pid,'The retried bubble still shows A');
    check((await b.inputValue()).includes('Draft B '+runID),'Retrying A keeps the B draft');await shot('retry-a-draft-b');
    await ui.reopen();check((await ui.draft()).includes('Draft B '+runID),'The B draft is kept across leaving and reopening the chat');
    await page.locator('#send').click();for(let i=0;i<40&&posted.length<3;i++)await page.waitForTimeout(100);check(posted[2]?.pid===B.pid,'The B draft still asks B');
    await page.waitForFunction(()=>{const r=document.querySelector('#skin')?.shadowRoot;return /^Not sent/.test(r?.querySelector('#compose-error')?.textContent||'')&&r?.querySelector('#send')?.disabled===false;});
    // A fails after B is chosen with nothing typed: B's empty draft keeps B and no A text, and A keeps its Retry.
    await page.unroute('**/api/dm/agent/ask',hold);let rel2,once=false;const held2=new Promise(r=>rel2=r),hold2=async r=>{posted.push(r.request().postDataJSON());if(!once){once=true;await held2;}return r.abort().catch(()=>{});};await page.route('**/api/dm/agent/ask',hold2);
    try{await ui.clear();const n0=posted.length;
     await b.pressSequentially('@');await mentionAgent('#mentions',ownAgent);await b.pressSequentially(' Ask A2 '+runID);await page.locator('#send').click();
     await page.waitForFunction(()=>!document.querySelector('#skin').shadowRoot.querySelector('#body').value);
     if(family==='holonet'){await page.locator('#crew-toggle').click();await page.locator('#crew-drawer').waitFor();}
     await page.locator('.assistant-participant[title*="'+B.pid+'"]').first().click();await page.locator('#dialog').getByRole('button',{name:'Ask',exact:true}).click();if(await page.locator('#dialog-ok').isVisible())await page.locator('#dialog-ok').click();
     if(family==='holonet')await page.locator('#crew-close').click();
     rel2();await page.locator('#timeline li.msg.out').filter({hasText:'Ask A2 '+runID}).getByRole('button',{name:'Retry',exact:true}).waitFor();
     check((await b.inputValue())==='','A failed ask leaves the empty B draft empty (no A text moved into it)');
     await b.fill('B only '+runID);await page.locator('#send').click();for(let i=0;i<40&&posted.length<n0+2;i++)await page.waitForTimeout(100);
     check(posted[n0]?.pid===agent.pid&&posted[n0+1]?.pid===B.pid,'With nothing typed, B stays the target after A fails');await shot('a-fails-b-empty');
    }finally{await page.unroute('**/api/dm/agent/ask',hold2);rel2();}
   }finally{await page.unroute('**/api/dm/agent/ask',hold);await page.unroute(/\/api\/dm\?id=/,addB);await page.unroute(/\/api\/agents(?:\?|$)/,addCatalogB);release();}
   await ui.clear();
   // A long link in a message is shortened and clickable (Holonet reuses Classic's link-text from v0.8.26).
   const url='https://example.com/agentnet-skins/a/rather/long/path/for/the/link/check/'+runID+'?view=full&from=skins';await ui.send('Link check '+url);
   check(await page.locator('#timeline a[href="'+url+'"]').first().waitFor().then(()=>true,()=>false),'A long link in a message is clickable');
  }
  }finally{await dismiss(agent.pid);}
  // The chat's newest item is now an event line (no bubble): opening it from the list raises nothing.
  await page.waitForTimeout(500);await ui.list();await ui.thread();
  result.checks.push('Own agent: one Send from the @ list, no default reply receiver, failed ask keeps its target; a chat ending in an event line opens');}
 // Message-notification destination through the production host, no action.
 const dm=await page.evaluate(async id=>await window.agentnet.api('/api/dm?id='+id),seed.dm_vitalii),target=dm.messages.find(x=>x.dir==='out'&&!x.deleted);
 await page.goto(origin+'/?skin='+m.id+'#msg='+target.id+'&conv='+seed.dm_vitalii+'&dir=out');await mounted();await ui.notified(target).waitFor();await shot('message-notification');result.checks.push('Production message notification opens exact message without granting or running work');
 await page.reload();await mounted();assert.equal(await page.getByRole('button',{name:'Use this skin',exact:true}).count(),0,'Same digest keeps trust');
 // Choosing a section while the first overview is still loading draws it once that overview arrives (Zoom threw before v0.8.26).
 {let release;const held=new Promise(r=>release=r),hold=async r=>{await held;await r.continue().catch(()=>{});}; /* a reload may cancel a held request */await page.route(/\/api\/overview(\?|$)/,hold);
  /* Classic and Holonet keep their root hidden until that overview: nothing can be chosen early there. */
  let early=false;try{await page.reload();await page.locator(rootClass).waitFor({state:'attached'});early=await page.locator('#nav-people').waitFor({timeout:3000}).then(()=>true,()=>false);if(early){await page.locator('#nav-people').click();await page.locator('#nav-chats').click();}}finally{release();await page.unroute(/\/api\/overview(\?|$)/,hold);}
  await mounted();await ui.list();result.checks.push(early?'Sections chosen before the first overview draw when it arrives, without errors':'Nothing is choosable before the first overview (root hidden until it arrives)');}
 // Host switcher remains outside skin stylesheet, imports exact same package.
 await ui.list();await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#settings-appearance').getByRole('button',{name:'AgentNet controls',exact:true}).click();await page.getByRole('button',{name:/^Skin: /}).click();await page.getByRole('menuitem',{name:/Import or remove skins/}).click();await page.getByRole('dialog',{name:'Import or remove skins',exact:true}).getByLabel('Import skin files',{exact:true}).filter({visible:true}).setInputFiles(['skin.json',...m.files].map(n=>path.join(pkg,n)));await page.getByText('Stored '+m.name,{exact:false}).waitFor();await shot('browser-import');await page.getByRole('button',{name:'Done',exact:true}).click();await page.locator('#settings-appearance').getByRole('button',{name:'AgentNet controls',exact:true}).click();await page.getByRole('button',{name:/^Skin: /}).click();await page.getByRole('menuitemradio',{name:new RegExp(m.name+'.*stored in this browser','i')}).click();await page.getByRole('button',{name:'Use this skin',exact:true}).click();await mounted();assert.equal(new URL(page.url()).searchParams.get('skin'),'local:'+m.id);await ui.thread();await shot('browser-local');
 await ui.list();await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#settings-appearance').getByRole('button',{name:'AgentNet controls',exact:true}).click();await page.getByRole('button',{name:'Switch to Comic',exact:true}).click();await page.waitForFunction(()=>!!document.querySelector('#skin')?.shadowRoot?.querySelector('.an-root'));result.checks.push('Browser-local exact package import/trust/mount and independent host escape to Comic');
 assert.deepEqual(errors,[]);assert.deepEqual(result.failures,[],m.id+': failed checks');result.pass=true;fs.writeFileSync(path.join(evidence,m.id+'-browser.json'),JSON.stringify(result,null,2),{mode:0o600});console.log('PASS '+m.id+' production browser: '+result.checks.length+' journeys, '+result.screenshots.length+' screenshots, winning GET maximum '+Math.max(...result.pushedGetMs)+' ms');
})().catch(async e=>{if(page)await page.screenshot({path:path.join(evidence,'screenshots',m.id+'-FAIL.png')}).catch(()=>{});fs.writeFileSync(path.join(evidence,m.id+'-browser.json'),JSON.stringify(result,null,2),{mode:0o600});console.error('FAIL production browser:',e.stack,'collected failures:',result.failures,'page errors:',errors);process.exitCode=1;}).finally(async()=>{await browser?.close();});
