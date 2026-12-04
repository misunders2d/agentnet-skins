// Design review fixes (2026-12-04): each assertion pins one measured fix so a
// later edit cannot silently undo it. Rendered checks live in touch.cjs and
// message-formatting.cjs; these read the shipped sources directly.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
const root=process.env.AGENTNET_COLLECTION_CANDIDATE||path.resolve(import.meta.dirname,'..');
const read=(...p)=>fs.readFileSync(path.join(root,'skins',...p),'utf8');
const standalone=['classic','holonet','zoom'];
function declaration(src,name){let start=src.indexOf('function '+name+'(');assert(start>=0,name);let depth=0,end=src.indexOf('{',start);for(;end<src.length;end++){if(src[end]==='{')depth++;else if(src[end]==='}'&&--depth===0)break;}return src.slice(start,end+1);}
const constLine=(src,name)=>{const i=src.indexOf('const '+name+' = ');assert(i>=0,name);return src.slice(i,src.indexOf('\n',i));};
const hex=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);};
const lum=h=>{const [r,g,b]=hex(h);return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
const tokens=block=>Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map(m=>[m[1],m[2].toLowerCase()]));

test('MEL-894: every standalone edit outcome names the unconfirmed phase',()=>{for(const s of standalone){const ctx={el:(t,a,...c)=>c.join('')};vm.createContext(ctx);vm.runInContext(declaration(read(s,'src/entry.mjs'),'editOutcome')+'\nthis.f=editOutcome;',ctx);assert.equal(ctx.f({edited:true,edit_execution:'unconfirmed'})," · Couldn’t confirm whether the agent received the edit",s);}});

test('Delivery lines name the person, not the raw device address',()=>{for(const s of standalone){const src=read(s,'src/entry.mjs'),ctx={whoText:a=>a==='alice/pixel'?'Pixel':a};vm.createContext(ctx);vm.runInContext(constLine(src,'namedState')+'\nthis.f=namedState;',ctx);
 assert.equal(ctx.f('Delivered to alice/pixel','alice/pixel'),'Delivered to Pixel',s);assert.equal(ctx.f('Sent',undefined),'Sent',s);assert.match(src,/namedState\(deviceSendText\(m\), t\?\.peer\)/,s);}
 const zoom=read('zoom','src/entry.mjs'),ctx={whoText:a=>a==='alice/pixel'?'Pixel':a};vm.createContext(ctx);vm.runInContext(constLine(zoom,'authorName')+'\nthis.f=authorName;',ctx);
 assert.equal(ctx.f({dir:'in',from:'alice/pixel'}),'Pixel');assert.equal(ctx.f({dir:'in',from:'alice/pixel',author:'alice/pixel'}),'Pixel');assert.equal(ctx.f({dir:'in',from:'alice/pixel',author:{label:'Alice'}}),'Alice');assert.equal(ctx.f({dir:'out'}),'You (this computer)');});

test('Holonet light text passes AA and System follows a light device',()=>{const css=read('holonet','src/style.css'),light=tokens(css.match(/\.holonet-root\[data-theme=light\] \{[^}]*\}/)[0]),sys=css.match(/@media \(prefers-color-scheme: light\) \{ \.holonet-root\[data-theme=system\] \{([^}]*)\}/);
 assert(sys,'System has a light branch');assert.deepEqual(tokens(sys[1]),light);
 for(const fg of ['text','muted','accent-text'])for(const bg of ['surface','sunken','canvas','theirs','hover'])assert(contrast(light[fg],light[bg])>=4.5,fg+' on '+bg+' is '+contrast(light[fg],light[bg]).toFixed(2));});

test('Placeholders use the muted ink and search keeps its focus ring',()=>{for(const s of standalone){const css=read(s,'src/style.css');assert.match(css,/textarea::placeholder, input::placeholder \{ color: var\(--muted\); opacity: 1; \}/,s);assert.doesNotMatch(css,/\.search input:focus \{[^}]*outline: none/,s);}});

test('Readable text is at least 14px; 13px is only for times and counts',()=>{for(const s of standalone)for(const f of ['style.css','assistant-setup.css','drivespace.css']){const css=read(s,'src',f);
 for(const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)){const sizes=[...m[2].matchAll(/font(?:-size)?:[^;]*?\b(\d+(?:\.\d+)?)px/g)].map(x=>+x[1]);for(const px of sizes){if(px>=14)continue;assert((px===13&&/time|count|badge|when|due|stamp|ago|kbd|meta|num/i.test(m[1]))||/^[\s\S]*\.file-icon \s*$/.test(m[1]),s+'/'+f+': '+px+'px on '+m[1].trim().slice(0,80));}}}});

test('Phones hide the per-message "⋯" but keep it focusable, and a hold opens it',()=>{for(const s of standalone){const css=read(s,'src/style.css'),src=read(s,'src/entry.mjs'),sel=s==='zoom'?'\\.zoom-message > ':'\\.msg \\.foot > ';
 assert.match(css,new RegExp('@media \\(pointer: coarse\\) \\{\\s*'+sel+'\\.msg-menu:not\\(\\[open\\]\\) > summary:not\\(:focus-visible\\) \\{[^}]*clip-path: inset\\(50%\\)'),s);assert.match(src,/items\.unshift\(el\("button"[^\n]*"Copy text"\)\)/,s);
 assert.match(src,/setTimeout\(\(\) => \{ press = null; swallow = true;[^}]*openMenu\(d\); \}, 200\)/,s);assert.match(src,/root\.addEventListener\("contextmenu"/,s);assert.match(src,/pointerup", \(e\) => \{ const held = press && e\.pointerId === press\.id && e\.timeStamp - press\.t >= 200/,s+': a hold is timed by event times, not only the timer');assert.match(src,/e\.key === "Escape" && e\.target\.closest\?\.\("\.msg-menu\[open\]"\)/,s);}});

test('Pulp: 16px typed slips, a readable delivered tick, an upright stamp',()=>{const css=read('pulp','overlay/theme.css'),send=read('pulp','overlay/SendButton.tsx');
 assert.match(css,/\[data-part=bubble\] \{ font-family: "PT Mono"[^}]*font-size: 1rem; line-height: 1\.5; \}/);
 const me=css.match(/\[data-part=message\]\[data-from=me\] \[data-part=bubble\] \{([^}]*)\}/)[1],mine=tokens(css.match(/\.an-root\[data-theme=dark\] \{[^}]*\}/)[0])['an-mine'];
 assert(contrast(tokens(me)['an-ok-ink'],mine)>=3,'dark delivered tick '+contrast(tokens(me)['an-ok-ink'],mine).toFixed(2));
 const stamp=css.match(/\.pulp-stamp \{([^}]*)\}/)[1];assert.doesNotMatch(stamp,/rotate/);assert.match(css,/\.pulp-stamp-ink \{[^}]*rotate\(-3deg\)/);assert.match(send,/<span className="pulp-stamp-ink">/);
 for(const m of css.matchAll(/font: (?:\d+ )?(\d+)px/g))assert(+m[1]>=13,m[0]);});
