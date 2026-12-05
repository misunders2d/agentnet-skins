// Phone touch journey (v0.8.26 owner report): every action a person needs on
// a phone is reached by real touch taps (hasTouch, isMobile, 390x844), is at
// least 44px in both directions, is the top element where it is tapped, and
// does what it says. Production loader + disposable seeded company only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {seedPublicHistory,renderedIDMatches}=require('./touch-fixture.cjs');
const {chromium}=require(process.env.AGENTNET_PLAYWRIGHT||'playwright');
const pkg=process.env.AGENTNET_SKIN_PACKAGE,m=JSON.parse(fs.readFileSync(path.join(pkg,'skin.json'))),world=process.env.AGENTNET_SKIN_WORLD,evidence=process.env.AGENTNET_SKINS_EVIDENCE;
const family=process.env.AGENTNET_SKIN_FAMILY||m.id,rootClass='.'+family+'-root';
const urls=JSON.parse(fs.readFileSync(path.join(world,'urls.json'))),origin=new URL(urls.sergey.page).origin;
const result={skin:m.id,checks:[],taps:[],failures:[]};let browser,page,reloadTracking=false;const errors=[],reloadRequests=[],pendingReload=new Map();
const check=(ok,msg)=>{if(!ok)result.failures.push(msg);};
// tap: the control is visible, 44px or more both ways, on top at its centre, then touched.
// A view may redraw under the finger (a pushed change); the same control is
// then found again, never a different one.
// hold: a real touch press held for 400 ms (Chromium touch events, as a finger sends them),
// scrolled into view first like tap(), and only where the element is on top at that point.
// The target is keyed by its stable message id, so a redraw before the press finds that same
// message again (as tap() retries). The press waits for a quiet fixture: no pushed change from the
// daemon for 6 s (each one refetches and redraws the whole chat) and the message the same node for 1 s.
// After browser-provider.cjs adds a device, the daemon sends a burst of history changes ("h"), under
// 3.5 s apart, until it ends; 6 s without one means the burst is over. The clock bounds the wait (180 s).
// One press only: a redraw that replaces the held message during the press is reported, not retried.
// during(), when given, runs while the finger is still down after the 200 ms deadline.
const pushes=[]; // pushed changes (EventSource messages) the page received, with their arrival time
async function steady(loc,label){
 const end=Date.now()+180000;
 while(Date.now()<end){
  const since=Date.now()-(pushes.at(-1)?.at||0);if(since<6000){await page.waitForTimeout(Math.min(6000-since,end-Date.now()));continue;}
  const start=Date.now(),kept=await loc.evaluate(n=>new Promise(resolve=>{const scope=n.getRootNode();let done=false;const end=v=>{if(done)return;done=true;observer.disconnect();clearTimeout(timer);resolve(v);};
   const observer=new MutationObserver(()=>{if(!n.isConnected)end(false);});observer.observe(scope,{childList:true,subtree:true});const timer=setTimeout(()=>end(n.isConnected),1000);}));
  if(kept&&!pushes.some(p=>p.at>=start))return;
 }
 const t=Date.now();throw Error(label+': the chat kept being redrawn or pushed changes kept arriving; last pushes (ms ago): '+JSON.stringify(pushes.slice(-12).map(p=>(t-p.at)+' '+p.event+' '+p.data)));}
async function hold(loc,label,during){let at;
 for(let attempt=1;;attempt++){try{await steady(loc,label);await loc.scrollIntoViewIfNeeded();
 at=await loc.evaluate(n=>{const root=n.getRootNode();if(!root.elementFromPoint)throw Error('detached by a redraw');const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+Math.min(r.height/2,20),top=root.elementFromPoint(x,y);return {x,y,hit:!!top&&(top===n||n.contains(top)),top:top?.outerHTML.slice(0,300)};});break;}
  catch(e){if(attempt<3&&/not attached|detached/i.test(e.message)){await page.waitForTimeout(300);continue;}throw e;}} // a redraw before the press: the same message, found again by its id
 if(!at.hit)throw Error(label+' is covered where it is held: '+at.top);
 const held=await loc.elementHandle(),cdp=await page.context().newCDPSession(page),pressed=Date.now();
 try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:at.x,y:at.y}]});if(during){await page.waitForTimeout(300);await during();}else await page.waitForTimeout(400);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}finally{await cdp.detach();}
 check(await held.evaluate(n=>n.isConnected),label+': a redraw replaced the held message during the press (pushed changes meanwhile: '+JSON.stringify(pushes.filter(p=>p.at>=pressed).map(p=>p.event+' '+p.data))+')');await held.dispose();
 result.taps.push(label+' (hold)');}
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
    const zoom=scope.querySelector('#zoom');
    return {connected:n.isConnected,viewport:{width:innerWidth,height:innerHeight,visual:window.visualViewport?{width:visualViewport.width,height:visualViewport.height,offsetLeft:visualViewport.offsetLeft,offsetTop:visualViewport.offsetTop,scale:visualViewport.scale}:null},targetAndAncestors:ancestors,hitTests:points.map(p=>({...p,elements:scope.elementsFromPoint?scope.elementsFromPoint(p.x,p.y).slice(0,10).map(describe):[]})),layerCount:zoom?.querySelectorAll('.zoom-layer').length||0,layers:zoom?[...zoom.querySelectorAll('.zoom-layer')].map(describe):[],animations:zoom?zoom.getAnimations({subtree:true}).slice(0,12).map(a=>({playState:a.playState,currentTime:a.currentTime,animationName:a.animationName||null,target:a.effect?.target?describe(a.effect.target):null})):[]};
   },undefined,{timeout:1000}).catch(()=>({targetUnavailable:true}));
   (result.tapFailureDiagnostics||=[]).push({attempt,...diagnostic});console.error('Tap failure diagnostic:',JSON.stringify(diagnostic));throw e;}

 }
}
// inReach: with no scrolling at all, the control is wholly inside the window
// and its chat's visible area, 44px or more, and on top at its centre (the point returned).
async function inReach(loc,label){
 for(let attempt=1;;attempt++){
  try{
   const r=await loc.evaluate(n=>{const root=n.getRootNode();if(!root.elementFromPoint)throw Error('detached by a redraw');const b=n.getBoundingClientRect(),v=n.closest('.zoom-content').getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,top=root.elementFromPoint(x,y);return {x,y,w:Math.round(b.width),h:Math.round(b.height),inside:b.top>=Math.max(0,v.top)&&b.bottom<=Math.min(innerHeight,v.bottom)&&b.left>=0&&b.right<=innerWidth,hit:!!top&&(top===n||n.contains(top))};});
   check(r.inside,label+' is not in view');check(r.hit,label+' is covered where it is tapped');check(r.w>=44&&r.h>=44,label+' is '+r.w+'x'+r.h+', under 44px');
   result.checks.push(label+' in reach ('+r.w+'x'+r.h+')');return r;
  }catch(e){if(attempt<3&&/not attached|detached/i.test(e.message)){await page.waitForTimeout(300);continue;}throw e;}
 }
}
const z=()=>page.locator('#zoom');
// Reuse the existing DOM-wait predicates and limits inside the mounted root.
async function rootWait(predicate,args={}){const root=await page.locator(rootClass).elementHandle();assert(root,'Mounted skin root is missing');try{return await page.waitForFunction(predicate,{root,...args});}finally{await root.dispose();}}
const settled=()=>rootWait(({root})=>root.querySelectorAll('#zoom .zoom-layer').length===1);
const bubbleFor=body=>z().locator('.mini-chat button.mc-bubble').filter({has:page.getByText(body,{exact:true})});
async function messageID(){const details=z().locator('.zoom-message details.tech');if(!(await details.evaluate(d=>d.open)))await details.locator('summary').tap();const field=z().locator('.zoom-message details.tech dt').filter({hasText:/^Message id$/});await field.waitFor();assert.equal(await field.count(),1);const id=(await field.locator('xpath=following-sibling::dd[1]').textContent()).trim();assert.match(id,/^[0-9a-f]{32}$/);return id;}
async function backToChat(){const rungs=z().locator('.ladder .rung');await rungs.nth((await rungs.count())-2).tap();await z().locator('.mini-chat').waitFor();await settled();}
(async()=>{
 /* Long histories for the Zoom check below: real messages in this disposable world, only in Anna's chats (no other journey reads them), topped up to 200 and never repeated; a device conversation is one reply chain. */
 const seed=JSON.parse(fs.readFileSync(path.join(world,'seed.json'))),runTag=Date.now().toString(36);
 const history=family!=='zoom'?null:seedPublicHistory({world,binary:process.env.AGENTNET_COMPANY_BINARY,conv:seed.dm_anna,to:urls.anna.address,from:urls.sergey.address});
 if(history)console.log('Zoom fixture: DM history settled before browser launch (200)');
 browser=await chromium.launch({headless:true,executablePath:process.env.AGENTNET_CHROMIUM||undefined});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 {const net=await context.newCDPSession(page);await net.send('Network.enable');net.on('Network.eventSourceMessageReceived',e=>pushes.push({at:Date.now(),event:e.eventName,data:String(e.data).slice(0,80)}));}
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
 // Settings and You, from the main list.
 if(family==='zoom')await z().locator('.person-card').first().waitFor();
 await tap(page.getByRole('button',{name:'Settings',exact:true}),'Settings');await page.locator('#settings-appearance').waitFor();
 check(await page.locator('#settings-tab-appearance').getAttribute('aria-selected')==='true','Settings opens Appearance');
 await tap(page.locator('#settings-tab-profile'),'Profile tab');await page.locator('#settings-profile').waitFor();
 await tap(page.locator('#settings-close'),'Close settings');check(!(await page.locator('#settings').evaluate(d=>d.open)),'Settings closes');
 await tap(page.locator('#profile-btn'),'You');check(await page.locator('#settings-tab-profile').getAttribute('aria-selected')==='true','You opens Profile');await page.locator('#settings-close').tap();
 await shot('list');
 if(family==='zoom'){
  await tap(z().locator('.person-card').filter({hasText:'Bohdan'}),'Person card');await z().locator('.mini-chat').waitFor();await settled();
  check(await z().locator('.zoom-message').count()===0,'A person card opens the chat');
  const mute=z().locator('.zoom-chips button').first();if(await mute.count()){const before=await mute.textContent();await tap(mute,'Mute chip');await rootWait(({root,before})=>root.querySelector('#zoom .zoom-chips button')?.textContent!==before,{before});await z().locator('.zoom-chips button').first().tap();}
  // Project space (optional Drive): opens in the chat level, closes, and opens again with content (its existing off/unavailable state included).
  const space=()=>z().locator('.zoom-chips').getByRole('button',{name:'Project space',exact:true}),panel=()=>z().locator('#drive-panel:not([hidden])');
  await tap(space(),'Project space');await panel().waitFor();await rootWait(({root})=>!!root.querySelector('#zoom #drive-panel')?.textContent.trim());
  await space().tap();await rootWait(({root})=>!root.querySelector('#zoom #drive-panel:not([hidden])'));
  await space().tap();await panel().waitFor();await rootWait(({root})=>!!root.querySelector('#zoom #drive-panel')?.textContent.trim());result.checks.push('Zoom Project space opens, closes and reopens in the chat');await shot('project-space');await space().tap();
  await tap(z().getByRole('button',{name:'Write in this DM…',exact:true}),'Write in this DM');await page.locator('#write-body').waitFor();await page.locator('#dialog-cancel').tap();
  await tap(z().locator('.mini-chat button.mc-bubble').filter({hasText:/./}).first(),'Message bubble');await z().locator('.zoom-message').waitFor();await settled();
  await tap(z().getByRole('button',{name:'Reply',exact:true}),'Reply');await page.locator('#dialog').getByText(/^Replying to:/).waitFor();await page.locator('#dialog-cancel').tap();await settled();
  await tap(z().locator('.mini-chat .mc.mine button.mc-bubble').last(),'Own message');await z().locator('.zoom-message').waitFor();await settled();
  await tap(z().locator('.zoom-message details.tech > summary'),'Details');
  /* Phones (owner decision 2026-12-04): no visible "⋯" in the message view; holding the message opens its actions, Escape closes them. */
  const zmid=await z().locator('.zoom-message').first().getAttribute('data-mid'),held=z().locator('.zoom-message[data-mid="'+zmid+'"]').first();
  const menu=held.locator(':scope > .msg-menu > summary');if(!await menu.count())throw Error('The Zoom message view has no message actions');check(await menu.evaluate(n=>{const r=n.getBoundingClientRect();return r.width<=1&&r.height<=1;}),'Phone hides the message view "⋯"');
  /* Tab inside the held message (summary to Copy text) is not focus leaving it: the hold stays while the finger is down. */
  await holdTab(held.locator(':scope > .body'),held.locator(':scope > .msg-menu'),held.locator(':scope > .msg-menu[open]'),menu,'Zoom: Tab from the held message\'s actions to Copy text keeps the hold, finger still down');
  await page.keyboard.press('Escape');check(await z().locator('.zoom-message').count()>0,'Zoom: Escape closes only the message actions, not the message view');result.checks.push('Zoom phone message actions: Tab inside the held message keeps the hold');
  await hold(held.locator(':scope > .body'),'Message actions');await z().getByRole('button',{name:'Edit',exact:true}).waitFor();await page.keyboard.press('Escape');check(!(await held.locator(':scope > .msg-menu').evaluate(d=>d.open)),'Escape closes the message actions');result.checks.push('Zoom phone message actions: hold opens, Escape closes');
  const rungs=z().locator('.ladder .rung');await tap(rungs.nth((await rungs.count())-2),'Ladder: back to the chat');await z().locator('.mini-chat').waitFor();await settled();
  /* Long history (v0.8.26 Android report): Write is in reach the moment a long chat opens and anywhere while its history scrolls, in a DM, never scrolled to; tapped where it is, it writes to that chat (and a Reply still quotes its message). */
  const longChat=async(name,label)=>{const content=z().locator('.zoom-layer:last-child .zoom-content'),write=z().getByRole('button',{name,exact:true});
   const span=await content.evaluate(c=>({h:c.scrollHeight,v:c.clientHeight}));check(span.h>=10*span.v,label+' history is too short to prove reach: '+span.h+'px in a '+span.v+'px view');result.checks.push(label+': '+span.h+'px of history in a '+span.v+'px view');
   await inReach(write,label+': Write on arrival');
   for(const [where,f] of [['at the oldest',0],['at the newest',1],['mid-history',.5]]){await content.evaluate((c,f)=>{c.scrollTop=f*(c.scrollHeight-c.clientHeight);},f);await page.waitForTimeout(150);await inReach(write,label+': Write '+where);}
   return inReach(write,label+': Write where it is tapped');};
  await tap(z().locator('.ladder .rung').first(),'Ladder: Everyone');await z().locator('.person-card').first().waitFor();await settled();
  await tap(z().locator('.person-card').filter({hasText:'Anna'}),'Anna');await z().locator('.mini-chat').waitFor();await settled();
  // Clearing search recreates the chat header; its observer must follow it on resize.
  const search=z().locator('.zoom-search');await search.fill('Long history');await search.press('Escape');await z().locator('.mini-chat').waitFor();
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
   await page.setViewportSize(viewport);
   await rootWait(({root})=>{const head=root.querySelector('.zoom-chat-head'),content=head?.closest('.zoom-content'),padding=content&&parseFloat(getComputedStyle(content).scrollPaddingTop);return !!head&&Number.isFinite(padding)&&Math.abs(padding-head.offsetHeight)<=2;});
  }
  result.checks.push('Cleared search keeps sticky-header focus padding current after resize');
  let at=await longChat('Write in this DM…','Long DM');await shot('long-dm');
  await page.touchscreen.tap(at.x,at.y);await page.locator('#write-body').waitFor();check(await page.locator('#dialog-title').textContent()==='Write to Anna','The long DM\'s Write writes to Anna');
  const dmText='Long history write '+runTag,replyText='Long history reply '+runTag,sendEvidence=[];
  const captureSend=async response=>{
   const request=response.request();if(new URL(response.url()).pathname!=='/api/dm/send'||request.method()!=='POST')return;
   let draft;try{draft=request.postDataJSON();}catch{return;}if(draft?.conv!==seed.dm_anna||![dmText,replyText].includes(draft.body))return;
   const row={turn:draft.body===dmText?'write':'reply',request:{id:draft.id,conv:draft.conv,topic:draft.topic,reply_to:draft.reply_to,quote:draft.quote},status:response.status()};sendEvidence.push(row);
   try{const data=await response.json();row.returned={id:data.id,lid:data.lid,state:data.state};}catch(error){row.responseError=String(error.message).slice(0,160);}
  };
  page.on('response',captureSend);
  await page.locator('#write-body').fill(dmText);await page.locator('#dialog-ok').tap();await z().locator('.mini-chat').getByText(dmText,{exact:true}).waitFor();
  await tap(z().locator('.mini-chat button.mc-bubble').filter({hasText:'Long history 100'}),'Mid-history message');await z().locator('.zoom-message').waitFor();await settled();
  const originalParentID=await messageID();
  await tap(z().getByRole('button',{name:'Reply',exact:true}),'Reply (long DM)');await page.locator('#dialog').getByText(/^Replying to: Long history 100/).waitFor();
  await page.locator('#write-body').fill(replyText);await page.locator('#dialog-ok').tap();await z().locator('.mini-chat').getByText(replyText,{exact:true}).waitFor();
  // Optimistic sends are divs; these real buttons require the stored projection.
  try{await bubbleFor(dmText).waitFor();await bubbleFor(replyText).waitFor();}
  catch(error){
   const diagnostic=await page.evaluate(async({conv,texts,rootClass})=>{
    const root=document.querySelector('#skin')?.shadowRoot?.querySelector(rootClass),role=body=>texts.indexOf(body),rungs=[...(root?.querySelectorAll('#zoom .ladder .rung')||[])];
    const ui={level:rungs.findIndex(n=>n.getAttribute('aria-current')==='step'),step:rungs.find(n=>n.getAttribute('aria-current')==='step')?.textContent,layers:root?.querySelectorAll('#zoom .zoom-layer').length,
     topic:[...(root?.querySelectorAll('.topics-bar [aria-pressed="true"]')||[])].map(n=>({label:n.textContent,title:n.title})),
     rows:[...(root?.querySelectorAll('#zoom .mini-chat .mc-bubble')||[])].filter(n=>role(n.querySelector('.mc-text')?.textContent)>=0).map(n=>({turn:role(n.querySelector('.mc-text')?.textContent),id:n.closest('li')?.id,tag:n.tagName})),
     error:root?.querySelector('#compose-error')?.textContent?.slice(0,240),dialogOpen:!!root?.querySelector('#dialog[open]'),writeDisabled:root?.querySelector('#zoom .zoom-write .primary')?.disabled,sendDisabled:root?.querySelector('#send')?.disabled};
    let raw;try{const view=await window.agentnet.api('/api/dm?id='+encodeURIComponent(conv));raw={id:view.id,count:view.messages?.length,rows:(view.messages||[]).filter(m=>role(m.body)>=0).map(m=>({turn:role(m.body),id:m.id,lid:m.lid,topic:m.topic,kind:m.kind,dir:m.dir}))};}catch(failure){raw={error:String(failure.message).slice(0,240)};}
    return{conv,ui,raw};
   },{conv:seed.dm_anna,texts:[dmText,replyText,'Long history 100'],rootClass}).catch(failure=>({diagnosticError:String(failure.message).slice(0,240)}));
   console.error('ZOOM_LONG_DM_DIAGNOSTIC',JSON.stringify({sends:sendEvidence,...diagnostic}));throw error;
  }finally{page.off('response',captureSend);}
  const dmNow=history.dm([dmText,replyText]),parent=dmNow.find(x=>x.body==='Long history 100'),reply=dmNow.find(x=>x.body===replyText),written=dmNow.find(x=>x.body===dmText);
  check(!!written,'The long DM\'s Write was sent in that DM');let quotesOriginal=false;
  if(written&&reply&&parent){
   check(renderedIDMatches(originalParentID,parent.id),'The selected parent belongs to the original stored DM');
   await page.reload();await page.locator(rootClass).waitFor();await page.goto(origin+'/?skin='+m.id+'#conv='+seed.dm_anna);await z().locator('.mini-chat').waitFor();await settled();
   await bubbleFor(dmText).tap();await z().locator('.zoom-message').waitFor();await settled();check(renderedIDMatches(await messageID(),written.id),'Reloaded DM Write has its stored Message id');await backToChat();
   await bubbleFor(replyText).tap();await z().locator('.zoom-message').waitFor();await settled();check(renderedIDMatches(await messageID(),reply.id),'Reloaded DM Reply has its stored Message id');
   const reference=z().locator('.zoom-message').getByRole('button',{name:'Reply to: Long history 100',exact:true});
   if(await reference.count()===1){await reference.tap();await settled();quotesOriginal=renderedIDMatches(await messageID(),originalParentID)&&renderedIDMatches(originalParentID,parent.id);}
  }
  check(quotesOriginal,'A Reply from a long DM quotes its message');
  await tap(z().locator('.ladder .rung').first(),'Ladder: Everyone');await z().locator('.person-card').first().waitFor();await settled();
  /* Old device conversations are read only since AgentNet v0.10.0 (MEL-713): nothing writes in one, so the long-history Write check is the DM's alone. */
 }else{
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
 await tap(page.locator('#nav-people'),'People');await tap(page.locator('#review-btn'),'Activity');await page.locator('#review').waitFor();await shot('activity');await page.locator('#review-btn').tap();
 result.checks.push('390 touch: '+result.taps.length+' taps, each 44px or more, uncovered and effective');
 assert.deepEqual(errors,[]);assert.deepEqual(result.failures,[],m.id+': failed touch checks');result.pass=true;
 fs.writeFileSync(path.join(evidence,m.id+'-touch.json'),JSON.stringify(result,null,2),{mode:0o600});console.log('PASS '+m.id+' touch: '+result.taps.length+' taps');
})().catch(async e=>{if(page)result.inputEvents=await page.evaluate(()=>window.__touchEvents).catch(()=>[]);if(page)await page.screenshot({path:path.join(evidence,'screenshots',m.id+'-touch-FAIL.png')}).catch(()=>{});fs.writeFileSync(path.join(evidence,m.id+'-touch.json'),JSON.stringify(result,null,2),{mode:0o600});console.error('FAIL touch:',e.stack,'failures:',result.failures,'taps:',result.taps,'page errors:',errors);process.exitCode=1;}).finally(async()=>{await browser?.close();});
