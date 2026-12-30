import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
import {browserEnvironment} from '../scripts/browser.mjs';
const env=browserEnvironment(),require=createRequire(import.meta.url),{chromium}=require(env.AGENTNET_PLAYWRIGHT);
const collection=path.resolve(import.meta.dirname,'../dist');
const boot = `
const source='c'.repeat(64),other='d'.repeat(64),skin=new URL(location).searchParams.get('skin'),nativeMode=new URL(location).searchParams.has('native'),nativeListeners=new Set();
const android=new URL(location).searchParams.has('android'),visibilityListeners=new Set();
let visible=true;
const me={person:'a'.repeat(32),label:'Atlas',address:'atlas/laptop',fingerprint:'11111111-11111111-11111111-11111111',state:'self',devices:[]};
const peer={person:'b'.repeat(32),label:'Briar',address:'briar/desk',fingerprint:'22222222-22222222-22222222-22222222',state:'pinned',devices:[]};
const chat=id=>({id,kind:'group',title:id===source?'Drop fixture':'Other chat',peer,role:'member',members:[me,peer],agents:[],guests:[],topics:[],messages:[{id:'1'.repeat(32),lid:'1'.repeat(32),kind:'message',dir:'in',from:peer.address,to:me.address,author:peer.label,body:'Exact reaction target',at:'2026-10-28T10:00:00Z',reactions:[],can:['react']}]});
const threads={[source]:chat(source),[other]:chat(other)};
threads[other].messages[0].body='Same ID in another chat';
let opened,changed;const f=window.fixture={uploads:[],writes:[],reads:[],discards:[],copies:[],topicPosts:[],acks:[],open:id=>opened(id,'conversation')};
f.holdOverview=new URL(location).searchParams.has('cold');
f.openMessage=(id,context)=>opened(id,'message',context);
f.freezeChat=id=>{threads[id].frozen='This chat is frozen.';};
f.addHistory=count=>{
 for(const view of Object.values(threads)){
  const template=view.messages[0];
  for(let index=1;index<count;index++){
   const id=index.toString(16).padStart(32,'0');
   view.messages.push({...template,id,lid:id,body:'Stored message '+index});
  }
 }
};
Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>f.copies.push(text)}});
f.visibility=value=>{visible=value;for(const fn of visibilityListeners)fn(value);};
f.nativeDrop=(names,point)=>{const files=names.map(name=>({name,read:()=>new Promise((resolve,reject)=>f.reads.push({name,resolve,reject})),discard:()=>f.discards.push(name)}));for(const fn of [...nativeListeners].reverse())if(fn({...point,files}))return true;return false};
f.finishRead=(index,fail=false)=>{const read=f.reads[index];if(fail)read.reject(Error('Invented native read failure'));else read.resolve(new File([new Uint8Array([4,5,6])],read.name,{type:'text/plain'}))};
const overview={version:'fixture',seq:1,topic_list:true,me,person:me,persons:true,groups:true,files:{max_file:1024,max_count:10},people:[peer],threads:[],topics:[],dms:[threads[source],threads[other]],directory:{current:true,members:[]},review:[],quarantine:[],links:[]};
f.refresh=()=>{overview.seq++;changed({type:'change',seq:overview.seq})};
f.incoming=body=>{
 const rows=threads[source].messages,id=(rows.length+1).toString(16).repeat(32);
 rows.push({...rows[0],attachments:[],id,lid:id,body,at:'2026-10-28T10:01:00Z'});
 f.refresh();
};
f.addReply=(body,quote)=>{
 const rows=threads[source].messages,id=(rows.length+1).toString(16).repeat(32);
 rows.push({...rows[0],id,lid:id,body,quote,at:'2026-10-28T10:01:00Z'});
 f.refresh();
};
f.message=patch=>{Object.assign(threads[source].messages[0],patch);f.refresh();};
f.changeRow=()=>{threads[source].messages[0].revision=(threads[source].messages[0].revision||0)+1;f.refresh();};
f.fileReads=[];
f.setAnimation=(gif,openable)=>{
 const row=threads[source].messages[0];
 f.gif=gif;
 row.attachments=[{name:'little.gif',size:gif.length,openable,availability:openable?'available':'unavailable'}];
 f.refresh();
};
f.addVideo=()=>{threads[source].messages[0].attachments=[{name:'fixture.mp4',size:1000,openable:true}];};
f.addTopic=(id='7',title='Existing destination')=>{threads[source].topics.push({id:id.repeat(32),title,state:'active'});};
f.keepTopic=()=>{
 const write=f.writes[0],b=write.body;
 f.queuedTopic={id:b.id,lid:b.id,topic:b.topic,kind:'message',dir:'out',from:me.address,
  body:b.body,at:'2026-10-28T10:02:00Z',state:'queued',delivery:'queued',queued_send:{id:b.id,state:'pending'}};
 threads[source].messages.push(f.queuedTopic);
 write.resolve({id:b.id,lid:b.id,state:'queued'});
 f.refresh();
};
f.commitTopic=()=>{
 const m=f.queuedTopic;
 threads[source].topics.push({id:m.topic,title:'Kept topic',state:'active',count:1});
 delete m.queued_send;
 m.id='9'.repeat(32); // the delivery has a physical ID of its own
 m.state=m.delivery='delivered';
 f.refresh();
};
// This person's guest visit to a chat, as the app describes it: joined on this device, or on
// another of theirs. The message's own rights come from the app too.
f.controls=[];
f.guest=({kind,state,here,can,event})=>{
 const view=threads[source],device=here?me:{...me,address:'atlas/phone',fingerprint:'33333333-33333333-33333333-33333333'};
 const frozen=state==='dismissed'?'You are no longer a guest here. What was already shared stays with you.':here?'':'You joined this chat on your other device. Write from there; here you can read it.';
 Object.assign(view,{kind,role:'human_guest',guest_state:state,frozen,members:[peer,{...peer,person:'e'.repeat(32),label:'Cedar',address:'cedar/desk'}],
  guests:[{pid:'visit',host:device,inviter:peer,host_here:here,state,state_text:state==='dismissed'?'Ended. Previously shared copies remain.':state,can_send:here&&state==='active',shared:[]}]});
 Object.assign(view.messages[0],{dir:'out',from:me.address,author:me.label,can});
 if(event)view.messages.push({id:'e'.repeat(32),lid:'e'.repeat(32),kind:'message',dir:'in',from:peer.address,pid:'visit',event,body:'',at:'2026-10-28T10:02:00Z',can:[]});
 view.last=event||'Exact reaction target';view.last_at='2026-10-28T10:02:00Z';
 // An open chat has the visits; a list row has only how many are active, and this one's state.
 overview.dms=[{...view,guests:state==='active'?1:0,messages:undefined},threads[other]];
 f.refresh();
};
f.disable=()=>{overview.files=null;overview.seq++;changed({type:'change',seq:overview.seq})};
f.enable=()=>{overview.files={max_file:1024,max_count:10};overview.seq++;changed({type:'change',seq:overview.seq})};
const host={version:1,platform:android?'android':new URL(location).searchParams.has('mobile')?'browser':'daemon',workspace:{id:'drop-fixture',name:'Drop fixture',state:'enrolled',address:me.address},skins:[],onSkinsChange(){return()=>{}},onOpen:fn=>opened=fn,listen(fn){changed=fn;return()=>{}},
 android:android?{visible:()=>visible,onVisibility(fn){visibilityListeners.add(fn);return()=>visibilityListeners.delete(fn);},legacyDrafts:async()=>({drafts:[]})}:undefined,
 onFileDrop:nativeMode?fn=>{nativeListeners.add(fn);return()=>nativeListeners.delete(fn)}:undefined,
 file:async(id,index,dir)=>{f.fileReads.push({id,index,dir});return {bytes:new Uint8Array(f.gif)};},
 stage:async file=>{f.uploads.push({name:file.name,size:file.size,bytes:[...new Uint8Array(await file.arrayBuffer())]});return 'staged-'+f.uploads.length},
 api:async(p,b)=>{
  if(b && ['ask','send','followup','task'].includes(p.split('/').at(-1)))f.stashFixture.requests.push(p);
  if(f.setup && ["/api/agents","/api/responder","/api/assistant-setup","/api/folders"].some(path=>p.startsWith(path)))return f.setup(p,b);
  if(p==='/api/message/edit'||p==='/api/message/delete'){f.controls.push({p,b:structuredClone(b)});if(f.holdEdit)await new Promise(resolve=>{f.resumeEdit=resolve;});return {note:'Saved'};}
  if(p.startsWith('/api/overview')){
   f.overviewReads=(f.overviewReads||0)+1;
   if(f.holdOverview)await new Promise(resolve=>{f.releaseOverview=resolve;});
   return structuredClone(overview);
  }
  if(p.startsWith('/api/dm?')){
   f.dmReads=(f.dmReads||0)+1;
   if(f.holdChat)await new Promise(resolve=>{f.releaseChat=resolve;});
   if(f.heldDM)await new Promise(resolve=>{f.heldDM[new URL(p,location).searchParams.get('id')]=resolve;});
   const id=new URL(p,location).searchParams.get('id');
   if(id===source&&f.queuedTopic?.queued_send)f.queuedTopicRead=true;
   const {guest_state,...view}=threads[id]; // only a list row names it
   return structuredClone(view);
  }
  if(p==='/api/message/react'&&f.reacted){f.reacted.push(b);return {note:'Reacted'}}\n  if(p==='/api/dm/send')return new Promise((resolve,reject)=>f.writes.push({body:b,resolve,reject}));
  if(p.startsWith('/api/agents'))return{agents:[]};
  if(p.includes('/groups/invitations'))return[];
  if(p.startsWith('/api/typing/status'))return{send:false,scopes:[]};
  if(p.startsWith('/api/thread?id=')&&f.device)return structuredClone(f.device);
  if(p.startsWith('/api/topics?')&&f.device)return {topics:[f.device.topic]};
  if(p==='/api/act'&&b.do==='reply')return new Promise((resolve,reject)=>f.writes.push({p,body:b,resolve,reject}));
  if(p==='/api/act'&&b.do==='read'){f.acks.push(...b.ids);return {note:'Read'};}
  if(p==='/api/topic/organization/preview'){
   f.topicPosts.push({path:p,body:structuredClone(b)});
   if(f.holdReview)await new Promise(resolve=>{f.releaseReview=resolve;});
   return {...b,operation:'one-message',token:'reviewed-topic',moves:[{lid:b.ids[0]}]};
  }
  if(p==='/api/topic/organization/apply'){
   f.topicPosts.push({path:p,body:structuredClone(b)});
   if(f.refuseMove)throw Error('Fixture refused topic move');
   if(b.conv!==source||b.token!=='reviewed-topic'||b.ids.length!==1)throw Error('Unexpected move');
   threads[source].messages.find(m=>m.id===b.ids[0]).topic=b.topic;
   f.refresh();return {id:'move-id',state:'queued'};
  }
  return {};
 }};
host.onBack=fn=>{f.back=fn;return()=>{delete f.back;};};
f.android=host.android;
f.stashFixture={host,me,chat:threads[source],requests:[]};
if(android)host.android.onConnectionChange=fn=>{f.connectionChanged=fn;return()=>{delete f.connectionChanged;};};
if(new URL(location).searchParams.has('online')){
 let active=true, configured=true;
 const listeners=new Set(),notify=()=>listeners.forEach(l=>l());
 f.lookups=[];f.reacted=[];
 const item=(kind,slug)=>({kind,slug,title:slug.replace('-',' '),width:160,height:100,credit:'Test studio'});
 const requireOn=()=>{if(!active||!configured)throw Error('No consent')};
 f.takeKey=()=>{active=configured=false;notify()};
 host.klipy={
  get configured(){return configured},enabled:()=>active,subscribe:l=>{listeners.add(l);return()=>listeners.delete(l)},
  consent:on=>{active=on;notify()},
  search:async(kind,q,n)=>{
   requireOn();f.lookups.push([kind,q,n]);
   if(q==='slow')await new Promise(done=>f.releaseQuery=done);
   return {items:[item(kind,(q||'trending')+'-'+n)],more:n===1};
  },
  resolve:async(kind,ids)=>{requireOn();f.lookups.push(['resolve',...ids]);return ids.map(id=>item(kind,id))},
  image:async m=>{
   requireOn();f.lookups.push(['picture',m.slug]);
   if(f.down)throw Error('Offline');
   if(m.slug==='broken-1'){
    if(!f.failedImage){f.failedImage=true;throw Error('Preview failed')}
    await new Promise(done=>f.releaseImage=done);
   }
   return new Blob([Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'),c=>c.charCodeAt(0))],{type:'image/gif'});
  },
 };
}
const base='/skin/'+skin+'/',manifest=await(await fetch(base+'skin.json')).json();
if(manifest.document){const style=new CSSStyleSheet();style.replaceSync((await(await fetch(base+manifest.document)).text()).replaceAll('url(m/','url('+base+'m/'));document.adoptedStyleSheets=[style]}
const shadow=document.querySelector('#skin').attachShadow({mode:'open'}),style=new CSSStyleSheet();style.replaceSync(await(await fetch(base+manifest.style)).text());shadow.adoptedStyleSheets=[style];const root=document.createElement('div');root.className='skin-root';shadow.append(root);
const entry=await import(base+manifest.entry);
await entry.mount(root,host);f.unmount=()=>entry.unmount(root);window.ready=true;
`;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#skin{height:100dvh}</style><div id="skin"></div><script type="module" src="/boot.mjs"></script>');}
 if(url.pathname==='/rows'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>Message row fixture</title>');}
 if(url.pathname==='/boot.mjs'){res.setHeader('Content-Type','text/javascript');return res.end(boot);}
 const match=url.pathname.match(/^\/skin\/(classic)\/(.+)$/);if(!match){res.writeHead(404);return res.end();}
 const root=path.join(collection,match[1]),file=path.resolve(root,match[2]);if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 try{res.setHeader('Content-Type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.css')?'text/css':'application/json');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}
});

test('MEL-900 retains a pressed message through a pushed update',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>{fixture.addVideo();fixture.open('c'.repeat(64));});
    const row=page.locator('#timeline .msg.in').filter({hasText:'Exact reaction target'});
    const body=row.locator('.body').first(),menu=row.locator('.msg-menu');
    const video=await row.locator('.file-video, .inline-video').elementHandle();
    await body.scrollIntoViewIfNeeded();
    const held=await body.elementHandle();
    const {x,y}=await held.evaluate(n=>{
     const r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
    });
    await page.evaluate(()=>{
     const root=document.querySelector('#skin').shadowRoot;
     const timeline=root.querySelector('#timeline');
     timeline.tabIndex=-1;
     root.addEventListener('pointerup',()=>{
      // Some browsers dispatch the compatibility mousedown after touch release.
      const mouseDown=new MouseEvent('mousedown',{bubbles:true,cancelable:true,composed:true,button:0});
      if(timeline.dispatchEvent(mouseDown))timeline.focus({preventScroll:true});
     },{capture:true,once:true});
    });
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    try{
     const reads=await page.evaluate(()=>{const before=fixture.dmReads;fixture.incoming('New during hold');return before;});
     await page.waitForFunction(n=>fixture.dmReads>n,reads);
     await page.getByText('New during hold',{exact:true}).waitFor();
     await menu.locator('.menu-items button').first().waitFor();
     assert(await held.evaluate(n=>n.isConnected),skin+' disconnected the pressed message');
     assert(await video.evaluate(n=>n.isConnected),skin+' moved the video out of the retained message');
     assert(await menu.evaluate(n=>n.open),skin+' closed actions while the finger was down');
    }finally{
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }
    assert(await menu.evaluate(n=>n.open),skin+' lost actions on release');
    {
     await page.keyboard.press('Escape');
     const pointer=await page.context().newCDPSession(page);
     const position=await body.evaluate(n=>{const r=n.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
     await pointer.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[position]});
     try{
      await page.evaluate(()=>fixture.open('d'.repeat(64)));
      await page.getByText('Same ID in another chat',{exact:true}).waitFor();
      await page.waitForTimeout(225);
     }finally{await pointer.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pointer.detach();}
     assert.equal(await page.locator('#timeline .msg-menu[open]').count(),0,'another chat must not inherit a touch press on the same message ID');
    }
    if(skin==='classic'){
     await page.goto('http://127.0.0.1:'+server.address().port+'/rows');
     const result=await page.evaluate(async()=>{
      const {placeMessageRows}=await import('/skin/classic/choices.mjs');
      const container=document.createElement('div'),list=document.createElement('ul');
      document.body.append(container);
      const scope=container.attachShadow({mode:'open'});
      scope.append(list);
      const first={id:'first',continuation:{attempt:1}},second={id:'second'};
      const render=message=>{
       const row=document.createElement('li'),button=document.createElement('button');
       row.id='m-'+message.id;button.textContent='Reply';
       button.onclick=()=>row.dataset.attempt=message.continuation?.attempt;
       row.append(button);
       return row;
      };
      placeMessageRows(list,[render(first),render(second)],false,[first,second]);
      const input=document.createElement('textarea');
      input.value='Exact draft';
      list.lastElementChild.append(input);
      input.focus();input.setSelectionRange(2,7);
      const startedFocused=scope.activeElement===input;
      const changed={...first,continuation:{attempt:2}};
      placeMessageRows(list,[render(second),render(changed)],true,[second,changed]);
      const row=list.lastElementChild;row.firstElementChild.click();
      const result={startedFocused,focused:scope.activeElement===input,selection:[input.selectionStart,input.selectionEnd],attempt:row.dataset.attempt};
      container.remove();return result;
     });
     assert.deepEqual(result,{startedFocused:true,focused:true,selection:[2,7],attempt:'2'},'reordered editor keeps focus and identical Reply text uses the new attempt');
    }
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('the highlight of an opened message outlives a redraw of its row, then ends',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/?skin=classic');
  await page.waitForFunction(()=>window.ready);
  const seen=await page.evaluate(async()=>{
   const id='1'.repeat(32),root=document.querySelector('#skin').shadowRoot,row=()=>root.querySelector('#m-'+id);
   const until=async(ok,label)=>{for(let i=0;i<300;i++){if(ok())return;await new Promise(r=>setTimeout(r,10));}throw Error('never '+label);};
   fixture.openMessage(id,{conv:'c'.repeat(64),dir:'in'});
   await until(()=>row()?.classList.contains('flash'),'highlighted');
   const first=row();fixture.changeRow();
   await until(()=>row()&&row()!==first,'redrawn');
   const kept=row().classList.contains('flash');
   // Opened again at 1 s, it is highlighted for its own full time.
   await new Promise(r=>setTimeout(r,1000));fixture.openMessage(id,{conv:'c'.repeat(64),dir:'in'});
   await new Promise(r=>setTimeout(r,1000));const again=row().classList.contains('flash');
   await until(()=>!root.querySelector('.flash'),'ended');
   return {kept,again};
  });
  assert.deepEqual(seen,{kept:true,again:true});
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
test('MEL-895 copies the full address from link and message actions',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    const full='https://example.invalid/full-path?input='+('a'.repeat(90)),second='https://second.example/another?ok=1';
    await page.evaluate(([full,second])=>fixture.incoming('[Open short label]('+full+') and [Another link]('+second+') ||[Spoiler link](https://private.example)||'),[full,second]);
    const link=page.getByRole('link',{name:'Open short label',exact:true});
    const actions=page.getByRole('group',{name:'Link actions',exact:true});
    await link.click({button:'right'});
    await actions.getByRole('button',{name:'Open link',exact:true}).waitFor();
    await actions.getByRole('button',{name:'Copy link',exact:true}).tap();
    await page.waitForFunction(full=>fixture.copies[0]===full,full);
    await link.scrollIntoViewIfNeeded();
    const xy=await link.evaluate(n=>{const r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});
    try{await actions.getByRole('button',{name:'Copy link',exact:true}).waitFor();}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    await actions.getByRole('button',{name:'Copy link',exact:true}).tap();
    await page.waitForFunction(full=>fixture.copies[1]===full,full);
    const details=link.locator('xpath=ancestor::*[@id or @data-mid][1]').locator('.msg-menu');
    await details.locator('summary').focus();
    await page.keyboard.press('Enter');
    const fromMessage=details.getByRole('button',{name:/^Copy link:/});
    assert.equal(await fromMessage.count(),2,'only the two visible message URLs are copyable');
    await fromMessage.nth(1).tap();
    await page.waitForFunction(second=>fixture.copies[2]===second,second);
    const spoiler=page.locator('.message-spoiler');
    await spoiler.tap();
    const hiddenLink=page.getByRole('link',{name:'Spoiler link',exact:true});
    await hiddenLink.click({button:'right'});
    const anchor=await hiddenLink.elementHandle();
    const reads=await page.evaluate(()=>{const before=fixture.dmReads;fixture.incoming('Arrived while link actions were open');return before;});
    await page.waitForFunction(n=>fixture.dmReads>n,reads);
    assert(await anchor.evaluate(n=>n.isConnected),'a push retains the opened spoiler anchor');
    assert(await actions.isVisible(),'a push leaves the revealed link actions open');
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-905 quotes the selected occurrence and keeps the signed display parent',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic']){
   const page=await browser.newPage({viewport:{width:1280,height:844},isMobile:false,hasTouch:false,reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    const original="Again **here** and **here**, ||here||\n\nhttps://example.test/"+'folder/'.repeat(12)+"\n\nexample.test/…\n\n~~~text\nSame\nSame\n~~~";
    await page.evaluate(body=>{fixture.open('c'.repeat(64));fixture.incoming(body);},original);
    const target='2'.repeat(32),row=page.locator('#m-'+target);
    const projections=await row.evaluate(async(row,{skin,original})=>{
     const {selectedQuote}=await import('/skin/'+skin+'/message-markdown.mjs');
     const body=row.querySelector('[data-quote-root]');
     const selection=body.getRootNode().getSelection();
     const select=node=>{
      const range=body.ownerDocument.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
      return selectedQuote(body,original);
     };
     const short=select(body.querySelector('a'));
     const same=[...body.querySelector('pre code').childNodes].filter(n=>n.textContent==='Same');
     const first=select(same[0]), second=select(same[1]);
     selection.removeAllRanges();
     return {short,first,second};
    },{skin,original});
    assert.equal(projections.short,null,'a shortened link cannot select a same-looking paragraph');
    assert.equal(projections.second.text,'`Same`','each code line keeps its source range');
    assert.equal(projections.second.at-projections.first.at,5,'the second code occurrence follows one line break');
    await row.locator('[data-quote-root] strong').first().click({button:'right'});
    const ordinary=row.locator('.msg-menu');
    await ordinary.getByRole('button',{name:'Reply',exact:true}).waitFor();
    assert.equal(await ordinary.getByRole('button',{name:'Quote and Reply',exact:true}).count(),0);
    await page.keyboard.press('Escape');
    await row.locator('.msg-menu summary').focus();
    const second=row.locator('[data-quote-root] strong').nth(1);
    const selectSecond=()=>second.evaluate(node=>{
     const range=node.ownerDocument.createRange();
     range.selectNodeContents(node);
     const selection=node.getRootNode().getSelection();
     selection.removeAllRanges();
     selection.addRange(range);
    });
    await selectSecond();
    await second.click({button:'right'});
    await ordinary.getByRole('button',{name:'Quote and Reply',exact:true}).waitFor();
    assert.equal(await ordinary.getByRole('button',{name:'Reply',exact:true}).count(),0);
    await page.keyboard.press('Escape');
    await row.locator('.msg-menu summary').focus();
    await selectSecond();
    await page.keyboard.press('Enter');
    const menu=row.locator('.msg-menu');
    assert.equal(await menu.getByRole('button',{name:'Reply',exact:true}).count(),0);
    await menu.getByRole('button',{name:'Quote and Reply',exact:true}).click();
    assert.equal(await page.evaluate(()=>fixture.writes.length),0);
    const input=page.locator('#body');
    await input.fill('Reply to the second occurrence');
    await page.locator('#send').click();
    await page.waitForFunction(()=>fixture.writes.length===1);
    const sent=await page.evaluate(()=>fixture.writes[0].body);
    assert.equal(sent.quote,target);
    assert.equal(sent.body,'> **here**\n> [](agentnet:quote/v1/'+target+'/15/4)\n\nReply to the second occurrence');
    await page.evaluate(({body,quote})=>{
     fixture.addReply(body,quote);
     fixture.writes[0].resolve({id:fixture.writes[0].body.id,state:'queued'});
    },sent);
    const stored=page.locator('#m-'+'3'.repeat(32));
    await stored.getByRole('button',{name:'here',exact:true}).waitFor();
    assert.equal(await stored.locator('[data-quote-root]').textContent(),'Reply to the second occurrence');
    const bad=sent.body.replace(target,'1'.repeat(32)).replace('/15/4','/0/5')+' mismatched';
    await page.evaluate(({bad,target})=>fixture.addReply(bad,target),{bad,target});
    const refused=page.locator('#m-'+'4'.repeat(32));
    await refused.getByRole('button',{name:/Reply to: Again here and here/}).waitFor();
    await refused.locator('blockquote').getByText('here',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('a long touch hold opens the actions without selecting text; chosen text still quotes',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  await page.goto('http://127.0.0.1:'+server.address().port+'/?skin=classic');
  await page.waitForFunction(()=>window.ready);
  // Long enough that the opened actions do not cover the words under the finger.
  const body='First ordinary line of words\n\n'+'More plain text to fill the message. '.repeat(6)+'\n\nClosing sentence here';
  await page.evaluate(body=>{fixture.open('c'.repeat(64));fixture.incoming(body);},body);
  const row=page.locator('#m-'+'2'.repeat(32)),words=row.locator('[data-quote-root]'),menu=row.locator('.msg-menu');
  const copy=menu.getByRole('button',{name:'Copy text',exact:true}),quote=menu.getByRole('button',{name:'Quote',exact:true});
  await words.scrollIntoViewIfNeeded();
  await page.evaluate(()=>{
   window.pressed=[];
   window.addEventListener('contextmenu',e=>pressed.push(e.composedPath().some(n=>n.dataset&&'quoteRoot' in n.dataset)),true);
  });
  const selected=()=>page.evaluate(()=>String(document.querySelector('#skin').shadowRoot.getSelection()));
  const cdp=await page.context().newCDPSession(page);
  // Input.dispatchTouchEvent never makes a native long press. Chromium's touch emulator does.
  // It does not acknowledge the mouse events it turns into touch, so nothing awaits them.
  // A Playwright tap leaves that mode, so every press enters it again.
  const emulate=async()=>{for(const enabled of [false,true])await cdp.send('Emulation.setEmitTouchEventsForMouse',{enabled,configuration:'mobile'});};
  const finger=(type,at)=>{cdp.send('Input.dispatchMouseEvent',{type,...at,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1}).catch(()=>{});};
  const hold=async(word,whileHeld)=>{
   const at=await words.evaluate((n,word)=>{
    const walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);
    for(let t;t=walker.nextNode();){
     const i=t.data.indexOf(word);if(i<0)continue;
     const range=document.createRange();range.setStart(t,i);range.setEnd(t,i+word.length);
     const r=range.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
    }
   },word);
   const before=await page.evaluate(()=>pressed.length);
   await emulate();
   finger('mousePressed',at);
   try{
    await page.waitForFunction(n=>pressed.length>n,before);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert.equal(await page.evaluate(()=>pressed.at(-1)),true,'the native long press landed on the message text');
    await whileHeld();
   }finally{finger('mouseReleased',at);}
  };
  await hold('ordinary',async()=>{
   assert.equal(await selected(),'','the hold must not select the word under the finger');
   assert(await copy.isVisible(),'the actions are open while held');
   assert.equal(await quote.count(),0,'nothing was chosen, so there is no Quote');
  });
  await page.waitForTimeout(450);
  assert.equal(await selected(),'','nor after the release');
  assert(await copy.isVisible(),'the actions stay open after the release');
  assert.equal(await quote.count(),0);
  await copy.tap();
  await page.waitForFunction(()=>fixture.copies.length===1);
  assert.match(await page.evaluate(()=>fixture.copies[0]),/^First ordinary line of words/);
  await page.keyboard.press('Escape');
  // A second hold, on the message whose actions are open and focused, selects nothing either:
  // the press closes that menu, and losing the hidden button's focus does not end the hold.
  await hold('ordinary',async()=>{});
  await page.waitForFunction(()=>document.querySelector('#skin').shadowRoot.activeElement?.closest('.msg-menu[open] .menu-items'));
  await page.waitForTimeout(450);
  await hold('words',async()=>{
   assert.equal(await selected(),'','a repeated hold must not select the word under the finger');
   assert(await copy.isVisible(),'the actions are open while held again');
   assert.equal(await quote.count(),0);
  });
  await page.waitForTimeout(450);
  assert.equal(await selected(),'');
  // Text chosen before the hold is neither replaced nor lost.
  await words.evaluate(n=>{
   const text=n.querySelector('p').firstChild,range=document.createRange();
   range.setStart(text,0);range.setEnd(text,'First ordinary'.length);
   const selection=n.getRootNode().getSelection();selection.removeAllRanges();selection.addRange(range);
  });
  await hold('words',async()=>{assert.equal(await selected(),'First ordinary','the hold keeps the chosen text');});
  await quote.tap();
  const input=page.locator('#body');
  await input.fill('About that');
  await page.locator('#send').tap();
  await page.waitForFunction(()=>fixture.writes.length===1);
  assert.match(await page.evaluate(()=>fixture.writes[0].body.body),/^> First ordinary\n> \[\]\(agentnet:quote\/v1\//,'Quote uses exactly the chosen text');
  // The composer keeps the browser's own selection.
  await input.fill('Draft wording here');
  const box=await input.boundingBox(),at={x:box.x+30,y:box.y+box.height/2};
  await emulate();
  finger('mousePressed',at);
  try{await page.waitForFunction(()=>{const n=document.querySelector('#skin').shadowRoot.querySelector('#body');return n.selectionEnd>n.selectionStart;});}
  finally{finger('mouseReleased',at);}
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('a guest edits and deletes their own message, never reacts, and sees how the visit stands',async t=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 const removed=kind=>'Briar removed Atlas from this '+(kind==='dm'?'DM':'group')+'.';
 try{
  for(const width of [1280,390])for(const kind of ['dm','group'])await t.test(width+' '+kind,async()=>{
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];
   page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin=classic');
    await page.waitForFunction(()=>window.ready);
    const row=page.locator('#m-'+'1'.repeat(32)),actions=row.locator('.msg-menu'),list=page.locator('#conv-list');
    const show=async visit=>{
     await page.evaluate(visit=>{fixture.guest(visit);fixture.open('c'.repeat(64));},{kind,...visit});
     await page.waitForFunction(state=>{
      const root=document.querySelector('#skin').shadowRoot,text=root.querySelector('#conv-list').textContent;
      return text.includes(state==='dismissed'?'Your guest visit ended':'You’re a guest here')&&root.querySelector('#m-'+'1'.repeat(32));
     },visit.state);
    };
    const offered=async()=>{
     // A chat this device only reads may have no actions at all.
     const names=await row.locator('.msg-menu .menu-items button').allTextContents();
     return {copy:names.includes('Copy text'),edit:names.includes('Edit'),delete:names.includes('Delete…'),react:await row.locator('.react-pick').count()};
    };
    // Rights an older app still lists must not bring React back.
    await show({state:'active',here:true,can:['react','edit','delete']});
    assert.deepEqual(await offered(),{copy:true,edit:true,delete:true,react:0},'the device that joined');
    await actions.evaluate(n=>{n.open=true;});
    await actions.getByRole('button',{name:'Edit',exact:true}).evaluate(n=>n.click());
    await row.locator('.edit-box textarea').fill('Corrected by the guest');
    await row.locator('.edit-box').getByRole('button',{name:'Save',exact:true}).evaluate(n=>n.click());
    await page.waitForFunction(()=>fixture.controls.length===1);
    const edit=await page.evaluate(()=>fixture.controls[0]);
    assert.equal(edit.p,'/api/message/edit');
    assert.deepEqual([edit.b.conv,edit.b.id,edit.b.dir,edit.b.text],['c'.repeat(64),'1'.repeat(32),'out','Corrected by the guest']);
    await page.waitForFunction(()=>!document.querySelector('#skin').shadowRoot.querySelector('.edit-box'));
    await actions.evaluate(n=>{n.open=true;});
    await actions.getByRole('button',{name:'Delete…',exact:true}).evaluate(n=>n.click());
    await page.locator('#dialog-ok').click();
    await page.waitForFunction(()=>fixture.controls.length===2);
    assert.deepEqual(await page.evaluate(()=>fixture.controls[1]),{p:'/api/message/delete',b:{conv:'c'.repeat(64),id:'1'.repeat(32),dir:'out'}});
    // The same person's other device only reads.
    await show({state:'active',here:false,can:['react','edit','delete']});
    await page.locator('#notice').getByText('You joined this chat on your other device. Write from there; here you can read it.',{exact:true}).waitFor({state:'attached'});
    const reader=await offered();
    assert.deepEqual([reader.edit,reader.delete,reader.react],[false,false,0],'the linked reader');
    // Removed by a member: said as a removal, and the visit is over everywhere.
    await show({state:'dismissed',here:true,can:[],event:removed(kind)});
    await page.locator('.event-line').getByText(removed(kind),{exact:true}).waitFor();
    assert.equal(await page.locator('#conv-topic').textContent(),'Your guest visit ended');
    if(kind==='dm')assert.equal(await page.locator('#conv-presence').textContent(),'Your guest visit ended');
    assert.doesNotMatch(await list.textContent(),/You’re a guest here/);
    const ended=await offered();
    assert.deepEqual([ended.edit,ended.delete,ended.react],[false,false,0],'after the visit');
    if(width===390)await page.evaluate(()=>document.querySelector('#skin').shadowRoot.querySelector('#hub-back, #back')?.click());
    if(process.env.AGENTNET_SCREENSHOTS)await page.screenshot({path:path.join(process.env.AGENTNET_SCREENSHOTS,'guest-'+width+'-'+kind+'.png')});
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
  });
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-910 moves one reviewed message and leaves it in place on refusal',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>{fixture.addTopic();fixture.open('c'.repeat(64));});
    const row=page.locator('#timeline .msg.in').filter({hasText:'Exact reaction target'});
    const retained=await row.elementHandle();
    const reads=await page.evaluate(()=>{const before=fixture.dmReads;fixture.addTopic('8','Pushed destination');fixture.refresh();return before;});
    await page.waitForFunction(n=>fixture.dmReads>n,reads);
    assert(await retained.evaluate(n=>n.isConnected),'the original row survives the topic update');
    await row.locator('.msg-menu summary').focus();
    await page.keyboard.press('Enter');
    const action=row.getByRole('button',{name:'Move to topic…',exact:true});
    assert.equal(await action.evaluate(n=>parseFloat(getComputedStyle(n).minHeight)),44);
    await action.tap();
    const destination=page.getByRole('combobox',{name:'Destination topic'});
    assert.match(await destination.textContent(),/A new topic/);
    assert.match(await destination.textContent(),/Pushed destination/);
    await destination.selectOption({label:'Existing destination'});
    await page.evaluate(()=>fixture.holdReview=true);
    await page.getByRole('button',{name:'Review move',exact:true}).tap();
    await page.waitForFunction(()=>typeof fixture.releaseReview==='function');
    assert(await destination.isDisabled(),'destination controls lock during review');
    await destination.evaluate(n=>{n.value='main';fixture.releaseReview();});
    await page.getByText('Move one message to “Existing destination”?',{exact:true}).waitFor();
    await page.evaluate(()=>fixture.refuseMove=true);
    const apply=page.getByRole('button',{name:'Move message',exact:true});
    await apply.tap();
    await page.getByText('Fixture refused topic move',{exact:true}).waitFor();
    await page.evaluate(()=>fixture.refuseMove=false);
    await apply.tap();
    await page.locator('#dialog').waitFor({state:'hidden'});
    const posts=await page.evaluate(()=>fixture.topicPosts);
    assert.equal(posts.length,3);
    assert.deepEqual(posts[0].body,{conv:'c'.repeat(64),ids:['1'.repeat(32)],topic:'7'.repeat(32)});
    assert.deepEqual(posts[1].body,posts[2].body,'retry uses the exact reviewed operation');
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('a new topic stays selected from local acceptance through commit',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic']){
   const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    await page.getByRole('button',{name:'New topic',exact:true}).click();
    const editor=page.locator('#body');
    await editor.fill('First message in a queued topic');
    await page.locator('#composer').evaluate(form=>form.requestSubmit());
    await page.waitForFunction(()=>fixture.writes.length===1);
    await page.evaluate(()=>fixture.keepTopic());
    await page.waitForFunction(()=>fixture.queuedTopicRead);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const main=page.getByRole('button',{name:/^Main(?: flow)?$/});
    assert.equal(await main.getAttribute('aria-pressed'),'false',skin+' left the queued topic');
    assert.equal(await page.getByRole('button',{name:'Mark done',exact:true}).count(),0);
    await page.evaluate(()=>fixture.commitTopic());
    const topic=page.getByRole('button',{name:'Kept topic',exact:true,pressed:true});
    await topic.waitFor();
    await page.getByRole('button',{name:'Mark done',exact:true}).waitFor();
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-911 cold Android notification shows the exact stored message before the overview',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic'])for(const history of [100,1000]){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const id='1'.repeat(32),conv='c'.repeat(64);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin+'&android=1&cold=1');
    await page.waitForFunction(()=>window.ready&&fixture.releaseOverview);
    assert(await page.locator('#settings-btn').evaluate(button=>{
     button.focus();
     return button.getRootNode().activeElement!==button;
    }),'startup controls cannot receive keyboard focus');
    const started=await page.evaluate(({id,conv,history})=>{
     fixture.addHistory(history);
     const start=performance.now();
     fixture.openMessage(id,{conv,dir:'in'});
     return start;
    },{id,conv,history});
    const preview=page.locator('[data-cold-notification]');
    await preview.getByText('Exact reaction target',{exact:true}).waitFor();
    const elapsed=await page.evaluate(start=>performance.now()-start,started);
    assert(elapsed<1100,skin+' exact cold notification took '+Math.round(elapsed)+' ms');
    console.log('Cold notification '+skin+' '+history+' stored rows: '+Math.round(elapsed)+' ms');
    assert.deepEqual(await page.evaluate(()=>({reads:fixture.dmReads,acks:fixture.acks})),{reads:1,acks:[]});
    // Another conversation deliberately reuses the same ID. Only the latest
    // notification selects its conversation once the catalog becomes ready.
    await page.evaluate(id=>fixture.openMessage(id,{conv:'d'.repeat(64),dir:'in'}),id);
    await preview.getByText('Same ID in another chat',{exact:true}).waitFor();
    await page.evaluate(()=>{
     fixture.freezeChat('d'.repeat(64));
     fixture.holdChat=true;fixture.holdOverview=false;fixture.releaseOverview();
    });
    await page.waitForFunction(()=>fixture.releaseChat);
    assert(await preview.isVisible(),'the preview remains visible while the fresh authority read is held');
    assert.equal(await page.evaluate(()=>fixture.acks.length),0);
    await page.evaluate(()=>{fixture.holdChat=false;fixture.releaseChat();});
    await preview.waitFor({state:'hidden'});
    const landing=page.locator('#m-'+id);
    await landing.getByText('Same ID in another chat',{exact:true}).waitFor();
    assert.equal(await landing.getByRole('button',{name:'Reply',exact:true}).count(),0);
    assert.equal(await landing.locator('.msg-menu button').filter({hasText:'Move to topic…'}).count(),0);
    assert.equal(await page.evaluate(()=>fixture.dmReads),3,'the interactive chat makes a fresh authority read');
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-911 Android foreground restores the selected stored conversation before focus',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   page.setDefaultTimeout(5000);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin+'&android=1');
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    await page.getByText('Exact reaction target',{exact:true}).last().waitFor();
    await page.evaluate(()=>{
     document.hasFocus=()=>false;
     fixture.visibility(false);
     fixture.holdOverview=true;
     fixture.incoming('Android foreground arrival');
    });
    await page.waitForFunction(()=>fixture.releaseOverview);
    const start=Date.now();
    await page.evaluate(()=>fixture.visibility(true));
    await page.getByText('Android foreground arrival',{exact:true}).last().waitFor();
    assert(Date.now()-start<1100,skin+' exceeded the local foreground bound');
    const state=await page.evaluate(()=>({held:fixture.holdOverview,acknowledged:fixture.acks.includes('2'.repeat(32))}));
    assert.deepEqual(state,{held:true,acknowledged:false});
    await page.evaluate(()=>{fixture.holdOverview=false;fixture.releaseOverview();});
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('same-host same-conversation background refresh retains open reaction picker and usable Close',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});const failures=[];
 try{for(const skin of ['classic'])for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:850},isMobile:width===390,hasTouch:true,reducedMotion:'reduce'});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);await page.waitForFunction(()=>window.ready);await page.evaluate(()=>fixture.open('c'.repeat(64)));
   const row=page.locator('#timeline .msg.in').filter({hasText:'Exact reaction target'}),picker=row.locator('.react-pick');await row.waitFor();
   await picker.locator('summary').tap();await picker.locator('.react-grid').waitFor();assert(await picker.evaluate(d=>d.open),'picker opened');
   const reads=await page.evaluate(()=>fixture.dmReads);await page.evaluate(()=>fixture.refresh());await page.waitForFunction(n=>fixture.dmReads>n,reads);
   assert(await picker.evaluate(d=>d.open),'same-conversation refresh discarded open reaction picker');
   const refresh=async()=>{const reads=await page.evaluate(()=>fixture.dmReads);await page.evaluate(()=>fixture.refresh());await page.waitForFunction(n=>fixture.dmReads>n,reads);};
   await picker.locator('.react-close').tap();assert.equal(await picker.evaluate(d=>d.open),false,'Close remains usable');
   await refresh();assert.equal(await picker.evaluate(d=>d.open),false,'closed picker reopened after refresh');
   await picker.locator('summary').tap();await picker.locator('.react-grid').waitFor();await refresh();
   await page.keyboard.press('Escape');assert.equal(await picker.evaluate(d=>d.open),false,'Escape closes refreshed picker');
   await picker.locator('summary').tap();await picker.locator('.react-grid').waitFor();
   const draft=page.locator('#body');await draft.fill('Unrelated draft remains focused');await refresh();
   assert(await picker.evaluate(d=>d.open),'refresh discarded picker while draft focused');
   assert(await draft.evaluate(n=>n===n.getRootNode().activeElement),'refresh stole unrelated draft focus');
   assert.equal(await draft.inputValue(),'Unrelated draft remains focused');
   const priorReads=await page.evaluate(()=>fixture.dmReads);await page.evaluate(()=>fixture.open('d'.repeat(64)));await page.waitForFunction(n=>fixture.dmReads>n,priorReads);
   const replacement=page.locator('#timeline .msg.in').filter({hasText:'Same ID in another chat'});
   await replacement.waitFor();assert.equal(await replacement.locator('.react-pick').evaluate(d=>d.open),false,'another conversation inherited picker for reused message ID');
   assert.deepEqual(errors,[]);console.log('PASS reaction picker '+skin+' '+width);
  }catch(e){failures.push(skin+' '+width+': '+e.message);}finally{await page.close();}
 }assert.deepEqual(failures,[]);}finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-911 cold preview and controls follow the latest outstanding notification authority',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic'])for(const newestFirst of [false,true]){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin+'&android=1&cold=1');
    await page.waitForFunction(()=>window.ready&&fixture.releaseOverview);
    const id='1'.repeat(32), first='c'.repeat(64), newest='d'.repeat(64);
    await page.evaluate(({id,first})=>fixture.openMessage(id,{conv:first,dir:'in'}),{id,first});
    const preview=page.locator('[data-cold-notification]');
    await preview.getByText('Exact reaction target',{exact:true}).waitFor();
    await page.evaluate(()=>{fixture.heldDM={};fixture.holdOverview=false;fixture.releaseOverview();});
    await page.waitForFunction(first=>fixture.heldDM[first],first);
    await page.evaluate(({id,newest})=>fixture.openMessage(id,{conv:newest,dir:'in'}),{id,newest});
    await page.waitForFunction(newest=>fixture.heldDM[newest],newest);
    const paint=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const settingsFocusable=()=>page.locator('#settings-btn').evaluate(button=>{button.focus();return button.getRootNode().activeElement===button;});
    if(!newestFirst)await page.evaluate(first=>fixture.heldDM[first](),first);
    await paint();
    const view={preview:await preview.isVisible(),settingsFocusable:await settingsFocusable(),acks:await page.evaluate(()=>fixture.acks.length)};
    assert.deepEqual(view,{preview:true,settingsFocusable:false,acks:0},skin+" startup belongs to the latest notification");
    await page.evaluate(newest=>fixture.heldDM[newest](),newest);
    const latest=page.getByText('Same ID in another chat',{exact:true}).last();
    await latest.waitFor({state:'attached'});
    await paint();
    assert.equal(await page.locator('#settings-btn').evaluate(button=>!!button.closest('[inert]')),false,
      skin+' latest read must unlock controls even when the first read is still pending');
    await latest.waitFor();
    if(newestFirst){
     await page.evaluate(first=>fixture.heldDM[first](),first);
     await paint();
     assert.equal(await latest.isVisible(),true,skin+' a late earlier read must keep the latest chat open');
    }
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-951 Classic keeps local sticker choices through navigation, refused sends and sync',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 const origin='http://127.0.0.1:'+server.address().port;
 const wave='👋 [Sticker · Wave · an1/wave]', rocket='🚀 [Sticker · Rocket · an1/rocket]';
 try {
  for(const [width,height] of [[1440,900],[390,844],[320,592]]){
   const touch=width<500;
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
   page.setDefaultTimeout(3500);
   const errors=[],assets=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:'))errors.push('external request');if(req.url().endsWith('/media-pack-data.mjs'))assets.push(req.url());});
   const button=name=>name.startsWith('Favorite ')?page.locator('.pack-dialog').getByRole('button',{name,exact:true}):page.getByRole('button',{name,exact:true});
   const press=locator=>touch?locator.tap():locator.click();
   const open=()=>press(page.locator('#media-picker')), field=page.locator('#body'),chip=page.locator('#media-chip'),timeline=page.locator('#timeline');
   try {
    await page.goto(origin+'/?skin=classic');
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    await field.fill('Keep caption');
    assert.equal(assets.length,0,'pack loaded before first use');
    const start=Date.now();
    await open();
    await button('Add Wave sticker').waitFor();
    assert.ok(Date.now()-start<1100,'picker did not open immediately');
    const dialog=page.getByRole('dialog',{name:'Stickers'}),search=dialog.getByRole('searchbox');
    assert.equal(await dialog.getByRole('button',{name:'GIFs',exact:true}).count(),0);
    await button('Add Wave sticker').scrollIntoViewIfNeeded();
    await button('Add Wave sticker').locator('canvas').waitFor();
    assert.equal(await dialog.evaluate(d=>d.scrollWidth>d.clientWidth||d.getBoundingClientRect().bottom>innerHeight||d.getBoundingClientRect().top<0),false);
    await press(button('Favorite Wave sticker'));
    assert.equal(await button('Favorite Wave sticker').getAttribute('aria-pressed'),'true');
    await press(dialog.getByRole('button',{name:'Stickers',exact:true}));
    await button('Add Rocket sticker').waitFor();
    await search.fill('absent');await dialog.getByText('No matching stickers.').waitFor();
    await search.fill('wave');await press(button('Add Wave sticker'));
    await chip.getByText('Wave sticker').waitFor();
    assert.equal(await field.inputValue(),'Keep caption');
    assert.equal(await page.evaluate(()=>fixture.writes.length),0);
    await page.evaluate(()=>fixture.open('d'.repeat(64)));
    await timeline.getByText('Same ID in another chat').waitFor();
    assert.equal(await chip.isVisible(),false);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    await chip.getByText('Wave sticker').waitFor();
    assert.equal(await field.inputValue(),'Keep caption');
    await open();await button('Add Wave sticker').waitFor();
    assert.equal(await button('Favorite Wave sticker').getAttribute('aria-pressed'),'true');
    await press(button('Favorite Wave sticker'));
    await dialog.getByText('Recent',{exact:true}).waitFor();
    await press(button('Close Stickers'));
    const began=Date.now();
    await press(page.locator('#send'));
    const inline=timeline.locator('.media-inline').first();
    await inline.waitFor();
    assert.ok(Date.now()-began<1100,'pending message waited for the host');
    assert.equal(await field.inputValue(),'');
    await page.waitForFunction(()=>fixture.writes.length===1);
    assert.equal(await page.evaluate(()=>fixture.writes[0].body.body),'Keep caption\n\n'+wave);
    assert.equal(await page.evaluate(()=>fixture.uploads.length),0);
    const player=button((touch?'Play ':'Pause ')+'Wave sticker');
    await player.waitFor();
    if(touch)assert.ok(await player.locator('canvas').evaluate(c=>c.width>0&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>0)));
    await press(player);
    await button((touch?'Pause ':'Play ')+'Wave sticker').waitFor();
    await page.evaluate(()=>fixture.writes[0].reject(Error('Synthetic media refusal')));
    await chip.getByText('Wave sticker').waitFor();
    assert.equal(await field.inputValue(),'Keep caption');
    await press(button('Remove Wave sticker'));
    assert.equal(await chip.isVisible(),false);
    await open();await press(dialog.getByRole('button',{name:'Stickers',exact:true}));
    await button('Add Rocket sticker').scrollIntoViewIfNeeded();
    await button('Add Rocket sticker').locator('img').waitFor();
    await press(button('Add Rocket sticker'));
    await press(page.locator('#send'));
    await page.waitForFunction(()=>fixture.writes.length===2);
    assert.equal(await page.evaluate(()=>fixture.writes[1].body.body),'Keep caption\n\n'+rocket);
    await field.fill('Newer draft');
    await page.evaluate(()=>fixture.writes[1].reject(Error('Refused sticker')));
    await page.locator('#compose-error').filter({hasText:/Refused sticker/}).waitFor();
    assert.equal(await field.inputValue(),'Newer draft');
    assert.equal(await chip.isVisible(),false);
    await page.evaluate(({wave,rocket})=>{fixture.incoming('A caption\n\n'+rocket);fixture.incoming('> '+wave+'\n\n    '+wave+'\n\n'+wave.replace('an1/wave','an1/unknown'));},{wave,rocket});
    await timeline.locator('.msg.in').getByText(/an1\/unknown/).waitFor();
    assert.equal(await timeline.locator('.msg.in .media-inline').count(),1,'quote, code and unknown names must remain text');
    await timeline.locator('.msg.in .media-inline img[alt="Rocket sticker"]').waitFor();
    assert.equal(assets.length,1,'one lazy, local pack');
    const gif=Buffer.from('R0lGODlhKAAoAPAAAP8AAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAEgAAACwAAAAAKAAoAAACJ4SPqcvtD6OctNqLs968+w+G4kiW5omm6sq27gvH8kzX9o3n+s4jBQAh+QQAEgAAACwAAAAAKAAoAIAAAP8AAAACJ4SPqcvtD6OctNqLs968+w+G4kiW5omm6sq27gvH8kzX9o3n+s4jBQA7','base64');
    await page.evaluate(bytes=>fixture.setAnimation(bytes,false),[...gif]);
    await timeline.getByText('Not available',{exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(()=>fixture.fileReads),[]);
    await page.evaluate(()=>fixture.setAnimation(fixture.gif,true));
    await timeline.locator('.file-with-motion').scrollIntoViewIfNeeded();
    const animation=timeline.locator('.inline-file-motion');
    await animation.waitFor();
    assert.equal(await animation.getAttribute('aria-label'),touch?'Play little.gif':'Pause little.gif');
    await press(animation);
    await animation.locator(touch?'img':'canvas').waitFor();
    await page.evaluate(()=>fixture.incoming('Refresh with playback'));
    await timeline.getByText('Refresh with playback',{exact:true}).waitFor();
    await animation.locator(touch?'img':'canvas').first().waitFor();
    assert.deepEqual(await page.evaluate(()=>fixture.fileReads),[{id:'1'.repeat(32),dir:'in',index:0}]);
    await press(timeline.locator('.file-with-motion').getByRole('button',{name:'Open',exact:true}));
    const viewer=page.getByRole('dialog',{name:'little.gif'});
    await viewer.locator('.file-motion').waitFor();
    await press(viewer.getByRole('button',{name:'Close preview'}));
    await page.evaluate(()=>fixture.setAnimation(fixture.gif,false));
    await timeline.getByText('Not available',{exact:true}).waitFor();
    await animation.waitFor({state:'detached'});
    await open();
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),press(button('Add your own'))]);
    await chooser.setFiles({name:'little.gif',mimeType:'image/gif',buffer:gif});
    await page.locator(touch?'#attach-list canvas':'#attach-list img').waitFor();
    assert.equal(await field.inputValue(),'Newer draft');
    await press(page.locator('#send'));
    await page.waitForFunction(()=>fixture.writes.length===3);
    assert.deepEqual(await page.evaluate(()=>fixture.uploads),[{name:'little.gif',size:gif.length,bytes:[...gif]}]);
    assert.equal(await page.evaluate(()=>fixture.writes[2].body.body),'Newer draft');
    assert.deepEqual(errors,[]);
   } finally { await page.close(); }
  }
 } finally {await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-951 Classic shows GIFs without a press, can turn them off, and MEL-953 opens the whole emoji list',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  for(const [width,height] of [[1440,960],[390,844],[320,592]]){
   const touch=width<500;
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
   page.setDefaultTimeout(3500);
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:'))errors.push('external request');});
   const field=page.locator('#body'),dialog=page.locator('.pack-dialog'),grid=dialog.locator('.pack-results');
   const control=(name,scope=dialog)=>scope.getByRole('button',{name,exact:true});
   const press=locator=>touch?locator.tap():locator.click();
   const open=()=>press(page.locator('#media-picker'));
   const fits=async()=>assert(await dialog.evaluate(n=>n.scrollWidth<=n.clientWidth&&n.getBoundingClientRect().top>=0&&n.getBoundingClientRect().bottom<=innerHeight),'All controls fit at '+width);
   try {
    await page.goto(origin+'/?skin=classic&online');
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    await field.fill('Caption');await open();
    await press(control('Turn off KLIPY'));await page.evaluate(()=>{fixture.lookups.length=0});
    await control('Search online').waitFor();
    await dialog.getByRole('searchbox').fill('kept private');
    await press(control('GIFs'));
    await dialog.getByText(/IP address, searches and the clips/).waitFor();
    await fits();
    assert.deepEqual(await page.evaluate(()=>fixture.lookups),[]);
    await press(control('Turn on KLIPY'));
    await control('Add trending 1 GIF').locator('img,canvas').waitFor();
    const box=dialog.getByRole('searchbox');
    assert.equal(await box.inputValue(),'');
    assert.deepEqual(await page.evaluate(()=>fixture.lookups[0]),['gif','',1]);
    await fits();
    await press(control('Search for love'));
    await control('Add love 1 GIF').waitFor();
    await press(control('Load more'));
    await control('Add love 2 GIF').waitFor();
    await box.fill('broken');
    await press(control('Retry broken 1 GIF'));
    await page.waitForFunction(()=>!!fixture.releaseImage);
    const busy=control('Add broken 1 GIF');
    assert.equal(await busy.getAttribute('aria-disabled'),'true');
    await busy.focus();await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>fixture.lookups.filter(a=>a[0]==='picture'&&a[1]==='broken-1').length),2);
    assert.equal(await page.evaluate(()=>fixture.writes.length),0);
    assert.equal(await field.inputValue(),'Caption');
    await page.evaluate(()=>fixture.releaseImage());
    await busy.locator('img,canvas').waitFor();
    assert.equal(await busy.getAttribute('aria-disabled'),null);
    await box.fill('slow');
    await page.waitForFunction(()=>!!fixture.releaseQuery);
    await box.fill('dog');
    await control('Add dog 1 GIF').waitFor();
    await page.evaluate(()=>fixture.releaseQuery());
    assert.equal(await control('Add slow 1 GIF').count(),0);
    await press(control('Favorite dog 1 GIF'));
    await press(control('Add dog 1 GIF'));
    await page.locator('#media-chip').getByText('dog 1 GIF',{exact:true}).waitFor();
    assert.equal(await field.inputValue(),'Caption');
    assert.equal(await page.evaluate(()=>fixture.writes.length),0);
    await press(control('Remove dog 1 GIF',page));await field.fill('');
    await open();await control('Send dog 1 GIF').locator('img,canvas').waitFor();
    assert.equal(await control('Favorite dog 1 GIF').getAttribute('aria-pressed'),'true');
    const start=Date.now();
    await press(control('Send dog 1 GIF'));
    await page.locator('#timeline .media-inline').first().waitFor();
    assert.ok(Date.now()-start<1100,'pending bubble before the answer');
    await page.waitForFunction(()=>fixture.writes.length===1);
    assert.deepEqual(await page.evaluate(()=>fixture.writes.map(w=>w.body.body)),['🎞️ [GIF · KLIPY · dog-1]']);
    // Waiting to be sent, it already has no bubble, and its words read on the chat's own background.
    assert(await page.locator('#timeline .msg.out .bubble').last().evaluate(b=>{const s=getComputedStyle(b);return s.padding==='0px'&&s.color===getComputedStyle(b.closest('.skin-root')).color;}),'no bubble around a GIF being sent');
    await field.fill('Newer');await page.evaluate(()=>fixture.writes[0].reject(Error('Held online refusal')));
    await page.locator('#compose-error').filter({hasText:'Held online refusal'}).waitFor();
    assert.equal(await field.inputValue(),'Newer');
    await page.evaluate(()=>fixture.incoming('🎞️ [GIF · KLIPY · reader-1]'));
    const incoming=page.locator('#timeline .msg.in [data-online-clip]').first();
    await incoming.scrollIntoViewIfNeeded();
    // Shown without a press.
    await incoming.getByText('KLIPY · Test studio').waitFor();
    assert(await page.locator('#timeline .msg.in .bubble').last().evaluate(b=>{const a=b.querySelector('img,canvas').getBoundingClientRect(),r=b.getBoundingClientRect();return getComputedStyle(b).padding==='0px'&&Math.abs(a.top-r.top)<=1&&Math.abs(a.left-r.left)<=1;}),'no bubble around a GIF sent alone');
    // A failed one is asked for again when the device is back online.
    // The chat may scroll by itself meanwhile, and a clip out of view waits.
    await page.evaluate(()=>{fixture.down=true;fixture.incoming('🎞️ [GIF · KLIPY · later-1]')});
    const later=page.locator('#timeline .msg.in [data-online-clip]').nth(1),inView=async(seen)=>{
     for(const end=Date.now()+3500;!await seen.count();){assert(Date.now()<end,'the clip settles in view');await later.scrollIntoViewIfNeeded();await page.waitForTimeout(50);}
    };
    await inView(page.locator('#timeline .msg.in [data-online-clip=failed]'));
    await page.evaluate(()=>{fixture.down=false;dispatchEvent(new Event('online'))});
    await inView(later.locator('img,canvas'));
    await open();await press(control('Turn off KLIPY'));
    await incoming.getByText('KLIPY is off on this device.').waitFor();
    await page.evaluate(()=>fixture.takeKey());
    await control('GIFs').waitFor({state:'detached'});
    assert.equal(await control('Search online').count(),0);
    await press(control('Emoji'));
    await control('Insert 😀').waitFor();
    assert(await grid.locator('.pack-emoji button').count()>1000);
    await fits();await box.fill('rocket');await press(control('Insert 🚀'));
    assert((await field.inputValue()).includes('🚀'));
    await press(page.locator('#timeline .react-pick summary').first());
    await press(control('More emoji',page));
    await control('React 😀').waitFor();
    await box.fill('rocket');await press(control('React 🚀'));
    await page.waitForFunction(()=>fixture.reacted.length===1);
    assert.equal(await page.evaluate(()=>fixture.reacted[0].emoji),'🚀');
    assert.equal(await page.evaluate(()=>fixture.writes.length),1);
    assert.deepEqual(errors,[]);
   } finally { await page.close(); }
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-905 touch alone selects, adjusts and sends a quote in Classic', async () => {
 await new Promise(r => server.listen(0, '127.0.0.1', r));
 const browser = await chromium.launch({headless:true, executablePath:env.AGENTNET_CHROMIUM});
 try {
  for (const platform of ['android', 'mobile']) {
   const page = await browser.newPage({viewport:{width:390,height:740}, isMobile:true, hasTouch:true});
   page.setDefaultTimeout(4000);
   const errors = [];
   page.on('pageerror', e => errors.push(e.message));
   await page.goto('http://127.0.0.1:' + server.address().port + '/?skin=classic&' + platform);
   await page.waitForFunction(() => window.ready);
   await page.evaluate(() => { fixture.open('c'.repeat(64)); fixture.incoming('Again here and **here** now! ||private|| later'); });
   const row = page.locator('#m-' + '2'.repeat(32)), dialog = page.locator('#dialog');
   const input = page.locator('#body');
   const cdp = await page.context().newCDPSession(page);
   const select = async () => {
    const r = await row.locator('[data-quote-root]').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:r.x+10,y:r.y+10}]});
    await row.getByText('Select text',{exact:true}).waitFor({timeout:1100});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    await row.getByText('Select text',{exact:true}).tap();
    await dialog.getByText('Select text',{exact:true}).waitFor({timeout:1100});
   };
   await input.fill('A draft');
   await select();
   assert.equal((await dialog.innerText()).includes('private'),false);
   const words = dialog.locator('.quote-words');
   await words.getByText('Again').tap();
   await words.getByText('later').tap();
   assert(await page.locator('#dialog-ok').isDisabled(), 'no crossing spoilers');
   await page.locator('#dialog-cancel').tap();
   assert.equal(await input.inputValue(),'A draft');
   await select();
   await words.getByText('here',{exact:true}).last().tap();
   await words.getByText('now!').tap();
   await dialog.getByRole('button',{name:'Start later'}).tap();
   await dialog.getByRole('button',{name:'End earlier'}).tap();
   assert.deepEqual(await words.locator('mark').allTextContents(),['ere','now']);
   await page.locator('#dialog-ok').tap();
   assert.equal(await page.evaluate(() => fixture.writes.length),0);
   await page.locator('#send').tap();
   await page.waitForFunction(() => fixture.writes.length === 1);
   const sent = await page.evaluate(() => fixture.writes[0].body);
   assert.equal(sent.quote,'2'.repeat(32));
   assert.equal(sent.body,'> **ere** now\n> [](agentnet:quote/v1/'+sent.quote+'/16/7)\n\nA draft');
   await page.evaluate(sent => fixture.addReply(sent.body,sent.quote),sent);
   await page.locator('#m-'+'3'.repeat(32)+' .replyref').getByText('ere').waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 } finally { await browser.close(); await new Promise(r => server.close(r)); }
});

async function classicFixture(options, run, mobileWeb=false) {
 await new Promise(r => server.listen(0, '127.0.0.1', r));
 const browser = await chromium.launch({headless:true, executablePath:env.AGENTNET_CHROMIUM});
 try {
  const page = await browser.newPage({viewport:{width:1280,height:820},reducedMotion:'reduce',...options});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/?skin=classic' + (mobileWeb?'&mobile':options.isMobile?'&android':''));
  await page.waitForFunction(() => window.ready);
  await run(page);
  assert.deepEqual(errors,[]);
 } finally { await browser.close(); await new Promise(r => server.close(r)); }
}

test('MEL-961 MEL-962 Classic install guidance, refresh and nested folder creation', () => classicFixture({}, async page => {
 await page.evaluate(() => {
  fixture.folders=[];
  fixture.setup=async (p,b) => {
   if(p.startsWith('/api/folders')){
    const path=new URL(p,location).searchParams.get('path')||'/work';
    fixture.folders.push(b||path);
    if(b){
     if(b.name==='held')await new Promise(resolve=>{fixture.created=resolve;});
     if(b.name==='taken')throw Error('Already exists');
     if(b.name==='locked')throw Error('No permission');
     return {name:b.name,path:b.path+'/'+b.name};
    }
    return {path,home:'/work',parent:path.slice(0,path.lastIndexOf('/')),can_create:!fixture.readOnly,dirs:[]};
   }
   const install={os:'Windows',url:'https://example.test/windows'};
   const harnesses=[{id:'pi',label:'Pi',name:'pi',found:true,detected:true,supported:true,install},
    {id:'codex',name:'codex',label:'Codex',detected:!!fixture.installed,found:!!fixture.installed,supported:true,install},
    {id:'other',name:'other',label:'Other',found:false,install:{os:'Linux',url:'javascript:void(0)'}}];
   return {local:true,agents:[],harnesses};
  };
 });
 await page.locator('#settings-btn').click();
 await page.locator('#settings-tab-device').click();
 const setup=page.locator('#assistant-setup');
 await setup.getByRole('button',{name:'Set up your agents'}).click();
 const checkLink=async root=>{
  assert.equal(await root.locator('.setup-install').count(),1);
  await root.getByText(/new folder to PATH, restart AgentNet/).waitFor();
  assert.equal(await root.getByRole('link',{name:'Install Codex for Windows'}).getAttribute('href'),'https://example.test/windows');
 };
 await checkLink(setup);
 await setup.getByLabel('Set up Pi').check();
 await setup.getByLabel('Choose working folder for Pi').click();
 const name=setup.getByLabel('New folder name'), create=setup.getByText('Create folder',{exact:true});
 await name.fill('cancelled');await name.press('Escape');
 assert(await setup.getByLabel('Choose working folder for Pi').evaluate(n=>n.getRootNode().activeElement===n));
 await setup.getByLabel('Choose working folder for Pi').click();
 for(const [value,msg] of [['../x','Enter one'],['.hidden','Enter one'],['taken','Already exists'],['locked','No permission']]){
  await name.fill(value); await name.press('Enter'); await setup.getByText(msg).waitFor();
  assert.equal(await name.inputValue(),value);
  assert(await name.evaluate(n=>n.getRootNode().activeElement===n));
 }
 for(const [value,path] of [['sub','/work/sub'],['child','/work/sub/child']]){
  await name.fill(value); await create.click(); await setup.getByText(path,{exact:true}).waitFor();
  assert.equal(await setup.getByText('No folder chosen yet').count(),1);
 }
 assert.deepEqual(await page.evaluate(()=>fixture.folders),['/work','/work',{path:'/work',name:'taken'},{path:'/work',name:'locked'},{path:'/work',name:'sub'},'/work/sub',{path:'/work/sub',name:'child'},'/work/sub/child']);
 await setup.getByText('Use this folder').click();
 for(const action of ['Up','Cancel']){
  await setup.getByLabel('Change working folder for Pi').click();
  await name.fill('held');await create.click();
  await setup.getByText(/won’t stop creation/).waitFor({timeout:1100});
  assert(await setup.getByText('Use this folder').isDisabled());
  assert(await setup.getByText('Creating…',{exact:true}).isDisabled());
  await setup.getByText(action,{exact:true}).click();
  const picker=setup.locator('.setup-folders');
  if(action==='Up')await picker.getByText('/work/sub',{exact:true}).waitFor({timeout:1100});
  else assert.equal(await picker.count(),0);
  await page.evaluate(async()=>{fixture.created();await new Promise(r=>requestAnimationFrame(r));});
  if(action==='Up'){
   await picker.getByText('/work/sub',{exact:true}).waitFor();
   await picker.getByText('Cancel',{exact:true}).click();
  }else assert.equal(await picker.count(),0);
  assert.equal(await page.evaluate(()=>fixture.folders.includes('/work/sub/child/held')),false);
  await setup.getByText('/work/sub/child',{exact:true}).waitFor();
 }
 await page.evaluate(()=>{fixture.readOnly=true;});
 await setup.getByLabel('Change working folder for Pi').click();
 await setup.getByText('Use this folder').waitFor();
 assert.equal(await name.count(),0);
 await setup.getByText('Cancel',{exact:true}).click();
 await page.getByText('Default answers and permissions').click();
 await checkLink(page.locator('#responder'));
 await page.getByText('Advanced agent settings').click();
 await page.getByText('Create agent…').click();
 await checkLink(page.locator('#dialog'));
 await page.locator('#named-label').fill('Local helper');
 await page.evaluate(()=>{fixture.installed=true;});
 await page.locator('#dialog').getByRole('button',{name:'Check again',exact:true}).click();
 assert.equal(await page.locator('#named-label').inputValue(),'Local helper');
 await page.locator('#named-harness').selectOption('codex');
 await page.locator('#dialog-cancel').click();
 await page.locator('#responder').getByRole('button',{name:'Check again',exact:true}).click();
 await page.locator('#responder input[value=codex]').check();
 // A background overview update must not invalidate an explicit read.
 await page.evaluate(()=>{
  const api=fixture.setup;
  fixture.setup=async(p,b)=>{
   if(p==='/api/assistant-setup'&&!b)await new Promise(resolve=>{fixture.releaseInstall=resolve;});
   return api(p,b);
  };
 });
 await setup.getByRole('button',{name:'Check again',exact:true}).click();
 await page.evaluate(()=>{fixture.before=fixture.overviewReads;fixture.refresh();});
 await page.waitForFunction(()=>fixture.overviewReads>fixture.before);
 await page.evaluate(()=>fixture.releaseInstall());
 await setup.getByLabel('Set up Codex').check();
 assert.equal(await setup.locator('.setup-install').count(),0);
 await setup.getByText('/work/sub/child',{exact:true}).waitFor();
 // Reviewing a newer choice supersedes a held read even after coming back.
 await setup.getByLabel('Set up Codex').uncheck();
 const refresh=setup.getByRole('button',{name:'Check again',exact:true});
 await refresh.click();
 await setup.getByText('Review changes',{exact:true}).click();
 await setup.getByText('Your selection',{exact:true}).click();
 assert(await refresh.isEnabled());
 await page.evaluate(async()=>{fixture.installed=false;fixture.releaseInstall();await new Promise(r=>requestAnimationFrame(r));});
 assert(await setup.getByLabel('Set up Codex').isEnabled());
 await setup.getByText('/work/sub/child',{exact:true}).waitFor();
}));

test('MEL-961 a held program check cannot overwrite a newer responder save', () => classicFixture({},async page=>{
 await page.evaluate(()=>{
  const installed={name:'pi',found:true}, codex={name:'codex',found:false,install:{os:'Linux',url:'https://example.test/linux'}};
  fixture.setup=async(p,b)=>{
   if(p==='/api/responder'){
    if(b){
     fixture.saved=b;
     await new Promise(resolve=>{fixture.finishSave=resolve;});
     return {note:'Saved.'};
    }
    if(fixture.holdCheck){
     fixture.holdCheck=false;
     await new Promise(resolve=>{fixture.finishCheck=resolve;});
     return {harnesses:[{...codex,found:true}]};
    }
    return {chosen:!!fixture.saved,ready:true,...fixture.saved,harnesses:[installed,codex]};
   }
   return {local:true,harnesses:[],agents:[]};
  };
 });
 await page.locator('#settings-btn').click();
 await page.locator('#settings-tab-device').click();
 await page.getByText('Default answers and permissions').click();
 const box=page.locator('#responder'),pi=box.locator('input[value=pi]');
 await pi.check();
 await box.locator('#responder-dir').fill('/work/pi');
 await page.evaluate(()=>{fixture.holdCheck=true;});
 await box.getByRole('button',{name:'Check again',exact:true}).click();
 await box.getByText('Checking installed programs…').waitFor();
 await box.getByText('Save',{exact:true}).click();
 await page.waitForFunction(()=>fixture.finishSave);
 await page.evaluate(async()=>{fixture.finishCheck();await new Promise(r=>requestAnimationFrame(r));});
 assert(await pi.isChecked());
 assert(await box.locator('input[value=codex]').isDisabled());
 assert.deepEqual(await page.evaluate(()=>fixture.saved),{harness:'pi',dir:'/work/pi'});
 await page.evaluate(()=>fixture.finishSave());
 await box.getByText(/pi answers approved questions/).waitFor();
 assert.equal(await box.locator('#responder-dir').inputValue(),'/work/pi');
}));

test('MEL-971 Android settings distinguish sync from visibility and refresh on return', () =>
 classicFixture({isMobile:true,hasTouch:true,viewport:{width:390,height:740}},async page=>{
 await page.evaluate(()=>{
  fixture.flags={enabled:true,restricted:true,ignoring_optimizations:false,channel_enabled:false,app_notifications:false,badging:false};
  Object.assign(fixture.android,{connection:async()=>fixture.flags,
   setConnection:enabled=>new Promise(resolve=>{fixture.apply=()=>resolve(fixture.flags={enabled});}),
   connectionSettings:async()=>({opened:false}),notificationSettings:async()=>{throw Error('Unavailable');}});
 });
 await page.locator('#settings-btn').tap();
 await page.locator('#settings-tab-notifications').tap();
 const section=page.locator('.connection-settings');
 for(const text of ['restricts background activity','may delay sync','App notifications are blocked','notification is hidden'])await section.getByText(text).waitFor();
 for(const [button,steps] of [['App battery settings','Allow background usage'],['Background notification settings','→ Background connection'],['Chat activity settings','→ Chat activity']]){
  await section.getByText(button,{exact:true}).tap();
  await section.locator('p[role=status]').filter({hasText:steps}).waitFor({timeout:1100});
 }
 await page.evaluate(()=>{fixture.flags={enabled:true,restricted:false,channel_enabled:true,ignoring_optimizations:true,app_notifications:true};fixture.visibility(true);});
 await section.getByText('no background restriction').waitFor();
 await section.getByText('Exempt from battery').waitFor();
 await section.getByText('Stay connected in the background').tap();
 await section.getByText('Changing background connection…').waitFor({timeout:1100});
 await page.evaluate(()=>fixture.apply());
 await section.getByText('Background connection turned off.').waitFor();
 await section.getByText('Background restriction unknown.').waitFor();
 await section.getByText('Background service status unknown.').waitFor();
 const toggle=section.getByRole('checkbox'), error=section.locator('[role=alert]');
 const signal=flags=>page.evaluate(value=>{fixture.flags=value;fixture.connectionChanged();},flags);
 await signal({enabled:false,service:'failed',channel_registered:false,channel_enabled:false,app_notifications:false});
 await section.getByText('Background service failed').waitFor();
 await section.getByText('category not created yet').waitFor();
 assert.equal(await section.getByText('notification is hidden').count(),0);
 await page.evaluate(()=>{fixture.android.setConnection=async()=>({enabled:false});});
 await toggle.tap();
 await error.filter({hasText:'stayed off'}).waitFor();
 assert.equal(await toggle.isChecked(),false);
 await page.evaluate(()=>{fixture.flags={enabled:false,service:'stopped',app_notifications:false};fixture.visibility(false);fixture.visibility(true);});
 await section.getByText('Background service stopped.').waitFor();
 assert.match(await error.textContent(),/Allow app notifications/);
 await page.evaluate(()=>{fixture.flags.app_notifications=true;fixture.visibility(true);});
 await section.getByText('App notifications allowed.').waitFor();
 assert.equal(await error.textContent(),'','restored permission clears denial without enabling sync');
 assert.equal(await toggle.isChecked(),false);
 // The service can already be stopped when the first read after a failed start resolves.
 await page.evaluate(()=>{fixture.android.setConnection=async()=>({...fixture.flags,service:'failed'});});
 await toggle.tap();
 await error.filter({hasText:'could not start the service'}).waitFor();
 await signal({enabled:false,service:'failed',app_notifications:true});
 await section.getByText('Background service failed').waitFor();
 assert.match(await error.textContent(),/could not start the service/);
 assert.doesNotMatch(await error.textContent(),/permission|notification/i);
 await signal({enabled:false,service:'stopped',app_notifications:true});
 await section.getByText('Background service stopped.').waitFor();
 assert.match(await error.textContent(),/could not start the service/);
 // Stop can win between a successful enable and its readback.
 await page.evaluate(()=>{fixture.android.setConnection=async()=>({...fixture.flags,enabled:true,service:'active'});});
 await toggle.tap();
 await section.getByText('Background service stopped.').waitFor();
 assert.equal(await toggle.isChecked(),false);
 assert.equal(await error.textContent(),'','a later Stop is not an enable refusal');
 await page.evaluate(()=>{fixture.android.setConnection=async()=>{throw Error('Android refused the request');};});
 await toggle.tap();
 await error.filter({hasText:'Android refused the request'}).waitFor();
 await signal({enabled:false,service:'stopped',app_notifications:true});
 await section.getByText('Background service stopped.').waitFor();
 assert.match(await error.textContent(),/Android refused the request/);
 await signal({enabled:true,service:'starting'});
 await section.getByText('Background service starting.').waitFor();
 assert.equal(await error.textContent(),'');
 await page.evaluate(()=>{
  fixture.android.connection=()=>new Promise(resolve=>{fixture.finishRead=()=>resolve({enabled:false,service:'failed'});});
  fixture.connectionChanged();
  fixture.android.connection=async()=>fixture.flags;
 });
 await signal({enabled:true,service:'active'});
 await section.getByText('Background service active.').waitFor();
 await page.evaluate(()=>fixture.finishRead());
 assert(await toggle.isChecked());
 await signal({enabled:false,service:'stopped'});
 await section.getByText('Background service stopped.').waitFor();
 assert.equal(await error.textContent(),'');
 assert.equal(await toggle.isChecked(),false);
 await page.evaluate(()=>{fixture.android.connection=async()=>{throw Error('read failed');};fixture.connectionChanged();});
 await error.filter({hasText:'Could not read'}).waitFor();
 assert(await toggle.isDisabled());
 assert.equal(await section.getByText('Background service stopped.').count(),0);
 await page.evaluate(()=>{fixture.android.connection=async()=>({enabled:true,service:'active',app_notifications:true});});
 await section.getByText('Retry connection settings').tap();
 await section.getByText('Background service active.').waitFor();
 assert.equal(await error.textContent(),'');
 assert(await toggle.isEnabled());
 await page.evaluate(()=>fixture.unmount());
 assert.equal(await page.evaluate(()=>!!fixture.connectionChanged),false);
}));

test('MEL-966 Classic shows one corner then the approved bar in both themes', () => classicFixture({}, async page=>{
 await page.evaluate(()=>{fixture.open('c'.repeat(64)); fixture.reacted=[];});
 const row=page.locator('#m-'+'1'.repeat(32)), bubble=row.locator('.bubble'), bar=row.locator('.tool-bar');
 for(const theme of ['light','dark'])for(const dir of ['in','out'])for(const body of ['Hi','Longer message '.repeat(20)]){
  await page.mouse.move(1,1);
  await page.evaluate(({theme,dir,body})=>{
   document.querySelector('#skin').shadowRoot.querySelector('.skin-root').dataset.theme=theme;
   fixture.message({dir,body});
  },{theme,dir,body});
  await page.waitForFunction(({dir,body})=>document.querySelector('#skin').shadowRoot.querySelector('.msg.'+dir+' [data-quote-root]')?.textContent.trim()===body.trim(),{dir,body});
  await bubble.hover();
  const corner=bubble.locator('.tool-corner');
  assert(await corner.isVisible());
  assert(!await bar.isVisible());
  assert(await row.locator('.foot .routine,.foot .tech,.foot .msg-menu,.react-pick').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).opacity==='0')));
  const point=await corner.boundingBox();
  await page.mouse.move(point.x+point.width/2,point.y+point.height/2);
  await bar.waitFor({timeout:1100});
  assert.deepEqual(await bar.locator('button').evaluateAll(buttons=>buttons.map(b=>b.ariaLabel)),['React 👍','React ❤️','React 😂','All emoji','Reply','More actions']);
  const b=await bubble.boundingBox(),r=await bar.boundingBox();
  assert(Math.abs(r.y+r.height-b.y-b.height)<=5);
  assert(r.x<b.x+b.width && r.x+r.width>b.x);
  assert(Math.abs((dir==='in'?r.x-b.x:b.x+b.width-r.x-r.width)-Math.max(0,b.width-172))<2);
 }
 await bar.getByLabel('React ❤️').click();
 await page.waitForFunction(()=>fixture.reacted.length===1);
 assert.equal(await page.evaluate(()=>fixture.reacted[0].emoji),'❤️');
 await bubble.click({button:'right'});
 await row.locator('.msg-menu[open]').getByText('Copy text').waitFor({timeout:1100});
}));

test('MEL-975 MEL-964 Classic long delete fits and only the known dismissal reason shows', () => classicFixture({}, async page=>{
 await page.evaluate(()=>{fixture.open('c'.repeat(64));fixture.message({dir:'out',pid:'4'.repeat(32),kind:'question',can:['delete'],body:'- **item** long line\n'.repeat(160),exec:{state:'not_run',host:'fixture',detail:'not run: the agent left the chat'}});});
 const row=page.locator('#m-'+'1'.repeat(32));
 await row.locator('.exec').filter({hasText:'the agent left the chat'}).waitFor();
 await page.evaluate(()=>fixture.message({exec:{state:'not_run',host:'another',detail:'unknown raw detail'}}));
 await row.locator('.exec').filter({hasText:'another'}).waitFor();
 assert(!await row.innerText().then(t=>t.includes('unknown raw detail')));
 for(const [width,height] of [[850,335],[360,365]]){
  await page.setViewportSize({width,height});
  for(const button of ['#dialog-cancel','#dialog-ok']){
   await row.locator('.msg-menu summary').focus();
   await page.keyboard.press('Enter');
   await row.getByText('Delete…',{exact:true}).click();
   for(const selector of ['#dialog-title','#dialog-cancel','#dialog-ok']){
    const box=await page.locator(selector).boundingBox();
    assert(box.y>=0&&box.y+box.height<=height&&box.x>=0&&box.x+box.width<=width);
   }
   const before=await page.evaluate(()=>fixture.controls.length);
   await page.locator(button).click();
   await page.locator('#dialog').waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>fixture.controls.length),before+Number(button==='#dialog-ok'));
  }
 }
}));

for(const touch of [false,true])test('MEL-976 Classic edit mentions '+(touch?'touch':'keyboard'), () =>
 classicFixture(touch?{isMobile:true,hasTouch:true,viewport:{width:390,height:800}}:{},async page=>{
 await page.evaluate(()=>{fixture.open('c'.repeat(64));fixture.message({dir:'out',can:['edit'],body:'Hi [@Briar](agentnet:person/'+'b'.repeat(32)+')'});});
 const row=page.locator('#m-'+'1'.repeat(32)), input=page.locator('#body'), edit=row.locator('.edit-box'), field=edit.locator('textarea');
 await input.fill('Unsent draft');
 await row.locator('.msg-menu summary').focus();
 await page.keyboard.press('Enter');
 await row.getByText('Edit',{exact:true}).click();
 await field.press('End');
 await field.press('Space');
 if(touch) {
  await edit.getByLabel('Mention someone in edit').tap();
  await edit.locator('.edit-mentions button').tap();
 } else {
  await field.press('Control+2');
  await edit.locator('.edit-mentions button').waitFor();
  await field.press('Escape');
  await field.pressSequentially('@Br');
  await field.press('Enter');
 }
 assert.equal(await field.inputValue(),'Hi @Briar @Briar ');
 await edit.getByText('Save',{exact:true}).click();
 await page.waitForFunction(()=>fixture.controls.length===1);
 assert.equal(await page.evaluate(()=>fixture.controls[0].b.text),'Hi '+Array(2).fill('[@Briar](agentnet:person/'+'b'.repeat(32)+')').join(' '));
 assert.equal(await input.inputValue(),'Unsent draft');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
}));

test('MEL-905 long touch quote picker timings and scroll', () =>
 classicFixture({isMobile:true,hasTouch:true,viewport:{width:390,height:740}},async page=>{
  await page.evaluate(()=>fixture.open('c'.repeat(64)));
  const row=page.locator('#m-'+'1'.repeat(32));
  for(const bytes of [30000,100000]){
   await page.evaluate(size=>fixture.message({body:'first ' + 'word '.repeat(size/5-3) + 'last word',revision:size}),bytes);
   await page.waitForFunction(size=>document.querySelector('#skin').shadowRoot.querySelector('[data-quote-root]')?.textContent.length===size,bytes);
   const timing=await row.evaluate(async row=>{
    const root=row.getRootNode(), menu=row.querySelector('.msg-menu');
    const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    async function measure(node){
     const t=performance.now();node.click();await frame();return Math.ceil(performance.now()-t);
    }
    menu.open=true;await frame();
    const open=await measure([...menu.querySelectorAll('button')].find(b=>b.textContent==='Select text'));
    const words=root.querySelector('.quote-words');
    const first=await measure(words.querySelector('button'));
    const changed=new Set(),observer=new MutationObserver(records=>records.forEach(r=>changed.add(r.target)));
    observer.observe(words,{subtree:true,childList:true});
    const adjust=await measure(root.querySelector('[aria-label="Start later"]'));
    observer.disconnect();
    return {open,first,adjust,count:words.querySelectorAll('button').length,changed:changed.size};
   });
   console.log('Classic quote timing ms',bytes,timing);
   assert(Math.max(timing.open,timing.first,timing.adjust)<1100);
   assert.equal(timing.changed,1,'one character adjustment rewrites only the selected word');
   const words=page.locator('.quote-words');
   assert.equal(await words.evaluate(n=>n.querySelectorAll('button[tabindex="0"]').length),1);
   const rect=await words.boundingBox();
   const cdp=await page.context().newCDPSession(page);
   const touch=(type,offset)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:offset?[{x:rect.x+40,y:rect.y+offset}]:[]});
   await touch('touchStart',rect.height-30);
   await touch('touchMove',rect.height/2);
   await touch('touchMove',20);
   await touch('touchEnd');
   await page.waitForFunction(()=>document.querySelector('#skin').shadowRoot.querySelector('.quote-words').scrollTop>50);
   await cdp.detach();
   await page.locator('#dialog [role=status]').filter({hasText:'Selected “irst”'}).waitFor();
   await words.locator('button').first().focus();
   await page.keyboard.press('End');
   await page.keyboard.press('ArrowLeft');
   await page.keyboard.press('Space');
   await page.keyboard.press('ArrowRight');
   await page.keyboard.press('Space');
   await page.locator('#dialog [role=status]').filter({hasText:'Selected “last word”'}).waitFor();
   assert(await words.evaluate(n=>{
    const a=n.getRootNode().activeElement.getBoundingClientRect(),r=n.getBoundingClientRect();
    return a.y>=r.y-1 && a.bottom<=r.bottom+1;
   }),'End moves focus and scrolls to the last word');
   await page.keyboard.press('Tab');
   assert(await page.locator('.quote-adjust').evaluate(n=>n.contains(n.getRootNode().activeElement)));
   await page.locator('#dialog-cancel').tap();
  }
 }));

test('MEL-905 touch refuses hidden or shortened ranges and stale parents', () =>
 classicFixture({isMobile:true,hasTouch:true,viewport:{width:390,height:740}},async page=>{
  const long='https://example.test/'+'privatepath/'.repeat(9);
  await page.evaluate(long=>{
   fixture.open('c'.repeat(64));
   fixture.message({body:'Start ||secret|| before '+long+' after'});
  },long);
  const row=page.locator('#m-'+'1'.repeat(32)),select=async()=>{
   await row.locator('.msg-menu summary').focus();
   await page.keyboard.press('Enter');
   await row.getByText('Select text',{exact:true}).tap();
  };
  const dialog=page.locator('#dialog'),words=dialog.locator('.quote-words'),confirm=page.locator('#dialog-ok');
  await row.locator('[data-message-link]').waitFor();
  await row.locator('.message-spoiler').tap();
  await select();
  assert.doesNotMatch(await dialog.textContent(),/secret|privatepath/);
  assert.match(await words.textContent(),/Shortened link/);
  await words.getByText('before').tap();
  await words.getByText('after').tap();
  assert(await confirm.isDisabled());
  await words.getByText('after').tap();
  assert(await confirm.isEnabled());
  await page.evaluate(()=>fixture.message({edited:true,revision:1,text:'Edited words'}));
  await row.getByText('Edited words',{exact:true}).waitFor();
  await confirm.tap();
  await page.locator('#dialog-error').getByText(/message changed/).waitFor();
  await page.locator('#dialog-cancel').tap();
  await select();
  await words.getByText('Edited').tap();
  await page.evaluate(()=>fixture.message({deleted:true}));
  await row.getByText('Message deleted',{exact:true}).waitFor();
  await confirm.tap();
  await page.locator('#dialog-error').getByText(/message changed/).waitFor();
  await page.locator('#dialog-cancel').tap();
  assert(await page.locator('#replying').isHidden());
  assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 }));

test('MEL-973 Classic keyboard and touch stashes survive reload with quote and bytes, restore a copy and never send', () =>
 classicFixture({isMobile:true,hasTouch:true,viewport:{width:390,height:740}},async page=>{
 const open=async()=>{
  await page.waitForFunction(()=>window.ready);
  await page.evaluate(()=>fixture.open('c'.repeat(64)));
  await page.locator('#m-'+'1'.repeat(32)).waitFor();
 };
 const body=page.locator('#body'),trigger=page.locator('#stashes'),panel=page.locator('.stash-panel'),row=page.locator('#m-'+'1'.repeat(32));
 const button=name=>panel.getByRole('button',{name,exact:true});
 const done=()=>page.locator('#stash-status').filter({hasText:'Message stashed on this device.'}).waitFor();
 await open();
 await row.locator('.msg-menu summary').focus();await page.keyboard.press('Enter');
 await row.getByText('Select text',{exact:true}).tap();
 await page.locator('.quote-words').getByText('reaction',{exact:true}).tap();
 await page.locator('#dialog-ok').tap();
 await body.fill('My first draft');
 await page.locator('#file-input').setInputFiles({name:'first.txt',mimeType:'text/plain',buffer:Buffer.from([3,7,42,0,251])});
 await body.press('Control+s');await done();
 assert.equal(await body.inputValue(),'');
 assert(await page.locator('#attach-list').isHidden());
 assert(await page.locator('#replying').isHidden());
 await body.fill('Other draft');await trigger.tap();
 await button('Stash current message').tap();
 await panel.getByText('Other draft',{exact:true}).waitFor();
 assert.deepEqual(await panel.locator('li p:first-of-type').allTextContents(),['Other draft','My first draft']);
 assert.deepEqual(await page.evaluate(()=>[fixture.writes.length,fixture.uploads.length]),[0,0]);
 await page.reload();await open();
 await body.fill('Occupied');await trigger.tap();
 await panel.getByText('My first draft').waitFor();
 assert(await button('Restore copy').last().isDisabled());
 await button('Stash current message').tap();
 await panel.getByText('Occupied',{exact:true}).waitFor();
 const first=panel.locator('li').filter({hasText:'My first draft'});
 await first.getByText('Restore copy').tap();
 await panel.waitFor({state:'hidden'});
 assert.equal(await body.inputValue(),'My first draft');
 await page.locator('#replying-text').getByText('reaction',{exact:true}).waitFor();
 await page.locator('#attach-list').getByText('first.txt',{exact:true}).waitFor();
 await trigger.tap();
 await first.getByText('Delete…').tap();
 await first.getByText('Keep',{exact:true}).tap();
 await first.getByText('Delete…').tap();
 await first.getByText('Delete stash',{exact:true}).tap();
 await first.waitFor({state:'detached'});
 await button('Close').tap();
 assert.equal(await body.inputValue(),'My first draft');
 await body.press('Control+s');await done();
 const stored=await page.evaluate(async()=>{
  const read=request=>new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  const db=await read(indexedDB.open('agentnet.stashes'));
  const rows=await read(db.transaction('entries').objectStore('entries').getAll());
  const {scope,id,data}=rows.find(r=>r.data.draft.text==='My first draft');
  const [file]=await read(db.transaction('files').objectStore('files').get([scope,id]));db.close();
  return {bytes:[...new Uint8Array(await file.bytes.arrayBuffer())],quote:data.draft.reply.fragment,count:rows.length,uploads:fixture.uploads.length,writes:fixture.writes.length};
 });
 assert.deepEqual(stored,{bytes:[3,7,42,0,251],quote:{text:'reaction',at:6,len:8,to:'1'.repeat(32)},count:3,uploads:0,writes:0});
}));

test('MEL-973 Classic preserves newer input and refuses stale or failed storage',()=>classicFixture({},async page=>{
 await page.evaluate(()=>fixture.open('c'.repeat(64)));
 const body=page.locator('#body'),status=page.locator('#stash-status'), trigger=page.locator('#stashes');
 await body.fill('Keep this text');
 assert(await body.evaluate(n=>{
  const press=extra=>n.dispatchEvent(new KeyboardEvent('keydown',{key:'s',code:'KeyS',ctrlKey:true,bubbles:true,cancelable:true,...extra}));
  return press({altKey:true})&&press({shiftKey:true})&&press({metaKey:true})&&press({isComposing:true});
 }));
 await page.evaluate(()=>{
  const real=IDBFactory.prototype.open;
  IDBFactory.prototype.open=function(...args){
   if(args[0]!=='agentnet.stashes')return real.apply(this,args);
   if(fixture.refuse)throw Error('Storage unavailable');
   if(!fixture.hold)return real.apply(this,args);
   const proxy={};
   fixture.release=()=>{
    fixture.hold=false;
    const request=real.apply(this,args);
    request.onupgradeneeded=()=>{proxy.result=request.result;proxy.onupgradeneeded();};
    request.onsuccess=()=>{proxy.result=request.result;proxy.onsuccess();};
   };
   return proxy;
  };
  fixture.refuse=true;
 });
 await body.press('Control+s');await status.filter({hasText:'Storage unavailable'}).waitFor();
 assert.equal(await body.inputValue(),'Keep this text');
 await page.evaluate(()=>{fixture.refuse=false;fixture.hold=true;});
 await body.press('Control+s');
 await status.filter({hasText:'Stashing message…'}).waitFor();
 await body.press('Control+s');
 await body.fill('Newer message');await page.evaluate(()=>fixture.release());
 await status.filter({hasText:'current draft was kept'}).waitFor();
 assert.equal(await body.inputValue(),'Newer message');
 await body.fill('');await trigger.click();
 const panel=page.locator('.stash-panel');
 await panel.getByText('Keep this text',{exact:true}).waitFor();
 assert.equal(await panel.locator('li').count(),1);
 await page.evaluate(()=>{fixture.hold=true;});
 await panel.getByText('Restore copy').click();
 await body.evaluate(n=>{n.value='Newer text while restoring';n.dispatchEvent(new Event('input',{bubbles:true}));fixture.release();});
 await panel.getByText('The composer changed.',{exact:false}).waitFor();
 await panel.getByText('Close',{exact:true}).click();
 assert.equal(await body.inputValue(),'Newer text while restoring');
 await page.evaluate(()=>{fixture.hold=true;});
 await body.press('Control+s');
 await page.evaluate(()=>{fixture.stashFixture.host.workspace.handle='changed';fixture.release();});
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
 assert.equal(await body.inputValue(),'Newer text while restoring');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
}));

test('MEL-973 Classic isolates chats, topic, workspace, device and exact agent',()=>classicFixture({},async page=>{
 await page.evaluate(()=>{
  const {chat}=fixture.stashFixture;
  fixture.addTopic();
  chat.agents=[{pid:'4'.repeat(32),host:{...chat.peer},agent_id:'5'.repeat(32),can_ask:true,state:'active',
   inviter:chat.peer,tasks_from:[],shared:[],missing:0}];
  fixture.open('c'.repeat(64));
 });
 const body=page.locator('#body'), trigger=page.locator('#stashes'), panel=page.locator('.stash-panel');
 const empty=async()=>{
  await trigger.click();await panel.getByText(/No stashes here yet/).waitFor();
  await panel.getByText('Close',{exact:true}).click();
 };
 await page.getByRole('button',{name:'Existing destination'}).click();
 await page.locator('#mention-button').click();
 await page.locator('#mentions button').first().click();
 await body.press('End');await body.pressSequentially('Exact agent target');
 const text=await body.inputValue();
 await body.press('Control+s');
 await page.locator('#stash-status').filter({hasText:'Message stashed on this device.'}).waitFor();
 await page.getByRole('button',{name:'Main flow',exact:true}).click();await empty();
 await page.getByRole('button',{name:'Existing destination'}).click();
 await page.evaluate(()=>{fixture.stashFixture.host.workspace.realm='alternate';});await empty();
 await page.evaluate(()=>{fixture.stashFixture.host.workspace.realm='';fixture.stashFixture.host.workspace.endpoint='different';});await empty();
 await page.evaluate(()=>{fixture.stashFixture.host.workspace.endpoint='';fixture.stashFixture.me.fingerprint='other-key';fixture.refresh();});
 await page.waitForFunction(()=>fixture.dmReads>=2);
 await empty();
 await page.evaluate(()=>{fixture.stashFixture.me.fingerprint='11111111-11111111-11111111-11111111';fixture.stashFixture.chat.agents[0].agent_id='6'.repeat(32);fixture.refresh();});
 await page.waitForFunction(()=>fixture.dmReads>=3);
 await trigger.click();await panel.getByText('Restore copy').click();
 await panel.getByText(/recipient or reply changed/).waitFor();
 assert.equal(await body.inputValue(),'');
 await panel.getByText('Close',{exact:true}).click();
 await page.evaluate(()=>{
  const {chat}=fixture.stashFixture;
  chat.agents[0].agent_id='5'.repeat(32);
  chat.agents.push({...chat.agents[0],pid:'7'.repeat(32),agent_id:'8'.repeat(32)});
  chat.peer.devices=[{address:'briar/new',fingerprint:'33333333-33333333-33333333-33333333'}];
  fixture.refresh();
 });
 await page.waitForFunction(()=>fixture.dmReads>=4);
 await trigger.click();await panel.getByText('Restore copy').click();
 await panel.waitFor({state:'hidden'});
 assert.equal(await body.inputValue(),text);
 await page.locator('#agent-target .mentioned-person').waitFor();
 assert.deepEqual(await page.evaluate(()=>fixture.stashFixture.requests),[]);
 await page.evaluate(()=>fixture.open('d'.repeat(64)));
 await page.getByText('Same ID in another chat',{exact:true}).waitFor();await empty();
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
}));

for(const android of [false,true])test('MEL-905 Classic tap, hold and drag on original text '+(android?'Android bridge':'mobile web'),()=>
 classicFixture({isMobile:true,hasTouch:true,viewport:{width:390,height:800}},async page=>{
  await page.evaluate(()=>{fixture.open('c'.repeat(64));fixture.incoming('Again **here** and **here** now!');});
  const row=page.locator('#m-'+'2'.repeat(32)),words=row.locator('[data-quote-root]'),overlay=page.locator('.inline-quote');
  await words.waitFor();
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at?[at]:[]});
  const point=which=>words.evaluate((n,which)=>{
   const range=document.createRange();
   const second=n.querySelectorAll('strong')[1];
   if(which==='here')range.selectNodeContents(second);
   else range.selectNodeContents(second.nextSibling);
   const r=range.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
  },which);
  await words.tap();
  await overlay.getByText('Hold and drag to select text').waitFor({timeout:1100});
  await touch('touchStart',await point('here'));
  await overlay.locator('.quote-highlight').first().waitFor({timeout:1100});
  await touch('touchMove',await point('now'));
  await touch('touchEnd');
  const quote=overlay.getByRole('button',{name:'Quote',exact:true});
  await quote.waitFor({timeout:1100});
  assert.equal(await row.locator('.msg-menu[open]').count(),0);
  assert.equal(await page.locator('#dialog[open]').count(),0);
  for(const edge of ['start','end']){
   const handle=await overlay.locator('[data-quote-handle='+edge+']').boundingBox();
   const delta=await words.evaluate((n,edge)=>{
    const second=n.querySelectorAll('strong')[1],r=document.createRange();
    const node=edge==='start'?second.firstChild:second.nextSibling;
    r.setStart(node,edge==='start'?0:3);r.setEnd(node,edge==='start'?1:4);
    return r.getBoundingClientRect().width*(edge==='start'?1:-1);
   },edge);
   const at={x:handle.x+handle.width/2,y:handle.y+handle.height/2};
   await touch('touchStart',at);
   await touch('touchMove',{x:at.x+delta,y:at.y});
   await touch('touchEnd');
   await quote.waitFor({timeout:1100});
  }
  await quote.tap();
  await page.locator('#replying-text').waitFor();
  assert.equal(await page.locator('#replying-text').textContent(),'ere no');
  assert.equal(await page.evaluate(()=>fixture.writes.length),0);
  await page.locator('#body').fill('Reply');
  await page.locator('#send').tap();
  await page.waitForFunction(()=>fixture.writes.length===1);
  assert.equal(await page.evaluate(()=>fixture.writes[0].body.body),'> **ere** no\n> [](agentnet:quote/v1/'+'2'.repeat(32)+'/16/6)\n\nReply');
  await cdp.detach();
 },!android));

test('MEL-973 DM parent and recipient must match, only outgoing logical IDs can follow a new copy',()=>classicFixture({},async page=>{
 const physical='1'.repeat(32);
 await page.evaluate(()=>{
  const {chat,me}=fixture.stashFixture;
  chat.kind='dm';chat.members=[];
  Object.assign(chat.messages[0],{dir:'out',from:me.address,author:me.label});
  fixture.open(chat.id);
 });
 const body=page.locator('#body'),trigger=page.locator('#stashes'),panel=page.locator('.stash-panel');
 await page.locator('#m-'+physical+' [data-quote-root]').click({button:'right'});
 await page.locator('.msg-menu').getByRole('button',{name:'Reply',exact:true}).click();
 await body.fill('Reply kept');await body.press('Control+s');
 await page.locator('#stash-status').filter({hasText:'Message stashed on this device.'}).waitFor();
 const change=async(dir,key)=>{
  await page.evaluate(({dir,key})=>{
   const {chat}=fixture.stashFixture;
   chat.peer.fingerprint=key;
   fixture.message({dir,id:(dir==='in'?'4':key.startsWith('3')?'5':'6').repeat(32)});
  },{dir,key});
  await page.locator('#m-'+(dir==='in'?'4':key.startsWith('3')?'5':'6').repeat(32)).waitFor();
  await trigger.click();await panel.getByText('Reply kept',{exact:true}).waitFor();
  await panel.getByText('Restore copy').click();
 };
 const original='22222222-22222222-22222222-22222222';
 for(const [dir,key] of [['in',original],['out','33333333-33333333-33333333-33333333']]){
  await change(dir,key);
  await panel.locator('[role=alert]').filter({hasText:/unavailable|changed/}).waitFor();
  assert.equal(await body.inputValue(),'');
  assert(await panel.getByText('Delete…',{exact:true}).isVisible());
  await panel.getByText('Close',{exact:true}).click();
 }
 await change('out',original);
 await panel.waitFor({state:'hidden'});
 assert.equal(await body.inputValue(),'Reply kept');
 assert(await page.locator('#replying').isVisible());
 assert.deepEqual(await page.evaluate(()=>fixture.stashFixture.requests),[]);
}));

test('MEL-905 armed text yields to a scroll before hold',()=>classicFixture({isMobile:true,hasTouch:true,viewport:{width:390,height:800}},async page=>{
 await page.evaluate(()=>{fixture.addHistory(30);fixture.open('c'.repeat(64));});
 const timeline=page.locator('#timeline');
 const text=page.locator('[data-quote-root]').nth(14);
 await text.evaluate(n=>n.scrollIntoView({block:'center'}));
 await text.tap();
 await page.getByText('Hold and drag to select text').waitFor();
 const y=await timeline.evaluate(n=>n.scrollTop),box=await text.boundingBox();
 const cdp=await page.context().newCDPSession(page);
 for(const [type,dy] of [['touchStart',0],['touchMove',-45],['touchMove',-125],['touchEnd',0]])
  await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+12,y:box.y+10+dy}]});
 await page.waitForFunction(before=>document.querySelector('#skin').shadowRoot.querySelector('#timeline').scrollTop>before+20,y,{timeout:1100});
 assert.equal(await page.locator('.inline-quote,.msg-menu[open]').count(),0);
 await cdp.detach();
}));

async function deviceRequest(page, options={}) {
 const id='7'.repeat(32);
 await page.evaluate(({id,options})=>{
  const {me,chat}=fixture.stashFixture,peer=chat.peer;
  fixture.device={id,peer:peer.address,key:{pinned:peer.fingerprint,pending:options.pending},topic:{id,title:'Inventory'},
   messages:[{id,kind:'question',dir:'in',from:peer.address,from_key:peer.fingerprint,to:me.address,
    author:{label:peer.label},body:'Check **warehouse** count',at:'2026-10-28T10:02:00Z',
    actions:options.actions||['reply'],can:[],files:[]}]};
  if(options.localHost){
   Object.assign(fixture.device.topic,{agent_host:me.address,agent_key:me.fingerprint});
   fixture.device.agent_host_key={pinned:me.fingerprint};
   fixture.device.messages[0].kind='message';
  }
  fixture.openMessage(id,{dir:'in'});
 },{id,options});
 const row=page.locator('#m-'+id);
 await row.locator('[data-quote-root]').waitFor();
 return row;
}
async function desktopAnswerQuote(row) {
 const word=row.locator('strong').first(),menu=row.locator('.msg-menu');
 await word.evaluate(n=>{
  const s=n.getRootNode().getSelection(),r=document.createRange();
  r.selectNodeContents(n);s.removeAllRanges();s.addRange(r);
 });
 await word.click({button:'right'});
 await menu.getByRole('button',{name:'Quote and Reply',exact:true}).waitFor();
 assert.equal(await menu.getByRole('button',{name:'Reply',exact:true}).count(),0);
 await menu.getByRole('button',{name:'Quote and Reply',exact:true}).click();
}

test('MEL-905 Classic device quote preserves typed answer through stash, pending and failure, no parent marker',()=>classicFixture({},async page=>{
 const row=await deviceRequest(page),body=page.locator('#body'),panel=page.locator('.stash-panel');
 await body.fill('Stock checked');
 await desktopAnswerQuote(row);
 assert.equal(await page.locator('#replying-label').textContent(),'Answering');
 assert.equal(await page.locator('#replying-text').textContent(),'warehouse');
 assert.equal(await body.inputValue(),'Stock checked');
 await body.press('Control+s');
 await page.locator('#stash-status').filter({hasText:'Message stashed'}).waitFor();
 assert.equal(await body.inputValue(),'');
 await page.locator('#stashes').click();
 await panel.getByText('Quote and answer',{exact:true}).waitFor();
 await panel.getByText('Restore copy').click();
 await panel.waitFor({state:'hidden'});
 assert.equal(await body.inputValue(),'Stock checked');
 assert.equal(await page.locator('#replying-text').textContent(),'warehouse');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 await page.locator('#send').click();
 await page.waitForFunction(()=>fixture.writes.length===1);
 const [request]=await page.evaluate(()=>fixture.writes.map(({p,body})=>({p,body})));
 assert.equal(request.p,'/api/act');
 assert.deepEqual(request.body,{do:'reply',id:'7'.repeat(32),send_id:request.body.send_id,body:'> **warehouse**\n\nStock checked'});
 assert.equal(await body.inputValue(),'');
 assert.match(await page.locator('.msg.out .body').innerText(),/warehouse.*Stock checked/s);
 await page.evaluate(()=>fixture.writes[0].reject(Error('Test refusal')));
 await page.locator('#compose-error').filter({hasText:'Test refusal'}).waitFor();
 assert.equal(await body.inputValue(),'Stock checked');
 assert.equal(await page.locator('#replying-text').textContent(),'warehouse');
 assert.deepEqual(await page.evaluate(()=>fixture.stashFixture.requests),[]);
}));

test('MEL-905 Classic device tap and drag and Select text use Answering only',()=>classicFixture(
 {isMobile:true,hasTouch:true,viewport:{width:390,height:800}},async page=>{
 const row=await deviceRequest(page),words=row.locator('[data-quote-root]'),body=page.locator('#body');
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at?[at]:[]});
 const point=end=>words.evaluate((n,end)=>{
  const r=document.createRange(),word=n.querySelector('strong');
  r.selectNodeContents(end?word.nextSibling:word);
  const box=r.getBoundingClientRect();
  return {x:box.x+box.width/2,y:box.y+box.height/2};
 },end);
 await words.tap();
 await page.getByText('Hold and drag to select text').waitFor();
 await touch('touchStart',await point(false));
 await page.locator('.quote-highlight').first().waitFor({timeout:1100});
 await touch('touchMove',await point(true));
 await touch('touchEnd');
 await page.locator('.inline-quote').getByText('Quote',{exact:true}).tap();
 assert.equal(await page.locator('#replying-label').textContent(),'Answering');
 assert.equal(await page.locator('#replying-text').textContent(),'warehouse count');
 await body.fill('Stock checked');
 await touch('touchStart',await point(false));
 await row.getByText('Select text',{exact:true}).waitFor({timeout:1100});
 await touch('touchEnd');
 await row.getByText('Select text',{exact:true}).tap();
 await page.locator('.quote-words').getByText('count',{exact:true}).tap();
 await page.locator('#dialog-ok').tap();
 assert.equal(await body.inputValue(),'Stock checked');
 assert.equal(await page.locator('#replying-text').textContent(),'count');
 await body.fill('  ');await page.locator('#send').tap();
 await page.locator('#compose-error').filter({hasText:'Write an answer'}).waitFor();
 assert.equal(await page.locator('#replying-text').textContent(),'count');
 await body.fill('Stock checked');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 await page.locator('#send').tap();
 await page.waitForFunction(()=>fixture.writes.length===1);
 assert.equal(await page.evaluate(()=>fixture.writes[0].body.body),'> count\n\nStock checked');
 await row.locator('.acts button').getByText('Reply',{exact:true}).tap();
 assert(await page.locator('#replying').isHidden());
 assert.equal(await page.evaluate(()=>fixture.writes.length),1);
 await page.evaluate(()=>fixture.writes[0].resolve({note:'Saved'}));
 await cdp.detach();
}));

test('MEL-905 Classic device refuses pending keys, missing rights, edited stashes and revoked answers',()=>classicFixture({},async page=>{
 const row=await deviceRequest(page,{pending:'unverified'}),body=page.locator('#body');
 const change=async (patch,pending='')=>{
  const old=await row.locator('.bubble').elementHandle();
  await page.evaluate(({patch,pending})=>{
   fixture.device.key.pending=pending;
   Object.assign(fixture.device.messages[0],patch);
   fixture.refresh();
  },{patch,pending});
  await old.waitForElementState('hidden');
 };
 const unavailable=async()=>{
  await row.locator('strong').click({button:'right'});
  await row.locator('.msg-menu[open]').waitFor();
  assert.equal(await row.locator('.msg-menu').getByText(/^(Reply|Quote and Reply|Select text)$/).count(),0);
  await page.keyboard.press('Escape');
 };
 await unavailable();
 await change({actions:[]});
 await unavailable();
 await change({actions:['reply']});
 await desktopAnswerQuote(row);
 await body.fill('Original answer');
 await body.press('Control+s');
 await page.locator('#stash-status').filter({hasText:'Message stashed'}).waitFor();
 await change({revision:1,body:'Recount **warehouse** tomorrow'});
 const panel=page.locator('.stash-panel');
 await page.locator('#stashes').click();
 await panel.getByText('Restore copy').click();
 await panel.getByRole('alert').filter({hasText:/unavailable|changed/}).waitFor();
 assert.equal(await body.inputValue(),'');
 await panel.getByText('Close',{exact:true}).click();
 await desktopAnswerQuote(row);
 await body.fill('New answer');
 await change({actions:[]});
 await page.locator('#send').click();
 await page.locator('#compose-error').filter({hasText:/cannot be answered/}).waitFor();
 assert.equal(await body.inputValue(),'New answer');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 assert.deepEqual(await page.evaluate(()=>fixture.stashFixture.requests),[]);
}));

test('MEL-905 Classic device rechecks a quoted answer when an earlier answer releases the queue',()=>classicFixture({},async page=>{
 const first=await deviceRequest(page),second=page.locator('#m-'+'8'.repeat(32));
 await page.evaluate(()=>{
  const messages=fixture.device.messages;
  messages.push({...messages[0],id:'8'.repeat(32),body:'Check **inventory** again'});
  fixture.refresh();
 });
 await second.waitFor();
 const body=page.locator('#body'),send=page.locator('#send');
 await first.locator('.acts button').getByText('Reply',{exact:true}).click();
 await body.fill('First answer');
 await send.click();
 await page.waitForFunction(()=>fixture.writes.length===1);
 assert.equal(await page.evaluate(()=>fixture.writes[0].body.body),'First answer');
 await desktopAnswerQuote(second);
 await body.fill('Second answer');
 await send.click();
 await page.locator('.msg.out').nth(1).waitFor();
 const old=await second.locator('.bubble').elementHandle();
 await page.evaluate(()=>{fixture.device.messages[1].actions=[];fixture.refresh();});
 await old.waitForElementState('hidden');
 await page.evaluate(()=>fixture.writes[0].resolve({note:'Saved'}));
 await page.locator('#compose-error').filter({hasText:'while your answer was waiting'}).waitFor();
 assert.equal(await body.inputValue(),'Second answer');
 assert.equal(await page.locator('#replying-text').textContent(),'inventory');
 assert.equal(await page.evaluate(()=>fixture.writes.length),1);
}));

for (const touch of [false,true]) test('MEL-976 Classic agent edits are links only '+(touch?'group topic touch':'DM desktop'),()=>
 classicFixture(touch?{isMobile:true,hasTouch:true,viewport:{width:390,height:800}}:{},async page=>{
  const header='> Check\n> [](agentnet:quote/v1/'+'1'.repeat(32)+'/0/5)\n\n';
  const original='Hi [@Briar](agentnet:person/'+'b'.repeat(32)+') [@Old](agentnet:agent/'+'6'.repeat(32)+')';
  await page.evaluate(({touch,body})=>{
   const {chat,me}=fixture.stashFixture;
   if(touch)fixture.addTopic();else {delete chat.kind;chat.members=[];}
   const topic=touch?'7'.repeat(32):'';
   if(touch)chat.guests=['Fern','Other'].map((label,i)=>({pid:(i?'e':'f').repeat(32),state:'active',topic:i?'8'.repeat(32):topic,
    host:{...chat.peer,label,person:(i?'7':'6').repeat(32),address:label+'/desk'},inviter:me,shared:[],missing:0}));
   fixture.holdEdit=true;
   chat.agents=[{pid:'4'.repeat(32),host:{...chat.peer},agent_id:'5'.repeat(32),can_ask:true,state:'active',
    topic:topic||null,inviter:chat.peer,tasks_from:[],shared:[],missing:0}];
   const root=chat.messages[0];
   Object.assign(root,{body:'Check inventory',topic});
   chat.messages.push({...root,id:'2'.repeat(32),lid:'2'.repeat(32),reply_to:root.id,quote:root.id,body,
    dir:'out',from:me.address,author:me.label,can:['edit'],attachments:[{name:'invoice.pdf',size:83}]});
   if(touch)fixture.openMessage('2'.repeat(32),{conv:chat.id,dir:'out'});else fixture.open(chat.id);
  },{touch,body:header+original});
  const row=page.locator('#m-'+'2'.repeat(32)),edit=row.locator('.edit-box'),field=edit.locator('textarea');
  const body=page.locator('#body'),bottom=page.locator('#mention-button'),options=edit.locator('.edit-mentions');
  const choose=button=>touch?button.tap():button.click();
  await row.waitFor();
  await body.fill('Independent draft');
  await row.locator('.msg-menu summary').focus();
  await page.keyboard.press('Enter');
  await choose(row.getByText('Edit',{exact:true}));
  await field.press('End');await field.press('Space');
  const note=edit.getByText('This mention only links to the agent. It won’t start or rerun work.',{exact:true});
  await note.waitFor();
  assert.equal(await field.inputValue(),'Hi @Briar @Old ');
  assert.match(await edit.locator('.edit-files').innerText(),/invoice.pdf/);
  await body.focus();await body.press('Control+Digit2');
  assert(await body.evaluate(n=>n.getRootNode().activeElement===n));
  assert(await options.isHidden());
  await choose(bottom);
  await options.waitFor();
  assert(await page.locator('#mentions').isHidden());
  assert.equal(await options.locator('button').count(),touch?3:2);
  if(touch)assert(await options.getByRole('button',{name:/Mention Fern, /}).isVisible());
  await choose(options.getByRole('button',{name:/Mention Briar, /}));
  if(touch)await edit.getByLabel('Mention someone in edit').tap();
  else {
   for (const mod of ['ctrlKey','metaKey']) {
    assert(await field.evaluate((n,mod)=>!n.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit2',key:'і',[mod]:true,bubbles:true,cancelable:true})),mod));
    await options.waitFor();await field.press('Escape');
   }
   await field.pressSequentially('@assi');
  }
  const agent=options.locator('button[title*="participation '+ '4'.repeat(32)+'"]');
  await agent.waitFor();
  const name=await agent.evaluate(n=>n.firstChild.textContent.slice(1));
  if(touch)await agent.tap();else await field.press('Enter');
  await note.waitFor();
  assert.equal(await field.inputValue(),'Hi @Briar @Old @Briar @'+name+' ');
  assert.equal(await body.inputValue(),'Independent draft');
  assert.equal(await page.locator('#agent-target .mentioned-person').count(),0);
  await choose(edit.getByText('Save',{exact:true}));
  await page.waitForFunction(()=>fixture.resumeEdit!==undefined);
  await choose(bottom);
  assert(await options.isHidden());assert(await page.locator('#mentions').isHidden());
  await page.evaluate(()=>fixture.resumeEdit());
  const {controls,requests,uploads,writes}=await page.evaluate(()=>({controls:fixture.controls,requests:fixture.stashFixture.requests,uploads:fixture.uploads,writes:fixture.writes.length}));
  assert.equal(controls[0].p,'/api/message/edit');
  assert.equal(controls[0].b.text,header+original+' [@Briar](agentnet:person/'+'b'.repeat(32)+') [@'+name+'](agentnet:agent/'+'4'.repeat(32)+')');
  for(const k of ['files','pid','agent_id','target'])assert(!Object.hasOwn(controls[0].b,k));
  assert.deepEqual({requests,uploads,writes},{requests:[],uploads:[],writes:0});
  assert.equal(await body.inputValue(),'Independent draft');
  await edit.waitFor({state:'hidden'});await choose(bottom);
  await page.locator('#mentions').waitFor();
 }));

test('MEL-964 Classic muted dismissal on host and incoming peer execution, other failures unchanged',()=>classicFixture({},async page=>{
 const detail='not run: the agent left the chat', text='Not run: the agent left the chat';
 await page.evaluate(detail=>{
  fixture.open('c'.repeat(64));
  fixture.message({dir:'in',kind:'question',pid:'4'.repeat(32),state:'not_run',detail,attempts:0,state_text:'Waiting for approval'});
 },detail);
 const row=page.locator('#m-'+'1'.repeat(32)),line=row.locator('.foot .exec');
 const check=async()=>{
  await line.filter({hasText:text}).waitFor();
  assert.equal(await line.innerText(),text);
  assert(!/Waiting for approval|not run: the agent left the chat/.test(await row.innerText()));
  assert(await line.evaluate(n=>getComputedStyle(n).color===getComputedStyle(n.parentElement).color));
 };
 await check();
 await page.evaluate(detail=>fixture.message({detail:'',job_detail:detail,actions:['accept','decline'],exec:{state:'awaiting'},body:'Old approval'}),detail);
 await row.getByText('Old approval',{exact:true}).waitFor();await check();
 assert.equal(await row.locator('.decide').count(),0);
 await page.evaluate(detail=>fixture.message({dir:'out',actions:[],state:'',job_detail:detail,exec:{state:'not_run',host:fixture.stashFixture.me.address},body:'Own request'}),detail);
 await row.getByText('Own request',{exact:true}).waitFor();await check();
 await page.evaluate(detail=>fixture.message({dir:'in',replica:true,detail:'',state:'',exec:{state:'not_run',attempt:0,detail,host:'other/desk'},job_detail:detail,body:'Peer request'}),detail);
 await row.getByText('Peer request',{exact:true}).waitFor();
 await check();
 for(const [i,patch] of [{replica:true,exec:{state:'awaiting'}},{dir:'out',exec:{state:'not_run',host:'other/desk'}},{kind:'message'},{pid:''},{excerpt_pid:'copy'},{attempts:1},{exec:{state:'not_run',detail,attempt:1}}].entries()){
  const body='Not terminal '+i;
  await page.evaluate(({patch,body,detail})=>fixture.message({body,dir:'in',kind:'question',pid:'4'.repeat(32),excerpt_pid:'',replica:false,
   attempts:0,exec:null,state:'not_run',state_text:'',job_detail:detail,...patch}),{patch,body,detail});
  await row.getByText(body,{exact:true}).waitFor();
  assert(!(await row.innerText()).toLowerCase().includes('the agent left the chat'));
 }
 await page.evaluate(()=>fixture.message({job_detail:'',exec:{state:'failed',detail:'Unable to complete',host:'other/desk'},state_text:''}));
 await row.locator('.exec.failed').waitFor();
 assert.match(await line.innerText(),/Failed there.*Unable to complete/);
 assert(await line.evaluate(n=>getComputedStyle(n).color!==getComputedStyle(n.parentElement).color));
}));

test('MEL-905 Classic touch cancels with Back and Escape and shortens an oversized range in place',()=>classicFixture(
 {isMobile:true,hasTouch:true,viewport:{width:700,height:1260}},async page=>{
 const text='**Begin** '+'unit '.repeat(180)+'**before** '+'more '.repeat(28)+'**finish**';
 await page.evaluate(text=>{fixture.open('c'.repeat(64));fixture.message({body:text});},text);
 const row=page.locator('#m-'+'1'.repeat(32)),words=row.locator('strong'),body=page.locator('#body');
 const panel=page.locator('.inline-quote'),quote=panel.getByRole('button',{name:'Quote',exact:true});
 await words.first().waitFor();
 await body.fill('Unsent');
 await words.first().tap();await panel.waitFor();
 assert(await page.evaluate(()=>fixture.back()));
 await panel.waitFor({state:'detached'});
 assert(await row.isVisible());assert(await body.isVisible());
 await words.first().tap();await panel.waitFor();
 await page.evaluate(()=>{
  window.addEventListener('keydown',e=>fixture.escape=e,{capture:true,once:true});
  window.addEventListener('keydown',()=>fixture.bubbled=true,{once:true});
 });
 await page.keyboard.press('Escape');
 await panel.waitFor({state:'detached'});
 assert(await page.evaluate(()=>fixture.escape.defaultPrevented&&!fixture.bubbled));
 await words.first().tap();await panel.waitFor();
 await page.evaluate(()=>document.querySelector('#skin').shadowRoot.activeElement?.blur());
 assert(await page.evaluate(()=>document.activeElement===document.body));
 await page.keyboard.press('Escape');
 await panel.waitFor({state:'detached',timeout:1100});
 assert.equal(await body.inputValue(),'Unsent');
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
 const point=async (n,end=false)=>{
  const b=await words.nth(n).boundingBox();return {x:b.x+(end?b.width:b.width/2),y:b.y+b.height/2};
 };
 const first=await point(0);
 await words.first().tap();await panel.waitFor();
 await touch('touchStart',first);await touch('touchMove',{x:first.x+2,y:first.y+1});
 await panel.locator('.quote-highlight').first().waitFor({timeout:1100});
 await touch('touchMove',await point(2));await touch('touchEnd');
 await panel.getByText(/1,024/).waitFor();
 assert(await quote.isDisabled());
 const handle=panel.locator('[data-quote-handle=end]'),h=await handle.boundingBox();
 const from={x:h.x+h.width/2,y:h.y+h.height/2},finish=await point(2,true),before=await point(1,true);
 await touch('touchStart',from);await touch('touchMove',{x:from.x+before.x-finish.x,y:from.y+before.y-finish.y});await touch('touchEnd');
 assert(await quote.isEnabled());
 await quote.tap();
 assert.equal(await page.locator('#replying-text').textContent(),'Begin '+'unit '.repeat(180)+'before');
 assert.equal(await body.inputValue(),'Unsent');assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 await cdp.detach();
}));

test('MEL-905 Classic spoiler taps stay native and unsafe ranges have a separate reason',()=>classicFixture(
 {isMobile:true,hasTouch:true,viewport:{width:390,height:800}},async page=>{
 await page.evaluate(()=>{fixture.open('c'.repeat(64));fixture.message({body:'**From** ||private|| **to**'});});
 const row=page.locator('#m-'+'1'.repeat(32)),panel=page.locator('.inline-quote');
 await row.locator('.message-spoiler').tap();assert.equal(await panel.count(),0);
 const words=row.locator('strong'),first=await words.first().boundingBox(),last=await words.last().boundingBox();
 await words.first().tap();
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:first.x+5,y:first.y+8}]});
 await panel.locator('.quote-highlight').first().waitFor({timeout:1100});
 // The last position may only arrive in changedTouches on touchend.
 await words.first().evaluate((n,p)=>n.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true,
  changedTouches:[new Touch({target:n,identifier:1,clientX:p.x+5,clientY:p.y+8})]})),last);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await panel.getByText(/hidden text and shortened links/).waitFor();
 assert(await panel.getByRole('button',{name:'Quote'}).isDisabled());
 assert(await page.evaluate(()=>fixture.back()));
 assert(await row.isVisible());assert(await page.locator('#replying').isHidden());
 await cdp.detach();
}));

test('MEL-905 Classic corner keeps selection and Shift context menu stays native, no quote-only DM',()=>classicFixture({},async page=>{
 await page.evaluate(()=>{fixture.open('c'.repeat(64));fixture.message({body:'Pick **this** word',can:[]});});
 const row=page.locator('#m-'+'1'.repeat(32)),word=row.locator('strong'),menu=row.locator('.msg-menu');
 assert(await word.evaluate(n=>n.dispatchEvent(new MouseEvent('contextmenu',{shiftKey:true,bubbles:true,cancelable:true}))));
 assert.equal(await menu.evaluate(n=>n.open),false);
 await word.hover();
 await word.evaluate(n=>{
  const r=document.createRange(),sel=n.getRootNode().getSelection();
  r.selectNodeContents(n);sel.removeAllRanges();sel.addRange(r);
 });
 await row.locator('.tool-corner').click();
 assert(await menu.evaluate(n=>n.getRootNode().activeElement===n.querySelector('.menu-items button:not([hidden]):enabled')));
 await menu.getByText('Quote and Reply',{exact:true}).click();
 await page.locator('#body').fill('  ');await page.locator('#send').click();
 assert.equal(await page.locator('#replying-text').textContent(),'this');
 assert.match(await page.locator('#compose-error').textContent(),/Write a reply/);
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
}));

test('MEL-973 Classic plain topic keeps both original device and peer pins, never enables new sends',()=>classicFixture({},async page=>{
 const row=await deviceRequest(page,{actions:[],localHost:true}),body=page.locator('#body'),panel=page.locator('.stash-panel');
 await body.fill('Plain topic draft');await body.press('Meta+s');
 await page.locator('#stash-status').filter({hasText:'Message stashed'}).waitFor();
 assert.equal(await body.getAttribute('aria-keyshortcuts'),'Control+S Meta+S');
 for(const changed of ['agent pending','peer pending','peer changed','host changed','host mismatch','missing pin','restored']){
  await page.evaluate(changed=>{
   const {me,chat}=fixture.stashFixture,t=fixture.device;
   t.key={pinned:changed==='peer changed'?'another':chat.peer.fingerprint,pending:changed==='peer pending'};
   t.agent_host_key={pinned:changed==='missing pin'?'':changed==='host mismatch'?'another':me.fingerprint,pending:changed==='agent pending'};
   t.topic.agent_host=changed==='host changed'?'atlas/other':me.address;
   t.messages[0].body=changed;fixture.refresh();
  },changed);
  await row.getByText(changed,{exact:true}).waitFor();
  await page.locator('#stashes').click();await panel.getByText('Restore copy').click();
  if(changed==='restored')break;
  await panel.getByRole('alert').filter({hasText:/unavailable|changed/}).waitFor();
  assert.equal(await body.inputValue(),'');await panel.getByText('Close',{exact:true}).click();
 }
 await panel.waitFor({state:'hidden'});assert.equal(await body.inputValue(),'Plain topic draft');
 await page.locator('#send').click();await page.locator('#compose-error').filter({hasText:'read only'}).waitFor();
 assert.deepEqual(await page.evaluate(()=>fixture.stashFixture.requests),[]);
}));

test('MEL-973 Classic devices-only peer and guest pins remain bound to exact addresses',()=>classicFixture({},async page=>{
 await page.evaluate(()=>{
  const {chat}=fixture.stashFixture;
  delete chat.kind;chat.members=[];
  const {address,fingerprint}=chat.peer;
  chat.peer.devices=[{address,fingerprint}];delete chat.peer.fingerprint;
  chat.guests=[{pid:'8'.repeat(32),state:'active',host:{person:'f'.repeat(32),label:'Fern',address:'fern/desk',state:'pinned',
   devices:[{address:'fern/desk',fingerprint:'guest-key'}]},inviter:chat.peer,shared:[],missing:0}];
  fixture.pins=structuredClone({peer:chat.peer,host:chat.guests[0].host});
  fixture.open(chat.id);
 });
 const body=page.locator('#body'),panel=page.locator('.stash-panel');
 await body.fill('Private draft');await body.press('Control+s');
 await page.locator('#stash-status').filter({hasText:'Message stashed'}).waitFor();
 for(const change of ['peer device','guest address','guest device','guest trust','guest audience','same audience']){
  await page.evaluate(change=>{
   const {chat}=fixture.stashFixture,g=chat.guests[0],{peer,host}=structuredClone(fixture.pins);
   if(change==='peer device')peer.devices[0].address='briar/other';
   if(change==='guest address')host.devices[0].address=host.address='fern/other';
   if(change==='guest device')host.devices[0].fingerprint='another';
   if(change==='guest trust')host.state='pending';
   Object.assign(chat.peer,peer);g.host=host;g.audience_pending=change==='guest audience';
   fixture.message({body:change});
  },change);
  await page.locator('#m-'+'1'.repeat(32)).getByText(change,{exact:true}).waitFor();
  await page.locator('#stashes').click();await panel.getByText('Restore copy').click();
  if(change==='same audience')break;
  await panel.getByRole('alert').filter({hasText:/unavailable|changed/}).waitFor();
  assert.equal(await body.inputValue(),'');await panel.getByText('Close',{exact:true}).click();
 }
 await panel.waitFor({state:'hidden'});assert.equal(await body.inputValue(),'Private draft');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
}));
