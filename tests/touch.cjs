// Phone touch journey (v0.8.26 owner report): every action a person needs on
// a phone is reached by real touch taps (hasTouch, isMobile, 390x844), is at
// least 44px in both directions, is the top element where it is tapped, and
// does what it says. Production loader + disposable seeded company only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {trackPushes,hold:holdPress}=require('./touch-hold.cjs');
const {chromium}=require(process.env.AGENTNET_PLAYWRIGHT||'playwright');
const pkg=process.env.AGENTNET_SKIN_PACKAGE,m=JSON.parse(fs.readFileSync(path.join(pkg,'skin.json'))),world=process.env.AGENTNET_SKIN_WORLD,evidence=process.env.AGENTNET_SKINS_EVIDENCE;
const family=process.env.AGENTNET_SKIN_FAMILY||m.id,rootClass='.'+family+'-root';
const urls=JSON.parse(fs.readFileSync(path.join(world,'urls.json'))),origin=new URL(urls.sergey.page).origin;
const result={skin:m.id,checks:[],taps:[],failures:[]};let browser,page,reloadTracking=false;const errors=[],reloadRequests=[],pendingReload=new Map();
const check=(ok,msg)=>{if(!ok)result.failures.push(msg);};
// tap: the control is visible, 44px or more both ways, on top at its centre, then touched.
// A view may redraw under the finger (a pushed change); the same control is
// then found again, never a different one.
// hold: one real touch press on a quiet fixture, keyed by the stable message id (tests/touch-hold.cjs).
// A redraw that replaces the held message during the press is reported, not retried.
let pushes; // pushed changes (EventSource messages) the page received, with their arrival time
async function hold(loc,label,during){const replaced=await holdPress(page,pushes,loc,label,during);check(!replaced,replaced);result.taps.push(label+' (hold)');}
// holdTab: with the trigger of the held message focused and its actions shown under a finger still
// down, Tab moves to Copy text and the hold stays. One press: its actions must show on that press.
async function holdTab(target,menu,open,trigger,msg){let s;await trigger.focus();
 await hold(target,'Message actions, Tab inside',async()=>{const shown=await open.waitFor({timeout:3000}).then(()=>true,()=>false);if(shown){await trigger.focus();await page.keyboard.press('Tab');}
  s={shown,...await menu.evaluate(d=>{const a=d.getRootNode().activeElement,first=d.querySelector('.menu-items button');return {open:d.open,first:first?.textContent,onFirst:a===first,active:a?a.tagName+'.'+a.className+' '+(a.textContent||'').slice(0,24):null};})};});
 check(s.shown&&s.open&&s.first==='Copy text'&&s.onFirst,msg+': '+JSON.stringify(s));}
async function tap(loc,label){
 for(let attempt=1;;attempt++){
  try{
   // Let scrolling and layout settle before capturing an explicit center.
   // Otherwise a resized bubble leaves the old point in its surrounding stack.
   await loc.tap({trial:true});
   const position=await loc.evaluate(n=>({x:n.clientWidth/2,y:n.clientHeight/2}));
   await loc.tap({trial:true,position}); // Request the measured centre, including when the control is partly clipped.
   const box=await loc.evaluate(n=>{const root=n.getRootNode();if(!root.elementFromPoint)throw Error('detached by a redraw');const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=root.elementFromPoint(x,y);return {w:Math.round(r.width),h:Math.round(r.height),cw:n.clientWidth,ch:n.clientHeight,hit:!!top&&(top===n||n.contains(top)),rect:r.toJSON(),top:top?.outerHTML.slice(0,500)};});
   if(box.cw!==position.x*2||box.ch!==position.y*2)throw Error('detached by a redraw');
   result.taps.push(label+' '+box.w+'x'+box.h);
   check(box.w>=44&&box.h>=44,label+' is '+box.w+'x'+box.h+', under 44px');check(box.hit,label+' is covered where it is tapped');
   if(!box.hit){(result.hitFailures||=[]).push({label,box,position});await page.screenshot({path:path.join(evidence,'screenshots',m.id+'-touch-hit-'+result.hitFailures.length+'.png')});}
   await loc.tap({position});return;
  }catch(e){if(attempt<3&&/not attached|detached/i.test(e.message)){await page.waitForTimeout(300);continue;}
   const diagnostic=await loc.evaluate(n=>{
    const scope=n.getRootNode(),rect=r=>({x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left});
    const describe=el=>{const s=getComputedStyle(el);return {tag:el.tagName,classes:[...el.classList].slice(0,12),rect:rect(el.getBoundingClientRect()),display:s.display,visibility:s.visibility,opacity:s.opacity,pointerEvents:s.pointerEvents,overflow:s.overflow,overflowX:s.overflowX,overflowY:s.overflowY,transform:s.transform,contain:s.contain,contentVisibility:s.contentVisibility};};
    const r=n.getBoundingClientRect(),points=[{x:r.left+r.width/2,y:r.top+r.height/2},{x:Math.max(0,r.left)+Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))/2,y:Math.max(0,r.top)+Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/2}];
    const ancestors=[];for(let el=n;el&&ancestors.length<10;el=el.parentElement)ancestors.push(describe(el));
    return {connected:n.isConnected,viewport:{width:innerWidth,height:innerHeight,visual:window.visualViewport?{width:visualViewport.width,height:visualViewport.height,offsetLeft:visualViewport.offsetLeft,offsetTop:visualViewport.offsetTop,scale:visualViewport.scale}:null},targetAndAncestors:ancestors,hitTests:points.map(p=>({...p,elements:scope.elementsFromPoint?scope.elementsFromPoint(p.x,p.y).slice(0,10).map(describe):[]}))};
   },undefined,{timeout:1000}).catch(()=>({targetUnavailable:true}));
   (result.tapFailureDiagnostics||=[]).push({attempt,...diagnostic});console.error('Tap failure diagnostic:',JSON.stringify(diagnostic));throw e;}

 }
}
// Reuse the existing DOM-wait predicates and limits inside the mounted root.
async function rootWait(predicate,args={}){const root=await page.locator(rootClass).elementHandle();assert(root,'Mounted skin root is missing');try{return await page.waitForFunction(predicate,{root,...args});}finally{await root.dispose();}}
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:process.env.AGENTNET_CHROMIUM||undefined});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 pushes=await trackPushes(page);
 page.on('request',r=>{if(!reloadTracking)return;const pathname=new URL(r.url()).pathname;if(!pathname.startsWith('/api/'))return;const row={path:pathname,method:r.method(),started:Date.now()};reloadRequests.push(row);pendingReload.set(r,row);});
 page.on('response',r=>{const row=pendingReload.get(r.request());if(row)row.status=r.status();});
 const finishReload=(r,failed)=>{const row=pendingReload.get(r);if(row){row.durationMs=Date.now()-row.started;row.failed=failed;pendingReload.delete(r);}};
 page.on('requestfinished',r=>finishReload(r,false));page.on('requestfailed',r=>finishReload(r,true));
 const shot=name=>page.screenshot({path:path.join(evidence,'screenshots',m.id+'-touch-'+name+'.png')});
 await page.addInitScript(()=>{
  const events=window.__touchEvents=[];let pressed;
  for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
   const button=e.composedPath().find(n=>n?.tagName==='BUTTON');
   if(type==='pointerdown')pressed=button;
   events.push({type,at:Math.round(performance.now()),trusted:e.isTrusted,label:(button?.getAttribute('aria-label')||button?.textContent||'').slice(0,100),pressedConnected:pressed?.isConnected,samePressed:!!button&&button===pressed});
   if(events.length>24)events.shift();
  },true);
 });
 await page.goto(urls.sergey.page);await page.goto(origin+'/?skin='+m.id);await page.getByRole('button',{name:'Use this skin',exact:true}).tap();await page.locator(rootClass).waitFor();
 // Settings opens on Profile, its first section (the rail has no separate You item).
 await tap(page.getByRole('button',{name:'Settings',exact:true}),'Settings');await page.locator('#settings-profile').waitFor();
 check(await page.locator('#settings-tab-profile').getAttribute('aria-selected')==='true','Settings opens Profile');
 await tap(page.locator('#settings-tab-appearance'),'Appearance tab');await page.locator('#settings-appearance').waitFor();
 await tap(page.locator('#settings-close'),'Close settings');check(!(await page.locator('#settings').evaluate(d=>d.open)),'Settings closes');
 await shot('list');
 {
  await tap(page.locator('#conv-list button').filter({hasText:'Bohdan'}).first(),'Chat row');await page.locator('#composer').waitFor();await page.waitForTimeout(800); // the chat's own refresh redraws it once
  const theirs=page.locator('#timeline .msg.in').last();
  await tap(theirs.getByRole('button',{name:'Reply',exact:true}),'Reply');await page.locator('#replying').waitFor();await page.locator('#replying-cancel').tap();
  await tap(theirs.locator('.react-pick > summary'),'Add a reaction');await theirs.locator('.react-grid').waitFor();await theirs.locator('.react-close').tap();
  await tap(theirs.getByRole('button',{name:'Remind me…',exact:true}),'Remind me');await page.locator('#dialog').waitFor();await page.locator('#dialog-cancel').tap();
  await tap(theirs.locator('details.tech > summary'),'Details');check(await theirs.locator('details.tech').evaluate(d=>d.open),'Details opens');
  const mineID=await page.locator('#timeline .msg.out').last().getAttribute('id'),mine=page.locator('#timeline [id="'+mineID+'"]');
  /* Phones (owner decision 2026-12-04): no visible "⋯" beside a message; holding the message opens its actions, and the summary stays focusable and shows on focus. */
  const sum=mine.locator('.msg-menu > summary'),sumBox=async()=>sum.evaluate(n=>{const r=n.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height);});
  check(await sumBox()==='1x1','Phone hides the message "⋯": '+await sumBox());
  await hold(mine.locator('.bubble'),'Message actions');await mine.getByRole('button',{name:'Edit',exact:true}).waitFor();check(await mine.locator('.msg-menu').evaluate(d=>d.open),'Holding a message opens its actions');
  await page.locator('#composer textarea').first().focus();check(!(await mine.locator('.msg-menu').evaluate(d=>d.open)),'The composer taking focus closes the message actions');
  await sum.focus();await page.keyboard.press('Enter');await mine.getByRole('button',{name:'Edit',exact:true}).waitFor();await page.keyboard.press('Escape');check(!(await mine.locator('.msg-menu').evaluate(d=>d.open))&&await sum.evaluate(n=>n.getRootNode().activeElement===n),'Escape closes the message actions and returns focus to them');result.checks.push('Phone message actions: hold opens, composer focus and Escape close, keyboard reaches them');
  /* A touch phone keeps 44px controls; at keyboard height (390x480) messages must stay visible, as browser.cjs checks with a mouse. */
  await page.locator('#composer textarea').first().focus();await page.setViewportSize({width:390,height:480});let tl=0;for(let i=0;i<20&&(tl=await page.locator('#timeline').evaluate(n=>n.clientHeight))<50;i++)await page.waitForTimeout(50);check(tl>=50,'390 touch keyboard: messages stay visible ('+tl+'px)');await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);
  /* Tab inside the held message (summary to Copy text) is not focus leaving it: the hold stays while the finger is down. */
  await holdTab(mine.locator('.bubble'),mine.locator('.msg-menu'),mine.locator('.msg-menu[open]'),sum,'Tab from the held message\'s actions to Copy text keeps the hold, finger still down');
  await page.keyboard.press('Escape');result.checks.push('Phone message actions: Tab inside the held message keeps the hold');
  await tap(page.locator('.topics-bar').getByRole('button',{name:'New topic'}),'New topic');check(await page.locator('.topics-bar').getByRole('button',{name:'New topic'}).getAttribute('aria-pressed')==='true','New topic shows as chosen');
  await tap(page.locator('.topics-bar').getByRole('button',{name:/^Main/}),'Main');
  // Phone: the header chips are hidden; Conversation details holds Mute and Project space.
  const details=async name=>{await tap(page.locator('#conversation-details'),'Conversation details');const b=page.locator('#dialog').getByRole('button',{name,exact:true});await tap(b,name);};
  await details('Project space');await page.locator('#drive-panel:not([hidden])').waitFor();await rootWait(({root})=>!!root.querySelector('#drive-panel')?.textContent.trim());
  await details('Project space');await page.locator('#drive-panel').waitFor({state:'hidden'});
  await details('Project space');await rootWait(({root})=>!!root.querySelector('#drive-panel:not([hidden])')?.textContent.trim());result.checks.push('Phone Project space opens, closes and reopens from Conversation details');await details('Project space');
  const mute=async()=>{await tap(page.locator('#conversation-details'),'Conversation details');return page.locator('#dialog').getByRole('button',{name:/^(Mute|Unmute) chat$/});};
  let m1=await mute();if(await m1.count()){
   const before=await m1.textContent(),after=before==='Mute chat'?'Unmute chat':'Mute chat';await tap(m1,'Mute chat (details)');
   const muteState=({root,label})=>[...root.querySelectorAll('#peer-chips button')].some(b=>b.textContent===label);
   await rootWait(muteState,{label:after}); // closed dialog controls are snapshots; wait for the current chat state
   const m2=await mute();check((await m2.textContent())===after,'Mute from Conversation details changes the chat');await m2.tap();
   await rootWait(muteState,{label:before}); // prove the inverse restored the initial state
  }else await page.keyboard.press('Escape');
  await shot('chat');await tap(page.locator('#back'),'Back');await page.locator('#conv-list').waitFor();
 }
 await tap(page.locator('#conv-list [data-chat-layout="people"]'),'People filter');check(await page.locator('#section-title').textContent()==='People','People browses Chats');
 await tap(page.locator('#nav-agents'),'Agents');await page.locator('#conv-list').getByText('Agent conversations',{exact:true}).waitFor();check(await page.locator('#section-title').textContent()==='Agents','Agents place opens');
 await tap(page.locator('#review-btn'),'Requests');await page.locator('#review').waitFor();await shot('activity');await page.locator('#review-btn').tap();
 result.checks.push('390 touch: '+result.taps.length+' taps, each 44px or more, uncovered and effective');
 assert.deepEqual(errors,[]);assert.deepEqual(result.failures,[],m.id+': failed touch checks');result.pass=true;
 fs.writeFileSync(path.join(evidence,m.id+'-touch.json'),JSON.stringify(result,null,2),{mode:0o600});console.log('PASS '+m.id+' touch: '+result.taps.length+' taps');
})().catch(async e=>{if(page)result.inputEvents=await page.evaluate(()=>window.__touchEvents).catch(()=>[]);if(page)await page.screenshot({path:path.join(evidence,'screenshots',m.id+'-touch-FAIL.png')}).catch(()=>{});fs.writeFileSync(path.join(evidence,m.id+'-touch.json'),JSON.stringify(result,null,2),{mode:0o600});console.error('FAIL touch:',e.stack,'failures:',result.failures,'taps:',result.taps,'page errors:',errors);process.exitCode=1;}).finally(async()=>{await browser?.close();});
