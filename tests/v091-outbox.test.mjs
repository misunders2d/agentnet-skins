import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
const root=path.resolve(import.meta.dirname,'..'),require=createRequire(import.meta.url);

// Exercise the actual adapter and exact discriminator without a browser. A
// ReminderView has no proven direction, including reminders on our own sends.
test('reminders resolve either stored direction through the actual entry adapter',async()=>{
 for(const skin of ['classic']){
  const source=fs.readFileSync(path.join(root,'skins',skin,'src/entry.mjs'),'utf8');
  const adapter=source.match(/async function openReminder\(r,current\) \{[\s\S]*?\n\}/)[0];
  const discriminator=source.match(/function messageTarget\(messages, ref\) \{[\s\S]*?\n\}/)[0];
  const listed=source.match(/function listedOutboxDM\(view\) \{[\s\S]*?\n\}/)[0];
  const make=new Function('api','currentHost','openDMMessage','openThread','state',discriminator+';'+listed+';'+adapter+';return openReminder;');
  for(const dir of ['out','in']){
   const original={id:dir==='out'?'a'.repeat(32):'b'.repeat(32),dir,topic:dir==='out'?'':'c'.repeat(32)},reminder={message:original.id,conv:'d'.repeat(64)};
   const view={id:reminder.conv,messages:[original]},calls=[];
   const state={overview:{dms:[]}};
   const open=make(async()=>view,{},(conv,ref,read,v)=>calls.push([conv,ref,read,v]),(id,msg)=>calls.push([id,msg]),state);
   await open(reminder,()=>true);
   assert.deepEqual(calls.shift(),[view.id,{id:original.id,conv:view.id},true,view],skin+' reminder opens exact '+dir+' original');
   await open(reminder,()=>false);
   original.deleted=true;assert.deepEqual(await open(reminder,()=>true),{deleted:true});
   original.deleted=false;view.id='e'.repeat(64);view.kind='group';
   await assert.rejects(open(reminder,()=>true),/unavailable/);
   assert.deepEqual(calls,[],'cancelled, deleted and mismatched targets never navigate');
   view.kind='dm';view.peer={person:'p'};
   assert.deepEqual(await open(reminder,()=>true),{unavailable:true},'no jump without a matching list entry');
   original.deleted=true;
   assert.deepEqual(await open(reminder,()=>true),{deleted:true},'the original can be deleted before the chat list catches up');
   view.frozen='Paused';await assert.rejects(open(reminder,()=>true),/unavailable/);
   delete view.frozen;original.deleted=false;
   const row={id:view.id,kind:'dm',peer:{person:'different'}};state.overview.dms.push(row);
   assert.deepEqual(await open(reminder,()=>true),{unavailable:true},'different person');
   row.peer=view.peer;view.messages=[];
   assert.deepEqual(await open(reminder,()=>true),{unavailable:true},'missing message');
   view.messages=[original];original.deleted=true;
   assert.deepEqual(await open(reminder,()=>true),{deleted:true});
   assert.equal(calls.length,0,'none opened the wrong chat');
   original.deleted=false;await open(reminder,()=>true);
   assert.deepEqual(calls.shift(),[view.id,{id:original.id,conv:view.id},true,view],'listed recovery with this exact message');
   delete view.kind;delete row.kind;
   await open(reminder,()=>true);
   assert.deepEqual(calls.shift(),[view.id,{id:original.id,conv:view.id},true,view],'browser DM without kind');
   view.topic={id:view.id};
   await open({message:original.id},()=>true);assert.deepEqual(calls,[[view.id,original.id]],'device reply opens its exact parent thread');
  }
 }
});

// Outbox is a filter of the chat list (owner, 2026-12-20): it sits with Grouped/Recent/Unread, not in the rail.
for(const skin of ['classic'])test(skin+' Outbox is a filter of the chat list',()=>{
 const source=fs.readFileSync(path.join(root,'skins',skin,'src/entry.mjs'),'utf8'),declaration=source.match(/function setupOutboxNav\(\) \{[\s\S]*?\n\}/)[0];
 let badges=0,renders=0;const state={overview:{}};
 const setup=new Function('el','updateOutboxBadge','state','rerenderContacts','let outboxFilter=null;'+declaration+';return ()=>{setupOutboxNav();return outboxFilter;};')((tag,props,...children)=>({tag,props,children}),()=>badges++,state,()=>renders++);
 const button=setup();assert.equal(button.props.id,'nav-outbox');assert.equal(button.props['data-chat-layout'],'outbox');assert.equal(button.children[0],'Outbox');assert.equal(badges,1);assert.equal(renders,1,'the chat list redraws with the filter');
 assert.equal(setup(),button,'mount setup remains idempotent');assert.equal(badges,1);
 assert.match(source,/\}, label\)\), outboxFilter\);/,'the Browse conversations group carries the Outbox filter');
});

test('standalone global Outbox keeps compact schedules, exact drafts and personal reminders',{skip:!process.env.AGENTNET_CHROMIUM},async t=>{
 const {chromium}=require(process.env.AGENTNET_PLAYWRIGHT||'playwright');
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}#skin{height:100vh}</style><div id="skin"></div>');return;}
  const match=/^\/(classic)\/([^/]+)$/.exec(u.pathname);if(!match){res.writeHead(404).end();return;}
  try{const [,skin,file]=match;let data=file==='manifest.mjs'?'export default '+fs.readFileSync(path.join(root,'skins',skin,'skin.json'),'utf8'):fs.readFileSync(path.join(root,'skins',skin,'src',file));
   if(file==='entry.mjs'){data=data.toString();const needle='const ready = start();';assert(data.includes(needle));data=data.replace(needle,'globalThis.fixture={'+(skin==='classic'?'showList,':'')+'state,setupOutboxNav,outboxDrafts,resumeOutboxDraft,keepDraft,openDM,openThread,openReminder,loadOverview,topicSelections,topicFresh,syncComposer,renderPending,push:()=>{for(const fn of contentSubscribers)fn();},setup:()=>{state.scheduleReady=true;syncScheduleControls();setupOutboxNav();},schedule:()=>scheduleUI};'+'const ready=Promise.resolve();');}
   res.setHeader('Content-Type',file.endsWith('.css')?'text/css':'text/javascript');res.end(data);
  }catch(e){res.writeHead(404).end(String(e));}
 });let browser;
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.AGENTNET_CHROMIUM,args:['--disable-gpu']});
  for(const skin of process.env.AGENTNET_OUTBOX_SKIN?[process.env.AGENTNET_OUTBOX_SKIN]:['classic'])for(const width of process.env.AGENTNET_OUTBOX_WIDTH?[Number(process.env.AGENTNET_OUTBOX_WIDTH)]:[1280,1024,390])await t.test(skin+' '+width,async()=>{
   const context=await browser.newContext({viewport:{width,height:844},hasTouch:width===390,reducedMotion:'reduce'}),page=await context.newPage(),errors=[],consoleMessages=[];page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.stack));page.on('console',m=>{if(['warning','error'].includes(m.type()))consoleMessages.push({type:m.type(),text:m.text(),location:m.location()});});
   try{await page.goto(origin);await page.evaluate(async skin=>{
    const shadow=document.querySelector('#skin').attachShadow({mode:'open'}),sheet=new CSSStyleSheet();sheet.replaceSync(await(await fetch('/'+skin+'/style.css')).text());shadow.adoptedStyleSheets=[sheet];const app=document.createElement('div');app.className='skin-root';shadow.append(app);window.app=app;
    const fp='11111111-11111111-11111111-11111111',key='22222222-22222222-22222222-22222222',person={person:'atlas',label:'Atlas',state:'self',address:'atlas/desk',devices:[]},peer={person:'briar',label:'Briar',address:'briar/desk',devices:[]};
    const conv='c'.repeat(64),second='d'.repeat(64),topic='e'.repeat(32),threadID='f'.repeat(32),agentID='a'.repeat(32),a={id:agentID,host:peer.address,host_key:key,label:'Build',harness:'pi'};
    const message=(id,body,t='')=>({id,dir:'in',kind:'message',body,topic:t,from:peer.address,from_key:key,to:person.address,at:'2026-10-20T09:00:00Z',actions:[],can:[],attachments:[],author:{label:'Briar'}});
    const dm={id:conv,kind:'dm',peer,members:[],agents:[],guests:[],topics:[{id:topic,title:'Invoice review',state:'active'}],messages:[message('1'.repeat(32),'Reminder exact original',topic)],created:'2026-10-20T09:00:00Z'};
    dm.messages.push({...message((19).toString(16).padStart(32,'0'),'Own sent reminder original'),dir:'out',from:person.address,from_key:fp,to:peer.address,author:{label:person.label}},{...message((20).toString(16).padStart(32,'0'),'Incoming reminder original',topic)});
    const thread={id:threadID,peer:peer.address,key:{pinned:key},topic:{id:threadID,title:'Pi exact thread',state:'active',agent_host:peer.address,agent_key:key,agent_id:agentID},messages:[{...message(threadID,'Original Pi task'),dir:'out',kind:'task',target:{address:peer.address,fingerprint:key,agent_id:agentID},from:person.address,from_key:fp,to:peer.address}]};
    const reminders=Array.from({length:20},(_,n)=>({message:(n+1).toString(16).padStart(32,'0'),conv,from:n===18?person.address:peer.address,title:'Personal reminder '+n,due:new Date(Date.now()+(n<3?-3600000:3600000)+n*1000).toISOString(),overdue:n<3}));
    window.f={conv,second,topic,threadID,agentID,dm,thread,agent:a,calls:[],subscribers:[],records:Array.from({length:220},(_,n)=>({id:(n+100).toString(16).padStart(32,'0'),conv:n%2?second:conv,topic:'',body:(n<20?'Pending message ':'History message ')+n,due:new Date(Date.now()+3600000+n*1000).toISOString(),timezone:'UTC',rev:1,state:n<20?'pending':'sent',audience:{persons:['briar'],pids:[]},files:[{name:'original.txt',size:3}]}))};
    f.overview={version:'fixture',me:{address:person.address,fingerprint:fp,agent:false},person,people:[peer],threads:[{id:threadID,peer:peer.address,title:'Pi exact thread',count:1,agent_host:peer.address,agent_key:key,agent_id:agentID}],dms:[{id:conv,peer,title:'Briar DM'},{id:second,peer:{...peer,label:'Other person'},title:'Other DM'}],review:[],quarantine:[],needs_you:[],held:[],links:[],reminders,remind:true,schedules:true,peers:[],agent_devices:[peer.address],files:{max_file:1048576,max_count:8}};
    const host={version:1,workspace:{id:'outbox-'+skin,handle:'fixed'},onOpen(){},listen(fn){f.subscribers.push(fn);return()=>{f.subscribers=f.subscribers.filter(x=>x!==fn);};},stage:async file=>{f.staged=file;return'opaque';},api:async(path,body)=>{
     f.calls.push({path,...body===undefined?{}:{body:structuredClone(body)}});const u=new URL(path,'http://fixture');
     if(f.holdPath===u.pathname){
      f.holdPath=null;await new Promise(resolve=>{f.release=resolve;});f.release=null;
     }
     if(body!==undefined){
      if(path==='/api/schedule/edit'){const r=f.records.find(x=>x.id===body.id);if(r.rev!==body.rev)throw Error('revision changed');Object.assign(r,body,{rev:r.rev+1});return structuredClone(r);}
      if(path==='/api/schedule/send_now'){const r=f.records.find(x=>x.id===body.id);if(r.rev!==body.rev)throw Error('revision changed');Object.assign(r,{rev:r.rev+1,state:'needs_review',detail:'The recipient has no verified device.'});return structuredClone(r);}
      if(path==='/api/schedule/create'){const r={...body,rev:1,state:'pending'};f.records.push(r);return structuredClone(r);}
      if(path==='/api/remind/done'||path==='/api/remind/cancel'){f.overview.reminders=f.overview.reminders.filter(x=>x.message!==body.id);return{note:'Reminder updated'};}
      if(path==='/api/act'||path==='/api/refresh')return{};throw Error('Unexpected write '+path);
     }
     if(u.pathname==='/api/schedules'){
      if(f.listUnavailable)throw Error('List unavailable');
      return structuredClone(u.searchParams.has('id')?f.records.find(x=>x.id===u.searchParams.get('id')):f.records.filter(r=>u.searchParams.get('all')==='1'||!['sent','cancelled'].includes(r.state)));
     }
     if(u.pathname==='/api/schedule/audience')return{persons:['briar'],pids:[]};
     if(u.pathname==='/api/dm'&&f.missing)throw Object.assign(Error('Not found'),{status:404});
     if(u.pathname==='/api/dm')return structuredClone(f.dm);
     if(u.pathname==='/api/thread')return structuredClone(f.thread);
     if(u.pathname==='/api/overview')return structuredClone(f.overview);
     if(u.pathname==='/api/agents')return{host:peer.address,agents:[{record:a,enabled:true}]};
     if(u.pathname==='/api/topics')return{topics:[thread.topic]};if(u.pathname==='/api/typing')return{enabled:false,supported:false,people:[]};if(path==='/api/teams')return{teams:[]};throw Error('Unexpected read '+path);
    }};
    const module=await import('/'+skin+'/entry.mjs');await module.mount(app,host);window.stopOutbox=()=>module.unmount(app);fixture.state.overview=structuredClone(f.overview);fixture.state.dmNames={[peer.address]:[a]};app.style.visibility='visible';fixture.setup();
    // Create two drafts through the actual keepDraft path, retaining File identity.
    await fixture.openThread(threadID,undefined,structuredClone(thread),true,true);
    if(skin==='classic'){
     const menu=app.querySelector('#m-'+threadID+' .msg-menu');
     if(!menu || fixture.state.dmData || fixture.state.thread!==threadID || [...menu.querySelectorAll('button')].some(b=>['Select text','Quote'].includes(b.textContent)))
      throw Error('Device thread must not use a DM quote parent');
    }
    app.querySelector('#body').value='Exact Pi draft';fixture.state.files=[{key:'thread-file',name:'pi.txt',size:2,file:new File(['pi'],'pi.txt')}];fixture.keepDraft();f.threadDraft=fixture.state.drafts[threadID];f.threadFile=f.threadDraft.files[0].file;
    await fixture.openDM(conv,structuredClone(dm),true,true);fixture.topicSelections[conv]=topic;fixture.topicFresh[conv]=false;app.querySelector('#body').value='Exact named-topic draft';fixture.state.files=[{key:'dm-file',name:'kept.txt',size:4,file:new File(['keep'],'kept.txt')}];fixture.keepDraft();f.dmDraft=fixture.state.drafts['dm:'+conv];f.dmFile=f.dmDraft.files[0].file;fixture.state.drafts['meta']={text:'',files:[],agent_id:agentID};fixture.setup();await fixture.loadOverview();f.calls=[];
   },skin);
   const open=async()=>{if(skin==='classic'&&width===390)await page.evaluate(()=>fixture.showList());await page.locator('#nav-outbox').click();await page.getByRole('dialog',{name:'Outbox',exact:true}).waitFor();};
   await open();const dialog=page.getByRole('dialog',{name:'Outbox',exact:true});
   const button=name=>dialog.getByRole('button',{name,exact:true});
   const capture=async name=>{
    const dir=process.env.AGENTNET_OUTBOX_SHOTS;if(!dir)return;
    fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,skin+'-'+width+'-'+name+'.png')});
   };
   const hold=async(path,trigger,feedback)=>{
    await page.evaluate(path=>{delete f.start;f.holdPath=path;},path);
    await trigger.evaluate(e=>e.addEventListener('click',event=>{if(event.isTrusted)f.start=performance.now();},{once:true}));
    await trigger.click();
    await page.waitForFunction(()=>!!f.release);
    const label=dialog.getByText(feedback,{exact:true});await label.waitFor();
    const ms=await label.evaluate(async e=>{
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const box=e.getBoundingClientRect();
     if(box.height<1||box.bottom<=0||box.top>=innerHeight)throw Error('feedback outside viewport');
     return performance.now()-f.start;
    });
    assert(ms>=0&&ms<1100,feedback+' took '+ms+' ms');console.log('OUTBOX_HELD',width,feedback,Math.round(ms));
   };
   const release=()=>page.evaluate(async()=>{f.release();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});

   assert.deepEqual(await page.evaluate(()=>{const button=app.querySelector('.topics-actions > .an-hit');return button?{border:getComputedStyle(button).borderTopStyle,height:getComputedStyle(button).minHeight}:null;}),{border:'solid',height:'44px'},'actual Schedule control uses the skin button treatment and target size');
   await page.evaluate(()=>{f.listUnavailable=true;});await button('Scheduled').click();
   await dialog.getByRole('alert').filter({hasText:'Could not refresh scheduled messages'}).waitFor();
   await page.evaluate(()=>{f.listUnavailable=false;});await button('Try again').click();
   await button('Try again').waitFor({state:'detached'});
   if(width===390){
    const nav=await page.locator('#nav-outbox').evaluate(outbox=>{
     const root=outbox.closest('.contact-modes');
     return{inList:!!root&&!outbox.closest('.command-nav,.nav-rail'),min:matchMedia('(pointer: coarse)').matches?44:32,targets:[...root.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return{id:b.id,x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};}).filter(r=>r.width&&r.height)};
    });assert(nav.inList,skin+' Outbox is a filter of the chat list, not a rail item');assert(nav.targets.length>=3);
    // Chat-list filters follow the skin's target rule: 44px on touch, 32px with a mouse.
    // Match the existing keyboard geometry check's one-pixel border rounding.
    for(const r of nav.targets)assert(r.width>=nav.min&&r.height>=nav.min&&r.x>=-1&&r.right<=width+1&&r.y>=-1&&r.bottom<=844+1,skin+' visible chat-list filter target '+JSON.stringify(r));
    for(let i=0;i<nav.targets.length;i++)for(let j=i+1;j<nav.targets.length;j++){const a=nav.targets[i],b=nav.targets[j];assert(Math.min(a.right,b.right)-Math.max(a.x,b.x)<=.5||Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)<=.5,skin+' navigation targets overlap');}
   }
   // Measure text fragments, not only grid boxes: inherited nowrap can
   // paint a long chat label across its correctly sized neighboring cell.
   const original=await page.evaluate(()=>({title:fixture.state.overview.dms[0].title,kind:fixture.state.overview.dms[0].kind,peer:fixture.state.overview.dms[0].peer.label,body:f.records[0].body,state:f.records[0].state}));
   assert.equal(await dialog.locator('[data-schedule-id] .an-outbox-chat').first().textContent(),original.peer,'person DM rows name the recipient, not the opening-line subject');
   assert.equal(await dialog.locator('[data-schedule-id]').first().getAttribute('aria-label'),'View scheduled message: '+original.peer,'accessible row name identifies the same recipient');
   const scheduledSpoiler = 'Scheduled note ||private scheduled text ' + 'x'.repeat(150) + '||';
   await page.evaluate(body=>{f.records[0].body=body;fixture.push();},scheduledSpoiler);
   const preview = dialog.locator('[data-schedule-id] .an-outbox-preview').first();
   await preview.getByText(/^Scheduled note/, {exact:false}).waitFor();
   assert.equal(await preview.textContent(),'Scheduled note [Hidden text]','mask the scheduled spoiler before truncating the compact preview');
   const labels=['Heads up: expedited freight for Savannah','配送確認東京倉庫🚚'.repeat(8),'Subject: delivery window / invoice review / destination confirmation'];
   for(const [index,label]of labels.entries()){
    const body='Exact scheduled original '+index+': '+('Full message details remain available. '.repeat(8));
    const state=['pending','needs_review','dispatching'][index];
    const detail=state==='needs_review'?"The recipient’s key changed. Review it in the chat before sending.":"";
    await page.evaluate(({label,body,state,detail})=>{Object.assign(fixture.state.overview.dms[0],{title:label,kind:'group'});Object.assign(f.records[0],{body,state,detail,sync:state==='pending'?'saving':'server'});fixture.push();},{label,body,state,detail});
    await page.waitForFunction(label=>document.querySelector('#skin').shadowRoot.querySelector('[data-schedule-id] .an-outbox-chat')?.textContent===label,label);
    const row=dialog.locator('[data-schedule-id]').first();await row.scrollIntoViewIfNeeded();
    const layout=await row.evaluate(row=>{
     const rect=r=>({x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}),fields={};
     for(const [key,selector]of Object.entries({due:'.an-schedule-when',chat:'.an-outbox-chat',preview:'.an-outbox-preview',status:'.an-outbox-status'})){
      const node=row.querySelector(selector),style=getComputedStyle(node),range=document.createRange();range.selectNodeContents(node);
      fields[key]={box:rect(node.getBoundingClientRect()),fragments:[...range.getClientRects()].map(rect),text:node.textContent,whiteSpace:style.whiteSpace,overflowWrap:style.overflowWrap,overflowX:style.overflowX};
     }
     return{row:rect(row.getBoundingClientRect()),parentWhiteSpace:getComputedStyle(row).whiteSpace,fields};
    });
    console.log('OUTBOX_LAYOUT '+JSON.stringify({skin,width,index,...layout}));
    if(process.env.AGENTNET_OUTBOX_SHOTS){const dir=process.env.AGENTNET_OUTBOX_SHOTS;fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,skin+'-'+width+'-layout-'+index+'.json'),JSON.stringify(layout,null,2)+'\n');await page.screenshot({path:path.join(dir,skin+'-'+width+'-layout'+(index?'-'+index:'')+'.png')});}
    for(const [key,field]of Object.entries(layout.fields))for(const text of field.fragments){
     // Ellipsis clips preview paint to its own box; other columns must wrap.
     if(field.overflowX==='hidden'||field.overflowX==='clip')continue;
     assert(text.x>=field.box.x-1&&text.right<=field.box.right+1&&text.y>=field.box.y-1&&text.bottom<=field.box.bottom+1,skin+' '+width+' '+key+' text spills outside its column: '+JSON.stringify({field,text}));
    }
    const entries=Object.entries(layout.fields);
    for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
     const [ak,a]=entries[i],[bk,b]=entries[j];
     assert(Math.min(a.box.right,b.box.right)-Math.max(a.box.x,b.box.x)<=1||Math.min(a.box.bottom,b.box.bottom)-Math.max(a.box.y,b.box.y)<=1,skin+' '+width+' overlapping '+ak+'/'+bk+' columns');
    }
    // The longest standing a waiting row can show stays whole inside its column.
    if(state==='pending')assert.equal(layout.fields.status.text,'Not saved to the server yet');
    assert.equal(layout.fields.chat.text,label);assert.equal(await row.getAttribute('aria-label'),'View scheduled message: '+label);assert.equal(await row.getAttribute('data-schedule-id'),(100).toString(16).padStart(32,'0'));
    if(detail)await row.getByText(detail,{exact:true}).waitFor();
    await row.click();const details=dialog.getByRole('region',{name:'Scheduled message details',exact:true});
    assert((await details.innerText()).includes(body.trimEnd()),'full body remains in exact selected details');
    if(detail){
     await details.getByText(detail,{exact:true}).waitFor();
     await page.evaluate(()=>{f.records[0].detail='A deadline changed the review reason.';fixture.push();});
     await details.getByText('A deadline changed the review reason.',{exact:true}).waitFor();
     await page.evaluate(()=>{f.listUnavailable=true;});
     await hold('/api/schedule/send_now',button('Send now'),'Preparing to send…');
     assert(await button('Send now').isDisabled());
     await release();
     await row.getByText('The recipient has no verified device.',{exact:true}).waitFor();
     assert.equal(await row.getByText(detail,{exact:true}).count(),0);
     await page.evaluate(()=>{f.listUnavailable=false;});
     await row.click();
    }
    if(state==='dispatching'){assert.equal(await dialog.getByRole('button',{name:'Edit schedule',exact:true}).count(),0);await dialog.getByRole('button',{name:'Close details',exact:true}).click();}
    else{await dialog.getByRole('button',{name:'Edit schedule',exact:true}).click();assert.equal(await dialog.getByRole('textbox',{name:'Scheduled message text',exact:true}).inputValue(),body,'exact selected schedule retains its full body');await dialog.getByRole('button',{name:'Keep saved schedule',exact:true}).click();await dialog.getByRole('textbox',{name:'Scheduled message text',exact:true}).waitFor({state:'hidden'});}
   }
   await page.evaluate(original=>{Object.assign(fixture.state.overview.dms[0],{title:original.title,kind:original.kind});Object.assign(f.records[0],{body:original.body,state:original.state,sync:undefined});fixture.push();},original);
   await page.waitForFunction(label=>document.querySelector('#skin').shadowRoot.querySelector('[data-schedule-id] .an-outbox-chat')?.textContent===label,original.kind==='group'?original.title:original.peer);
   const geometry=await dialog.evaluate(d=>{const r=d.getBoundingClientRect();return{x:r.x,right:r.right,height:r.height,scrollWidth:d.scrollWidth,width:d.clientWidth};});assert(geometry.x>=0&&geometry.right<=width+1&&geometry.height<=844&&geometry.scrollWidth<=geometry.width+1,JSON.stringify(geometry));
   assert.equal(await dialog.locator('[data-schedule-id]').count(),20);if(process.env.AGENTNET_OUTBOX_SHOTS){fs.mkdirSync(process.env.AGENTNET_OUTBOX_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.AGENTNET_OUTBOX_SHOTS,skin+'-'+width+'.png')});}assert.equal(await dialog.getByRole('button',{name:'Edit schedule',exact:true}).count(),0);assert.equal(await dialog.getByText('History message 20',{exact:true}).count(),0);assert.equal(await page.locator('#outbox-due').textContent(),'3');
   const first=dialog.locator('[data-schedule-id]').first();const rh=await first.boundingBox();assert(rh.height<150,'compact schedule row '+rh.height);await page.evaluate(()=>fixture.push());await page.waitForFunction(()=>f.calls.filter(c=>c.path.startsWith('/api/schedules?')).length>=2);assert(!await page.evaluate(()=>f.calls.some(c=>c.path==='/api/schedules?all=1')));
   await dialog.getByRole('button',{name:'Show history',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#skin').shadowRoot.querySelectorAll('[data-schedule-id]').length===220);await dialog.getByRole('button',{name:'Hide history',exact:true}).click();assert.equal(await dialog.locator('[data-schedule-id]').count(),20);
   await first.click();await dialog.getByRole('button',{name:'Edit schedule',exact:true}).click();const field=dialog.getByRole('textbox',{name:'Scheduled message text',exact:true});await field.fill('Editing while pushed');await field.evaluate(e=>window.originalEdit=e);const openedRevision=await page.evaluate(()=>{const revision=f.records[0].rev++;fixture.push();return revision;});assert(await field.evaluate(e=>e===window.originalEdit));assert.equal(await field.inputValue(),'Editing while pushed');await dialog.getByRole('button',{name:'Save schedule changes',exact:true}).click();await dialog.getByRole('status').filter({hasText:'revision changed'}).waitFor();assert.equal(await page.evaluate(()=>f.calls.find(c=>c.path==='/api/schedule/edit').body.rev),openedRevision);
   await first.click();await button('Edit schedule').click();
   await hold('/api/schedule/audience',button('Review audience'),'Checking audience…');
   await button('Drafts').click();await button('Scheduled').click();
   await first.click();await button('Edit schedule').click();await release();
   assert(await button('Review audience').isEnabled());
   assert.equal(await button('Confirm reviewed audience').count(),0);
   await button('Keep saved schedule').click();
   // A deferred read must never lock a new tab or change the chat after a
   // later choice. Both the original text and the File object must survive.
   for(const away of ['Reminders','Back to Drafts','Escape']){
    await button('Drafts').click();
    await hold('/api/thread',button('Resume draft: Pi exact thread'),'Opening draft in Pi exact thread…');
    if(away==='Back to Drafts')await capture('opening-draft');
    if(away==='Escape')await page.keyboard.press('Escape');else await button(away).click();
    if(away==='Reminders')assert(await button('View reminder: Personal reminder 0').isEnabled());
    await release();
    assert(await page.evaluate(()=>fixture.state.dm===f.conv&&fixture.state.drafts[f.threadID].files[0].file===f.threadFile));
    if(away==='Escape'){assert(!await dialog.isVisible());await open();}
    else assert(await dialog.isVisible());
   }
   await dialog.getByRole('button',{name:'Drafts',exact:true}).click();assert.equal(await dialog.getByRole('button',{name:/^Resume draft:/}).count(),2);await page.evaluate(()=>{f.thread.topic.agent_id='b'.repeat(32);});await dialog.getByRole('button',{name:'Resume draft: Pi exact thread',exact:true}).click();
   await dialog.getByRole('status').filter({hasText:'original agent binding'}).waitFor();
   assert.equal(await dialog.getByRole('region',{name:'Your draft'}).getByRole('link').count(),1);
   await button('Back to Drafts').click();
   assert(await page.evaluate(()=>fixture.state.drafts[f.threadID].files[0].file===f.threadFile));await page.evaluate(()=>{f.thread.topic.agent_id=f.agentID;});await dialog.getByRole('button',{name:'Resume draft: Pi exact thread',exact:true}).click();await dialog.waitFor({state:'hidden'});const pi=await page.evaluate(()=>({id:fixture.state.thread,agent:fixture.state.deviceAgentID,text:app.querySelector('#body').value,file:fixture.state.files[0]?.file===f.threadFile}));assert.deepEqual(pi,{id:'f'.repeat(32),agent:'a'.repeat(32),text:'Exact Pi draft',file:true});
   await open();await dialog.getByRole('button',{name:'Drafts',exact:true}).click();await page.evaluate(()=>{f.savedTopics=f.dm.topics;f.dm.topics=[];});await dialog.getByRole('button',{name:'Resume draft: Briar',exact:true}).click();
   await dialog.getByRole('status').filter({hasText:'original topic'}).waitFor();
   assert.equal(await dialog.getByRole('link',{name:'Save kept.txt'}).count(),1);
   await button('Back to Drafts').click();
   assert(await page.evaluate(()=>fixture.state.drafts['dm:'+f.conv].files[0].file===f.dmFile));await page.evaluate(()=>{f.dm.topics=f.savedTopics;});await dialog.getByRole('button',{name:'Resume draft: Briar',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.deepEqual(await page.evaluate(()=>({id:fixture.state.dm,topic:fixture.topicSelections[f.conv],text:app.querySelector('#body').value,file:fixture.state.files[0]?.file===f.dmFile})),{id:'c'.repeat(64),topic:'e'.repeat(32),text:'Exact named-topic draft',file:true});
   await open();await dialog.getByRole('button',{name:'Reminders',exact:true}).click();assert.equal(await dialog.getByRole('button',{name:/^View reminder:/}).count(),20);assert.equal(await dialog.getByRole('button',{name:'Done',exact:true}).count(),0);assert(!/briar\/desk|atlas\/desk/.test(await dialog.innerText()),'reminder rows use friendly people/device words');assert.match(await dialog.getByRole('button',{name:'View reminder: Personal reminder 18',exact:true}).innerText(),/From You/);assert.match(await dialog.getByRole('button',{name:'View reminder: Personal reminder 19',exact:true}).innerText(),/From Briar/);
   await dialog.getByRole('button',{name:'View reminder: Personal reminder 19',exact:true}).click();await dialog.getByRole('button',{name:'Change reminder',exact:true}).click();const change=page.getByRole('dialog',{name:'Move the reminder',exact:true});await change.waitFor();await page.keyboard.press('Escape');await change.waitFor({state:'hidden'});assert(await dialog.isVisible(),'existing reminder editor returns to Outbox');
   for(let n=0;n<3;n++){await dialog.getByRole('button',{name:'View reminder: Personal reminder '+n,exact:true}).click();await dialog.getByRole('button',{name:'Done',exact:true}).click();await page.waitForFunction(n=>document.querySelector('#skin').shadowRoot.querySelectorAll('button[aria-label^="View reminder:"]').length===19-n,n);assert.equal(await page.locator('#outbox-due').textContent(),String(2-n));assert.equal(await page.locator('#outbox-due').isVisible(),n<2);await page.evaluate(()=>fixture.push());}
   assert.equal(await page.locator('#activity-extra .reminders, #threads .reminders').count(),0);assert(!await page.evaluate(()=>f.calls.some(c=>['/api/send','/api/request/followup'].includes(c.path))));
   // Both own-sent and incoming reminders land on the exact stored ID/topic,
   // without inventing a direction absent from ReminderView.
   for(const [index,topic,body]of [[18,'','Own sent reminder original'],[19,'e'.repeat(32),'Incoming reminder original']]){
    await dialog.getByRole('button',{name:'View reminder: Personal reminder '+index,exact:true}).click();await dialog.getByRole('button',{name:'Open message',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>fixture.topicSelections[f.conv]),topic);const exact=page.locator('#m-'+(index+1).toString(16).padStart(32,'0'));await exact.waitFor({state:'visible'});assert((await exact.innerText()).includes(body),'exact '+skin+' original text is visible');assert.equal(await page.getByRole('button',{name:'Retry message',exact:true}).count(),0);assert.equal(await page.locator('#body').inputValue(),'Exact named-topic draft');assert(await page.evaluate(()=>fixture.state.files[0]?.file===f.dmFile));await open();await dialog.getByRole('button',{name:'Reminders',exact:true}).click();
   }
   await page.evaluate(()=>{
    const base={conv:f.conv,from:f.dm.peer.address,ended:'2026-10-24T10:30:00Z',state:'done'};
    fixture.state.overview.reminder_history=[
     {...base,message:'a'.repeat(32),title:'Never show deleted text',deleted:true},
     {...base,message:'1'.repeat(32),title:'',state:'cancelled'},
     {...base,message:f.dm.messages[1].id,title:'Original in another topic'},
    ];
    fixture.push();
   });
   const history=dialog.locator('details.an-schedule-history');
   await history.locator('summary').click();
   assert.equal(await history.getByRole('button').count(),2);
   assert.equal(await history.getByText('Deleted message',{exact:true}).count(),1);
   assert(!/Never show deleted text/.test(await dialog.innerText()));
   await history.scrollIntoViewIfNeeded();await capture('reminder-history');
   const past=history.getByRole('button').filter({hasText:'Original in another topic'});
   await hold('/api/dm',past,'Opening message in Briar…');
   await button('Back to Reminders').click();await release();
   assert(await dialog.isVisible());assert.equal(await page.evaluate(()=>fixture.topicSelections[f.conv]),'e'.repeat(32));
   await page.evaluate(()=>{f.dm.messages[1].deleted=true;});
   await past.click();await dialog.getByText('That message was deleted.',{exact:true}).waitFor();
   assert.equal(await dialog.getByRole('button',{name:/Retry|Try again/}).count(),0);
   await button('Back to Reminders').click();
   assert.equal(await past.count(),0,'Back cannot restore a link to a deleted original');
   assert.equal(await history.getByText('Deleted message',{exact:true}).count(),2);
   await history.getByRole('button').filter({hasText:'View original message'}).click();
   await dialog.waitFor({state:'hidden'});await page.locator('#m-'+'1'.repeat(32)).waitFor({state:'visible'});
   assert.equal(await page.locator('#body').inputValue(),'Exact named-topic draft');
   await open();await button('Reminders').click();
   // A recovered DM is served under its current ID. A stale overview must
   // not invent a destination or make another request to the old ID.
   await page.evaluate(()=>{
    delete f.dm.kind;f.dm.id='9'.repeat(64);f.dm.scope=['c:'+f.conv,'c:'+f.dm.id];f.original=f.dm.messages[0];f.dm.messages=[];f.dm.topics=[];
    fixture.state.drafts['dm:'+f.conv].files.push(
     {key:'drop',file:new File([],'dropping.txt'),nativeReading:true,name:'dropping.txt'},
     {key:'interrupted',file:new File([],'failed.txt'),nativeError:'Interrupted',name:'failed.txt'});
   });
   await button('Drafts').click();await button('Resume draft: Briar').click();
   await dialog.getByText(/Your draft stays here, unsent/).waitFor();
   assert.equal(await button('Open that chat').count(),0);
   const draft=dialog.getByRole('region',{name:'Your draft'});
   assert.equal(await draft.getByText('Exact named-topic draft',{exact:true}).count(),1);
   assert.equal(await draft.getByRole('link').count(),1,'unread and interrupted native drops have no download bytes');
   await draft.getByText(/dropping.txt · Adding file/).waitFor();
   await draft.getByText(/failed.txt · File unavailable/).waitFor();
   // The desktop download listener runs before the target’s own click handler.
   await page.evaluate(()=>document.addEventListener('click',e=>{
    const link=e.composedPath().find(n=>n instanceof HTMLAnchorElement&&n.hasAttribute('download'));
    if(link)f.nativeSource=link.protocol;
   },{capture:true,once:true}));
   const saved=page.waitForEvent('download');await draft.getByRole('link',{name:'Save kept.txt'}).click();
   const download=await saved;assert.equal(fs.readFileSync(await download.path(),'utf8'),'keep');await download.delete();
   assert.equal(await page.evaluate(()=>f.nativeSource),'blob:','desktop can take file ownership at capture');
   await button('Back to Drafts').click();await page.evaluate(()=>{f.missing=true;});
   await button('Resume draft: Briar').click();
   await dialog.getByText('This conversation isn’t on this device.').waitFor();
   assert.equal(await draft.getByRole('link',{name:'Save kept.txt'}).count(),1);
   assert.equal(await draft.getByText('Exact named-topic draft',{exact:true}).count(),1);
   await button('Back to Drafts').click();await page.evaluate(()=>{f.missing=false;});
   await button('Resume draft: Briar').click();await dialog.getByText(/Your draft stays here, unsent/).waitFor();
   const oldGets=()=>page.evaluate(()=>f.calls.filter(c=>c.path.startsWith('/api/dm?')&&c.path.includes(f.conv)).length);
   const beforePush=await oldGets();
   await page.evaluate(()=>{fixture.state.overview.dms.push({id:f.dm.id,peer:f.dm.peer});fixture.push();});
   await button('Open that chat').waitFor();assert.equal(await oldGets(),beforePush);
   await capture('moved');await button('Open that chat').click();await dialog.waitFor({state:'hidden'});
   assert(await page.evaluate(()=>fixture.state.dm===f.dm.id&&!app.querySelector('#body').value&&!fixture.state.files.length&&
    fixture.state.drafts['dm:'+f.conv].text==='Exact named-topic draft'&&fixture.state.drafts['dm:'+f.conv].files[0].file===f.dmFile));
   await open();
   await button('Reminders').click();
   if(!await history.evaluate(d=>d.open))await history.locator('summary').click();
   const recovered=history.getByRole('button').filter({hasText:'View original message'});
   await recovered.click();await dialog.getByText(/can’t be opened from here/).waitFor();
   await button('Back to Reminders').click();
   await page.evaluate(()=>{f.dm.messages=[{...f.original,topic:''}];});
   await recovered.click();await dialog.waitFor({state:'hidden'});
   await page.locator('#m-'+'1'.repeat(32)).waitFor({state:'visible'});
   assert(await page.evaluate(()=>fixture.state.dm===f.dm.id&&!app.querySelector('#body').value&&fixture.state.drafts['dm:'+f.conv].text==='Exact named-topic draft'));
   await open();
   // MEL-965. The browser omits kind in the list and the redirected DM.
   await page.evaluate(()=>{
    const state=fixture.state, old=state.drafts['dm:'+f.conv];
    state.overview.dms=state.overview.dms.filter(d=>d.id!==f.conv);
    old.files=old.files.slice(0,1);old.files[0].staged='earlier-handle';
    f.nativeFile=new File(['native file'],'read.txt');
    old.files.push({key:'read',file:f.nativeFile,size:f.nativeFile.size,name:f.nativeFile.name,nativeReading:false});
    old.reply={id:f.original.id};old.plain_reply=true;
    f.dm.topics=f.savedTopics;f.dm.messages=[f.original];f.original.topic=f.topic;
    app.querySelector('#body').value='Current unsent text';fixture.keepDraft();
   });
   await button('Drafts').click();
   const earlier=button('Resume draft: Briar · Earlier chat');
   await earlier.click();
   await dialog.getByText(/Both drafts were kept/).waitFor();
   await draft.getByText('Exact named-topic draft',{exact:true}).waitFor();
   assert.equal(await page.locator('#body').inputValue(),'Current unsent text');
   await button('Back to Drafts').click();
   const currentRow=button('Resume draft: Briar').locator('..');
   await currentRow.getByText('Delete draft…').click();await button('Keep draft').click();
   assert.equal(await page.locator('#body').inputValue(),'Current unsent text');
   await currentRow.getByText('Delete draft…').click();await button('Delete draft').click();
   assert.equal(await page.locator('#body').inputValue(),'');
   // The redirected view now binds the reply to an exact answered question.
   // Nothing in the original draft chose an agent. An explicit plain reply
   // must stay plain, an ambiguous implicit continuation must stay in Drafts.
   await page.evaluate(()=>{
    const pid='d'.repeat(32), host={...f.dm.peer,fingerprint:f.agent.host_key};
    f.dm.agents=[{pid,host,agent_id:f.agentID,can_ask:true,tasks_from:[],shared:[],state:'active',topic:f.topic}];
    const request={...f.original,id:'3'.repeat(32),pid,kind:'question',dir:'out',from:fixture.state.overview.me.address,
     target:{...host,agent_id:f.agentID},exec:{host:host.address,state:'answered'}};
    f.dm.messages=[request,{...f.original,pid,reply_to:request.id}];
   });
   for(const change of ['scope','person','group','reply','agent','topic','empty','reading','interrupted','implicit']){
    await earlier.waitFor();
    await page.evaluate(change=>{
     f.savedView=structuredClone(f.dm);
     if(change==='scope')f.dm.scope=['c:'+f.dm.id];
     if(change==='person')f.dm.peer={...f.dm.peer,person:'different'};
     if(change==='group')f.dm.kind='group';
     if(change==='reply')f.dm.messages=[];
     if(change==='implicit')delete fixture.state.drafts['dm:'+f.conv].plain_reply;
     if(change==='agent')fixture.state.drafts['dm:'+f.conv].agent='missing';
     if(change==='topic')f.dm.topics=[];
     if(['empty','reading','interrupted'].includes(change)){
      fixture.state.drafts['dm:'+f.conv].files.push({key:'unreadable',name:'zero',file:new File([],'zero'),
       nativeReading:change==='reading',nativeError:change==='interrupted'?'Failed':''});
     }
    },change);
    await earlier.click();
    await dialog.getByText(/Your draft stays here, unsent/).waitFor();
    assert(await page.evaluate(()=>!app.querySelector('#body').value&&fixture.state.drafts['dm:'+f.conv].files[0].file===f.dmFile));
    await page.evaluate(()=>{f.dm=f.savedView;fixture.state.drafts['dm:'+f.conv].plain_reply=true;delete fixture.state.drafts['dm:'+f.conv].agent;fixture.state.drafts['dm:'+f.conv].files.length=2;});
    await button('Back to Drafts').click();
   }
   // A previous list result does not authorize moving a relisted conversation.
   assert(await page.evaluate(async()=>{
    const {state,resumeOutboxDraft}=fixture,key='dm:'+f.conv,old=state.drafts[key];
    state.overview.dms.push({id:f.conv,peer:f.dm.peer});
    const refused=await resumeOutboxDraft(key,old,()=>true);
    state.overview.dms.pop();
    return !!refused?.open&&state.drafts[key]===old&&!state.drafts['dm:'+f.dm.id];
   }));
   // Fail textarea restoration after the tentative topic was selected.
   assert(await page.evaluate(async()=>{
    const {state,resumeOutboxDraft,topicSelections,topicFresh}=fixture,key='dm:'+f.conv,old=state.drafts[key];
    topicSelections[f.dm.id]='';topicFresh[f.dm.id]=true;
    const body=app.querySelector('#body'),prop=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
    let fault=false;
    Object.defineProperty(body,'value',{configurable:true,get:prop.get,set(value){
     if(value===old.text){fault=true;value='';}prop.set.call(this,value);
    }});
    try{await resumeOutboxDraft(key,old,()=>true);}finally{delete body.value;}
    return fault&&state.drafts[key]===old&&!state.drafts['dm:'+f.dm.id]&&!body.value&&
      topicSelections[f.dm.id]===''&&topicFresh[f.dm.id]===true;
   }));
   await open();await button('Drafts').click();
   await earlier.click();await dialog.waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(()=>{
    const state=fixture.state;
    return {plain:!state.dmAgent&&state.dmPlainReply,current:state.dm===f.dm.id,topic:fixture.topicSelections[f.dm.id]===f.topic,reply:state.dmReply?.id===f.original.id,
     body:app.querySelector('#body').value,file:state.files[0]?.file===f.dmFile&&state.files[1]?.file===f.nativeFile,staged:!!state.files[0]?.staged,
     source:!!state.drafts['dm:'+f.conv],sent:f.calls.some(c=>/\/(send|ask)$/.test(c.path))};
   }),{plain:true,current:true,topic:true,reply:true,body:'Exact named-topic draft',file:true,staged:false,source:false,sent:false});
   await open();
   // Dedicated view closes with native Escape and returns focus to its nav opener.
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await page.locator('#nav-outbox').evaluate(b=>b.getRootNode().activeElement===b));
   await page.evaluate(()=>stopOutbox());assert.equal(await page.locator('dialog.an-outbox-view').count(),0);assert.deepEqual(errors,[]);console.log('OUTBOX_CONSOLE '+JSON.stringify({skin,width,messages:consoleMessages}));console.log(JSON.stringify({skin,width,compact20:true,history200Deferred:true,CAS1:true,exactPiAndNamedDraftFiles:true,reminders20:true,incomingAndOwnSentReminder:true,friendlyPeople:true,dueBadge:'3→2→1→none',noSend:true,nativeFocusCleanup:true}));
   }catch(e){console.error('OUTBOX_FAILURE',skin,width,await page.evaluate(()=>({errors:window.f?.calls.slice(-12),html:window.app?.innerHTML.slice(-5000)})));throw e;}finally{await context.close();}
  });
 }finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
