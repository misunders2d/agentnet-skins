// Design review fixes (2026-12-04): each assertion pins one measured fix so a
// later edit cannot silently undo it. Rendered checks live in touch.cjs and
// message-formatting.cjs; these read the shipped sources directly.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createRequire} from 'node:module';
const root=process.env.AGENTNET_COLLECTION_CANDIDATE||path.resolve(import.meta.dirname,'..');
const read=(...p)=>fs.readFileSync(path.join(root,'skins',...p),'utf8');
const standalone=['classic'];
function declaration(src,name){let start=src.indexOf('function '+name+'(');assert(start>=0,name);let depth=0,end=src.indexOf(') {',start)+2;/* the body, not a destructured parameter */for(;end<src.length;end++){if(src[end]==='{')depth++;else if(src[end]==='}'&&--depth===0)break;}return src.slice(start,end+1);}
const constLine=(src,name)=>{const i=src.indexOf('const '+name+' = ');assert(i>=0,name);return src.slice(i,src.indexOf('\n',i));};
const hex=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);};
const lum=h=>{const [r,g,b]=hex(h);return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
const tokens=block=>Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map(m=>[m[1],m[2].toLowerCase()]));

test('MEL-894: every standalone edit outcome names the unconfirmed phase',()=>{for(const s of standalone){const ctx={el:(t,a,...c)=>c.join('')};vm.createContext(ctx);vm.runInContext(declaration(read(s,'src/entry.mjs'),'editOutcome')+'\nthis.f=editOutcome;',ctx);assert.equal(ctx.f({edited:true,edit_execution:'unconfirmed'})," · Couldn’t confirm whether the agent received the edit",s);}});

// A plain delivery to the chat's own peer says only "Delivered" (owner, 2026-12-20: less detail on every message).
test('Delivery lines name the person, not the raw device address',()=>{for(const s of standalone){const src=read(s,'src/entry.mjs'),ctx={whoText:a=>a==='alice/pixel'?'Pixel':a};vm.createContext(ctx);vm.runInContext(constLine(src,'namedState')+'\nthis.f=namedState;',ctx);
 assert.equal(ctx.f('Delivered to alice/pixel','alice/pixel'),'Delivered',s);assert.equal(ctx.f('Waiting for alice/pixel to update','alice/pixel'),'Waiting for Pixel to update',s);assert.equal(ctx.f('Sent',undefined),'Sent',s);assert.match(src,/namedState\(deviceSendText\(m\), t\?\.peer\)/,s);}});

test('Placeholders use the muted ink and search keeps its focus ring',()=>{for(const s of standalone){const css=read(s,'src/style.css');assert.match(css,/textarea::placeholder, input::placeholder \{ color: var\(--muted\); opacity: 1; \}/,s);assert.doesNotMatch(css,/\.search input:focus \{[^}]*outline: none/,s);}});

test('Readable text is at least 14px; 13px is only for times and counts',()=>{for(const s of standalone)for(const f of ['style.css','assistant-setup.css','drivespace.css']){const css=read(s,'src',f);
 for(const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)){const sizes=[...m[2].matchAll(/font(?:-size)?:[^;]*?\b(\d+(?:\.\d+)?)px/g)].map(x=>+x[1]);for(const px of sizes){if(px>=14)continue;assert((px===13&&/time|count|badge|when|due|stamp|ago|kbd|meta|num/i.test(m[1])),s+'/'+f+': '+px+'px on '+m[1].trim().slice(0,80));}}}});

test('Phones hide the per-message "⋯" but keep it focusable; Copy text is offered',()=>{for(const s of standalone){const css=read(s,'src/style.css'),src=read(s,'src/entry.mjs'),sel='\\.msg \\.foot > ';
 assert.match(css,new RegExp('@media \\(pointer: coarse\\) \\{\\s*'+sel+'\\.msg-menu:not\\(\\[open\\]\\) > summary:not\\(:focus-visible\\) \\{[^}]*clip-path: inset\\(50%\\)'),s);assert.match(src,/items\.unshift\(el\("button"[^\n]*"Copy text"\)\)/,s);}});

// The hold gesture, driven with a fake clock: what the finger did decides, not when the page ran.
function holdRig(s){const ctx={Math};vm.createContext(ctx);vm.runInContext(declaration(read(s,'src/entry.mjs'),'holdGesture')+'\nthis.f=holdGesture;',ctx);
 let now=0,n=0;const timers=new Map(),rig={menu:{open:false,name:'first'},timers,focused:[],hidden:[]};
 rig.g=ctx.f({resolve:key=>key==='m1'?rig.menu:null,show:d=>{d.open=true;},hide:d=>{d.open=false;rig.hidden.push(d.name);},focus:d=>{rig.focused.push(d.name);},schedule:(fn,ms)=>{timers.set(++n,{fn,at:now+ms});return n;},cancel:id=>{timers.delete(id);}});
 rig.run=to=>{now=to;for(const [id,x] of [...timers])if(x.at<=now){timers.delete(id);x.fn();}};
 rig.ev=(at,more={})=>({pointerId:1,pointerType:'touch',clientX:10,clientY:10,timeStamp:at,detail:1,...more});return rig;}
test('Hold: 200ms shows the actions; a quick release, a scroll or another finger do not',()=>{for(const s of standalone){
 let r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(120));r.run(1000);assert.equal(r.menu.open,false,s+': quick release opens nothing');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);assert.equal(r.menu.open,true,s+': the deadline shows a held press');assert.deepEqual(r.focused,[],s+': without taking focus');
 r.g.up(r.ev(150));assert.equal(r.menu.open,false,s+': a queued short release hides what a late timer showed');assert.deepEqual(r.focused,[],s+': and focus never moved');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.move(r.ev(60,{clientY:40}));r.run(1000);assert.equal(r.menu.open,false,s+': a scroll before the deadline cancels');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);r.g.move(r.ev(300,{clientY:40}));assert.equal(r.menu.open,false,s+': a scroll after the deadline hides it');r.g.up(r.ev(400,{clientY:40}));assert.equal(r.menu.open,false,s+': and the release does not reopen it');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);r.g.cancelled(r.ev(300));assert.equal(r.menu.open,false,s+': a cancel hides it');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(50,{pointerId:2}));r.g.cancelled(r.ev(60,{pointerId:2}));r.g.up(r.ev(300));assert.equal(r.menu.open,true,s+': another finger changes nothing; the release time opens it before the timer runs');assert.deepEqual(r.focused,['first'],s+': focus moves after a valid release');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(300));r.g.down(r.ev(500,{pointerId:7}),'m1');r.g.up(r.ev(800,{pointerId:7}));assert.equal(r.focused.length,2,s+': a new press is never blocked by an earlier one');}});
test('Hold: the live menu is used at every step after a redraw',()=>{for(const s of standalone){
 let r=holdRig(s);const first=r.menu;r.g.down(r.ev(0),'m1');r.run(250);r.menu={open:false,name:'redrawn'};r.g.up(r.ev(300));
 assert.equal(r.menu.open,true,s+': the redrawn menu is open after release');assert.deepEqual(r.focused,['redrawn'],s+': and focused');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);r.menu={open:false,name:'redrawn'};r.g.up(r.ev(150));assert.deepEqual(r.hidden,['redrawn'],s+': a rollback hides the live menu, not a detached one');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);r.g.up(r.ev(300));assert.equal([...r.timers.values()].length,1,s+': only the click guard timer remains');}});
test('Hold: only the holding finger\'s click is swallowed; focus elsewhere still dismisses',()=>{for(const s of standalone){
 let r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(300));
 assert.equal(r.g.swallows({pointerType:'',pointerId:-1,detail:0}),false,s+': keyboard or screen reader click goes through');assert.equal(r.g.swallows({pointerType:'mouse',pointerId:1,detail:1}),false,s);
 assert.equal(r.g.keeps('m1'),true,s+': focus landing in the held message keeps it');assert.equal(r.g.keeps('m2'),false,s+': focus elsewhere dismisses');assert.equal(r.g.keeps(null),false,s);
 assert.equal(r.g.swallows(r.ev(0)),true,s+': the lift\'s own click is swallowed');assert.equal(r.g.swallows(r.ev(0)),false,s+': once');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(300));r.run(2000);assert.equal(r.g.swallows(r.ev(0)),false,s+': the guard expires when no click came');assert.equal(r.g.keeps('m1'),false,s);
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(100));assert.equal(r.g.swallows(r.ev(0)),false,s+': a tap\'s click is never swallowed');assert.equal(r.g.active(),false,s);}});

test('Hold: focus leaving the held message cancels it; the release never reopens or pulls focus',()=>{for(const s of standalone){
 let r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);r.g.left('m1',null);assert.equal(r.menu.open,false,s+': a blur of the held message (focus to nothing) closes the shown menu');assert.equal(r.g.active(),false,s);
 r.g.up(r.ev(300));r.run(1000);assert.equal(r.menu.open,false,s+': the release does not reopen it');assert.deepEqual(r.focused,[],s+': nor take focus back');assert.equal(r.g.swallows(r.ev(0)),false,s+': and arms no click guard');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.left('m1',null);r.run(250);r.g.up(r.ev(300));assert.equal(r.menu.open,false,s+': a blur before the deadline cancels the pending hold');assert.deepEqual(r.focused,[],s);
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);r.g.left('m1','m2');r.g.up(r.ev(300));assert.equal(r.menu.open,false,s+': focus moving from the held message to another one cancels');assert.deepEqual(r.focused,[],s);}});
test('Hold: focus moving elsewhere, or back into the held message, keeps a valid hold',()=>{for(const s of standalone){
 let r=holdRig(s);r.g.down(r.ev(0),'m1');r.run(250);
 r.g.left(null,null);r.g.left(undefined,undefined);r.g.left('m2','m2');r.g.left('m2',null);assert.equal(r.menu.open,true,s+': unrelated background refocus leaves the shown menu');assert.equal(r.g.active(),true,s);
 r.g.left('m1','m1');assert.equal(r.menu.open,true,s+': a redraw refocusing the same message\'s control has not left it');
 assert.equal(r.g.keeps(null),true,s+': the generic focus closer defers to a finger still down');assert.equal(r.g.keeps('m2'),true,s);
 r.g.up(r.ev(300));assert.equal(r.menu.open,true,s+': the release opens it');assert.deepEqual(r.focused,['first'],s+': and focuses it');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.left('m2',null);r.run(250);r.g.up(r.ev(300));assert.equal(r.menu.open,true,s+': before the deadline too');assert.deepEqual(r.focused,['first'],s);
 const src=read(s,'src/entry.mjs');
 assert.match(src,/root\.addEventListener\("focusout", \(e\) => \{\n\s*const from = msgKey\(e\.target\);\n\s*if \(from == null\) return;\n\s*if \(e\.relatedTarget\) hold\.left\(from, msgKey\(e\.relatedTarget\)\);\n\s*\/\/[^\n]*\n\s*else if \(e\.target\.closest\("\.msg-menu:not\(\[open\]\) > \.menu-items"\)\) return;\n\s*else queueMicrotask\(\(\) => \{ const now = root\.getRootNode\(\)\.activeElement; hold\.left\(from, now \? msgKey\(now\) : null\); \}\);\n\s*\}, on\);/,s+': the held message\'s focusout uses relatedTarget (Tab, before native focus lands), ignores a closed menu\'s hidden button, else reads where focus landed');
 assert.doesNotMatch(src,/addEventListener\("focusin", \(e\) => hold\./,s+': no window-wide focusin cancel');
 assert.match(src,/root\.addEventListener\("focusin", \(e\) => \{ if \(!hold\.keeps\(msgKey\(e\.target\)\)\) closeOthers\(e\.target\); \}, on\);/,s+': the generic closer asks the gesture first');}});
test('Hold: swallowing the lift\'s compatibility click returns focus to the live open menu',()=>{for(const s of standalone){
 let r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(300));assert.deepEqual(r.focused,['first'],s);
 r.menu={open:true,name:'redrawn'};assert.equal(r.g.swallows(r.ev(0)),true,s);assert.deepEqual(r.focused,['first','redrawn'],s+': the mousedown took focus; the swallowed click gives it back to the live menu');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(300));r.menu.open=false;assert.equal(r.g.swallows(r.ev(0)),true,s);assert.deepEqual(r.focused,['first'],s+': a menu closed meanwhile is not refocused');
 r=holdRig(s);r.g.down(r.ev(0),'m1');r.g.up(r.ev(300));assert.equal(r.g.swallows({pointerType:'mouse',pointerId:1,detail:1}),false,s);assert.deepEqual(r.focused,['first'],s+': an unmatched click moves nothing');}});

test('Pulp: readable text and findable controls in both themes, no decoration on what people read',()=>{const css=read('pulp','overlay/theme.css'),send=read('pulp','overlay/SendButton.tsx');
 const light=css.match(/\.an-root, \.an-root \[data-theme-preview=light\] \{([^}]*)\}/)[1],dark=css.match(/\.an-root\[data-theme=dark\], \.an-root \[data-theme-preview=dark\] \{([^}]*)\}/)[1];
 for(const [name,t] of [['light',tokens(light)],['dark',tokens(dark)]]){const need=(ink,on,min=4.5)=>assert(contrast(t[ink],t[on])>=min,name+' '+ink+' on '+on+' '+contrast(t[ink],t[on]).toFixed(2));
  for(const on of ['an-canvas','an-surface','an-sunken','an-sidebar','an-theirs','pulp-selected'])for(const ink of ['an-ink','an-text-2','an-muted'])need(ink,on);
  need('an-mine-ink','an-mine');need('an-ok-ink','an-mine',3);need('an-agent-ink','an-agent');need('an-agent-ink','an-canvas');need('an-ink','an-agent-fill');need('an-on-agent-fill','an-agent-fill');need('an-act-ink','an-act');need('an-guest-ink','an-guest-bg');need('an-ok-ink','an-ok-bg');need('an-danger','an-danger-bg');need('an-danger','an-surface');need('an-on-danger','an-danger');need('pulp-gold','pulp-black');need('pulp-gold','pulp-band');
  for(const on of ['an-canvas','an-surface','an-sidebar'])need('pulp-line',on,3);}
 const mine=css.match(/\[data-theme=dark\] \[data-part=message\]\[data-from=me\] \[data-part=bubble\]:not\(\[data-bare-gif\]\) \{([^}]*)\}/)[1];assert(contrast(tokens(mine)['an-muted'],tokens(dark)['an-mine'])>=4.5,'dark own times');
 assert.match(css,/\[data-part=message\]:not\(\[data-from=me\]\) \[data-part=bubble\]:not\(\[data-bare-gif\]\) \{ border-color/,'a GIF without a bubble has no edge');
 assert.doesNotMatch(css,/PT Mono|PT Sans Narrow/);assert.doesNotMatch(css,/rotate\(/);
 assert.match(send,/h-11 min-w-\[52px\]/);assert.doesNotMatch(send,/lg:h-10/);assert.match(css,/@media \(min-width: 64rem\) and \(pointer: fine\) \{ \.pulp-send \{ height: 40px; \} \}/,'40px Send only with a mouse');
 for(const m of css.matchAll(/font(?:-size)?: (?:\d+ )?(\d+)px/g))assert(+m[1]>=13,m[0]);});

// MEL-959: what a GIF answers does not bring the bubble back.
test('A GIF alone has no bubble, also as a reply',async()=>{for(const s of standalone){
 const src=read(s,'src/entry.mjs'),el=(tag,attrs)=>attrs?.class||'';
 const ctx={el,isReport:()=>false,confirmedTask:()=>false,agentOf:()=>null,shownText:m=>m.body,editOutcome:()=>null,formattedNodes:()=>[],state:{},mediaFromText:t=>t==='GIF'?{kind:'gif'}:null,
  parseQuote:t=>t.startsWith('> ')?{quoted:'x',rest:t.split('\n\n')[1]}:null,pickedQuote:m=>m.verified};
 vm.createContext(ctx);vm.runInContext(declaration(src,'messageBody')+'\nthis.f=messageBody;',ctx);
 const alone=m=>/gif-alone/.test(ctx.f({kind:'message',...m}));
 assert.deepEqual([{body:'GIF'},{body:'> x\n\nGIF',verified:true},{body:'> x\n\nGIF'},{body:'hi GIF'},{body:'GIF',kind:'question',pid:'p'}].map(alone),[true,true,false,false,false],s);
 const {chromium}=createRequire(import.meta.url)(process.env.AGENTNET_PLAYWRIGHT||'playwright'),browser=await chromium.launch({executablePath:process.env.AGENTNET_CHROMIUM||undefined,args:['--no-sandbox']});
 try{const page=await browser.newPage({viewport:{width:390,height:844}}),css=read(s,'src/style.css').replace(/@import[^;]+;/g,'');
  const ref='<button class="replyref">Reply to: words that are a good deal longer than the picture is wide</button>',gif='<div class="body body-markdown gif-alone"><div><span class="media-inline"><canvas width="128" height="96"></canvas></span></div></div>';
  await page.setContent('<!doctype html><style>'+css+'</style><main class="classic-root">'+['in','out'].flatMap(d=>[ref+gif,gif,ref+gif+'<div class="files">a.txt</div>'].map(b=>'<li class="msg '+d+'"><div class="col"><div class="bubble">'+b+'</div></div></li>')).join('')+'<li class="msg out" id="edited"><div class="col"><div class="bubble"><div class="body body-markdown gif-alone"><span class="edited">edited</span></div></div></div></li><p class="edited" id="plain">x</p></main>');
  const ink=sel=>page.locator(sel).evaluate(e=>getComputedStyle(e).color);assert.equal(await ink('#edited .edited'),await ink('#plain'),s+': the edit label is readable without a bubble');
  const seen=await page.locator('.col:not(#edited .col) > .bubble').evaluateAll(all=>all.map(b=>{const r=b.getBoundingClientRect(),a=b.querySelector('canvas').getBoundingClientRect(),q=b.querySelector('.replyref');return {frame:getComputedStyle(b).backgroundColor!=='rgba(0, 0, 0, 0)',side:Math.round(Math.max(a.left-r.left,r.right-a.right)),card:!q||q.getBoundingClientRect().width<=a.width+1&&getComputedStyle(q).backgroundColor!=='rgba(0, 0, 0, 0)'};}));
  for(const i of [0,1,3,4])assert.deepEqual(seen[i],{frame:false,side:0,card:true},s+' '+i+' '+JSON.stringify(seen));
  for(const i of [2,5])assert.equal(seen[i].frame,true,s+': with a file it keeps its bubble');
 }finally{await browser.close();}}});
