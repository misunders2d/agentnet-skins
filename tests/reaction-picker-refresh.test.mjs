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
 rows.push({...rows[0],id,lid:id,body,at:'2026-10-28T10:01:00Z'});
 f.refresh();
};
f.addReply=(body,quote)=>{
 const rows=threads[source].messages,id=(rows.length+1).toString(16).repeat(32);
 rows.push({...rows[0],id,lid:id,body,quote,at:'2026-10-28T10:01:00Z'});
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
f.disable=()=>{overview.files=null;overview.seq++;changed({type:'change',seq:overview.seq})};
f.enable=()=>{overview.files={max_file:1024,max_count:10};overview.seq++;changed({type:'change',seq:overview.seq})};
const host={version:1,platform:android?'android':'daemon',workspace:{id:'drop-fixture',name:'Drop fixture',state:'enrolled',address:me.address},skins:[],onSkinsChange(){return()=>{}},onOpen:fn=>opened=fn,listen(fn){changed=fn;return()=>{}},
 android:android?{visible:()=>visible,onVisibility(fn){visibilityListeners.add(fn);return()=>visibilityListeners.delete(fn);},legacyDrafts:async()=>({drafts:[]})}:undefined,
 onFileDrop:nativeMode?fn=>{nativeListeners.add(fn);return()=>nativeListeners.delete(fn)}:undefined,
 stage:async file=>{f.uploads.push({name:file.name,size:file.size,bytes:[...new Uint8Array(await file.arrayBuffer())]});return 'staged-'+f.uploads.length},
 api:async(p,b)=>{
  if(p.startsWith('/api/overview')){
   if(f.holdOverview)await new Promise(resolve=>{f.releaseOverview=resolve;});
   return structuredClone(overview);
  }
  if(p.startsWith('/api/dm?')){
   f.dmReads=(f.dmReads||0)+1;
   if(f.holdChat)await new Promise(resolve=>{f.releaseChat=resolve;});
   if(f.heldDM)await new Promise(resolve=>{f.heldDM[new URL(p,location).searchParams.get('id')]=resolve;});
   const id=new URL(p,location).searchParams.get('id');
   if(id===source&&f.queuedTopic?.queued_send)f.queuedTopicRead=true;
   return structuredClone(threads[id]);
  }
  if(p==='/api/dm/send')return new Promise((resolve,reject)=>f.writes.push({body:b,resolve,reject}));
  if(p.startsWith('/api/agents'))return{agents:[]};
  if(p.includes('/groups/invitations'))return[];
  if(p.startsWith('/api/typing/status'))return{send:false,scopes:[]};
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
const base='/skin/'+skin+'/',manifest=await(await fetch(base+'skin.json')).json();
if(manifest.document){const style=new CSSStyleSheet();style.replaceSync((await(await fetch(base+manifest.document)).text()).replaceAll('url(m/','url('+base+'m/'));document.adoptedStyleSheets=[style]}
const shadow=document.querySelector('#skin').attachShadow({mode:'open'}),style=new CSSStyleSheet();style.replaceSync(await(await fetch(base+manifest.style)).text());shadow.adoptedStyleSheets=[style];const root=document.createElement('div');root.className='skin-root';shadow.append(root);
await(await import(base+manifest.entry)).mount(root,host);window.ready=true;
`;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#skin{height:100dvh}</style><div id="skin"></div><script type="module" src="/boot.mjs"></script>');}
 if(url.pathname==='/rows'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>Message row fixture</title>');}
 if(url.pathname==='/boot.mjs'){res.setHeader('Content-Type','text/javascript');return res.end(boot);}
 const match=url.pathname.match(/^\/skin\/(classic|holonet|zoom)\/(.+)$/);if(!match){res.writeHead(404);return res.end();}
 const root=path.join(collection,match[1]),file=path.resolve(root,match[2]);if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 try{res.setHeader('Content-Type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.css')?'text/css':'application/json');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}
});

test('MEL-900 retains a pressed message through a pushed update',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic','holonet','zoom']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>{fixture.addVideo();fixture.open('c'.repeat(64));});
    const zoom=skin==='zoom';
    if(zoom){
     const preview=page.getByRole('button',{name:/Exact reaction target/});
     await preview.waitFor();
     const search=page.locator('.zoom-search');
     await search.fill('search fixture');
     await search.press('Escape');
     const initial=await preview.elementHandle();
     await page.evaluate(()=>fixture.incoming('New while browsing'));
     await page.getByText('New while browsing',{exact:true}).waitFor();
     assert(await initial.evaluate(n=>n.isConnected),'Zoom replaced the unchanged preview row');
     await preview.tap();
    }
    const row=page.locator(zoom?'#zoom .zoom-message':'#timeline .msg.in').filter({hasText:'Exact reaction target'});
    const body=row.locator('.body').first(),menu=row.locator('.msg-menu');
    const video=await row.locator('.file-video, .inline-video').elementHandle();
    await body.scrollIntoViewIfNeeded();
    const held=await body.elementHandle();
    const {x,y}=await held.evaluate(n=>{
     const r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
    });
    await page.evaluate(zoom=>{
     const root=document.querySelector('#skin').shadowRoot;
     const timeline=root.querySelector(zoom?'#zoom':'#timeline');
     timeline.tabIndex=-1;
     root.addEventListener('pointerup',()=>{
      // Some browsers dispatch the compatibility mousedown after touch release.
      const mouseDown=new MouseEvent('mousedown',{bubbles:true,cancelable:true,composed:true,button:0});
      if(timeline.dispatchEvent(mouseDown))timeline.focus({preventScroll:true});
     },{capture:true,once:true});
    },zoom);
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    try{
     const reads=await page.evaluate(()=>{const before=fixture.dmReads;fixture.incoming('New during hold');return before;});
     await page.waitForFunction(n=>fixture.dmReads>n,reads);
     if(!zoom)await page.getByText('New during hold',{exact:true}).waitFor();
     await menu.locator('.menu-items button').first().waitFor();
     assert(await held.evaluate(n=>n.isConnected),skin+' disconnected the pressed message');
     assert(await video.evaluate(n=>n.isConnected),skin+' moved the video out of the retained message');
     assert(await menu.evaluate(n=>n.open),skin+' closed actions while the finger was down');
    }finally{
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }
    assert(await menu.evaluate(n=>n.open),skin+' lost actions on release');
    if(!zoom){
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

test('MEL-895 copies the full address from link and message actions',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic','holonet','zoom']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    const full='https://example.invalid/full-path?input='+('a'.repeat(90)),second='https://second.example/another?ok=1';
    await page.evaluate(([full,second])=>fixture.incoming('[Open short label]('+full+') and [Another link]('+second+') ||[Spoiler link](https://private.example)||'),[full,second]);
    if(skin==='zoom')await page.getByRole('button',{name:/Open short label/}).tap();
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
  for(const skin of ['classic','holonet','zoom']){
   const page=await browser.newPage({viewport:{width:skin==='zoom'?390:1280,height:844},isMobile:skin==='zoom',hasTouch:skin==='zoom',reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    const original="Again **here** and **here**, ||here||\n\nhttps://example.test/"+'folder/'.repeat(12)+"\n\nexample.test/…\n\n~~~text\nSame\nSame\n~~~";
    await page.evaluate(body=>{fixture.open('c'.repeat(64));fixture.incoming(body);},original);
    const target='2'.repeat(32),row=page.locator(skin==='zoom'?'#zoom .zoom-message':'#m-'+target);
    if(skin==='zoom'){
     await page.locator('#m-'+target+' .mc-bubble').tap();
     await row.waitFor().catch(error=>{throw Error(errors.join('\n')||error.message,{cause:error});});
    }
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
    await row.locator('.msg-menu summary').focus();
    const second=row.locator('[data-quote-root] strong').nth(1);
    await second.evaluate(node=>{
     const range=node.ownerDocument.createRange();
     range.selectNodeContents(node);
     const selection=node.getRootNode().getSelection();
     selection.removeAllRanges();
     selection.addRange(range);
    });
    await page.keyboard.press('Enter');
    await row.getByRole('button',{name:'Quote',exact:true}).click();
    const input=skin==='zoom'?page.locator('#write-body'):page.locator('#body');
    await input.fill('Reply to the second occurrence');
    await (skin==='zoom'?page.getByRole('dialog').getByRole('button',{name:'Send',exact:true}):page.locator('#send')).click();
    await page.waitForFunction(()=>fixture.writes.length===1);
    const sent=await page.evaluate(()=>fixture.writes[0].body);
    assert.equal(sent.quote,target);
    assert.equal(sent.body,'> **here**\n> [](agentnet:quote/v1/'+target+'/15/4)\n\nReply to the second occurrence');
    await page.evaluate(({body,quote})=>{
     fixture.addReply(body,quote);
     fixture.writes[0].resolve({id:fixture.writes[0].body.id,state:'queued'});
    },sent);
    if(skin==='zoom'){
     await page.locator('#m-'+'3'.repeat(32)+' .mc-bubble').tap();
    }
    const stored=page.locator(skin==='zoom'?'#zoom .zoom-message':'#m-'+'3'.repeat(32));
    await stored.getByRole('button',{name:'here',exact:true}).waitFor();
    assert.equal(await stored.locator('[data-quote-root]').textContent(),'Reply to the second occurrence');
    const bad=sent.body.replace(target,'1'.repeat(32)).replace('/15/4','/0/5')+' mismatched';
    await page.evaluate(({bad,target})=>fixture.addReply(bad,target),{bad,target});
    if(skin==='zoom'){
     await page.keyboard.press('Escape');
     await page.locator('#m-'+'4'.repeat(32)+' .mc-bubble').tap();
    }
    const refused=page.locator(skin==='zoom'?'#zoom .zoom-message':'#m-'+'4'.repeat(32));
    await refused.getByRole('button',{name:/Reply to: Again here and here/}).waitFor();
    await refused.locator('blockquote').getByText('here',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-910 moves one reviewed message and leaves it in place on refusal',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic','holonet','zoom']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>{fixture.addTopic();fixture.open('c'.repeat(64));});
    if(skin==='zoom')await page.getByRole('button',{name:/Exact reaction target/}).tap();
    const row=page.locator(skin==='zoom'?'#zoom .zoom-message':'#timeline .msg.in').filter({hasText:'Exact reaction target'});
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
  for(const skin of ['classic','holonet','zoom']){
   const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
   page.setDefaultTimeout(10000);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?skin='+skin);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(()=>fixture.open('c'.repeat(64)));
    await page.getByRole('button',{name:'New topic',exact:true}).click();
    const editor=page.locator(skin==='zoom'?'#write-body':'#body');
    await editor.fill('First message in a queued topic');
    if(skin==='zoom')await page.locator('#dialog-ok').click();
    else await page.locator('#composer').evaluate(form=>form.requestSubmit());
    await page.waitForFunction(()=>fixture.writes.length===1);
    await page.evaluate(()=>fixture.keepTopic());
    await page.waitForFunction(()=>fixture.queuedTopicRead);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const main=page.getByRole('button',{name:/^Main(?: flow)?$/});
    assert.equal(await main.getAttribute('aria-pressed'),'false',skin+' left the queued topic');
    assert.equal(await page.getByRole('button',{name:'Mark done',exact:true}).count(),0);
    const detail=page.getByRole('button',{name:/First message in a queued topic/});
    if(skin==='zoom')assert.equal(await detail.count(),0,'the queued placeholder has no stored message details');
    await page.evaluate(()=>fixture.commitTopic());
    const topic=page.getByRole('button',{name:'Kept topic',exact:true,pressed:true});
    await topic.waitFor();
    await page.getByRole('button',{name:'Mark done',exact:true}).waitFor();
    if(skin==='zoom'){
     await detail.click();
     await page.locator('.zoom-message[data-mid="'+'9'.repeat(32)+'"]').waitFor();
    }
   }finally{await page.close();}
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});

test('MEL-911 cold Android notification shows the exact stored message before the overview',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:env.AGENTNET_CHROMIUM});
 try{
  for(const skin of ['classic','holonet','zoom'])for(const history of [100,1000]){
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
    const landing=page.locator(skin==='zoom'?'#zoom .zoom-message':'#m-'+id);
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
  for(const skin of ['classic','holonet','zoom']){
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
 try{for(const skin of ['classic','holonet'])for(const width of [390,1280]){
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
  for(const skin of ['classic','holonet','zoom'])for(const newestFirst of [false,true]){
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
