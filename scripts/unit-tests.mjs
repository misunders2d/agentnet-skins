// The node test suite with the same Chromium the browser journeys use, failing
// on any skip or todo that is not allowlisted below: a skipped test is not a pass.
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {browserEnvironment} from './browser.mjs';import {root} from './lib.mjs';
// Platform-legitimate skips only, each with its reason: {name:'exact test name',reason:'why it cannot run here'}.
const allowedSkips=[];
const browser=browserEnvironment();
if(!fs.existsSync(browser.AGENTNET_CHROMIUM))throw Error('Chromium not found at '+browser.AGENTNET_CHROMIUM+': run `npx playwright install chromium` or set AGENTNET_CHROMIUM');
const files=fs.readdirSync(path.join(root,'tests')).filter(n=>n.endsWith('.test.mjs')).sort().map(n=>path.join('tests',n));
const child=spawn(process.execPath,['--test','--test-concurrency=1','--test-reporter=tap',...files],{cwd:root,env:{...process.env,...browser},stdio:['ignore','pipe','inherit']});
let tap='';child.stdout.setEncoding('utf8');child.stdout.on('data',d=>{tap+=d;process.stdout.write(d);});
const status=await new Promise(resolve=>child.on('close',(code,signal)=>resolve(signal?1:code)));
const unexpected=[...tap.matchAll(/^\s*(?:not )?ok \d+ - (.*?) # (SKIP|TODO)\b.*$/gm)].map(m=>({name:m[1].replace(/\\#/g,'#'),kind:m[2]})).filter(s=>!allowedSkips.some(a=>a.name===s.name));
if(unexpected.length){console.error('FAIL '+unexpected.length+' unexpected skipped or todo test(s); a skip is not a pass:\n'+unexpected.map(s=>' '+s.kind+' '+s.name).join('\n'));process.exit(1);}
process.exit(status);
