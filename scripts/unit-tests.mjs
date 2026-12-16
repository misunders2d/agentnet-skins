// The node test suite with the same Chromium the browser journeys use. It passes
// only on positive evidence: every suite in the manifest below exists, matches
// tests/*.test.mjs exactly, and reports its own successful test:summary with at
// least one passed test and no failure, cancellation, skip or todo. A suite that
// exits early, runs nothing or is deleted fails; a skipped test is not a pass.
import fs from 'node:fs';import path from 'node:path';import {run} from 'node:test';import {tap} from 'node:test/reporters';import {checkedBrowserEnvironment} from './browser.mjs';import {root} from './lib.mjs';
const suites=['addb-route.test.mjs','answer-pending.test.mjs','attention-shortcut.test.mjs','back-navigation.test.mjs','big-file-download.test.mjs','browser-environment.test.mjs','catalog.test.mjs','chats-badge.test.mjs','classic-zoom-v33.test.mjs','collection-contracts.test.mjs','collection-links.test.mjs','collection-steering.test.mjs','composer-followup.test.mjs','deliberate-unread.test.mjs','design-fixes-2026-12.test.mjs','device-disclosure-immediate.test.mjs','file-drop.test.mjs','group-context-pending.test.mjs','guest-own-agent.test.mjs','historical-agent-labels.test.mjs','holonet-assistant-setup.test.mjs','holonet-v33.test.mjs','list-panel.test.mjs','mel913-edit-attachments.test.mjs','mel930-938-standalone-topics.test.mjs','message-day-stamps.test.mjs','message-focus-lifecycle.test.mjs','message-markdown.test.mjs','mute-pending.test.mjs','native-activity.test.mjs','native-request-audit.test.mjs','package.test.mjs','paste-native-text.test.mjs','presentation.test.mjs','preview-navigation.test.mjs','reaction-picker-refresh.test.mjs','read-scroll.test.mjs','reminder-immediate.test.mjs','scaffold.test.mjs','seen-lifecycle.test.mjs','shard-selection.test.mjs','standalone-invitations.test.mjs','storage-send-error.test.mjs','topic-search.test.mjs','touch-fixture.test.mjs','touch-geometry.test.mjs','touch-mute-wait.test.mjs','v091-image-attachments.test.mjs','v091-organization.test.mjs','v091-outbox.test.mjs','v091-standalone.test.mjs','zoom-navigation-pending.test.mjs','zoom-send-reveal.test.mjs','zoom-thread-refresh.test.mjs'];
const fail=msg=>{console.error('FAIL '+msg);process.exit(1);};
if(!suites.length)fail('the suite manifest is empty');
const onDisk=fs.readdirSync(path.join(root,'tests')).filter(n=>n.endsWith('.test.mjs'));
const missing=suites.filter(n=>!onDisk.includes(n)),unlisted=onDisk.filter(n=>!suites.includes(n));
if(missing.length||unlisted.length)fail('suite manifest and tests/*.test.mjs differ'+(missing.length?'; missing: '+missing.join(', '):'')+(unlisted.length?'; not in manifest: '+unlisted.join(', '):''));
Object.assign(process.env,checkedBrowserEnvironment());process.chdir(root);
const files=suites.map(n=>path.join(root,'tests',n)),perFile=new Map();let total;
const stream=run({files,concurrency:1});
stream.on('test:summary',d=>{if(!d.file)total=d;else perFile.set(d.file,[...(perFile.get(d.file)||[]),d]);});
await new Promise((resolve,reject)=>{const out=stream.compose(tap);out.on('error',reject);out.on('end',resolve);out.pipe(process.stdout,{end:false});});
const bad=[];
for(const file of files){
 const s=perFile.get(file)||[],c=s[0]?.counts,name=path.relative(root,file);
 if(s.length!==1)bad.push(name+': '+s.length+' test:summary events (exited early, crashed or ran nothing)');
 else if(!s[0].success||c.failed||c.cancelled||c.skipped||c.todo||c.passed<1)bad.push(name+': success '+s[0].success+', '+JSON.stringify(c));
}
if(!total?.success)bad.push('overall test:summary '+(total?'success false '+JSON.stringify(total.counts):'missing'));
if(bad.length)fail(bad.length+' problem(s); a skip, an empty or an early-exiting suite is not a pass:\n'+bad.map(b=>' '+b).join('\n'));
console.log('PASS '+files.length+' suites, '+total.counts.passed+' tests passed, 0 failed/skipped/todo');
